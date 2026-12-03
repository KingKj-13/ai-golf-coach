"""
Unit tests for Computer Vision and Kinematic Intelligence modules.
"""
import pytest
import numpy as np
from backend.app.config import LANDMARKS
from backend.app.cv.club_tracker import ClubTracker
from backend.app.cv.swing_plane import SwingPlaneEstimator
from backend.app.biomechanics.kinematics import KinematicSequenceAnalyzer

def test_club_tracker_extrapolation():
    tracker = ClubTracker()
    lms = [{"x": 0.5, "y": 0.5, "z": 0.0, "visibility": 0.9} for _ in range(33)]
    # Set elbow and wrists
    lms[LANDMARKS["LEFT_ELBOW"]] = {"x": 0.5, "y": 0.4, "z": 0.0, "visibility": 0.95}
    lms[LANDMARKS["LEFT_WRIST"]] = {"x": 0.5, "y": 0.6, "z": 0.0, "visibility": 0.95}
    lms[LANDMARKS["RIGHT_WRIST"]] = {"x": 0.52, "y": 0.6, "z": 0.0, "visibility": 0.95}

    dummy_frame = np.zeros((480, 640, 3), dtype=np.uint8)
    res = tracker.track_club_in_frame(dummy_frame, lms, prev_clubhead=None, fps=30.0)

    assert res["has_club"] is True
    assert res["grip_pos"] is not None
    assert res["clubhead_pos"] is not None
    assert res["shaft_angle_deg"] is not None

def test_swing_plane_estimator():
    estimator = SwingPlaneEstimator()
    addr_lms = [{"x": 0.5, "y": 0.5, "z": 0.0, "visibility": 0.9} for _ in range(33)]
    addr_lms[LANDMARKS["LEFT_WRIST"]] = {"x": 0.5, "y": 0.65, "z": 0.0, "visibility": 0.9}
    addr_lms[LANDMARKS["RIGHT_WRIST"]] = {"x": 0.52, "y": 0.65, "z": 0.0, "visibility": 0.9}
    addr_lms[LANDMARKS["LEFT_SHOULDER"]] = {"x": 0.45, "y": 0.35, "z": 0.0, "visibility": 0.9}
    addr_lms[LANDMARKS["RIGHT_SHOULDER"]] = {"x": 0.55, "y": 0.35, "z": 0.0, "visibility": 0.9}

    ball_pos = (0.55, 0.90)
    planes = estimator.calculate_address_planes(addr_lms, ball_pos=ball_pos)
    assert planes["valid"] is True
    assert planes["shaft_plane_angle"] > 0
    assert planes["shoulder_plane_angle"] > 0

    # Test delivery evaluation on plane
    delivery_eval = estimator.evaluate_delivery_plane(planes, addr_lms, clubhead_pos=[0.53, 0.70])
    assert delivery_eval["valid"] is True
    assert "classification" in delivery_eval

def test_kinematic_sequence_analyzer():
    analyzer = KinematicSequenceAnalyzer(fps=30.0)
    frames = []
    for i in range(40):
        # Synthetic rotational proxies that peak in proper order
        hip_rot = 40.0 - (i * 2.0 if i < 15 else 30.0 - (i - 15) * 0.5)
        shoulder_rot = 90.0 - (i * 1.5 if i < 20 else 30.0 - (i - 20) * 0.5)
        frames.append({
            "frame_index": i,
            "detected": True,
            "biomechanics": {
                "angles": {
                    "hip_rotation_proxy": hip_rot,
                    "shoulder_rotation_proxy": shoulder_rot
                },
                "movements": {
                    "head_movement": {"total_disp": 0.01 * i}
                }
            },
            "club": {
                "clubhead_speed_proxy": 5.0 * i if i < 25 else 125.0 - (i - 25) * 5.0
            }
        })

    phase_indices = {"top": 5, "impact": 30}
    seq = analyzer.analyze_sequence(frames, phase_indices)
    assert "efficiency_score" in seq
    assert seq["efficiency_score"] >= 0
    assert "peaks" in seq
    assert "timeline" in seq
