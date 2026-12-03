"""
Computer Vision Golf Club Shaft and Clubhead Tracker.
Detects club shaft angle and estimates clubhead trajectory using
wrist anchors, line detection, and kinematic forearm extrapolation.
"""
import math
from typing import Dict, List, Optional, Tuple, Any
import cv2
import numpy as np

from backend.app.config import LANDMARKS

class ClubTracker:
    def __init__(self):
        pass

    def track_club_in_frame(
        self,
        frame_bgr: np.ndarray,
        landmarks: List[Dict[str, float]],
        prev_clubhead: Optional[Tuple[float, float]] = None,
        fps: float = 30.0
    ) -> Dict[str, Any]:
        """
        Tracks club shaft line and clubhead position.
        Returns:
          - has_club: bool
          - grip_pos: [x, y]
          - clubhead_pos: [x, y]
          - shaft_angle_deg: float
          - clubhead_speed_proxy: float
          - method: str ('hough_line_detection' | 'forearm_kinematic_extrapolation')
        """
        h, w = frame_bgr.shape[:2]
        if not landmarks or len(landmarks) < 33:
            return {
                "has_club": False,
                "grip_pos": None,
                "clubhead_pos": None,
                "shaft_angle_deg": None,
                "clubhead_speed_proxy": 0.0,
                "method": "none"
            }

        lw = landmarks[LANDMARKS["LEFT_WRIST"]]
        rw = landmarks[LANDMARKS["RIGHT_WRIST"]]
        le = landmarks[LANDMARKS["LEFT_ELBOW"]]

        # Grip center (midpoint of wrists) in pixel coordinates
        grip_x_px = int(((lw["x"] + rw["x"]) / 2.0) * w)
        grip_y_px = int(((lw["y"] + rw["y"]) / 2.0) * h)

        # Lead elbow in pixel coords
        le_x_px = int(le["x"] * w)
        le_y_px = int(le["y"] * h)

        # Default kinematic forearm extension vector: (grip - elbow)
        forearm_dx = grip_x_px - le_x_px
        forearm_dy = grip_y_px - le_y_px
        forearm_len = math.sqrt(forearm_dx**2 + forearm_dy**2) + 1e-5

        # Typical driver/iron shaft is ~2.0x to 2.5x lead forearm length
        estimated_shaft_len_px = forearm_len * 2.2
        extrapolated_head_x = grip_x_px + (forearm_dx / forearm_len) * estimated_shaft_len_px
        extrapolated_head_y = grip_y_px + (forearm_dy / forearm_len) * estimated_shaft_len_px

        # Computer Vision Line Detection in ROI around the grip
        detected_head_px = None
        method = "forearm_kinematic_extrapolation"

        roi_radius = int(estimated_shaft_len_px * 1.3)
        x1 = max(0, grip_x_px - roi_radius)
        y1 = max(0, grip_y_px - roi_radius)
        x2 = min(w, grip_x_px + roi_radius)
        y2 = min(h, grip_y_px + roi_radius)

        if (x2 - x1) > 40 and (y2 - y1) > 40:
            roi = frame_bgr[y1:y2, x1:x2]
            gray = cv2.cvtColor(roi, cv2.COLOR_BGR2GRAY)
            # Edge filter
            edges = cv2.Canny(gray, 40, 120, apertureSize=3)
            lines = cv2.HoughLinesP(edges, 1, np.pi / 180, threshold=35, minLineLength=int(forearm_len * 0.8), maxLineGap=20)

            if lines is not None and len(lines) > 0:
                # Find line with endpoint closest to grip
                best_dist = float('inf')
                best_line = None
                for line in lines:
                    lx1, ly1, lx2, ly2 = line[0]
                    # convert back to global coords
                    gx1, gy1 = lx1 + x1, ly1 + y1
                    gx2, gy2 = lx2 + x2, ly2 + y1
                    d1 = math.hypot(gx1 - grip_x_px, gy1 - grip_y_px)
                    d2 = math.hypot(gx2 - grip_x_px, gy2 - grip_y_px)
                    min_d = min(d1, d2)
                    if min_d < best_dist and min_d < (forearm_len * 0.9):
                        best_dist = min_d
                        best_line = (gx1, gy1, gx2, gy2) if d1 < d2 else (gx2, gy2, gx1, gy1)

                if best_line:
                    # best_line is (start_near_grip, end_toward_head)
                    sgx, sgy, egx, egy = best_line
                    # project further along the line direction
                    line_dx = egx - sgx
                    line_dy = egy - sgy
                    line_len = math.hypot(line_dx, line_dy) + 1e-5
                    detected_head_px = (
                        grip_x_px + (line_dx / line_len) * estimated_shaft_len_px,
                        grip_y_px + (line_dy / line_len) * estimated_shaft_len_px
                    )
                    method = "hough_line_vision"

        final_head_x_px = detected_head_px[0] if detected_head_px else extrapolated_head_x
        final_head_y_px = detected_head_px[1] if detected_head_px else extrapolated_head_y

        # Clamp to image boundaries
        final_head_x_px = max(0, min(w, final_head_x_px))
        final_head_y_px = max(0, min(h, final_head_y_px))

        norm_grip = [round(grip_x_px / w, 4), round(grip_y_px / h, 4)]
        norm_head = [round(final_head_x_px / w, 4), round(final_head_y_px / h, 4)]

        # Calculate shaft angle relative to horizontal
        dx = norm_head[0] - norm_grip[0]
        dy = -(norm_head[1] - norm_grip[1]) # Screen y inverted
        shaft_angle = math.degrees(math.atan2(dy, dx))

        # Clubhead speed proxy (frame-to-frame distance * fps)
        speed_proxy = 0.0
        if prev_clubhead:
            p_dx = norm_head[0] - prev_clubhead[0]
            p_dy = norm_head[1] - prev_clubhead[1]
            speed_proxy = math.sqrt(p_dx**2 + p_dy**2) * fps

        return {
            "has_club": True,
            "grip_pos": norm_grip,
            "clubhead_pos": norm_head,
            "shaft_angle_deg": round(shaft_angle, 1),
            "clubhead_speed_proxy": round(speed_proxy, 3),
            "method": method
        }
