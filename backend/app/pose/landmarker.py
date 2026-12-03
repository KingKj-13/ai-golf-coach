"""
MediaPipe Pose Landmarker Engine.
Processes camera streams or video files frame-by-frame with memory efficiency.
"""
import os
import urllib.request
import cv2
import numpy as np
from typing import Dict, List, Any, Optional, Generator, Tuple
import mediapipe as mp
from mediapipe.tasks import python
from mediapipe.tasks.python import vision

from backend.app.config import POSE_MODEL_PATH, MODEL_URL
from backend.app.pose.smoother import LandmarkTrajectorySmoother
from backend.app.pose.calibration import check_golfer_in_frame

class PoseDetector:
    def __init__(self, model_path: Optional[str] = None):
        self.model_path = str(model_path or POSE_MODEL_PATH)
        self._ensure_model_exists()
        self._init_detector()
        self.smoother = LandmarkTrajectorySmoother()

    def _ensure_model_exists(self):
        if not os.path.exists(self.model_path):
            os.makedirs(os.path.dirname(self.model_path), exist_ok=True)
            print(f"Downloading pose model to {self.model_path}...")
            urllib.request.urlretrieve(MODEL_URL, self.model_path)
            print("Model downloaded.")

    def _init_detector(self):
        base_options = python.BaseOptions(model_asset_path=self.model_path)
        options = vision.PoseLandmarkerOptions(
            base_options=base_options,
            running_mode=vision.RunningMode.IMAGE,
            num_poses=1,
            min_pose_detection_confidence=0.5,
            min_pose_presence_confidence=0.5,
            min_tracking_confidence=0.5
        )
        self.detector = vision.PoseLandmarker.create_from_options(options)

    @property
    def landmarker(self):
        return getattr(self, "detector", None)

    def detect_frame(self, frame_bgr: np.ndarray, timestamp_sec: float = 0.0) -> Tuple[Optional[List[Dict[str, float]]], Optional[List[Dict[str, float]]]]:
        """
        Detects landmarks on a single frame (BGR format from OpenCV).
        Returns: (raw_landmarks, smoothed_landmarks)
        Each landmark is a dict: {'x': float, 'y': float, 'z': float, 'visibility': float, 'presence': float}
        """
        # Convert BGR to RGB
        frame_rgb = cv2.cvtColor(frame_bgr, cv2.COLOR_BGR2RGB)
        mp_image = mp.Image(image_format=mp.ImageFormat.SRGB, data=frame_rgb)
        
        result = self.detector.detect(mp_image)
        if not result.pose_landmarks or len(result.pose_landmarks) == 0:
            return None, None

        first_pose = result.pose_landmarks[0]
        raw_lms = []
        for lm in first_pose:
            raw_lms.append({
                "x": float(lm.x),
                "y": float(lm.y),
                "z": float(lm.z),
                "visibility": float(getattr(lm, "visibility", 1.0) or 1.0),
                "presence": float(getattr(lm, "presence", 1.0) or 1.0)
            })

        smoothed_lms = self.smoother.smooth_frame(raw_lms, timestamp_sec)
        return raw_lms, smoothed_lms

    def process_video_file(
        self,
        video_path: str,
        progress_callback: Optional[callable] = None
    ) -> Dict[str, Any]:
        """
        Processes a video file frame-by-frame.
        Avoids loading all frames into memory simultaneously.
        """
        cap = cv2.VideoCapture(video_path)
        if not cap.isOpened():
            raise ValueError(f"Unable to open video file at: {video_path}")

        fps = cap.get(cv2.CAP_PROP_FPS)
        if fps <= 0 or np.isnan(fps):
            fps = 30.0

        total_frames = int(cap.get(cv2.CAP_PROP_FRAME_COUNT))
        width = int(cap.get(cv2.CAP_PROP_FRAME_WIDTH))
        height = int(cap.get(cv2.CAP_PROP_FRAME_HEIGHT))
        duration = float(total_frames / fps) if fps > 0 else 0.0

        self.smoother.reset()

        frame_results = []
        in_frame_records = []
        frame_idx = 0

        while True:
            ret, frame = cap.read()
            if not ret or frame is None:
                break

            timestamp_sec = frame_idx / fps
            raw_lms, smoothed_lms = self.detect_frame(frame, timestamp_sec)

            if smoothed_lms:
                calib = check_golfer_in_frame(smoothed_lms)
                in_frame_records.append(calib["in_frame"])
            else:
                calib = {"in_frame": False, "visibility_score": 0.0, "warnings": ["Pose not detected in frame."]}
                in_frame_records.append(False)

            frame_results.append({
                "frame_index": frame_idx,
                "timestamp": round(timestamp_sec, 4),
                "detected": smoothed_lms is not None,
                "landmarks": smoothed_lms if smoothed_lms is not None else [],
                "raw_landmarks": raw_lms if raw_lms is not None else [],
                "framing": calib
            })

            frame_idx += 1
            if progress_callback and total_frames > 0 and frame_idx % 10 == 0:
                progress_callback(frame_idx / total_frames)

        cap.release()

        # Compute overall tracking stats
        detected_count = sum(1 for f in frame_results if f["detected"])
        overall_confidence = float(detected_count / max(1, len(frame_results)))
        in_frame_confidence = float(sum(1 for val in in_frame_records if val) / max(1, len(in_frame_records)))

        return {
            "metadata": {
                "fps": round(fps, 2),
                "total_frames": frame_idx,
                "width": width,
                "height": height,
                "duration": round(duration, 3),
            },
            "quality": {
                "detection_rate": round(overall_confidence, 3),
                "in_frame_rate": round(in_frame_confidence, 3),
                "is_reliable": overall_confidence >= 0.70 and in_frame_confidence >= 0.60
            },
            "frames": frame_results
        }

    def process_video(self, video_path: str, progress_callback: Optional[callable] = None):
        result = self.process_video_file(video_path, progress_callback)
        return result["frames"], result["metadata"], result["quality"]
