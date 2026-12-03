"""
Camera positioning, calibration guidance, and boundary detection.
Validates whether the golfer is properly framed and calculates visibility warnings.
"""
from typing import Dict, List, Any
from backend.app.config import CameraOrientation, LANDMARKS

def check_golfer_in_frame(landmarks: List[Dict[str, float]], margin_threshold: float = 0.02) -> Dict[str, Any]:
    """
    Evaluates whether key anatomical points of the golfer are inside the camera frame [0.0, 1.0].
    Returns boundary warnings and overall framing confidence.
    """
    warnings = []
    is_clipped = False

    if not landmarks or len(landmarks) < 33:
        return {
            "in_frame": False,
            "visibility_score": 0.0,
            "warnings": ["No pose detected or incomplete landmark set."]
        }

    # Key checkpoints: Head, Wrists, Feet
    head_indices = [LANDMARKS["NOSE"], LANDMARKS["LEFT_EAR"], LANDMARKS["RIGHT_EAR"]]
    foot_indices = [
        LANDMARKS["LEFT_ANKLE"], LANDMARKS["RIGHT_ANKLE"],
        LANDMARKS["LEFT_HEEL"], LANDMARKS["RIGHT_HEEL"],
        LANDMARKS["LEFT_FOOT_INDEX"], LANDMARKS["RIGHT_FOOT_INDEX"]
    ]
    wrist_indices = [LANDMARKS["LEFT_WRIST"], LANDMARKS["RIGHT_WRIST"]]

    # Check top boundary (Head)
    head_y = min(landmarks[i]["y"] for i in head_indices if "y" in landmarks[i])
    if head_y < margin_threshold:
        warnings.append("Head is close to or cut off by the top edge of the frame.")
        is_clipped = True

    # Check bottom boundary (Feet)
    foot_y = max(landmarks[i]["y"] for i in foot_indices if "y" in landmarks[i])
    if foot_y > (1.0 - margin_threshold):
        warnings.append("Feet are close to or cut off by the bottom edge of the frame.")
        is_clipped = True

    # Check side boundaries for all key landmarks
    for i in [LANDMARKS["LEFT_WRIST"], LANDMARKS["RIGHT_WRIST"], LANDMARKS["LEFT_SHOULDER"], LANDMARKS["RIGHT_SHOULDER"]]:
        x_val = landmarks[i]["x"]
        if x_val < margin_threshold or x_val > (1.0 - margin_threshold):
            warnings.append(f"Arms/shoulders near or cut off by horizontal boundary ({x_val:.2f}).")
            is_clipped = True
            break

    # Average visibility of key landmarks
    core_keys = [
        LANDMARKS["NOSE"], LANDMARKS["LEFT_SHOULDER"], LANDMARKS["RIGHT_SHOULDER"],
        LANDMARKS["LEFT_HIP"], LANDMARKS["RIGHT_HIP"],
        LANDMARKS["LEFT_KNEE"], LANDMARKS["RIGHT_KNEE"],
        LANDMARKS["LEFT_ANKLE"], LANDMARKS["RIGHT_ANKLE"]
    ]
    vis_scores = [landmarks[i].get("visibility", 1.0) for i in core_keys]
    avg_visibility = float(sum(vis_scores) / len(vis_scores)) if vis_scores else 0.0

    return {
        "in_frame": not is_clipped and avg_visibility > 0.65,
        "visibility_score": round(avg_visibility, 3),
        "is_clipped": is_clipped,
        "warnings": list(set(warnings))
    }

def get_camera_guidance(orientation: CameraOrientation) -> Dict[str, Any]:
    """
    Returns orientation-specific positioning instructions and measurement limitation disclosures.
    """
    if orientation == CameraOrientation.FACE_ON:
        return {
            "title": "Face-On (Frontal) Setup",
            "positioning": (
                "Place the camera at chest/hand height, directly facing the golfer perpendicular to the target line. "
                "Ensure full body from club above head to feet is visible throughout the entire swing."
            ),
            "strengths": [
                "Shoulder tilt / spine lateral angle",
                "Lateral head movement and pelvis sway",
                "Weight shift proxy tracking",
                "Lead/trail arm extension"
            ],
            "limitations": [
                "2D projection cannot accurately measure pelvis or shoulder thoracic rotation depth.",
                "Spine forward bend (hip hinge) is foreshortened from front view."
            ]
        }
    else:
        return {
            "title": "Down-the-Line (DTL) Setup",
            "positioning": (
                "Place the camera looking down the target line, aligned along the hand line or ball-to-target line at waist/chest height. "
                "Allow ample margin for the clubhead at the top of the backswing."
            ),
            "strengths": [
                "Spine inclination / forward bend",
                "Hip hinge posture angle",
                "Knee flexion angle",
                "Shaft/arm plane trajectory proxy"
            ],
            "limitations": [
                "Lateral sway and shoulder tilt cannot be measured directly due to parallax.",
                "Rotations are projected onto the sagittal plane."
            ]
        }
