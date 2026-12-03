"""
Computer Vision Golf Ball Detection and Physical Impact Detector.
Pinpoints the exact physical ball strike frame by monitoring golf ball
displacement and disappearance from the address hitting zone.
"""
from typing import Dict, List, Optional, Tuple, Any
import cv2
import numpy as np

from backend.app.config import LANDMARKS

class BallTracker:
    def __init__(self):
        self.ball_address_pos: Optional[Tuple[int, int]] = None

    def detect_ball_at_address(
        self,
        frame_bgr: np.ndarray,
        address_landmarks: List[Dict[str, float]]
    ) -> Optional[Tuple[float, float]]:
        """
        Detects golf ball in the hitting area near the feet at Address.
        Returns normalized coordinates [x, y] or None.
        """
        h, w = frame_bgr.shape[:2]
        if not address_landmarks or len(address_landmarks) < 33:
            return None

        # Hitting zone is situated around and between the feet and forward
        la = address_landmarks[LANDMARKS["LEFT_ANKLE"]]
        ra = address_landmarks[LANDMARKS["RIGHT_ANKLE"]]

        # Bounding box for hitting zone
        min_foot_x = int(min(la["x"], ra["x"]) * w) - int(w * 0.10)
        max_foot_x = int(max(la["x"], ra["x"]) * w) + int(w * 0.15)
        foot_y = int(max(la["y"], ra["y"]) * h)

        y1 = max(0, foot_y - int(h * 0.15))
        y2 = min(h, foot_y + int(h * 0.10))
        x1 = max(0, min_foot_x)
        x2 = min(w, max_foot_x)

        if x2 <= x1 or y2 <= y1:
            return None

        roi = frame_bgr[y1:y2, x1:x2]
        gray = cv2.cvtColor(roi, cv2.COLOR_BGR2GRAY)
        blurred = cv2.GaussianBlur(gray, (5, 5), 0)

        # Detect circular blobs (Golf balls)
        circles = cv2.HoughCircles(
            blurred,
            cv2.HOUGH_GRADIENT,
            dp=1.2,
            minDist=15,
            param1=80,
            param2=18,
            minRadius=4,
            maxRadius=25
        )

        if circles is not None:
            circles = np.uint16(np.around(circles))
            best_circle = circles[0][0]
            bx = int(best_circle[0] + x1)
            by = int(best_circle[1] + y1)
            self.ball_address_pos = (bx, by)
            return (round(bx / w, 4), round(by / h, 4))

        return None

    def find_ball_impact_frame(
        self,
        frames: List[Dict[str, Any]],
        video_path: str,
        address_frame_idx: int,
        search_window: Tuple[int, int]
    ) -> Optional[Dict[str, Any]]:
        """
        Scans frames in the downswing search window to pinpoint the exact frame
        where the ball is struck and leaves the hitting zone.
        """
        cap = cv2.VideoCapture(video_path)
        if not cap.isOpened():
            return None

        start_f, end_f = search_window
        cap.set(cv2.CAP_PROP_POS_FRAMES, address_frame_idx)
        ret, addr_img = cap.read()
        if not ret or addr_img is None:
            cap.release()
            return None

        addr_lms = frames[address_frame_idx].get("landmarks", [])
        ball_pos = self.detect_ball_at_address(addr_img, addr_lms)
        if not ball_pos:
            cap.release()
            return None

        h, w = addr_img.shape[:2]
        bx_px, by_px = int(ball_pos[0] * w), int(ball_pos[1] * h)
        roi_r = 30
        x1, y1 = max(0, bx_px - roi_r), max(0, by_px - roi_r)
        x2, y2 = min(w, bx_px + roi_r), min(h, by_px + roi_r)

        addr_ball_crop = cv2.cvtColor(addr_img[y1:y2, x1:x2], cv2.COLOR_BGR2GRAY)

        cap.set(cv2.CAP_PROP_POS_FRAMES, start_f)
        max_diff = 0
        impact_frame = None

        for f_no in range(start_f, end_f + 1):
            ret, frame = cap.read()
            if not ret or frame is None:
                break

            curr_crop = cv2.cvtColor(frame[y1:y2, x1:x2], cv2.COLOR_BGR2GRAY)
            if curr_crop.shape == addr_ball_crop.shape:
                diff = cv2.absdiff(curr_crop, addr_ball_crop)
                mean_diff = float(np.mean(diff))
                # When ball is struck and displaced, image difference spikes
                if mean_diff > 35 and mean_diff > max_diff:
                    max_diff = mean_diff
                    impact_frame = f_no

        cap.release()

        if impact_frame is not None:
            return {
                "detected": True,
                "impact_frame": impact_frame,
                "ball_address_pos": ball_pos,
                "confidence": 0.95,
                "method": "ball_displacement_ground_truth"
            }

        return None
