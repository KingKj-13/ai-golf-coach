"""Fundamentals Academy Curriculum

Comprehensive lessons, checkpoints, and visual guides for golf's essential foundations:
Grip, Stance, Alignment, Posture, Ball Positioning, Weight Distribution, and Swing Mechanics.
"""

from __future__ import annotations

from typing import Dict, List, Any

ACADEMY_MODULES: List[Dict[str, Any]] = [
    {
        "id": "grip",
        "title": "Grip: The Only Connection to the Club",
        "category": "Setup Fundamentals",
        "estimated_minutes": 8,
        "summary": "Mastering the neutral hold in the fingers to promote natural wrist hinge and clubface control.",
        "key_checkpoints": [
            "Hold the club in the fingers of the lead hand, diagonal from the base of pinky across index finger joint.",
            "Form a solid 'V' between thumb and index finger pointing toward trail ear/shoulder.",
            "Trail hand fits snugly with lifeline covering lead thumb; light 4/10 grip pressure."
        ],
        "common_errors": [
            "Holding club in the palm of the lead hand, restricting wrist hinge and dumping speed.",
            "Death grip (10/10 tension), locking forearm muscles and creating an over-the-top casting move."
        ],
        "drills": ["two_knuckle_grip_check", "penny_under_thumb_drill"]
    },
    {
        "id": "posture",
        "title": "Athletic Posture & Hip Hinge",
        "category": "Setup Fundamentals",
        "estimated_minutes": 10,
        "summary": "Establishing balance, spine angle integrity, and rotational clearance from address.",
        "key_checkpoints": [
            "Stand tall, place club across hip creases, and hinge pelvis back while keeping spine long and neutral.",
            "Allow arms to hang naturally straight down from shoulders without reaching forward.",
            "Soft athletic knee flex (15°-20°), balance centered over the shoelaces/midfoot."
        ],
        "common_errors": [
            "C-Posture (hunched thoracic spine) preventing full chest turn.",
            "S-Posture (hyper-arched lower back) leading to early extension and lumbar strain."
        ],
        "drills": ["hip_hinge_rod_drill", "arm_hang_posture_drill", "wall_butt_posture_drill"]
    },
    {
        "id": "stance_alignment",
        "title": "Stance Width & Parallel Alignment",
        "category": "Setup Fundamentals",
        "estimated_minutes": 7,
        "summary": "Building a stable foundation and parallel railroad-track alignment to your target line.",
        "key_checkpoints": [
            "Driver stance: inside of heels equal to shoulder width. Mid-irons: shoulder-width heels. Wedges: slightly narrower.",
            "Flare lead foot 15°-20° toward target to facilitate hip clearance on downswing.",
            "Feet, knees, hips, and shoulders aligned parallel left of the target line (like railroad tracks)."
        ],
        "common_errors": [
            "Aiming feet directly at target while shoulders aim left, causing an out-to-in glancing strike.",
            "Narrow driver stance causing loss of balance and lateral sway."
        ],
        "drills": ["railroad_tracks_alignment_drill", "foot_flare_rotation_drill"]
    },
    {
        "id": "ball_position",
        "title": "Ball Positioning by Club",
        "category": "Ball Flight Laws",
        "estimated_minutes": 6,
        "summary": "Positioning the ball to match the natural bottom of the swing arc for each club.",
        "key_checkpoints": [
            "Driver: Just inside lead heel (allows club to strike on the upswing at +2° to +4°).",
            "3-Wood / Hybrids: 1-2 ball widths inside lead heel.",
            "Mid-Irons (6-8 Iron): 1-2 ball widths forward of center.",
            "Short Irons & Wedges: Dead center of stance for downward compression."
        ],
        "common_errors": [
            "Playing driver in the middle of stance, forcing a steep downward chunk or popup.",
            "Playing wedges too far forward, leading to thin skull shots and fat chunks."
        ],
        "drills": ["ball_position_alignment_stick_t"]
    },
    {
        "id": "weight_distribution",
        "title": "Dynamic Weight & Pressure Progression",
        "category": "Biomechanics",
        "estimated_minutes": 10,
        "summary": "Harnessing ground reaction forces from address to finish for maximum kinetic energy.",
        "key_checkpoints": [
            "Address: 50/50 balance (or 55/45 trail side for driver).",
            "Top of Backswing: 75%-80% pressure loaded into inside of trail heel/glute.",
            "Transition: Recentering pressure shift toward lead foot BEFORE hands drop.",
            "Impact: 80%-85% pressure firmly on lead heel with chest covering ball.",
            "Finish: 95% on lead heel, balanced on trail toe tip."
        ],
        "common_errors": [
            "Reverse pivot / hanging back on trail side through impact.",
            "Sliding pelvis laterally rather than transferring pressure through rotation."
        ],
        "drills": ["lead_side_flamingo_drill", "baseball_step_through_drill"]
    }
]

def get_academy_curriculum() -> List[Dict[str, Any]]:
    return ACADEMY_MODULES
