"""Professional Reference Swing Library

7 distinct Tour-level biomechanical reference archetypes with phase-by-phase angles,
tempo benchmarks, delivery plane corridors, and launch monitor metrics.
"""

from __future__ import annotations

from typing import Dict, List, Any

PRO_SWING_ARCHETYPES: List[Dict[str, Any]] = [
    {
        "id": "tour_driver_power_draw",
        "name": "Tour Driver: Power Draw Archetype",
        "category": "Driver / Distance",
        "tempo_ratio": "3.1:1",
        "attack_angle_deg": "+3.2°",
        "club_speed_mph": 115.0,
        "ball_speed_mph": 172.0,
        "smash_factor": 1.49,
        "description": "Optimized high launch, low spin trajectory with upward attack angle and dynamic +2.0° in-to-out path.",
        "key_characteristics": [
            "10° secondary spine tilt at address with ball teed forward off lead heel.",
            "46° pelvic turn and 102° shoulder coil at top of backswing.",
            "Shallow delivery slot with hands dropping 4 inches before chest rotation.",
            "82% of ground pressure transferred onto lead heel by ball strike."
        ],
        "phase_benchmarks": {
            "address": {"spine_inclination": 28.0, "shoulder_tilt": 9.5, "knee_flexion": 158.0},
            "top": {"spine_inclination": 29.0, "shoulder_rotation": 102.0, "lead_arm_flex": 172.0},
            "impact": {"spine_inclination": 27.5, "weight_shift_lead": 84.0, "hip_open": 38.0},
            "finish": {"spine_inclination": 12.0, "weight_shift_lead": 95.0, "balance_score": 98}
        }
    },
    {
        "id": "tour_iron_precision_fade",
        "name": "Tour Mid-Iron: Precision Compression",
        "category": "Iron / Control",
        "tempo_ratio": "3.0:1",
        "attack_angle_deg": "-3.8°",
        "club_speed_mph": 92.0,
        "ball_speed_mph": 124.0,
        "smash_factor": 1.35,
        "description": "Ball-first turf interaction with downward strike, forward shaft lean, and neutral 0.5° out-to-in fade path.",
        "key_characteristics": [
            "Level shoulders (3° tilt) at address with sternum centered over ball.",
            "Tight compact arm swing keeping hands in front of chest.",
            "Aggressive lead hip clearance opening pelvis 40° at impact.",
            "Crisp turf divot beginning 1 inch in front of original ball position."
        ],
        "phase_benchmarks": {
            "address": {"spine_inclination": 32.0, "shoulder_tilt": 3.5, "knee_flexion": 156.0},
            "top": {"spine_inclination": 32.0, "shoulder_rotation": 90.0, "lead_arm_flex": 168.0},
            "impact": {"spine_inclination": 31.0, "weight_shift_lead": 88.0, "hip_open": 42.0},
            "finish": {"spine_inclination": 14.0, "weight_shift_lead": 96.0, "balance_score": 99}
        }
    },
    {
        "id": "high_fade_specialist",
        "name": "High Fade Specialist: Soft Landing",
        "category": "Shot Shaping",
        "tempo_ratio": "2.9:1",
        "attack_angle_deg": "-2.1°",
        "club_speed_mph": 108.0,
        "ball_speed_mph": 156.0,
        "smash_factor": 1.44,
        "description": "Controlled trajectory with steep shoulder plane and held-off face angle for green-holding stopping power.",
        "key_characteristics": [
            "Stance aligned 4° left of target with clubface looking down target line.",
            "Steeper shoulder turn with lead arm tracking on shoulder plane.",
            "Hands held slightly open through impact with delayed wrist crossover."
        ],
        "phase_benchmarks": {
            "address": {"spine_inclination": 30.0, "shoulder_tilt": 4.0, "knee_flexion": 157.0},
            "top": {"spine_inclination": 30.5, "shoulder_rotation": 88.0, "lead_arm_flex": 170.0},
            "impact": {"spine_inclination": 29.0, "weight_shift_lead": 86.0, "hip_open": 45.0},
            "finish": {"spine_inclination": 15.0, "weight_shift_lead": 94.0, "balance_score": 96}
        }
    },
    {
        "id": "pure_draw_specialist",
        "name": "Pure Draw Specialist: In-To-Out Sweep",
        "category": "Shot Shaping",
        "tempo_ratio": "3.1:1",
        "attack_angle_deg": "+1.8°",
        "club_speed_mph": 112.0,
        "ball_speed_mph": 166.0,
        "smash_factor": 1.48,
        "description": "Delivers the clubhead from the inside corridor with active lead forearm release for distance and roll.",
        "key_characteristics": [
            "Closed foot alignment with deep trail hip rotation on backswing.",
            "Club drops into shallow delivery corridor 2 inches under shoulder plane.",
            "Smooth natural forearm roll through impact releasing toe past heel."
        ],
        "phase_benchmarks": {
            "address": {"spine_inclination": 29.0, "shoulder_tilt": 8.0, "knee_flexion": 155.0},
            "top": {"spine_inclination": 30.0, "shoulder_rotation": 96.0, "lead_arm_flex": 166.0},
            "impact": {"spine_inclination": 28.0, "weight_shift_lead": 80.0, "hip_open": 32.0},
            "finish": {"spine_inclination": 11.0, "weight_shift_lead": 92.0, "balance_score": 97}
        }
    },
    {
        "id": "compact_tempo_rhythm",
        "name": "Compact Tempo: 3/4 Backswing Master",
        "category": "Consistency / Rhythm",
        "tempo_ratio": "2.8:1",
        "attack_angle_deg": "-1.5°",
        "club_speed_mph": 104.0,
        "ball_speed_mph": 153.0,
        "smash_factor": 1.47,
        "description": "Shorter arm swing prioritizing center-face contact and repeatable rhythm over raw arm speed.",
        "key_characteristics": [
            "Lead arm reaches 10:30 on clockface at top without over-swinging.",
            "Quick 2.8:1 cadence with instant transition recentering.",
            "Exceptional Smash Factor (1.47+) due to consistent sweet-spot contact."
        ],
        "phase_benchmarks": {
            "address": {"spine_inclination": 31.0, "shoulder_tilt": 5.0, "knee_flexion": 159.0},
            "top": {"spine_inclination": 31.0, "shoulder_rotation": 85.0, "lead_arm_flex": 174.0},
            "impact": {"spine_inclination": 30.0, "weight_shift_lead": 85.0, "hip_open": 36.0},
            "finish": {"spine_inclination": 13.0, "weight_shift_lead": 95.0, "balance_score": 100}
        }
    },
    {
        "id": "modern_hip_cleared",
        "name": "Modern Hip Cleared: Ground Force Power",
        "category": "Biomechanics / Ground Force",
        "tempo_ratio": "3.0:1",
        "attack_angle_deg": "+0.5°",
        "club_speed_mph": 118.0,
        "ball_speed_mph": 175.0,
        "smash_factor": 1.48,
        "description": "High rotational torque using vertical ground reaction forces with wide pelvic clearance at strike.",
        "key_characteristics": [
            "Squatting transition loading lead quadriceps and glutes.",
            "Violent upward push from lead leg causing lead hip to clear 50° open at strike.",
            "Spine maintains side bend with hands snapping through impact."
        ],
        "phase_benchmarks": {
            "address": {"spine_inclination": 27.0, "shoulder_tilt": 7.0, "knee_flexion": 154.0},
            "top": {"spine_inclination": 28.0, "shoulder_rotation": 100.0, "lead_arm_flex": 170.0},
            "impact": {"spine_inclination": 26.0, "weight_shift_lead": 89.0, "hip_open": 48.0},
            "finish": {"spine_inclination": 10.0, "weight_shift_lead": 97.0, "balance_score": 95}
        }
    },
    {
        "id": "classic_balanced_rehinge",
        "name": "Classic Balanced Re-Hinge: Flow & Longevity",
        "category": "Classic Form",
        "tempo_ratio": "3.2:1",
        "attack_angle_deg": "-0.5°",
        "club_speed_mph": 102.0,
        "ball_speed_mph": 149.0,
        "smash_factor": 1.46,
        "description": "Smooth, joint-friendly mechanics emphasizing full shoulder turn, natural forearm re-hinging, and upright finish.",
        "key_characteristics": [
            "Full fluid shoulder turn with light grip pressure.",
            "Weight shifts smoothly without violent torque on lumbar spine.",
            "Effortless finish held in perfect balance for 3+ seconds."
        ],
        "phase_benchmarks": {
            "address": {"spine_inclination": 30.0, "shoulder_tilt": 6.0, "knee_flexion": 160.0},
            "top": {"spine_inclination": 31.0, "shoulder_rotation": 95.0, "lead_arm_flex": 165.0},
            "impact": {"spine_inclination": 29.5, "weight_shift_lead": 82.0, "hip_open": 34.0},
            "finish": {"spine_inclination": 16.0, "weight_shift_lead": 93.0, "balance_score": 100}
        }
    }
]

def get_pro_library() -> List[Dict[str, Any]]:
    return PRO_SWING_ARCHETYPES
