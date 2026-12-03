"""Comprehensive Unit & Integration Tests for AI Golf Performance Platform.
"""
from backend.app.config import SwingPhase
from backend.app.analysis.issue_detector import SwingIssueDetector, IssueSeverity
from backend.app.analysis.shot_fix import ShotFixEngine, ShotProblemType
from backend.app.biomechanics.tempo import TempoAnalyzer
from backend.app.intelligence.coach import AIHeadCoach
from backend.app.intelligence.reports import PerformanceReportEngine
from backend.app.academy.curriculum import get_academy_curriculum
from backend.app.drills.catalog import get_drills_catalog
from backend.app.analysis.pro_library import get_pro_library
from backend.app.integrations.launch_monitor import LaunchMonitorManager, LaunchMonitorTelemetry
from backend.app.storage.database import SessionRepository, init_db

def setup_module():
    init_db()

def test_tempo_analyzer_calculation():
    analyzer = TempoAnalyzer(fps=30.0, club_type="driver")
    phases = {
        "address": {"frame_index": 0, "timestamp": 0.0},
        "takeaway": {"frame_index": 10, "timestamp": 0.333},
        "top": {"frame_index": 38, "timestamp": 1.267},
        "impact": {"frame_index": 47, "timestamp": 1.567},
        "finish": {"frame_index": 70, "timestamp": 2.333}
    }
    tempo = analyzer.analyze_tempo(phases)
    assert tempo is not None
    assert tempo.backswing_frames == 28
    assert tempo.downswing_frames == 9
    assert tempo.tempo_ratio == 3.11
    assert "3.1:1" in tempo.tempo_ratio_str
    assert "Tour Optimum" in tempo.tempo_classification
    assert tempo.rhythm_score >= 85

def test_swing_issue_detector_identifies_faults():
    detector = SwingIssueDetector(club_type="driver")
    phases = {
        "address": {"frame_index": 0},
        "top": {"frame_index": 30},
        "impact": {"frame_index": 40},
        "finish": {"frame_index": 60}
    }
    frames_data = [
        # Frame 0: address with level shoulders on driver and stiff knees
        {"metrics": {"spine_inclination_deg": 16.0, "lead_knee_flexion_deg": 174.0, "shoulder_tilt_deg": 1.5}},
        # Placeholder frames
        *([{"metrics": {}}] * 29),
        # Frame 30: top with collapsed lead arm and sway
        {"metrics": {"lead_elbow_flexion_deg": 125.0, "pelvic_sway_px": 28.0, "spine_inclination_deg": 28.0, "shoulder_rotation_proxy_deg": 90.0, "trail_knee_flexion_deg": 155.0}},
        # Placeholder frames
        *([{"metrics": {}}] * 9),
        # Frame 40: impact with early extension and hanging back
        {"metrics": {"spine_inclination_deg": 4.0, "weight_shift_lead_pct": 48.0, "head_movement_px": 22.0}},
        # Placeholder frames
        *([{"metrics": {}}] * 19),
        # Frame 60: finish
        {"metrics": {"weight_shift_lead_pct": 70.0}}
    ]

    issues = detector.detect_all_issues(
        phases=phases,
        frames_data=frames_data,
        fps=30.0,
        plane_evaluation={"plane_status": "Above Plane (Over-The-Top)", "deviation_px": 22.0}
    )

    issue_ids = [i.id for i in issues]
    assert "driver_level_shoulders" in issue_ids
    assert "too_upright_spine" in issue_ids
    assert "stiff_knees_address" in issue_ids
    assert "collapsed_lead_arm_top" in issue_ids
    assert "sway_away_backswing" in issue_ids
    assert "over_the_top_delivery" in issue_ids
    assert "early_extension_impact" in issue_ids
    assert "hanging_back_impact" in issue_ids

def test_shot_fix_slice_diagnosis():
    engine = ShotFixEngine()
    detected_issues = [
        {"id": "over_the_top_delivery", "name": "Over-The-Top Delivery Path"},
        {"id": "driver_level_shoulders", "name": "Driver Level Shoulders"}
    ]
    diag = engine.diagnose_problem(
        problem=ShotProblemType.SLICE,
        detected_issues=detected_issues,
        plane_evaluation={"plane_status": "Above Plane (Over-The-Top)", "deviation_px": 19.0}
    )
    assert diag.problem_type == ShotProblemType.SLICE
    assert len(diag.ranked_causes) >= 2
    assert diag.ranked_causes[0].name == "Over-The-Top Delivery Path"
    assert "alignment_stick_under_arm_drill" in diag.followup_drills

def test_ai_head_coach_reasoning():
    coach = AIHeadCoach(SessionRepository)
    resp = coach.answer_query("What is my biggest swing weakness?")
    assert "answer_markdown" in resp
    assert "distinction" in resp
    assert len(resp["distinction"]["observations"]) > 0

    resp_slice = coach.answer_query("Why am I slicing my driver?")
    assert "Driver Slice" in resp_slice["answer_markdown"]
    assert "recommendations" in resp_slice["distinction"]

def test_academy_curriculum_and_drills():
    curriculum = get_academy_curriculum()
    assert len(curriculum) >= 5
    assert any(m["id"] == "grip" for m in curriculum)
    assert any(m["id"] == "posture" for m in curriculum)

    drills = get_drills_catalog()
    assert len(drills) >= 12
    assert any(d["id"] == "alignment_stick_under_arm_drill" for d in drills)
    assert any(d["id"] == "chair_behind_glutes_drill" for d in drills)

    # Test drill logging
    log_id = SessionRepository.log_drill_completion(
        drill_id="alignment_stick_under_arm_drill",
        drill_name="Alignment Stick Drill",
        reps=15,
        notes="Felt good slotting right elbow"
    )
    assert log_id > 0
    history = SessionRepository.get_drill_history(limit=5)
    assert len(history) > 0
    assert history[0]["drill_id"] == "alignment_stick_under_arm_drill"

def test_pro_library_profiles():
    pro_lib = get_pro_library()
    assert len(pro_lib) == 7
    ids = [p["id"] for p in pro_lib]
    assert "tour_driver_power_draw" in ids
    assert "tour_iron_precision_fade" in ids
    assert "compact_tempo_rhythm" in ids

def test_launch_monitor_tri_modal_correlation():
    manager = LaunchMonitorManager()
    telemetry = manager.generate_simulated_shot(club_type="driver", shot_shape="slice")
    assert telemetry.smash_factor >= 1.45
    assert telemetry.side_deviation_yds > 15.0

    corr = manager.correlate_swing_to_outcome(
        telemetry=telemetry,
        plane_evaluation={"plane_status": "Above Plane (Over-The-Top)", "deviation_px": 16.5},
        detected_issues=[{"name": "Over-The-Top Delivery Path"}]
    )
    assert "Above-plane" in corr.correlation_analysis
    assert "BIOMECHANICAL NOTICE" in corr.correlation_vs_causation_notice
    assert corr.correlation_confidence >= 0.90

def test_performance_reports():
    engine = PerformanceReportEngine(SessionRepository)
    daily = engine.generate_daily_report()
    assert "report_type" in daily
    assert daily["report_type"] == "daily"

    monthly = engine.generate_monthly_report()
    assert "report_type" in monthly
    assert monthly["report_type"] == "monthly"
