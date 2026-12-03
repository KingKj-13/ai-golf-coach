"""
Biomechanical calculations for golf swing analysis.
Computes frame-level metrics and swing-level kinematic movements.
"""
from typing import Dict, List, Optional, Any, Tuple
import numpy as np

from backend.app.config import LANDMARKS, CameraOrientation
from backend.app.biomechanics.angles import (
    calculate_angle_3p,
    calculate_tilt_angle,
    calculate_inclination_from_vertical,
    calculate_rotation_proxy
)

def extract_key_points(landmarks: List[Dict[str, float]]) -> Dict[str, Tuple[float, float, float]]:
    """
    Extracts 3D coordinates (x, y, z) for essential anatomical landmarks.
    """
    pts = {}
    for name, idx in LANDMARKS.items():
        if idx < len(landmarks):
            lm = landmarks[idx]
            pts[name] = (float(lm["x"]), float(lm["y"]), float(lm.get("z", 0.0)))
        else:
            pts[name] = (0.0, 0.0, 0.0)
    return pts

def compute_frame_biomechanics(
    landmarks: List[Dict[str, float]],
    orientation: CameraOrientation = CameraOrientation.FACE_ON,
    reference_frame_lms: Optional[List[Dict[str, float]]] = None
) -> Dict[str, Any]:
    """
    Computes all body angles and movements for a single frame.
    Explicitly flags camera orientation dependencies.
    """
    if not landmarks or len(landmarks) < 33:
        return {
            "valid": False,
            "error": "Insufficient landmarks"
        }

    pts = extract_key_points(landmarks)
    
    # Mid-points
    mid_shoulder = (
        (pts["LEFT_SHOULDER"][0] + pts["RIGHT_SHOULDER"][0]) / 2.0,
        (pts["LEFT_SHOULDER"][1] + pts["RIGHT_SHOULDER"][1]) / 2.0,
        (pts["LEFT_SHOULDER"][2] + pts["RIGHT_SHOULDER"][2]) / 2.0
    )
    mid_hip = (
        (pts["LEFT_HIP"][0] + pts["RIGHT_HIP"][0]) / 2.0,
        (pts["LEFT_HIP"][1] + pts["RIGHT_HIP"][1]) / 2.0,
        (pts["LEFT_HIP"][2] + pts["RIGHT_HIP"][2]) / 2.0
    )
    mid_head = pts["NOSE"]

    # 1. Arm Angles (Elbow Flexion)
    left_elbow_flexion = calculate_angle_3p(
        (pts["LEFT_SHOULDER"][0], pts["LEFT_SHOULDER"][1]),
        (pts["LEFT_ELBOW"][0], pts["LEFT_ELBOW"][1]),
        (pts["LEFT_WRIST"][0], pts["LEFT_WRIST"][1])
    )
    right_elbow_flexion = calculate_angle_3p(
        (pts["RIGHT_SHOULDER"][0], pts["RIGHT_SHOULDER"][1]),
        (pts["RIGHT_ELBOW"][0], pts["RIGHT_ELBOW"][1]),
        (pts["RIGHT_WRIST"][0], pts["RIGHT_WRIST"][1])
    )

    # 2. Knee Flexion
    left_knee_flexion = calculate_angle_3p(
        (pts["LEFT_HIP"][0], pts["LEFT_HIP"][1]),
        (pts["LEFT_KNEE"][0], pts["LEFT_KNEE"][1]),
        (pts["LEFT_ANKLE"][0], pts["LEFT_ANKLE"][1])
    )
    right_knee_flexion = calculate_angle_3p(
        (pts["RIGHT_HIP"][0], pts["RIGHT_HIP"][1]),
        (pts["RIGHT_KNEE"][0], pts["RIGHT_KNEE"][1]),
        (pts["RIGHT_ANKLE"][0], pts["RIGHT_ANKLE"][1])
    )

    # 3. Spine Inclination / Forward Bend
    spine_angle = calculate_inclination_from_vertical(
        (mid_shoulder[0], mid_shoulder[1]),
        (mid_hip[0], mid_hip[1])
    )

    # 4. Shoulder & Hip Tilt
    shoulder_tilt = calculate_tilt_angle(
        (pts["LEFT_SHOULDER"][0], pts["LEFT_SHOULDER"][1]),
        (pts["RIGHT_SHOULDER"][0], pts["RIGHT_SHOULDER"][1])
    )
    hip_tilt = calculate_tilt_angle(
        (pts["LEFT_HIP"][0], pts["LEFT_HIP"][1]),
        (pts["RIGHT_HIP"][0], pts["RIGHT_HIP"][1])
    )

    # 5. Rotation Proxies (Transverse plane)
    shoulder_rot_proxy = calculate_rotation_proxy(pts["LEFT_SHOULDER"], pts["RIGHT_SHOULDER"])
    hip_rot_proxy = calculate_rotation_proxy(pts["LEFT_HIP"], pts["RIGHT_HIP"])

    # 6. Relative movements from reference (e.g. Address)
    head_movement = {"dx": 0.0, "dy": 0.0, "total_disp": 0.0}
    hip_movement = {"dx": 0.0, "dy": 0.0, "total_disp": 0.0}
    sway = 0.0

    if reference_frame_lms and len(reference_frame_lms) >= 33:
        ref_pts = extract_key_points(reference_frame_lms)
        ref_mid_hip = (
            (ref_pts["LEFT_HIP"][0] + ref_pts["RIGHT_HIP"][0]) / 2.0,
            (ref_pts["LEFT_HIP"][1] + ref_pts["RIGHT_HIP"][1]) / 2.0
        )
        ref_head = ref_pts["NOSE"]

        # Normalized displacements
        head_dx = mid_head[0] - ref_head[0]
        head_dy = mid_head[1] - ref_head[1]
        head_movement = {
            "dx": round(head_dx, 4),
            "dy": round(head_dy, 4),
            "total_disp": round(float(np.sqrt(head_dx**2 + head_dy**2)), 4)
        }

        hip_dx = mid_hip[0] - ref_mid_hip[0]
        hip_dy = mid_hip[1] - ref_mid_hip[1]
        hip_movement = {
            "dx": round(hip_dx, 4),
            "dy": round(hip_dy, 4),
            "total_disp": round(float(np.sqrt(hip_dx**2 + hip_dy**2)), 4)
        }
        sway = round(hip_dx, 4) # lateral pelvic sway

    # 7. Weight Shift Proxy (Relative position of mid-hip between ankles)
    l_ankle_x = pts["LEFT_ANKLE"][0]
    r_ankle_x = pts["RIGHT_ANKLE"][0]
    stance_width = abs(l_ankle_x - r_ankle_x)
    
    # Determine trail and lead foot for right-handed golfer (default)
    # Right ankle is trail foot, left ankle is lead foot
    if stance_width > 0.05:
        # 0.0 = centered over right/trail ankle, 1.0 = centered over left/lead ankle
        weight_shift_lead_pct = ((mid_hip[0] - min(l_ankle_x, r_ankle_x)) / stance_width) * 100.0
        weight_shift_lead_pct = float(np.clip(weight_shift_lead_pct, 0.0, 100.0))
    else:
        weight_shift_lead_pct = 50.0

    # Build metric response with camera-dependency tags
    return {
        "valid": True,
        "orientation": orientation.value if hasattr(orientation, 'value') else orientation,
        "angles": {
            "left_elbow_flexion": round(left_elbow_flexion, 1),
            "right_elbow_flexion": round(right_elbow_flexion, 1),
            "left_knee_flexion": round(left_knee_flexion, 1),
            "right_knee_flexion": round(right_knee_flexion, 1),
            "spine_inclination": round(abs(spine_angle), 1),
            "shoulder_tilt": round(shoulder_tilt, 1),
            "hip_tilt": round(hip_tilt, 1),
            "shoulder_rotation_proxy": round(shoulder_rot_proxy, 1),
            "hip_rotation_proxy": round(hip_rot_proxy, 1),
        },
        "movements": {
            "head_movement": head_movement,
            "hip_movement": hip_movement,
            "lateral_sway": sway,
            "weight_shift_lead_pct": round(weight_shift_lead_pct, 1)
        },
        "midpoints": {
            "mid_shoulder": [round(c, 4) for c in mid_shoulder],
            "mid_hip": [round(c, 4) for c in mid_hip],
            "mid_head": [round(c, 4) for c in mid_head]
        },
        "disclaimers": {
            "is_3d_measurement": False,
            "notes": (
                "Measurements are 2D camera-frame projections. "
                "Angles vary with camera angle, height, and distance. "
                "Rotation values are single-camera proxies, not 3D motion-capture measurements."
            )
        }
    }
