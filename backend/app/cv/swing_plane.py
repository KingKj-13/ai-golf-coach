"""
2D Functional Swing Plane Estimator.
Calculates the swing plane corridor (Shaft Plane to Shoulder Plane)
and evaluates downswing path alignment (On Plane, Over-the-Top, or Shallow).
"""
import math
from typing import Dict, List, Optional, Tuple, Any

from backend.app.config import LANDMARKS

class SwingPlaneEstimator:
    def __init__(self):
        pass

    def calculate_address_planes(
        self,
        address_landmarks: List[Dict[str, float]],
        ball_pos: Optional[Tuple[float, float]] = None
    ) -> Dict[str, Any]:
        """
        Calculates the 2D Functional Swing Plane lines at Address.
        """
        if not address_landmarks or len(address_landmarks) < 33:
            return {"valid": False}

        lw = address_landmarks[LANDMARKS["LEFT_WRIST"]]
        rw = address_landmarks[LANDMARKS["RIGHT_WRIST"]]
        ls = address_landmarks[LANDMARKS["LEFT_SHOULDER"]]
        rs = address_landmarks[LANDMARKS["RIGHT_SHOULDER"]]

        mid_hands = [(lw["x"] + rw["x"]) / 2.0, (lw["y"] + rw["y"]) / 2.0]
        mid_shoulder = [(ls["x"] + rs["x"]) / 2.0, (ls["y"] + rs["y"]) / 2.0]

        # If ball pos not explicitly detected, approximate based on address hands
        b_pos = ball_pos or (mid_hands[0] + 0.05, mid_hands[1] + 0.25)

        # 1. Shaft Plane Line: from ball through hands
        shaft_dx = mid_hands[0] - b_pos[0]
        shaft_dy = -(mid_hands[1] - b_pos[1]) # Screen y inverted
        shaft_plane_angle = math.degrees(math.atan2(shaft_dy, shaft_dx))

        # 2. Shoulder Plane Line: from ball through mid-shoulder
        shoulder_dx = mid_shoulder[0] - b_pos[0]
        shoulder_dy = -(mid_shoulder[1] - b_pos[1])
        shoulder_plane_angle = math.degrees(math.atan2(shoulder_dy, shoulder_dx))

        return {
            "valid": True,
            "ball_pos": [round(b_pos[0], 4), round(b_pos[1], 4)],
            "mid_hands": [round(mid_hands[0], 4), round(mid_hands[1], 4)],
            "mid_shoulder": [round(mid_shoulder[0], 4), round(mid_shoulder[1], 4)],
            "shaft_plane_angle": round(shaft_plane_angle, 1),
            "shoulder_plane_angle": round(shoulder_plane_angle, 1),
            "corridor_width_deg": round(abs(shoulder_plane_angle - shaft_plane_angle), 1)
        }

    def evaluate_delivery_plane(
        self,
        plane_data: Dict[str, Any],
        delivery_landmarks: List[Dict[str, float]],
        clubhead_pos: Optional[List[float]] = None
    ) -> Dict[str, Any]:
        """
        Evaluates whether the downswing delivery path is On Plane, Over-the-Top, or Shallow.
        """
        if not plane_data.get("valid") or not delivery_landmarks:
            return {"valid": False, "classification": "unknown"}

        ball_pos = plane_data["ball_pos"]
        lw = delivery_landmarks[LANDMARKS["LEFT_WRIST"]]
        rw = delivery_landmarks[LANDMARKS["RIGHT_WRIST"]]
        hand_pos = [(lw["x"] + rw["x"]) / 2.0, (lw["y"] + rw["y"]) / 2.0]

        target_pos = clubhead_pos or hand_pos
        dx = target_pos[0] - ball_pos[0]
        dy = -(target_pos[1] - ball_pos[1])
        current_angle = math.degrees(math.atan2(dy, dx))

        shaft_angle = plane_data["shaft_plane_angle"]
        shoulder_angle = plane_data["shoulder_plane_angle"]
        min_angle = min(shaft_angle, shoulder_angle) - 3.0
        max_angle = max(shaft_angle, shoulder_angle) + 3.0

        if current_angle > max_angle:
            classification = "Above Plane (Over-The-Top)"
            deviation_deg = round(current_angle - max_angle, 1)
        elif current_angle < min_angle:
            classification = "Under Plane (Shallow)"
            deviation_deg = round(min_angle - current_angle, 1)
        else:
            classification = "On Plane"
            deviation_deg = 0.0

        return {
            "valid": True,
            "classification": classification,
            "current_angle": round(current_angle, 1),
            "deviation_deg": deviation_deg,
            "notes": (
                "Delivery path is aligned within functional plane corridor."
                if classification == "On Plane"
                else f"Clubhead delivery deviates by {deviation_deg}° from address plane corridor."
            )
        }
