"""
Configuration and constants for Golf Swing Analysis backend.
"""
from pathlib import Path
from enum import Enum

BASE_DIR = Path(__file__).resolve().parent.parent
DATA_DIR = BASE_DIR / "data"
MODEL_DIR = DATA_DIR / "models"
VIDEO_DIR = DATA_DIR / "videos"
SAMPLE_DIR = DATA_DIR / "samples"
DB_PATH = DATA_DIR / "golf_swing.db"

# Model paths
POSE_MODEL_PATH = MODEL_DIR / "pose_landmarker_full.task"
MODEL_URL = "https://storage.googleapis.com/mediapipe-models/pose_landmarker/pose_landmarker_full/float16/latest/pose_landmarker_full.task"

# Camera orientation modes
class CameraOrientation(str, Enum):
    FACE_ON = "face_on"
    DOWN_THE_LINE = "down_the_line"

# Golf swing phases
class SwingPhase(str, Enum):
    ADDRESS = "address"
    TAKEAWAY = "takeaway"
    BACKSWING = "backswing"
    TOP = "top"
    DOWNSWING = "downswing"
    IMPACT = "impact"
    FOLLOW_THROUGH = "follow_through"
    FINISH = "finish"

PHASE_DISPLAY_NAMES = {
    SwingPhase.ADDRESS: "Address",
    SwingPhase.TAKEAWAY: "Takeaway",
    SwingPhase.BACKSWING: "Backswing",
    SwingPhase.TOP: "Top of Backswing",
    SwingPhase.DOWNSWING: "Downswing",
    SwingPhase.IMPACT: "Impact (Est.)",
    SwingPhase.FOLLOW_THROUGH: "Follow-Through",
    SwingPhase.FINISH: "Finish"
}

# MediaPipe landmark indices
LANDMARKS = {
    "NOSE": 0,
    "LEFT_EYE_INNER": 1,
    "LEFT_EYE": 2,
    "LEFT_EYE_OUTER": 3,
    "RIGHT_EYE_INNER": 4,
    "RIGHT_EYE": 5,
    "RIGHT_EYE_OUTER": 6,
    "LEFT_EAR": 7,
    "RIGHT_EAR": 8,
    "MOUTH_LEFT": 9,
    "MOUTH_RIGHT": 10,
    "LEFT_SHOULDER": 11,
    "RIGHT_SHOULDER": 12,
    "LEFT_ELBOW": 13,
    "RIGHT_ELBOW": 14,
    "LEFT_WRIST": 15,
    "RIGHT_WRIST": 16,
    "LEFT_PINKY": 17,
    "RIGHT_PINKY": 18,
    "LEFT_INDEX": 19,
    "RIGHT_INDEX": 20,
    "LEFT_THUMB": 21,
    "RIGHT_THUMB": 22,
    "LEFT_HIP": 23,
    "RIGHT_HIP": 24,
    "LEFT_KNEE": 25,
    "RIGHT_KNEE": 26,
    "LEFT_ANKLE": 27,
    "RIGHT_ANKLE": 28,
    "LEFT_HEEL": 29,
    "RIGHT_HEEL": 30,
    "LEFT_FOOT_INDEX": 31,
    "RIGHT_FOOT_INDEX": 32,
}

# Skeletal connections for drawing
SKELETON_CONNECTIONS = [
    (11, 12), # shoulders
    (11, 13), (13, 15), # left arm
    (12, 14), (14, 16), # right arm
    (11, 23), (12, 24), # torso sides
    (23, 24), # hips
    (23, 25), (25, 27), # left leg
    (24, 26), (26, 28), # right leg
    (27, 29), (27, 31), # left foot
    (28, 30), (28, 32), # right foot
    (0, 1), (1, 2), (2, 3), (3, 7), # left face
    (0, 4), (4, 5), (5, 6), (6, 8), # right face
]
