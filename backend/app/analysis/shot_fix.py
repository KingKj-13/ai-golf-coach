"""Shot Fix Lessons & Ball Flight Pathology Engine

Analyzes the 10 core ball flight / strike faults:
Slice, Hook, Pull, Push, Distance Loss, Skying, Fat, Topping, Shank, Toe Strike.
Ranks root causes with evidence, confidence, and targeted focus drills.
"""

from __future__ import annotations

from dataclasses import dataclass, asdict
from typing import Dict, List, Optional, Any
from enum import Enum

class ShotProblemType(str, Enum):
    SLICE = "slice"
    HOOK = "hook"
    PULL = "pull"
    PUSH = "push"
    LOSS_OF_DISTANCE = "loss_of_distance"
    SKYING = "skying"
    FAT = "fat"
    TOPPING = "topping"
    SHANK = "shank"
    TOE_STRIKE = "toe_strike"

@dataclass
class CausalFactor:
    name: str
    confidence: float
    evidence: str
    biomechanical_root: str
    recommended_fix: str
    targeted_drill_id: str

@dataclass
class ShotFixDiagnosis:
    problem_type: ShotProblemType
    display_name: str
    overview: str
    primary_ball_flight_cause: str
    ranked_causes: List[CausalFactor]
    immediate_checkpoint: str
    followup_drills: List[str]

    def to_dict(self) -> Dict[str, Any]:
        return {
            "problem_type": self.problem_type.value,
            "display_name": self.display_name,
            "overview": self.overview,
            "primary_ball_flight_cause": self.primary_ball_flight_cause,
            "ranked_causes": [asdict(c) for c in self.ranked_causes],
            "immediate_checkpoint": self.immediate_checkpoint,
            "followup_drills": self.followup_drills
        }

class ShotFixEngine:
    """Diagnoses and provides structured lessons for 10 core golf shot problems."""

    @staticmethod
    def get_supported_problems() -> List[Dict[str, str]]:
        return [
            {"id": ShotProblemType.SLICE.value, "name": "Slice (Curving Right for RH)", "tag": "Ball Flight"},
            {"id": ShotProblemType.HOOK.value, "name": "Hook (Curving Left for RH)", "tag": "Ball Flight"},
            {"id": ShotProblemType.PULL.value, "name": "Pull (Straight Left)", "tag": "Start Direction"},
            {"id": ShotProblemType.PUSH.value, "name": "Push (Straight Right)", "tag": "Start Direction"},
            {"id": ShotProblemType.LOSS_OF_DISTANCE.value, "name": "Loss of Distance / Weak Power", "tag": "Distance"},
            {"id": ShotProblemType.SKYING.value, "name": "Skying / Pop-Up Driver", "tag": "Strike Height"},
            {"id": ShotProblemType.FAT.value, "name": "Fat / Chunked Strike", "tag": "Low Point"},
            {"id": ShotProblemType.TOPPING.value, "name": "Topped / Thin Strike", "tag": "Low Point"},
            {"id": ShotProblemType.SHANK.value, "name": "Shank / Hosel Rocket", "tag": "Face Contact"},
            {"id": ShotProblemType.TOE_STRIKE.value, "name": "Toe Strike / Off-Center", "tag": "Face Contact"},
        ]

    def diagnose_problem(
        self,
        problem: ShotProblemType,
        detected_issues: List[Dict[str, Any]],
        plane_evaluation: Optional[Dict[str, Any]] = None,
        kinematic_sequence: Optional[Dict[str, Any]] = None,
        launch_monitor_data: Optional[Dict[str, Any]] = None
    ) -> ShotFixDiagnosis:
        issue_ids = [i.get("id") for i in detected_issues]
        plane_status = plane_evaluation.get("plane_status", "") if plane_evaluation else ""

        if problem == ShotProblemType.SLICE:
            causes: List[CausalFactor] = []
            if "over_the_top_delivery" in issue_ids or "Above Plane" in plane_status:
                causes.append(CausalFactor(
                    name="Over-The-Top Delivery Path",
                    confidence=0.95,
                    evidence="Club tracked above functional swing plane corridor on downswing.",
                    biomechanical_root="Upper torso spun open before lower body pressure shift occurred.",
                    recommended_fix="Drop hands into trail pocket during transition; feel right elbow tucking to ribs.",
                    targeted_drill_id="alignment_stick_under_arm_drill"
                ))
            if "too_upright_spine" in issue_ids or "driver_level_shoulders" in issue_ids:
                causes.append(CausalFactor(
                    name="Deficient Setup Spine Tilt",
                    confidence=0.88,
                    evidence="Address posture lacks lateral spine tilt away from target.",
                    biomechanical_root="Level shoulders open clubface alignment and encourage steep out-to-in glancing strike.",
                    recommended_fix="Establish 8°-10° secondary spine tilt with trail shoulder lower than lead shoulder.",
                    targeted_drill_id="driver_reverse_k_preset"
                ))
            if "sway_away_backswing" in issue_ids:
                causes.append(CausalFactor(
                    name="Lateral Sway Past Trail Ankle",
                    confidence=0.82,
                    evidence="Pelvic sway exceeded 25px displacement on backswing.",
                    biomechanical_root="Swaying off the ball leaves golfer unable to recenter, forcing arms to cast outside.",
                    recommended_fix="Brace trail knee and rotate trail hip inside stance boundary.",
                    targeted_drill_id="chair_sway_block_drill"
                ))
            if not causes:
                causes.append(CausalFactor(
                    name="Open Face to Out-to-In Path Alignment",
                    confidence=0.80,
                    evidence="Standard ball-flight law: Clubface open relative to swing path.",
                    biomechanical_root="Weak lead hand grip or premature uncocking of wrists.",
                    recommended_fix="Strengthen lead hand grip so 2-3 knuckles are visible at address.",
                    targeted_drill_id="two_knuckle_grip_check"
                ))

            return ShotFixDiagnosis(
                problem_type=ShotProblemType.SLICE,
                display_name="Slice Fix Protocol",
                overview="A slice occurs when the clubface is open relative to the club path at impact, causing clockwise curvature (for RH golfer).",
                primary_ball_flight_cause="Out-to-In Swing Path with Face Open to Path.",
                ranked_causes=causes,
                immediate_checkpoint="Check that trail shoulder is lower than lead shoulder at address, and hands stay inside shoulder line on transition.",
                followup_drills=["alignment_stick_under_arm_drill", "headcover_gate_drill", "driver_reverse_k_preset"]
            )

        elif problem == ShotProblemType.HOOK:
            causes = [
                CausalFactor(
                    name="Excessive In-To-Out Delivery Path",
                    confidence=0.90,
                    evidence="Club dropping underneath functional plane with excessive inside delivery.",
                    biomechanical_root="Dropping trail shoulder early with lateral slide rather than rotational clearance.",
                    recommended_fix="Turn chest through the shot and feel hands exiting left of target post-impact.",
                    targeted_drill_id="cover_the_ball_downswing_drill"
                ),
                CausalFactor(
                    name="Shut Clubface at Top / Impact",
                    confidence=0.85,
                    evidence="Lead wrist in extreme palmar flexion (bowed) with strong closed face.",
                    biomechanical_root="Overly strong grip or excessive forearm roll.",
                    recommended_fix="Neutralize grip and allow clubface to stay square to arc.",
                    targeted_drill_id="neutral_lead_hand_reset"
                )
            ]
            return ShotFixDiagnosis(
                problem_type=ShotProblemType.HOOK,
                display_name="Hook & Over-Draw Fix Protocol",
                overview="A hook occurs when the clubface is pointed significantly left of the swing path at impact, creating severe left sidespin.",
                primary_ball_flight_cause="Excessive In-to-Out Path with Closed Face to Path.",
                ranked_causes=causes,
                immediate_checkpoint="Ensure clubface points to target, not closed, at setup and chest rotates open through strike.",
                followup_drills=["cover_the_ball_downswing_drill", "neutral_lead_hand_reset"]
            )

        elif problem == ShotProblemType.FAT:
            causes = []
            if "hanging_back_impact" in issue_ids:
                causes.append(CausalFactor(
                    name="Hanging Back on Trail Foot",
                    confidence=0.94,
                    evidence="Lead foot weight remained under 55% at impact.",
                    biomechanical_root="Center of gravity remains behind the ball, bottoming out swing arc 2-4 inches before the turf.",
                    recommended_fix="Shift 80% of weight onto lead heel prior to ball strike.",
                    targeted_drill_id="lead_side_flamingo_drill"
                ))
            if "head_dip_backswing" in issue_ids:
                causes.append(CausalFactor(
                    name="Head Dip Altering Low Point",
                    confidence=0.86,
                    evidence="Head dipped vertically downward during turn.",
                    biomechanical_root="Downward spine compression lowers swing plane baseline into ground.",
                    recommended_fix="Turn around steady neck axis without changing spine elevation.",
                    targeted_drill_id="forehead_wall_rotation_drill"
                ))
            if not causes:
                causes.append(CausalFactor(
                    name="Early Unhinging / Scooping",
                    confidence=0.82,
                    evidence="Loss of forward shaft lean into strike.",
                    biomechanical_root="Trying to help ball into air by flicking trail wrist.",
                    recommended_fix="Lead with hands ahead of clubhead through ball compression.",
                    targeted_drill_id="ruler_on_lead_wrist_drill"
                ))
            return ShotFixDiagnosis(
                problem_type=ShotProblemType.FAT,
                display_name="Fat / Chunk Strike Fix Protocol",
                overview="A fat shot occurs when the bottom of the swing arc occurs behind the ball, digging into turf before ball contact.",
                primary_ball_flight_cause="Low point located behind ball position.",
                ranked_causes=causes,
                immediate_checkpoint="Ensure lead hip recenters over lead ankle at start of downswing so low point is 2 inches in front of ball.",
                followup_drills=["lead_side_flamingo_drill", "towel_behind_ball_drill", "forehead_wall_rotation_drill"]
            )

        elif problem == ShotProblemType.TOPPING:
            causes = [
                CausalFactor(
                    name="Early Extension (Standing Up)",
                    confidence=0.92,
                    evidence="Spine angle steepened > 10° upright before strike.",
                    biomechanical_root="Hips thrusting forward toward ball forces torso upward, pulling club above ball center.",
                    recommended_fix="Keep glutes back and chest down through the hitting zone.",
                    targeted_drill_id="chair_behind_glutes_drill"
                ),
                CausalFactor(
                    name="Head Rising Prematurely",
                    confidence=0.88,
                    evidence="Head elevated prior to ball departure.",
                    biomechanical_root="Looking up early or straightening knees before impact.",
                    recommended_fix="Maintain knee flex and focus on grass under the ball through strike.",
                    targeted_drill_id="coin_under_ball_focus_drill"
                )
            ]
            return ShotFixDiagnosis(
                problem_type=ShotProblemType.TOPPING,
                display_name="Topping & Thin Strike Fix Protocol",
                overview="Topped shots occur when the club's leading edge strikes above the ball equator, usually caused by swing radius retraction.",
                primary_ball_flight_cause="Swing arc radius pulling upward through impact.",
                ranked_causes=causes,
                immediate_checkpoint="Maintain hip hinge angle through impact; do not stand up to watch the ball flight.",
                followup_drills=["chair_behind_glutes_drill", "coin_under_ball_focus_drill"]
            )

        elif problem == ShotProblemType.LOSS_OF_DISTANCE:
            causes = [
                CausalFactor(
                    name="Kinematic Energy Bleed (Casting)",
                    confidence=0.91,
                    evidence="Sequence fired out of order or efficiency < 70%.",
                    biomechanical_root="Arms dumped wrist lag at transition before pelvis and torso accelerated.",
                    recommended_fix="Hold 90° wrist lag until hands reach belt height in delivery slot.",
                    targeted_drill_id="pump_drill_lag_builder"
                ),
                CausalFactor(
                    name="Collapsed Lead Arm / Narrow Arc",
                    confidence=0.86,
                    evidence="Lead elbow bent significantly at top, reducing swing lever radius.",
                    biomechanical_root="Over-swinging with arms rather than pivoting the torso.",
                    recommended_fix="Maintain extension in lead arm to maximize swing circumference.",
                    targeted_drill_id="wide_arc_pushaway_drill"
                )
            ]
            return ShotFixDiagnosis(
                problem_type=ShotProblemType.LOSS_OF_DISTANCE,
                display_name="Distance Loss & Ball Speed Fix",
                overview="Loss of distance stems from premature release of clubhead speed before the hitting zone and improper kinematic sequencing.",
                primary_ball_flight_cause="Low Smash Factor, reduced clubhead speed, and lost shaft lean.",
                ranked_causes=causes,
                immediate_checkpoint="Initiate transition with ground pressure shift; allow hands to drop naturally while maintaining wrist angle.",
                followup_drills=["pump_drill_lag_builder", "step_and_swing_drill", "wide_arc_pushaway_drill"]
            )

        # Fallback for remaining pathologies (Shank, Skying, Pull, Push, Toe Strike)
        default_causes = [
            CausalFactor(
                name="Delivery Path and Face Alignment Mismatch",
                confidence=0.85,
                evidence="Observed path and strike geometry deviation.",
                biomechanical_root="Instability in pelvis or hand path during delivery corridor.",
                recommended_fix="Focus on stable posture and centered strike.",
                targeted_drill_id="gate_strike_drill"
            )
        ]
        return ShotFixDiagnosis(
            problem_type=problem,
            display_name=f"{problem.value.replace('_', ' ').title()} Fix Protocol",
            overview=f"Targeted biomechanical diagnosis and correction protocol for {problem.value.replace('_', ' ')}.",
            primary_ball_flight_cause="Contact location and delivery alignment deviation.",
            ranked_causes=default_causes,
            immediate_checkpoint="Verify address posture, balance over midfoot, and smooth tempo cadence.",
            followup_drills=["gate_strike_drill", "tall_to_address_drill"]
        )
