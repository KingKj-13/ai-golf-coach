"""
Kinematic Golf Swing Phase Detector.
Identifies 8 canonical swing phases using body landmark kinematics:
Address, Takeaway, Backswing, Top, Downswing, Impact, Follow-through, Finish.
Includes clear extension point for club/ball tracking in Phase 2.
"""
from typing import Dict, List, Optional, Any, Tuple
import numpy as np

from backend.app.config import SwingPhase, LANDMARKS

class SwingPhaseDetector:
    """
    Detects key swing phases from a sequence of smoothed landmark frames.
    """

    def __init__(self, fps: float = 30.0):
        self.fps = max(1.0, fps)

    def detect_phases(self, frames: List[Dict[str, Any]]) -> Dict[str, Dict[str, Any]]:
        """
        Processes smoothed frames and returns frame index and timestamp for each phase.
        """
        valid_frames = [f for f in frames if f.get("detected") and len(f.get("landmarks", [])) >= 33]
        total_frames = len(frames)

        if len(valid_frames) < 15 or total_frames < 15:
            # Fallback evenly distributed across video if insufficient detection
            return self._generate_fallback_phases(total_frames)

        # Extract hand, shoulder, and hip trajectories
        hand_y = []
        hand_x = []
        hand_indices = []
        timestamps = []

        for f in frames:
            idx = f["frame_index"]
            ts = f.get("timestamp", idx / self.fps)
            timestamps.append(ts)

            if f.get("detected") and len(f.get("landmarks", [])) >= 33:
                lms = f["landmarks"]
                lw = lms[LANDMARKS["LEFT_WRIST"]]
                rw = lms[LANDMARKS["RIGHT_WRIST"]]
                # Mid-wrist position
                mx = (lw["x"] + rw["x"]) / 2.0
                my = (lw["y"] + rw["y"]) / 2.0
                hand_x.append(mx)
                hand_y.append(my)
                hand_indices.append(idx)
            else:
                # Interpolate or duplicate last valid
                last_x = hand_x[-1] if hand_x else 0.5
                last_y = hand_y[-1] if hand_y else 0.7
                hand_x.append(last_x)
                hand_y.append(last_y)
                hand_indices.append(idx)

        hand_x = np.array(hand_x)
        hand_y = np.array(hand_y)

        # Hand velocities
        vx = np.gradient(hand_x) * self.fps
        vy = np.gradient(hand_y) * self.fps
        speed = np.sqrt(vx**2 + vy**2)

        # Smooth speed profile with moving average window
        win_size = max(3, int(self.fps * 0.15))
        if win_size % 2 == 0:
            win_size += 1
        speed_smoothed = np.convolve(speed, np.ones(win_size)/win_size, mode='same')

        # 1. TOP OF BACKSWING:
        # Hands reach highest point (minimum y in screen coordinates)
        # Search between 20% and 75% of swing timeline
        search_start = int(total_frames * 0.15)
        search_end = int(total_frames * 0.80)
        if search_end <= search_start:
            search_end = total_frames - 1

        top_candidates = np.argsort(hand_y[search_start:search_end])
        top_idx = search_start + top_candidates[0]

        # 2. ADDRESS:
        # Period of low movement before backswing acceleration
        # Look backwards from top_idx
        addr_search_end = max(1, int(top_idx * 0.75))
        addr_candidates = np.argsort(speed_smoothed[:addr_search_end])
        addr_idx = int(addr_candidates[0])
        # Ensure address is before takeaway
        addr_idx = min(addr_idx, int(top_idx * 0.4))
        addr_idx = max(0, addr_idx)

        # 3. IMPACT (Phase 1 Approximation):
        # Peak hand speed / lowest hand altitude occurring after Top of Backswing
        imp_search_start = top_idx + max(1, int((total_frames - top_idx) * 0.05))
        imp_search_end = min(total_frames - 1, top_idx + int(self.fps * 1.5))
        if imp_search_end <= imp_search_start:
            imp_search_end = min(total_frames - 1, top_idx + max(5, int((total_frames - top_idx) * 0.6)))

        # Find hand speed peak or return to address height in this window
        downswing_segment_speed = speed_smoothed[imp_search_start:imp_search_end]
        if len(downswing_segment_speed) > 0:
            peak_speed_offset = np.argmax(downswing_segment_speed)
            impact_idx = imp_search_start + peak_speed_offset
        else:
            impact_idx = (top_idx + total_frames) // 2

        # 4. FINISH:
        # Near end of swing where motion settles at high finish
        finish_search_start = min(total_frames - 1, impact_idx + int(self.fps * 0.3))
        if finish_search_start < total_frames - 1:
            finish_segment_speed = speed_smoothed[finish_search_start:]
            settle_offset = np.argmin(finish_segment_speed) if len(finish_segment_speed) > 0 else 0
            finish_idx = min(total_frames - 1, finish_search_start + settle_offset)
        else:
            finish_idx = total_frames - 1

        # 5. INTERMEDIATE PHASES:
        # Takeaway: between Address and Top (approx 35% between address and top)
        takeaway_idx = addr_idx + max(1, int((top_idx - addr_idx) * 0.35))

        # Backswing: midway between Takeaway and Top
        backswing_idx = takeaway_idx + max(1, int((top_idx - takeaway_idx) * 0.50))

        # Downswing: midway between Top and Impact
        downswing_idx = top_idx + max(1, int((impact_idx - top_idx) * 0.50))

        # Follow-Through: midway between Impact and Finish
        follow_through_idx = impact_idx + max(1, int((finish_idx - impact_idx) * 0.45))

        # Ensure strict temporal monotonicity
        indices = [
            max(0, addr_idx),
            takeaway_idx,
            backswing_idx,
            top_idx,
            downswing_idx,
            impact_idx,
            follow_through_idx,
            min(total_frames - 1, finish_idx)
        ]

        # Monotonic repair if needed
        for i in range(1, len(indices)):
            if indices[i] <= indices[i - 1]:
                indices[i] = min(total_frames - (len(indices) - i), indices[i - 1] + 1)

        phase_keys = [
            SwingPhase.ADDRESS,
            SwingPhase.TAKEAWAY,
            SwingPhase.BACKSWING,
            SwingPhase.TOP,
            SwingPhase.DOWNSWING,
            SwingPhase.IMPACT,
            SwingPhase.FOLLOW_THROUGH,
            SwingPhase.FINISH
        ]

        results = {}
        for key, frame_no in zip(phase_keys, indices):
            ts = round(frame_no / self.fps, 4)
            is_impact = (key == SwingPhase.IMPACT)
            results[key.value] = {
                "phase": key.value,
                "frame_index": int(frame_no),
                "timestamp": ts,
                "confidence": 0.70 if is_impact else 0.88,
                "method": "extension_point_kinematic_proxy" if is_impact else "kinematic_trajectory",
                "notes": (
                    "Impact estimated via kinematic hand speed inflection. Subject to clubhead tracker verification in Phase 2."
                    if is_impact else None
                )
            }

        return results

    def _generate_fallback_phases(self, total_frames: int) -> Dict[str, Dict[str, Any]]:
        """
        Generates proportional fallback phases when motion tracking confidence is low.
        """
        fractions = [0.05, 0.20, 0.35, 0.50, 0.65, 0.75, 0.85, 0.95]
        phase_keys = [
            SwingPhase.ADDRESS,
            SwingPhase.TAKEAWAY,
            SwingPhase.BACKSWING,
            SwingPhase.TOP,
            SwingPhase.DOWNSWING,
            SwingPhase.IMPACT,
            SwingPhase.FOLLOW_THROUGH,
            SwingPhase.FINISH
        ]

        results = {}
        for key, frac in zip(phase_keys, fractions):
            f_idx = int(total_frames * frac)
            f_idx = min(max(0, f_idx), total_frames - 1)
            results[key.value] = {
                "phase": key.value,
                "frame_index": f_idx,
                "timestamp": round(f_idx / self.fps, 4),
                "confidence": 0.40,
                "method": "fallback_temporal_distribution",
                "notes": "Low landmark detection quality. Manual timestamp adjustment recommended."
            }
        return results

    # Extension point for Phase 2 Club / Ball tracking
    def detect_impact_club_or_ball(self, frames: List[Dict[str, Any]], audio_samples: Optional[Any] = None) -> Optional[int]:
        """
        Extension point for future Phase 2 clubhead/ball detection and acoustic impact detection.
        Currently returns None so the kinematic approximation is utilized.
        """
        return None
