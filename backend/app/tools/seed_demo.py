"""
Generates a realistic sample golf swing video and registers a demonstration session in SQLite.
"""
import os
import math
import cv2
import numpy as np
from pathlib import Path

from backend.app.config import SAMPLE_DIR, VIDEO_DIR, CameraOrientation, SwingPhase
from backend.app.storage.database import init_db, SessionRepository
from backend.app.api.routes import _analyze_and_store_video

def generate_sample_golf_swing_video(output_path: str, fps: float = 30.0, total_frames: int = 75):
    """
    Renders an animated golfer performing a full swing.
    """
    width, height = 720, 1080 # Portrait / smartphone ratio common in golf recording
    fourcc = cv2.VideoWriter_fourcc(*'mp4v')
    out = cv2.VideoWriter(output_path, fourcc, fps, (width, height))

    # Center base
    cx = width // 2
    ground_y = int(height * 0.90)

    for i in range(total_frames):
        t = i / total_frames
        frame = np.full((height, width, 3), (18, 14, 10), dtype=np.uint8) # Dark turf/studio background

        # Ground line & golf ball
        cv2.line(frame, (0, ground_y), (width, ground_y), (35, 30, 25), 2)
        ball_x = cx + 25
        ball_y = ground_y - 8
        cv2.circle(frame, (ball_x, ball_y), 6, (240, 240, 240), -1)

        # Golfer kinematics:
        # t in [0.0, 0.20]: Address
        # t in [0.20, 0.45]: Takeaway & Backswing
        # t in [0.45, 0.55]: Top of backswing
        # t in [0.55, 0.65]: Downswing
        # t in [0.65, 0.70]: Impact
        # t in [0.70, 0.85]: Follow-Through
        # t in [0.85, 1.00]: Finish

        # Head position
        head_x = cx - 10
        head_y = int(height * 0.25)

        # Spine & Hips
        pelvis_x = cx - 15
        pelvis_y = int(height * 0.55)

        # Hands trajectory
        if t < 0.20:
            # Address
            hx = cx + 5
            hy = int(height * 0.62)
            lead_knee_bend = 15
            trail_knee_bend = 15
        elif t < 0.50:
            # Backswing to Top
            progress = (t - 0.20) / 0.30
            # Hands arc up and away
            angle = math.pi * 0.5 + progress * math.pi * 0.85
            radius = int(height * 0.32)
            hx = pelvis_x + int(radius * math.cos(angle))
            hy = pelvis_y - int(radius * math.sin(angle))
            pelvis_x += int(progress * 15) # Trail sway
            lead_knee_bend = int(15 + progress * 20)
            trail_knee_bend = int(15 - progress * 5)
        elif t < 0.68:
            # Downswing to Impact
            progress = (t - 0.50) / 0.18
            angle = math.pi * 1.35 - progress * math.pi * 0.85
            radius = int(height * 0.32)
            hx = pelvis_x + int(radius * math.cos(angle))
            hy = pelvis_y - int(radius * math.sin(angle))
            pelvis_x -= int(progress * 30) # Lateral shift to lead
            lead_knee_bend = int(35 - progress * 15)
            trail_knee_bend = int(10 + progress * 25)
        else:
            # Follow-through to Finish
            progress = (t - 0.68) / 0.32
            angle = math.pi * 0.5 - progress * math.pi * 0.75
            radius = int(height * 0.30)
            hx = pelvis_x - int(radius * math.cos(angle))
            hy = pelvis_y - int(radius * math.sin(angle))
            pelvis_x -= 30
            lead_knee_bend = 10
            trail_knee_bend = int(35 + progress * 20)

        # Draw silhouette figure
        # Head
        cv2.circle(frame, (head_x, head_y), 32, (220, 200, 180), -1)
        # Torso
        cv2.line(frame, (head_x, head_y + 30), (pelvis_x, pelvis_y), (140, 130, 120), 28)

        # Legs
        ankle_l_x = cx - 60
        ankle_r_x = cx + 60
        # Lead leg (left side)
        knee_l_x = (pelvis_x - 15 + ankle_l_x) // 2 + lead_knee_bend
        knee_l_y = (pelvis_y + ground_y) // 2
        cv2.line(frame, (pelvis_x - 15, pelvis_y), (knee_l_x, knee_l_y), (90, 80, 75), 18)
        cv2.line(frame, (knee_l_x, knee_l_y), (ankle_l_x, ground_y - 10), (90, 80, 75), 16)

        # Trail leg (right side)
        knee_r_x = (pelvis_x + 15 + ankle_r_x) // 2 - trail_knee_bend
        knee_r_y = (pelvis_y + ground_y) // 2
        cv2.line(frame, (pelvis_x + 15, pelvis_y), (knee_r_x, knee_r_y), (90, 80, 75), 18)
        cv2.line(frame, (knee_r_x, knee_r_y), (ankle_r_x, ground_y - 10), (90, 80, 75), 16)

        # Arms to hands
        cv2.line(frame, (head_x - 20, head_y + 40), (hx, hy), (180, 170, 160), 14)
        cv2.line(frame, (head_x + 20, head_y + 40), (hx, hy), (160, 150, 140), 14)
        cv2.circle(frame, (hx, hy), 12, (230, 210, 190), -1)

        # Golf club shaft
        club_dx = int((hx - ball_x) * 0.4)
        club_dy = int((hy - ball_y) * 0.4)
        cv2.line(frame, (hx, hy), (hx + club_dx, hy + club_dy), (200, 200, 210), 3)

        out.write(frame)

    out.release()
    print(f"Generated sample video at: {output_path}")

def seed_sample_session():
    init_db()
    # Resolve from the package so seeding works from any working directory.
    sample_video_path = SAMPLE_DIR / "sample_golf_swing.mp4"
    sample_video_path.parent.mkdir(parents=True, exist_ok=True)
    generate_sample_golf_swing_video(str(sample_video_path), fps=30.0, total_frames=75)

    print("Analyzing and registering sample session...")
    session = _analyze_and_store_video(
        temp_file_path=sample_video_path,
        original_filename="sample_golf_swing.mp4",
        orientation_str="face_on",
        custom_name="Demo Swing (Face-On Reference)"
    )
    print(f"Sample session registered successfully! Session ID: {session['session_id']}")

if __name__ == "__main__":
    seed_sample_session()
