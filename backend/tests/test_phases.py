"""
Unit tests for Swing Phase Detection.
"""
import pytest
from backend.app.config import SwingPhase, LANDMARKS
from backend.app.phases.detector import SwingPhaseDetector

def generate_synthetic_swing_frames(total_frames: int = 60, fps: float = 30.0):
    """
    Generates synthetic landmark sequence representing a standard right-handed golf swing.
    """
    frames = []
    for i in range(total_frames):
        t = i / total_frames
        # Simulating hand trajectory:
        # 0.0 - 0.2: Address (low movement around y=0.7)
        # 0.2 - 0.5: Backswing to Top (y goes from 0.7 up to 0.2, x goes right to left or back)
        # 0.5 - 0.7: Downswing to Impact (fast drop back to y=0.72)
        # 0.7 - 1.0: Follow-through and Finish (y goes up to 0.3)
        if t < 0.2:
            hy = 0.70 + 0.005 * (i % 2)
            hx = 0.50
        elif t < 0.5:
            frac = (t - 0.2) / 0.3
            hy = 0.70 - frac * 0.50 # Reaches 0.20 at t=0.5
            hx = 0.50 - frac * 0.15
        elif t < 0.7:
            frac = (t - 0.5) / 0.2
            hy = 0.20 + frac * 0.52 # Drops to 0.72 at impact
            hx = 0.35 + frac * 0.20
        else:
            frac = (t - 0.7) / 0.3
            hy = 0.72 - frac * 0.42 # Rises to 0.30 at finish
            hx = 0.55 + frac * 0.10

        lms = [{"x": 0.5, "y": 0.5, "z": 0.0, "visibility": 0.95} for _ in range(33)]
        lms[LANDMARKS["LEFT_WRIST"]] = {"x": hx - 0.02, "y": hy, "z": 0.0, "visibility": 0.95}
        lms[LANDMARKS["RIGHT_WRIST"]] = {"x": hx + 0.02, "y": hy, "z": 0.0, "visibility": 0.95}

        frames.append({
            "frame_index": i,
            "timestamp": round(i / fps, 4),
            "detected": True,
            "landmarks": lms
        })
    return frames

def test_detect_phases_sequence():
    detector = SwingPhaseDetector(fps=30.0)
    frames = generate_synthetic_swing_frames(total_frames=60, fps=30.0)
    phases = detector.detect_phases(frames)

    expected_phases = [
        SwingPhase.ADDRESS.value,
        SwingPhase.TAKEAWAY.value,
        SwingPhase.BACKSWING.value,
        SwingPhase.TOP.value,
        SwingPhase.DOWNSWING.value,
        SwingPhase.IMPACT.value,
        SwingPhase.FOLLOW_THROUGH.value,
        SwingPhase.FINISH.value
    ]

    for p in expected_phases:
        assert p in phases, f"Missing phase {p}"

    # Verify temporal monotonicity: Address < Takeaway < Backswing < Top < Downswing < Impact < Follow-through < Finish
    frame_indices = [phases[p]["frame_index"] for p in expected_phases]
    for i in range(1, len(frame_indices)):
        assert frame_indices[i] >= frame_indices[i - 1], f"Phases not monotonic: {expected_phases[i-1]} ({frame_indices[i-1]}) vs {expected_phases[i]} ({frame_indices[i]})"

def test_fallback_phases():
    detector = SwingPhaseDetector(fps=30.0)
    empty_frames = [{"frame_index": i, "detected": False, "landmarks": []} for i in range(10)]
    phases = detector.detect_phases(empty_frames)
    assert len(phases) == 8
    assert phases["address"]["confidence"] <= 0.5
