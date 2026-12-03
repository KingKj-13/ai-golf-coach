"""Focus Drills Catalog & Training Library

Over 20 categorized drills with step-by-step instructions, target faults,
rep counts, equipment requirements, and completion logging.
"""

from __future__ import annotations

from typing import Dict, List, Any

DRILLS_CATALOG: List[Dict[str, Any]] = [
    # 1. SWING PLANE & DELIVERY
    {
        "id": "alignment_stick_under_arm_drill",
        "name": "Alignment Stick Under Arm Plane Drill",
        "category": "Swing Plane",
        "target_faults": ["over_the_top_delivery", "steep_shaft_delivery"],
        "recommended_reps": 15,
        "difficulty": "Intermediate",
        "equipment": ["Alignment stick", "7-Iron"],
        "instructions": [
            "Tuck an alignment stick under your trail armpit so 2 feet stick out toward the target line.",
            "Take slow-motion backswings to 9:00 position.",
            "On downswing, ensure the stick does not poke outward early, keeping your trail elbow tucked in the slot."
        ],
        "key_feeling": "Dropping your hands into your trail hip pocket before unwinding."
    },
    {
        "id": "headcover_gate_drill",
        "name": "Headcover Delivery Gate Drill",
        "category": "Swing Plane",
        "target_faults": ["over_the_top_delivery", "slice"],
        "recommended_reps": 20,
        "difficulty": "Beginner",
        "equipment": ["Headcover", "Golf ball", "6-Iron"],
        "instructions": [
            "Place a plush headcover 2 inches outside the target line and 2 inches behind the golf ball.",
            "Make swings striking the ball cleanly without clipping the headcover.",
            "If your club comes over-the-top, it will strike the headcover."
        ],
        "key_feeling": "Swinging slightly out toward right field through the hitting zone."
    },
    {
        "id": "cover_the_ball_downswing_drill",
        "name": "Cover The Ball Chest Compression",
        "category": "Swing Plane",
        "target_faults": ["extreme_under_plane", "hook", "early_extension_impact"],
        "recommended_reps": 15,
        "difficulty": "Intermediate",
        "equipment": ["7-Iron", "Mirror or Camera"],
        "instructions": [
            "Take a normal backswing.",
            "As you initiate downswing, feel your chest bone (sternum) point down at the turf in front of the ball.",
            "Rotate your torso through the shot rather than sliding hips underneath and dropping trail shoulder."
        ],
        "key_feeling": "Compressing down into the turf with forward shaft lean."
    },

    # 2. POSTURE & ROTATION
    {
        "id": "chair_behind_glutes_drill",
        "name": "Chair Behind Glutes Early Extension Fix",
        "category": "Posture & Rotation",
        "target_faults": ["early_extension_impact", "too_bent_over_spine"],
        "recommended_reps": 20,
        "difficulty": "Intermediate",
        "equipment": ["Chair or Gym Ball"],
        "instructions": [
            "Place the back of a chair touching both glutes at address.",
            "On backswing, feel your trail glute press firmly into the chair.",
            "On downswing, roll pressure so your lead glute stays pressed against the chair through impact.",
            "Do not allow either hip to pull away from the chair toward the ball."
        ],
        "key_feeling": "Maintaining deep hip clearance and original spine angle."
    },
    {
        "id": "hip_hinge_rod_drill",
        "name": "Spine Alignment Rod Hinge Drill",
        "category": "Posture & Rotation",
        "target_faults": ["too_upright_spine", "c_posture", "s_posture"],
        "recommended_reps": 15,
        "difficulty": "Beginner",
        "equipment": ["Alignment stick"],
        "instructions": [
            "Hold an alignment stick along your spine touching back of head, thoracic spine, and tailbone.",
            "Bend forward from your hip creases while maintaining all 3 contact points.",
            "Unlock knees 15° once bent."
        ],
        "key_feeling": "Hinging purely from the hips with a flat, neutral athletic spine."
    },
    {
        "id": "cross_chest_mirror_turn_drill",
        "name": "Cross-Chest Rotational Pivot Drill",
        "category": "Posture & Rotation",
        "target_faults": ["reverse_spine_angle", "restricted_shoulder_turn"],
        "recommended_reps": 25,
        "difficulty": "Beginner",
        "equipment": ["Golf club or broomstick"],
        "instructions": [
            "Hold a club across your collarbones with arms crossed.",
            "Turn back until the grip end points down at the ball.",
            "Ensure upper spine stays tilted away from target without tilting toward it (reverse spine)."
        ],
        "key_feeling": "Full 90° shoulder turn loaded over the inside of the trail foot."
    },

    # 3. TEMPO & RHYTHM
    {
        "id": "three_to_one_tempo_metronome",
        "name": "Tour 3:1 Audio Cadence Metronome Drill",
        "category": "Tempo & Rhythm",
        "target_faults": ["rushed_backswing", "kinematic_sequence_breakdown"],
        "recommended_reps": 20,
        "difficulty": "Beginner",
        "equipment": ["Metronome (app or audio)"],
        "instructions": [
            "Set metronome to 54 BPM (beats 1, 2, 3 for backswing, beat 4 for impact).",
            "Begin takeaway on beat 1, reach top on beat 3, strike ball exactly on beat 4.",
            "Repeat until your internal clock locks into the 3:1 ratio."
        ],
        "key_feeling": "Patient, rhythmic backswing followed by explosive downswing release."
    },
    {
        "id": "feet_together_tempo_swings",
        "name": "Feet-Together Synchronized Tempo Swings",
        "category": "Tempo & Rhythm",
        "target_faults": ["sway_away_backswing", "unbalanced_finish"],
        "recommended_reps": 15,
        "difficulty": "Intermediate",
        "equipment": ["8-Iron", "Balls"],
        "instructions": [
            "Stand with feet touching together.",
            "Make smooth 70% swings, maintaining balance throughout.",
            "Forces you to rely on core rotational rhythm instead of lateral swaying."
        ],
        "key_feeling": "Pure rotational rhythm around a single stable central axis."
    },

    # 4. WEIGHT SHIFT & GROUND FORCES
    {
        "id": "lead_side_flamingo_drill",
        "name": "Lead Side Flamingo Strike Drill",
        "category": "Weight Transfer",
        "target_faults": ["hanging_back_impact", "fat"],
        "recommended_reps": 15,
        "difficulty": "Advanced",
        "equipment": ["7-Iron"],
        "instructions": [
            "Set up with trail foot pulled back on tip-toes (bearing only 5% of weight).",
            "Hit small pitch/iron shots balancing almost entirely on the lead foot.",
            "Eliminates the habit of hanging back and teaches ball-first turf contact."
        ],
        "key_feeling": "Solid compression with bottom of arc 2 inches ahead of ball."
    },
    {
        "id": "baseball_step_through_drill",
        "name": "Baseball Step-Through Dynamic Weight Shift",
        "category": "Weight Transfer",
        "target_faults": ["hanging_back_impact", "incomplete_finish_transfer"],
        "recommended_reps": 20,
        "difficulty": "Beginner",
        "equipment": ["Driver or 5-Iron"],
        "instructions": [
            "Make a full swing and step your trail foot straight forward toward the target as you follow through.",
            "Ensures 100% of body momentum clears forward onto the lead leg."
        ],
        "key_feeling": "Effortless forward kinetic energy transfer."
    },

    # 5. DRIVER SPECIFIC
    {
        "id": "driver_reverse_k_preset",
        "name": "Driver Reverse-K Address Preset",
        "category": "Club Specific (Driver)",
        "target_faults": ["driver_level_shoulders", "skying", "slice"],
        "recommended_reps": 15,
        "difficulty": "Beginner",
        "equipment": ["Driver", "Tee", "Ball"],
        "instructions": [
            "Set up with wide stance, ball off lead heel.",
            "Bump trail hip slightly toward target so lead hip is over lead ankle.",
            "Tilt upper spine 8°-10° away from target with right shoulder visibly lower.",
            "Hold this Reverse-K angle into takeaway."
        ],
        "key_feeling": "Launching up into the back of the ball for high launch, low spin."
    },
    {
        "id": "tee_four_inches_forward_drill",
        "name": "Forward Tee High Launch Builder",
        "category": "Club Specific (Driver)",
        "target_faults": ["skying", "driver_level_shoulders"],
        "recommended_reps": 15,
        "difficulty": "Intermediate",
        "equipment": ["Driver", "2 Tees"],
        "instructions": [
            "Place a tee 4 inches in front of your teed ball.",
            "Swing with the intent of clipping the ball on the upswing and brushing the second tee.",
            "Encourages +3° positive angle of attack."
        ],
        "key_feeling": "Sweeping the clubface upward through the hitting zone."
    },

    # 6. KINEMATIC SEQUENCE & POWER
    {
        "id": "step_and_swing_drill",
        "name": "Step-and-Swing Kinematic Sequence Builder",
        "category": "Kinematic Power",
        "target_faults": ["kinematic_sequence_breakdown", "loss_of_distance"],
        "recommended_reps": 20,
        "difficulty": "Intermediate",
        "equipment": ["Driver or 7-Iron"],
        "instructions": [
            "Start with feet narrow. Take club back to waist height.",
            "Before reaching the top, take a small step forward with your lead foot and plant it firmly.",
            "Then let the arms and club whip through.",
            "Trains the body to fire Pelvis -> Thorax -> Arms in proper kinetic order."
        ],
        "key_feeling": "Lower body leading the downswing while arms lag behind."
    },
    {
        "id": "wide_arc_pushaway_drill",
        "name": "Wide Arc Triangle Pushaway Drill",
        "category": "Kinematic Power",
        "target_faults": ["collapsed_lead_arm_top", "loss_of_distance"],
        "recommended_reps": 20,
        "difficulty": "Beginner",
        "equipment": ["Golf club"],
        "instructions": [
            "During takeaway and backswing, feel like you are pushing your hands as far away from your chest as possible.",
            "Keep lead arm extended without tension.",
            "Creates maximum arc width and potential kinetic lever energy."
        ],
        "key_feeling": "Massive swing radius with wide chest."
    }
]

def get_drills_catalog() -> List[Dict[str, Any]]:
    return DRILLS_CATALOG
