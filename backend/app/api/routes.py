"""FastAPI Routes for Golf Swing Analysis & Coaching Platform.
"""
import os
import uuid
import shutil
import json
from pathlib import Path
from typing import Dict, Any, Optional, List
import numpy as np
from fastapi import APIRouter, UploadFile, File, Form, HTTPException, status
from fastapi.responses import FileResponse
from pydantic import BaseModel

from backend.app.config import VIDEO_DIR, CameraOrientation, SwingPhase
from backend.app.pose.landmarker import PoseDetector
from backend.app.pose.calibration import get_camera_guidance
from backend.app.biomechanics.metrics import compute_frame_biomechanics
from backend.app.biomechanics.posture import (
    generate_posture_observations,
    generate_movement_observations
)
from backend.app.phases.detector import SwingPhaseDetector
from backend.app.storage.database import SessionRepository, get_db_connection
from backend.app.network.discovery import get_network_info
from backend.app.network.certs import ensure_local_certificates, CERTS_DIR
from backend.app.network.signaling import hub
from backend.app.cv.club_tracker import ClubTracker
from backend.app.cv.ball_tracker import BallTracker
from backend.app.cv.swing_plane import SwingPlaneEstimator
from backend.app.biomechanics.kinematics import KinematicSequenceAnalyzer

# New Platform Modules
from backend.app.cv.audio_detector import AudioImpactDetector
from backend.app.analysis.issue_detector import SwingIssueDetector
from backend.app.analysis.shot_fix import ShotFixEngine, ShotProblemType
from backend.app.biomechanics.tempo import TempoAnalyzer
from backend.app.intelligence.coach import AIHeadCoach
from backend.app.intelligence.reports import PerformanceReportEngine
from backend.app.academy.curriculum import get_academy_curriculum
from backend.app.drills.catalog import get_drills_catalog
from backend.app.analysis.pro_library import get_pro_library
from backend.app.integrations.launch_monitor import LaunchMonitorManager, LaunchMonitorTelemetry

router = APIRouter(prefix="/api")

# Lazy-loaded singleton detector
_pose_detector: Optional[PoseDetector] = None

def get_detector() -> PoseDetector:
    global _pose_detector
    if _pose_detector is None:
        _pose_detector = PoseDetector()
    return _pose_detector

class PhaseUpdateRequest(BaseModel):
    phases: Dict[str, Dict[str, Any]]

class HealthResponse(BaseModel):
    status: str
    model_loaded: bool
    version: str = "2.0.0 (Premium Platform)"

class CoachQueryRequest(BaseModel):
    question: str

class DrillLogRequest(BaseModel):
    drill_id: str
    drill_name: str
    reps: int
    notes: Optional[str] = ""

class NotesUpdateRequest(BaseModel):
    notes: str

class LaunchMonitorSimRequest(BaseModel):
    club_type: Optional[str] = "driver"
    shot_shape: Optional[str] = "straight"

class ShotFixRequest(BaseModel):
    problem_type: str
    session_id: Optional[str] = None

@router.get("/health", response_model=HealthResponse)
async def health_check():
    detector = get_detector()
    return HealthResponse(
        status="healthy",
        model_loaded=detector.landmarker is not None
    )

@router.get("/guidance")
@router.get("/camera/guidance")
async def camera_guidance(orientation: str = "face_on"):
    try:
        orient_enum = CameraOrientation(orientation)
    except ValueError:
        orient_enum = CameraOrientation.FACE_ON
    return get_camera_guidance(orient_enum)

@router.get("/network/info")
async def network_info():
    """
    Returns local IP and QR Code data URL for instant iPhone Safari pairing over Wi-Fi.
    """
    return get_network_info()

@router.get("/network/cert")
async def download_cert():
    """
    Allows iPhone to directly download the local root SSL certificate for local HTTPS trust.
    """
    cert_path, _ = ensure_local_certificates()
    if not cert_path.exists():
        raise HTTPException(status_code=404, detail="Certificate not generated yet")
    return FileResponse(
        path=str(cert_path),
        media_type="application/x-x509-ca-cert",
        filename="local_ca.crt"
    )

def _analyze_and_store_video(
    temp_file_path: Path,
    original_filename: str,
    orientation_str: str = "face_on",
    custom_name: Optional[str] = None,
    club_type: str = "iron"
) -> Dict[str, Any]:
    session_id = str(uuid.uuid4())
    VIDEO_DIR.mkdir(parents=True, exist_ok=True)
    ext = temp_file_path.suffix or ".mp4"
    saved_filename = f"{session_id}{ext}"
    final_video_path = VIDEO_DIR / saved_filename

    shutil.copyfile(temp_file_path, final_video_path)

    try:
        orientation = CameraOrientation(orientation_str)
    except ValueError:
        orientation = CameraOrientation.FACE_ON

    detector = get_detector()
    frames, metadata, quality = detector.process_video(str(final_video_path))

    # 1. Kinematic Swing Phase Detection
    phase_detector = SwingPhaseDetector(fps=metadata["fps"])
    detected_phases = phase_detector.detect_phases(frames)

    # 2. Audio Strike Impact Corroboration
    audio_detector = AudioImpactDetector()
    top_timestamp = detected_phases.get("top", {}).get("timestamp", 0.0)
    follow_timestamp = detected_phases.get("follow_through", {}).get("timestamp", metadata["duration"])
    audio_impact = audio_detector.detect_impact_spike(
        str(final_video_path),
        fps=metadata["fps"],
        search_window_sec=(top_timestamp, follow_timestamp)
    )
    if audio_impact:
        opt_impact = detected_phases.get(SwingPhase.IMPACT.value, {}).get("frame_index", 0)
        if abs(audio_impact["impact_frame"] - opt_impact) <= 3:
            detected_phases[SwingPhase.IMPACT.value]["frame_index"] = audio_impact["impact_frame"]
            detected_phases[SwingPhase.IMPACT.value]["timestamp"] = audio_impact["impact_timestamp_sec"]
            detected_phases[SwingPhase.IMPACT.value]["confidence"] = 0.98
            detected_phases[SwingPhase.IMPACT.value]["method"] = "optical_and_acoustic_transient"

    # 3. Ball Tracker & Physical Impact Verification
    ball_tracker = BallTracker()
    addr_frame_idx = detected_phases.get(SwingPhase.ADDRESS.value, {}).get("frame_index", 0)
    top_frame_idx = detected_phases.get(SwingPhase.TOP.value, {}).get("frame_index", int(len(frames) * 0.45))
    ball_impact_info = ball_tracker.find_ball_impact_frame(
        frames=frames,
        video_path=str(final_video_path),
        address_frame_idx=addr_frame_idx,
        search_window=(top_frame_idx, min(len(frames) - 1, top_frame_idx + int(metadata["fps"] * 1.5)))
    )
    if ball_impact_info and ball_impact_info.get("detected"):
        detected_phases[SwingPhase.IMPACT.value]["frame_index"] = ball_impact_info["impact_frame"]
        detected_phases[SwingPhase.IMPACT.value]["timestamp"] = round(ball_impact_info["impact_frame"] / metadata["fps"], 4)
        detected_phases[SwingPhase.IMPACT.value]["confidence"] = 0.96
        detected_phases[SwingPhase.IMPACT.value]["method"] = "ball_displacement_ground_truth"

    # 4. Club Shaft & Clubhead Tracking
    club_tracker = ClubTracker()
    prev_head = None
    dummy_frame = np.zeros((metadata["height"], metadata["width"], 3), dtype=np.uint8)
    for f in frames:
        if f["detected"] and f["landmarks"]:
            c_info = club_tracker.track_club_in_frame(
                frame_bgr=dummy_frame,
                landmarks=f["landmarks"],
                prev_clubhead=prev_head,
                fps=metadata["fps"]
            )
            f["club"] = c_info
            if c_info.get("clubhead_pos"):
                prev_head = c_info["clubhead_pos"]
        else:
            f["club"] = {"has_club": False}

    # 5. Compute Biomechanics for all frames
    ref_lms = None
    if 0 <= addr_frame_idx < len(frames) and frames[addr_frame_idx]["detected"]:
        ref_lms = frames[addr_frame_idx]["landmarks"]

    for f in frames:
        if f["detected"] and f["landmarks"]:
            f["biomechanics"] = compute_frame_biomechanics(
                landmarks=f["landmarks"],
                orientation=orientation,
                reference_frame_lms=ref_lms
            )
        else:
            f["biomechanics"] = {"valid": False}

    # 6. Functional Swing Plane Corridor & Delivery Evaluation
    plane_estimator = SwingPlaneEstimator()
    addr_lms = frames[addr_frame_idx].get("landmarks", []) if 0 <= addr_frame_idx < len(frames) else []
    plane_data = plane_estimator.calculate_address_planes(addr_lms)
    delivery_frame_idx = detected_phases.get(SwingPhase.DOWNSWING.value, {}).get("frame_index", int(len(frames) * 0.6))
    delivery_lms = frames[delivery_frame_idx].get("landmarks", []) if 0 <= delivery_frame_idx < len(frames) else []
    delivery_plane_eval = plane_estimator.evaluate_delivery_plane(
        plane_data=plane_data,
        delivery_landmarks=delivery_lms,
        clubhead_pos=frames[delivery_frame_idx].get("club", {}).get("clubhead_pos") if 0 <= delivery_frame_idx < len(frames) else None
    )

    # 7. Kinematic Sequence Analysis
    kinematic_analyzer = KinematicSequenceAnalyzer(fps=metadata["fps"])
    kinematic_results = kinematic_analyzer.analyze_sequence(
        frames=frames,
        phase_indices={p: info["frame_index"] for p, info in detected_phases.items()}
    )

    # 8. Tempo & Rhythm Metrics
    tempo_analyzer = TempoAnalyzer(fps=metadata["fps"], club_type=club_type)
    tempo_metrics = tempo_analyzer.analyze_tempo(detected_phases)

    # 9. 45+ Swing Issue Detection Engine
    issue_detector = SwingIssueDetector(club_type=club_type)
    detected_issues = issue_detector.detect_all_issues(
        phases=detected_phases,
        frames_data=frames,
        fps=metadata["fps"],
        plane_evaluation=delivery_plane_eval,
        kinematic_sequence=kinematic_results
    )

    # Calculate overall score based on detection quality and severity of detected issues
    base_score = 94.0
    for iss in detected_issues:
        if iss.severity.value == "critical":
            base_score -= 7.0
        elif iss.severity.value == "moderate":
            base_score -= 3.5
        else:
            base_score -= 1.5
    overall_score = int(max(50.0, min(99.0, base_score)))

    # 10. Phase Keyframe Metrics & Observations
    phase_keyframe_metrics = {}
    for p_name, p_info in detected_phases.items():
        f_idx = p_info["frame_index"]
        if 0 <= f_idx < len(frames) and frames[f_idx].get("biomechanics", {}).get("valid"):
            phase_keyframe_metrics[p_name] = frames[f_idx]["biomechanics"]

    posture_obs = generate_posture_observations(phase_keyframe_metrics, orientation.value)
    movement_obs = generate_movement_observations(phase_keyframe_metrics, orientation.value)

    unreliable_notes = []
    if quality["detection_rate"] < 0.8:
        unreliable_notes.append(f"Low pose detection rate ({quality['detection_rate']*100:.1f}%). Fast club/arm blur may affect accuracy.")
    if quality["in_frame_rate"] < 0.8:
        unreliable_notes.append("Subject was partially outside frame margins during portions of the swing.")
    if orientation == CameraOrientation.FACE_ON:
        unreliable_notes.append("Camera orientation is Face-On: Forward bend (spine tilt in sagittal plane) is unmeasurable.")
    else:
        unreliable_notes.append("Camera orientation is Down-The-Line: Lateral body sway and shoulder lateral tilt cannot be reliably quantified.")

    metrics_summary = {
        "overall_score": overall_score,
        "phase_metrics": phase_keyframe_metrics,
        "posture_observations": posture_obs,
        "movement_observations": movement_obs,
        "unreliable_notes": unreliable_notes,
        "overall_detection_confidence": quality["detection_rate"],
        "in_frame_rate": quality["in_frame_rate"]
    }

    cv_intelligence = {
        "swing_plane": {
            "address_planes": plane_data,
            "delivery_evaluation": delivery_plane_eval
        },
        "kinematic_sequence": kinematic_results
    }

    # 11. Persist Complete Session
    session_record = {
        "session_id": session_id,
        "name": custom_name or f"Swing ({orientation.value.replace('_', ' ').title()})",
        "video_filename": saved_filename,
        "video_path": str(final_video_path),
        "camera_orientation": orientation.value,
        "resolution_width": metadata["width"],
        "resolution_height": metadata["height"],
        "fps": metadata["fps"],
        "duration": metadata["duration"],
        "total_frames": metadata["total_frames"],
        "analysis_status": "completed",
        "detection_confidence": quality["detection_rate"],
        "in_frame_rate": quality["in_frame_rate"],
        "phases": detected_phases,
        "metrics_summary": metrics_summary,
        "cv_intelligence": cv_intelligence,
        "detected_issues": [iss.to_dict() for iss in detected_issues],
        "tempo_metrics": tempo_metrics.to_dict() if tempo_metrics else {},
        "club_type": club_type,
        "notes": "",
        "is_favorite": 0,
        "launch_monitor": {
            "club_type": club_type.title(),
            "strike_quality": "Solid",
            "ready_for_hardware_stream": True
        },
        "frames_data": frames
    }

    SessionRepository.create_session(session_record)
    return session_record

@router.post("/sessions/upload")
async def upload_video(
    file: UploadFile = File(...),
    camera_orientation: str = Form("face_on"),
    club_type: str = Form("iron"),
    name: Optional[str] = Form(None)
):
    temp_dir = Path("backend/data/temp")
    temp_dir.mkdir(parents=True, exist_ok=True)
    temp_path = temp_dir / f"temp_{uuid.uuid4()}_{file.filename}"

    with open(temp_path, "wb") as buffer:
        shutil.copyfileobj(file.file, buffer)

    try:
        session = _analyze_and_store_video(
            temp_file_path=temp_path,
            original_filename=file.filename or "video.mp4",
            orientation_str=camera_orientation,
            custom_name=name,
            club_type=club_type
        )
        return session
    finally:
        if os.path.exists(temp_path):
            os.remove(temp_path)

@router.post("/sessions/record")
async def record_video(
    file: UploadFile = File(...),
    camera_orientation: str = Form("face_on"),
    club_type: str = Form("iron"),
    name: Optional[str] = Form(None)
):
    temp_dir = Path("backend/data/temp")
    temp_dir.mkdir(parents=True, exist_ok=True)
    temp_path = temp_dir / f"rec_{uuid.uuid4()}.webm"

    with open(temp_path, "wb") as buffer:
        shutil.copyfileobj(file.file, buffer)

    try:
        session = _analyze_and_store_video(
            temp_file_path=temp_path,
            original_filename="webcam_recording.webm",
            orientation_str=camera_orientation,
            custom_name=name or "Live WebRTC Swing",
            club_type=club_type
        )
        return session
    finally:
        if os.path.exists(temp_path):
            os.remove(temp_path)

@router.get("/sessions")
async def list_sessions(limit: int = 100):
    sessions = SessionRepository.list_sessions(limit=limit)
    return {"sessions": sessions}

@router.get("/sessions/{session_id}")
async def get_session(session_id: str):
    session = SessionRepository.get_session(session_id)
    if not session:
        raise HTTPException(status_code=404, detail="Session not found")
    return session

@router.delete("/sessions/{session_id}")
async def delete_session(session_id: str):
    success = SessionRepository.delete_session(session_id)
    if not success:
        raise HTTPException(status_code=404, detail="Session not found")
    return {"status": "deleted", "session_id": session_id}

@router.post("/sessions/{session_id}/favorite")
async def toggle_favorite(session_id: str):
    success = SessionRepository.toggle_favorite(session_id)
    if not success:
        raise HTTPException(status_code=404, detail="Session not found")
    session = SessionRepository.get_session(session_id)
    return {"status": "updated", "is_favorite": session.get("is_favorite", 0)}

@router.post("/sessions/{session_id}/notes")
async def update_notes(session_id: str, payload: NotesUpdateRequest):
    success = SessionRepository.update_notes(session_id, payload.notes)
    if not success:
        raise HTTPException(status_code=404, detail="Session not found")
    return {"status": "updated", "notes": payload.notes}

@router.put("/sessions/{session_id}/phases")
async def update_phases(session_id: str, update: PhaseUpdateRequest):
    session = SessionRepository.get_session(session_id)
    if not session:
        raise HTTPException(status_code=404, detail="Session not found")

    phases = update.phases
    frames = session.get("frames_data", [])
    metrics_summary = session.get("metrics_summary", {})
    orientation = CameraOrientation(session.get("camera_orientation", "face_on"))

    phase_keyframe_metrics = {}
    for p_name, p_info in phases.items():
        f_idx = p_info.get("frame_index", 0)
        if 0 <= f_idx < len(frames) and frames[f_idx].get("biomechanics", {}).get("valid"):
            phase_keyframe_metrics[p_name] = frames[f_idx]["biomechanics"]

    posture_obs = generate_posture_observations(phase_keyframe_metrics, orientation.value)
    movement_obs = generate_movement_observations(phase_keyframe_metrics, orientation.value)

    metrics_summary["phase_metrics"] = phase_keyframe_metrics
    metrics_summary["posture_observations"] = posture_obs
    metrics_summary["movement_observations"] = movement_obs

    SessionRepository.update_session_phases(session_id, phases, metrics_summary)
    return SessionRepository.get_session(session_id)

@router.get("/videos/{filename}")
async def get_video_by_filename(filename: str):
    video_path = VIDEO_DIR / filename
    if not video_path.exists():
        # Fallback to samples
        sample_path = Path("backend/data/samples") / filename
        if sample_path.exists():
            video_path = sample_path
        else:
            raise HTTPException(status_code=404, detail="Video file not found")
    media_type = "video/webm" if video_path.suffix == ".webm" else "video/mp4"
    return FileResponse(path=str(video_path), media_type=media_type)

@router.get("/sessions/{session_id}/video")
async def stream_video(session_id: str):
    session = SessionRepository.get_session(session_id)
    if not session:
        raise HTTPException(status_code=404, detail="Session not found")

    video_path = Path(session["video_path"])
    if not video_path.exists():
        raise HTTPException(status_code=404, detail="Video file missing on server disk")

    media_type = "video/webm" if video_path.suffix == ".webm" else "video/mp4"
    return FileResponse(path=str(video_path), media_type=media_type)

@router.get("/sessions/compare/{session_id_a}/{session_id_b}")
async def compare_swings(session_id_a: str, session_id_b: str):
    sa = SessionRepository.get_session(session_id_a)
    sb = SessionRepository.get_session(session_id_b)
    if not sa or not sb:
        raise HTTPException(status_code=404, detail="One or both sessions not found")

    positions = ["address", "top", "impact", "finish"]
    comparison_table = []
    for pos in positions:
        ma = sa.get("metrics_summary", {}).get("phase_metrics", {}).get(pos, {}).get("angles", {})
        mb = sb.get("metrics_summary", {}).get("phase_metrics", {}).get(pos, {}).get("angles", {})
        comparison_table.append({
            "phase": pos,
            "swing_a_frame": sa.get("phases", {}).get(pos, {}).get("frame_index", 0),
            "swing_b_frame": sb.get("phases", {}).get(pos, {}).get("frame_index", 0),
            "metrics": {
                "spine_inclination": {
                    "a": ma.get("spine_inclination"),
                    "b": mb.get("spine_inclination"),
                    "delta": round((mb.get("spine_inclination", 0) or 0) - (ma.get("spine_inclination", 0) or 0), 1)
                },
                "lead_knee_flexion": {
                    "a": ma.get("left_knee_flexion"),
                    "b": mb.get("left_knee_flexion"),
                    "delta": round((mb.get("left_knee_flexion", 0) or 0) - (ma.get("left_knee_flexion", 0) or 0), 1)
                },
                "shoulder_tilt": {
                    "a": ma.get("shoulder_tilt"),
                    "b": mb.get("shoulder_tilt"),
                    "delta": round((mb.get("shoulder_tilt", 0) or 0) - (ma.get("shoulder_tilt", 0) or 0), 1)
                }
            }
        })

    return {
        "swing_a": sa,
        "swing_b": sb,
        "comparison_table": comparison_table
    }

# ---------------------------------------------------------------------------
# PLATFORM EXPANSION: AI COACH, SHOT FIX, ACADEMY, DRILLS, REPORTS, LM
# ---------------------------------------------------------------------------

@router.post("/coach/ask")
async def ask_ai_coach(query: CoachQueryRequest):
    coach = AIHeadCoach(SessionRepository)
    return coach.answer_query(query.question)

@router.get("/coach/context")
async def get_coach_context():
    coach = AIHeadCoach(SessionRepository)
    return coach._get_history_context()

@router.get("/shot-fix/problems")
async def list_shot_problems():
    return ShotFixEngine.get_supported_problems()

@router.post("/shot-fix/diagnose")
async def diagnose_shot_problem(req: ShotFixRequest):
    try:
        prob_type = ShotProblemType(req.problem_type)
    except ValueError:
        raise HTTPException(status_code=400, detail=f"Unsupported shot problem: {req.problem_type}")

    session = None
    if req.session_id:
        session = SessionRepository.get_session(req.session_id)

    detected_issues = session.get("detected_issues", []) if session else []
    plane_eval = session.get("cv_intelligence", {}).get("swing_plane", {}).get("delivery_evaluation") if session else None
    kin_seq = session.get("cv_intelligence", {}).get("kinematic_sequence") if session else None
    lm_data = session.get("launch_monitor") if session else None

    engine = ShotFixEngine()
    diagnosis = engine.diagnose_problem(
        problem=prob_type,
        detected_issues=detected_issues,
        plane_evaluation=plane_eval,
        kinematic_sequence=kin_seq,
        launch_monitor_data=lm_data
    )
    return diagnosis.to_dict()

@router.get("/academy/curriculum")
async def get_academy():
    return get_academy_curriculum()

@router.get("/drills/catalog")
async def get_drills():
    return get_drills_catalog()

@router.post("/drills/log")
async def log_drill(req: DrillLogRequest):
    log_id = SessionRepository.log_drill_completion(
        drill_id=req.drill_id,
        drill_name=req.drill_name,
        reps=req.reps,
        notes=req.notes or ""
    )
    return {"status": "logged", "log_id": log_id}

@router.get("/drills/history")
async def get_drill_history(limit: int = 50):
    return SessionRepository.get_drill_history(limit=limit)

@router.get("/pro-library")
async def get_professional_library():
    return get_pro_library()

@router.get("/reports/daily")
async def get_daily_report(date: Optional[str] = None, club: str = "all"):
    engine = PerformanceReportEngine(SessionRepository)
    return engine.generate_daily_report(target_date=date, club_filter=club)

@router.get("/reports/monthly")
async def get_monthly_report(year_month: Optional[str] = None, club: str = "all"):
    engine = PerformanceReportEngine(SessionRepository)
    return engine.generate_monthly_report(year_month=year_month, club_filter=club)

@router.post("/launch-monitor/simulate")
async def simulate_launch_monitor_shot(req: LaunchMonitorSimRequest):
    manager = LaunchMonitorManager()
    telemetry = manager.generate_simulated_shot(
        club_type=req.club_type or "driver",
        shot_shape=req.shot_shape or "straight"
    )
    return telemetry.to_dict()

@router.post("/launch-monitor/telemetry")
async def ingest_launch_monitor_telemetry(payload: Dict[str, Any]):
    """
    Ingests live telemetry packets from Square Golf or GSPro Connect Open API.
    """
    manager = LaunchMonitorManager()
    ball_data = payload.get("BallData", {})
    club_data = payload.get("ClubData", {})

    ball_speed = float(ball_data.get("Speed", payload.get("ball_speed_mph", 155.0)))
    club_speed = float(club_data.get("Speed", payload.get("club_speed_mph", 105.0)))
    smash = manager.calculate_smash_factor(ball_speed, club_speed)

    telemetry = LaunchMonitorTelemetry(
        ball_speed_mph=ball_speed,
        club_speed_mph=club_speed,
        smash_factor=smash,
        launch_angle_deg=float(ball_data.get("VLA", payload.get("launch_angle_deg", 13.0))),
        spin_rate_rpm=float(ball_data.get("TotalSpin", payload.get("spin_rate_rpm", 2400.0))),
        carry_distance_yds=float(payload.get("carry_distance_yds", ball_speed * 1.6)),
        total_distance_yds=float(payload.get("total_distance_yds", ball_speed * 1.6 + 20)),
        club_path_deg=float(club_data.get("Path", payload.get("club_path_deg", 0.5))),
        face_angle_deg=float(club_data.get("FaceToTarget", payload.get("face_angle_deg", 0.0))),
        face_to_path_deg=float(payload.get("face_to_path_deg", 0.0)),
        attack_angle_deg=float(club_data.get("AngleOfAttack", payload.get("attack_angle_deg", 2.0))),
        side_deviation_yds=float(payload.get("side_deviation_yds", 5.0)),
        device_id=str(payload.get("DeviceID", "SquareGolf"))
    )
    return {"status": "ingested", "telemetry": telemetry.to_dict()}

@router.get("/launch-monitor/correlate/{session_id}")
async def correlate_session_launch_monitor(session_id: str):
    session = SessionRepository.get_session(session_id)
    if not session:
        raise HTTPException(status_code=404, detail="Session not found")

    manager = LaunchMonitorManager()
    lm_data = session.get("launch_monitor", {})
    if not lm_data or "ball_speed_mph" not in lm_data:
        # Generate simulated telemetry matching club type
        telemetry = manager.generate_simulated_shot(club_type=session.get("club_type", "iron"))
    else:
        telemetry = LaunchMonitorTelemetry(
            ball_speed_mph=float(lm_data.get("ball_speed_mph", 150.0)),
            club_speed_mph=float(lm_data.get("club_speed_mph", 102.0)),
            smash_factor=float(lm_data.get("smash_factor", 1.47)),
            launch_angle_deg=float(lm_data.get("launch_angle_deg", 13.5)),
            spin_rate_rpm=float(lm_data.get("spin_rate_rpm", 2500.0)),
            carry_distance_yds=float(lm_data.get("carry_distance_yds", 240.0)),
            total_distance_yds=float(lm_data.get("total_distance_yds", 262.0)),
            club_path_deg=float(lm_data.get("club_path_deg", 1.0)),
            face_angle_deg=float(lm_data.get("face_angle_deg", 0.5)),
            face_to_path_deg=float(lm_data.get("face_to_path_deg", -0.5)),
            attack_angle_deg=float(lm_data.get("attack_angle_deg", 2.0)),
            side_deviation_yds=float(lm_data.get("side_deviation_yds", 6.0)),
            device_id=str(lm_data.get("device_id", "SquareGolf"))
        )

    plane_eval = session.get("cv_intelligence", {}).get("swing_plane", {}).get("delivery_evaluation")
    issues = session.get("detected_issues", [])
    kin_seq = session.get("cv_intelligence", {}).get("kinematic_sequence")

    correlation = manager.correlate_swing_to_outcome(
        telemetry=telemetry,
        plane_evaluation=plane_eval,
        detected_issues=issues,
        kinematic_sequence=kin_seq
    )

    return {
        "session_id": session_id,
        "telemetry": telemetry.to_dict(),
        "correlation": correlation.to_dict()
    }
