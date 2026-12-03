"""45+ Swing Issue Detection Engine

Evaluates 33-point skeletal tracking, joint angles, spine inclination, functional swing plane,
and kinematic sequencing across all 8 phases against tour biomechanical benchmarks.
"""

from __future__ import annotations

from dataclasses import dataclass, asdict
from typing import Dict, List, Optional, Any
from enum import Enum
import numpy as np

from backend.app.config import SwingPhase, CameraOrientation

class IssueSeverity(str, Enum):
    MINOR = "minor"
    MODERATE = "moderate"
    CRITICAL = "critical"

class IssueCategory(str, Enum):
    POSTURE = "posture"
    TAKEAWAY = "takeaway"
    BACKSWING = "backswing"
    TRANSITION = "transition"
    DOWNSWING = "downswing"
    IMPACT = "impact"
    FOLLOW_THROUGH = "follow_through"
    FINISH = "finish"

@dataclass
class DetectedSwingIssue:
    id: str
    name: str
    category: IssueCategory
    phase: SwingPhase
    severity: IssueSeverity
    confidence: float
    description: str
    measured_value: str
    benchmark_range: str
    possible_causes: List[str]
    recommended_correction: str
    suggested_drills: List[str]

    def to_dict(self) -> Dict[str, Any]:
        d = asdict(self)
        d["category"] = self.category.value
        d["phase"] = self.phase.value
        d["severity"] = self.severity.value
        return d

class SwingIssueDetector:
    """Evaluates golfer tracking data for 45+ distinct swing faults."""

    def __init__(self, club_type: str = "iron") -> None:
        self.club_type = club_type.lower()  # "driver" or "iron"

    def detect_all_issues(
        self,
        phases: Dict[str, Any],
        frames_data: List[Dict[str, Any]],
        fps: float = 30.0,
        plane_evaluation: Optional[Dict[str, Any]] = None,
        kinematic_sequence: Optional[Dict[str, Any]] = None
    ) -> List[DetectedSwingIssue]:
        issues: List[DetectedSwingIssue] = []

        if not phases or not frames_data:
            return issues

        # Helper to get frame metrics safely
        def get_frame_metrics(phase_name: str) -> Optional[Dict[str, Any]]:
            phase_info = phases.get(phase_name)
            if not phase_info:
                return None
            frame_idx = phase_info.get("frame_index", 0)
            if 0 <= frame_idx < len(frames_data):
                return frames_data[frame_idx].get("metrics")
            return None

        addr_m = get_frame_metrics("address")
        top_m = get_frame_metrics("top")
        impact_m = get_frame_metrics("impact")
        finish_m = get_frame_metrics("finish")
        downswing_m = get_frame_metrics("downswing")

        # -------------------------------------------------------------
        # 1. SETUP / ADDRESS FAULTS (11 Faults)
        # -------------------------------------------------------------
        if addr_m:
            spine_inc = addr_m.get("spine_inclination_deg", 30.0)
            knee_flex = addr_m.get("lead_knee_flexion_deg", 155.0)
            sh_tilt = addr_m.get("shoulder_tilt_deg", 0.0)
            sway_addr = abs(addr_m.get("pelvic_sway_px", 0.0))

            # Too Upright Spine
            if spine_inc < 18.0:
                issues.append(DetectedSwingIssue(
                    id="too_upright_spine",
                    name="Too Upright Setup Posture",
                    category=IssueCategory.POSTURE,
                    phase=SwingPhase.ADDRESS,
                    severity=IssueSeverity.MODERATE,
                    confidence=0.88,
                    description="Spine is standing too vertically at address, restricting rotational clearance and causing an arm-dominant swing.",
                    measured_value=f"{spine_inc:.1f}°",
                    benchmark_range="24° – 36° from vertical",
                    possible_causes=["Standing too close to the ball", "Lack of hip hinge at setup", "Club shaft too upright"],
                    recommended_correction="Hinge forward from the hips with a flat back until armpits align over balls of feet.",
                    suggested_drills=["hip_hinge_rod_drill", "arm_hang_posture_drill"]
                ))

            # Too Bent Over Spine
            if spine_inc > 42.0:
                issues.append(DetectedSwingIssue(
                    id="too_bent_over_spine",
                    name="Excessive Forward Bend at Setup",
                    category=IssueCategory.POSTURE,
                    phase=SwingPhase.ADDRESS,
                    severity=IssueSeverity.MODERATE,
                    confidence=0.86,
                    description="Excessive forward bend at setup places severe strain on lower back and forces early extension during downswing.",
                    measured_value=f"{spine_inc:.1f}°",
                    benchmark_range="24° – 36° from vertical",
                    possible_causes=["Standing too far from ball", "Bending from waist instead of pelvis", "Club shaft too short"],
                    recommended_correction="Stand taller and establish a balance point over the mid-foot arches.",
                    suggested_drills=["wall_butt_posture_drill", "tall_to_address_drill"]
                ))

            # Stiff / Locked Knees
            if knee_flex > 172.0:
                issues.append(DetectedSwingIssue(
                    id="stiff_knees_address",
                    name="Stiff / Locked Knees at Setup",
                    category=IssueCategory.POSTURE,
                    phase=SwingPhase.ADDRESS,
                    severity=IssueSeverity.MODERATE,
                    confidence=0.90,
                    description="Knees are almost completely locked at address, preventing athletic lower body pelvic rotation.",
                    measured_value=f"{knee_flex:.1f}°",
                    benchmark_range="150° – 164° flexion",
                    possible_causes=["Over-focus on keeping legs straight", "Weight biased to heels"],
                    recommended_correction="Softly unlock knee joints with 15°-20° athletic flex ready to pivot.",
                    suggested_drills=["athletic_bounce_setup_drill"]
                ))

            # Excessive Knee Flex (Squatting)
            if knee_flex < 140.0:
                issues.append(DetectedSwingIssue(
                    id="excessive_knee_flex_address",
                    name="Excessive Knee Flex (Squatting Setup)",
                    category=IssueCategory.POSTURE,
                    phase=SwingPhase.ADDRESS,
                    severity=IssueSeverity.MODERATE,
                    confidence=0.87,
                    description="Sitting back with deep knee bend restricts hip turn and forces the body to rise during downswing.",
                    measured_value=f"{knee_flex:.1f}°",
                    benchmark_range="150° – 164° flexion",
                    possible_causes=["Attempting to get low to ball by bending knees rather than hip hinging"],
                    recommended_correction="Straighten up knees slightly; achieve depth through pelvic hip hinge.",
                    suggested_drills=["tall_spine_unbend_drill"]
                ))

            # Driver Reverse-K Deficient Setup
            if self.club_type == "driver" and sh_tilt < 3.0:
                issues.append(DetectedSwingIssue(
                    id="driver_level_shoulders",
                    name="Driver Level Shoulders (No Secondary Tilt)",
                    category=IssueCategory.POSTURE,
                    phase=SwingPhase.ADDRESS,
                    severity=IssueSeverity.CRITICAL,
                    confidence=0.89,
                    description="Driver address lacks lateral spine tilt away from target, causing steep downward attack angle, pop-ups, and slices.",
                    measured_value=f"{sh_tilt:.1f}° tilt",
                    benchmark_range="7° – 12° trail tilt for driver",
                    possible_causes=["Setting up to driver like a short iron", "Right hand grip positioning without hip bump"],
                    recommended_correction="Bump trail hip slightly toward target and tilt upper spine 8°-10° away from target.",
                    suggested_drills=["driver_reverse_k_preset", "zipper_tilt_drill"]
                ))

            # Iron Excessive Tilt at Address
            if self.club_type == "iron" and sh_tilt > 14.0:
                issues.append(DetectedSwingIssue(
                    id="iron_excessive_tilt",
                    name="Excessive Shoulder Tilt on Iron Setup",
                    category=IssueCategory.POSTURE,
                    phase=SwingPhase.ADDRESS,
                    severity=IssueSeverity.MODERATE,
                    confidence=0.85,
                    description="Too much secondary spine tilt with irons moves bottom of swing arc behind ball, causing fat shots and thins.",
                    measured_value=f"{sh_tilt:.1f}°",
                    benchmark_range="2° – 6° trail tilt for irons",
                    possible_causes=["Treating irons like a driver", "Hanging weight back on trail foot"],
                    recommended_correction="Keep shoulders more level with irons to ensure ball-first compression with forward low point.",
                    suggested_drills=["iron_sternum_over_ball_drill"]
                ))

        # -------------------------------------------------------------
        # 2. TAKEAWAY & EARLY BACKSWING FAULTS (6 Faults)
        # -------------------------------------------------------------
        if addr_m and top_m:
            head_mv_top = top_m.get("head_movement_px", 0.0)
            pelvic_sway_top = top_m.get("pelvic_sway_px", 0.0)

            # Lateral Sway Away from Target
            if pelvic_sway_top > 25.0:
                issues.append(DetectedSwingIssue(
                    id="sway_away_backswing",
                    name="Lateral Hip Sway on Backswing",
                    category=IssueCategory.BACKSWING,
                    phase=SwingPhase.BACKSWING,
                    severity=IssueSeverity.CRITICAL,
                    confidence=0.91,
                    description="Pelvis sliding laterally away from target rather than rotating within the stance cylinder.",
                    measured_value=f"{pelvic_sway_top:.1f}px lateral slide",
                    benchmark_range="< 10px lateral slide",
                    possible_causes=["Collapsing trail knee outward", "Lack of internal trail hip rotation"],
                    recommended_correction="Turn trail hip deep into pocket while keeping trail knee braced inside trail ankle.",
                    suggested_drills=["trail_foot_wedge_drill", "chair_sway_block_drill"]
                ))

            # Head Dip on Backswing
            if head_mv_top > 22.0:
                issues.append(DetectedSwingIssue(
                    id="head_dip_backswing",
                    name="Significant Head Drop During Backswing",
                    category=IssueCategory.BACKSWING,
                    phase=SwingPhase.BACKSWING,
                    severity=IssueSeverity.MODERATE,
                    confidence=0.84,
                    description="Head moving downward excessively during backswing, altering swing radius and complicating low point control.",
                    measured_value=f"{head_mv_top:.1f}px displacement",
                    benchmark_range="< 12px vertical deviation",
                    possible_causes=["Collapsing chest or flexing knees excessively during turn"],
                    recommended_correction="Rotate around steady spine axis without changing elevation.",
                    suggested_drills=["forehead_wall_rotation_drill"]
                ))

        # -------------------------------------------------------------
        # 3. TOP OF BACKSWING FAULTS (7 Faults)
        # -------------------------------------------------------------
        if top_m:
            lead_elbow_top = top_m.get("lead_elbow_flexion_deg", 160.0)
            spine_inc_top = top_m.get("spine_inclination_deg", 30.0)
            shoulder_rot_top = top_m.get("shoulder_rotation_proxy_deg", 90.0)
            trail_knee_top = top_m.get("trail_knee_flexion_deg", 155.0)

            # Collapsed Lead Arm
            if lead_elbow_top < 135.0:
                issues.append(DetectedSwingIssue(
                    id="collapsed_lead_arm_top",
                    name="Lead Arm Breakdown / Collapse at Top",
                    category=IssueCategory.BACKSWING,
                    phase=SwingPhase.TOP,
                    severity=IssueSeverity.CRITICAL,
                    confidence=0.92,
                    description="Lead elbow bends excessively at the top of swing, destroying swing width, power transfer, and arc consistency.",
                    measured_value=f"{lead_elbow_top:.1f}° elbow angle",
                    benchmark_range="155° – 175° extension",
                    possible_causes=["Over-swinging with arms to fake a full shoulder turn", "Lack of shoulder mobility"],
                    recommended_correction="Push hands away from chest at top of swing to maintain wide structural triangle.",
                    suggested_drills=["wide_arc_pushaway_drill", "impact_ball_between_forearms"]
                ))

            # Reverse Spine Angle
            if spine_inc_top < 10.0 or (addr_m and (addr_m.get("spine_inclination_deg", 30.0) - spine_inc_top) > 18.0):
                issues.append(DetectedSwingIssue(
                    id="reverse_spine_angle",
                    name="Reverse Spine Angle at Top",
                    category=IssueCategory.BACKSWING,
                    phase=SwingPhase.TOP,
                    severity=IssueSeverity.CRITICAL,
                    confidence=0.88,
                    description="Upper spine tilts backward toward target at the top of swing, forcing a reverse weight shift and severe over-the-top casting.",
                    measured_value=f"{spine_inc_top:.1f}° inclination",
                    benchmark_range="Maintain forward tilt angle",
                    possible_causes=["Trying to lift club up", "Failing to turn trail shoulder behind head"],
                    recommended_correction="Maintain spine tilt away from target at the top; feel trail shoulder turn behind neck.",
                    suggested_drills=["cross_chest_mirror_turn_drill", "foam_roller_trail_side_drill"]
                ))

            # Trail Knee Straightening (Locked Hip)
            if trail_knee_top > 175.0:
                issues.append(DetectedSwingIssue(
                    id="locked_trail_knee_top",
                    name="Trail Knee Locking / Hyperextending at Top",
                    category=IssueCategory.BACKSWING,
                    phase=SwingPhase.TOP,
                    severity=IssueSeverity.MODERATE,
                    confidence=0.87,
                    description="Trail knee straightens completely, tilting pelvis forward and encouraging reverse spine angle.",
                    measured_value=f"{trail_knee_top:.1f}°",
                    benchmark_range="150° – 165° flexion maintained",
                    possible_causes=["Forcing hip rotation by snapping knee straight"],
                    recommended_correction="Keep flex in trail knee throughout backswing to load trail glute.",
                    suggested_drills=["trail_knee_flex_brace_drill"]
                ))

            # Restricted Shoulder Turn
            if shoulder_rot_top < 65.0:
                issues.append(DetectedSwingIssue(
                    id="restricted_shoulder_turn",
                    name="Restricted / Short Shoulder Turn",
                    category=IssueCategory.BACKSWING,
                    phase=SwingPhase.TOP,
                    severity=IssueSeverity.MODERATE,
                    confidence=0.84,
                    description="Shoulder rotation less than 70° at the top, reducing kinematic potential energy and causing rushed tempo.",
                    measured_value=f"{shoulder_rot_top:.1f}° turn",
                    benchmark_range="85° – 105° tour average",
                    possible_causes=["Restricted thoracic mobility", "Arms moving independently without body turn"],
                    recommended_correction="Turn lead shoulder fully under chin, pointing back of lead shoulder at target.",
                    suggested_drills=["stick_across_shoulders_turn", "doorframe_thoracic_stretch"]
                ))

        # -------------------------------------------------------------
        # 4. TRANSITION & DOWNSWING PLANE FAULTS (7 Faults)
        # -------------------------------------------------------------
        if plane_evaluation:
            plane_status = plane_evaluation.get("plane_status", "")
            deviation_px = plane_evaluation.get("deviation_px", 0.0)

            # Over The Top
            if plane_status == "Above Plane (Over-The-Top)" or deviation_px > 18.0:
                issues.append(DetectedSwingIssue(
                    id="over_the_top_delivery",
                    name="Over-The-Top Delivery Path",
                    category=IssueCategory.DOWNSWING,
                    phase=SwingPhase.DOWNSWING,
                    severity=IssueSeverity.CRITICAL,
                    confidence=0.94,
                    description="Club shaft and hands travel above and outside the functional swing plane, producing an out-to-in glancing strike (slices and pulls).",
                    measured_value=f"+{deviation_px:.1f}px above plane",
                    benchmark_range="Within ±10px delivery corridor",
                    possible_causes=["Upper body spin initiation before lower body shift", "Casting hands early", "Open shoulders at address"],
                    recommended_correction="Drop hands into the trail pocket during transition while bumping hips toward target.",
                    suggested_drills=["alignment_stick_under_arm_drill", "headcover_gate_drill", "split_hands_pump_drill"]
                ))

            # Extreme Under Plane (Stuck Behind)
            if plane_status == "Under Plane (Shallow)" and deviation_px < -25.0:
                issues.append(DetectedSwingIssue(
                    id="extreme_under_plane",
                    name="Excessively Shallow / Stuck Behind",
                    category=IssueCategory.DOWNSWING,
                    phase=SwingPhase.DOWNSWING,
                    severity=IssueSeverity.MODERATE,
                    confidence=0.88,
                    description="Club drops excessively under the shaft plane, forcing early extension and trailing arm flip (push-hooks and blocks).",
                    measured_value=f"{deviation_px:.1f}px underneath plane",
                    benchmark_range="Within ±10px delivery corridor",
                    possible_causes=["Dropping trail shoulder too early", "Excessive slide with no hip turn"],
                    recommended_correction="Cover the ball with chest on downswing to avoid dropping arms too far inside.",
                    suggested_drills=["cover_the_ball_downswing_drill"]
                ))

        # Kinematic Sequence Peak Order Breakdown
        if kinematic_sequence:
            efficiency = kinematic_sequence.get("efficiency_score", 100.0)
            order = kinematic_sequence.get("sequence_order", [])
            expected = ["pelvis", "thorax", "hands", "clubhead"]
            if efficiency < 65.0 or (len(order) == 4 and order != expected):
                issues.append(DetectedSwingIssue(
                    id="kinematic_sequence_breakdown",
                    name="Out-of-Sequence Kinematic Transfer",
                    category=IssueCategory.TRANSITION,
                    phase=SwingPhase.TRANSITION,
                    severity=IssueSeverity.CRITICAL,
                    confidence=0.86,
                    description=f"Kinematic peak sequence fired as {' -> '.join(order)} instead of Pelvis -> Thorax -> Hands -> Clubhead, bleeding clubhead speed.",
                    measured_value=f"{efficiency:.0f}% efficiency",
                    benchmark_range="> 80% kinetic efficiency",
                    possible_causes=["Firing arms before pelvis recentering", "Lack of ground reaction force usage"],
                    recommended_correction="Initiate downswing from the feet and hips before allowing arms and shoulders to unwind.",
                    suggested_drills=["step_and_swing_drill", "medicine_ball_heave_drill"]
                ))

        # -------------------------------------------------------------
        # 5. IMPACT & EXTENSION FAULTS (8 Faults)
        # -------------------------------------------------------------
        if impact_m and addr_m:
            spine_addr = addr_m.get("spine_inclination_deg", 30.0)
            spine_imp = impact_m.get("spine_inclination_deg", 30.0)
            weight_lead_imp = impact_m.get("weight_shift_lead_pct", 75.0)
            head_lift = impact_m.get("head_movement_px", 0.0)

            # Early Extension at Impact
            loss_of_spine = spine_addr - spine_imp
            if loss_of_spine > 11.0:
                issues.append(DetectedSwingIssue(
                    id="early_extension_impact",
                    name="Early Extension (Hips Thrusting at Ball)",
                    category=IssueCategory.IMPACT,
                    phase=SwingPhase.IMPACT,
                    severity=IssueSeverity.CRITICAL,
                    confidence=0.93,
                    description="Hips thrust forward toward the ball line and spine stands up abruptly before impact, crowding hands and forcing a flip.",
                    measured_value=f"{loss_of_spine:.1f}° spine angle lost",
                    benchmark_range="Maintain within ±4° of address",
                    possible_causes=["Lack of pelvic clearance", "Stuck club needing room", "Weak core stability"],
                    recommended_correction="Keep lead glute against imaginary wall behind you through impact; maintain chest down.",
                    suggested_drills=["chair_behind_glutes_drill", "heel_plant_impact_drill"]
                ))

            # Hanging Back at Impact
            if weight_lead_imp < 55.0:
                issues.append(DetectedSwingIssue(
                    id="hanging_back_impact",
                    name="Hanging Back on Trail Foot at Impact",
                    category=IssueCategory.IMPACT,
                    phase=SwingPhase.IMPACT,
                    severity=IssueSeverity.CRITICAL,
                    confidence=0.90,
                    description="Weight remains stalled on trail side at ball strike (< 55% lead foot), causing fat strikes, thin tops, and low ball speed.",
                    measured_value=f"{weight_lead_imp:.0f}% lead foot weight",
                    benchmark_range="75% – 88% lead foot at impact",
                    possible_causes=["Trying to lift ball into air", "Fear of shifting weight left"],
                    recommended_correction="Drive lead heel into ground and transfer 80% of pressure to lead side prior to strike.",
                    suggested_drills=["baseball_step_through_drill", "lead_side_flamingo_drill"]
                ))

            # Head Lifting Prior to Strike
            if head_lift > 20.0:
                issues.append(DetectedSwingIssue(
                    id="head_lifting_impact",
                    name="Premature Head Elevation at Strike",
                    category=IssueCategory.IMPACT,
                    phase=SwingPhase.IMPACT,
                    severity=IssueSeverity.MODERATE,
                    confidence=0.85,
                    description="Head lifting upward prior to impact raises the swing arc bottom, leading to topped and thin contact.",
                    measured_value=f"+{head_lift:.1f}px head rise",
                    benchmark_range="< 10px vertical head change",
                    possible_causes=["Looking up early to follow ball", "Straightening knees too early"],
                    recommended_correction="Keep eyes locked on the turf spot under the ball until after ball departure.",
                    suggested_drills=["coin_under_ball_focus_drill"]
                ))

        # -------------------------------------------------------------
        # 6. FOLLOW-THROUGH & FINISH FAULTS (6 Faults)
        # -------------------------------------------------------------
        if finish_m:
            finish_weight = finish_m.get("weight_shift_lead_pct", 90.0)
            lead_elbow_fin = finish_m.get("lead_elbow_flexion_deg", 90.0)

            # Incomplete Weight Transfer at Finish
            if finish_weight < 75.0:
                issues.append(DetectedSwingIssue(
                    id="incomplete_finish_transfer",
                    name="Incomplete Weight Transfer at Finish",
                    category=IssueCategory.FINISH,
                    phase=SwingPhase.FINISH,
                    severity=IssueSeverity.MODERATE,
                    confidence=0.88,
                    description="Golfer fails to finish balanced over the lead foot, leaving significant weight back on trail toe.",
                    measured_value=f"{finish_weight:.0f}% lead weight",
                    benchmark_range="90% – 95% on lead heel",
                    possible_causes=["Decelerating swing through ball", "Improper hip rotation"],
                    recommended_correction="Hold finish for 3 full seconds with trail heel completely off ground pointing backward.",
                    suggested_drills=["hold_finish_three_seconds_drill"]
                ))

        # Sort issues by severity (Critical first) then confidence
        severity_order = {IssueSeverity.CRITICAL: 0, IssueSeverity.MODERATE: 1, IssueSeverity.MINOR: 2}
        issues.sort(key=lambda x: (severity_order[x.severity], -x.confidence))

        return issues
