"""
Kinematic Sequence Analyzer for Golf Biomechanics.
Evaluates energy transfer sequencing: Pelvis -> Thorax -> Arms/Hands -> Clubhead.
"""
from typing import Dict, List, Any
import numpy as np

class KinematicSequenceAnalyzer:
    def __init__(self, fps: float = 30.0):
        self.fps = max(1.0, fps)

    def analyze_sequence(
        self,
        frames: List[Dict[str, Any]],
        phase_indices: Dict[str, int]
    ) -> Dict[str, Any]:
        """
        Calculates rotational and linear speeds across the downswing to evaluate sequencing.
        """
        top_idx = phase_indices.get("top", int(len(frames) * 0.45))
        impact_idx = phase_indices.get("impact", int(len(frames) * 0.70))

        if impact_idx <= top_idx:
            impact_idx = min(len(frames) - 1, top_idx + 10)

        # Extract time series for Pelvis rotation, Thorax rotation, Hand speed, Club speed
        pelvis_angles = []
        thorax_angles = []
        hand_speeds = []
        club_speeds = []
        frame_numbers = []

        for f in frames:
            frame_numbers.append(f["frame_index"])
            bm = f.get("biomechanics", {})
            angles = bm.get("angles", {})
            pelvis_angles.append(angles.get("hip_rotation_proxy", 0.0))
            thorax_angles.append(angles.get("shoulder_rotation_proxy", 0.0))

            club_info = f.get("club", {})
            club_speeds.append(club_info.get("clubhead_speed_proxy", 0.0))

            # Hand speed from movements
            h_disp = bm.get("movements", {}).get("head_movement", {}).get("total_disp", 0.0)
            hand_speeds.append(h_disp * self.fps)

        # Compute angular velocities (degrees per second)
        pelvis_vel = np.abs(np.gradient(pelvis_angles) * self.fps)
        thorax_vel = np.abs(np.gradient(thorax_angles) * self.fps)
        hand_speeds = np.array(hand_speeds)
        club_speeds = np.array(club_speeds)

        # Smooth velocity profiles
        win = max(3, int(self.fps * 0.1))
        if win % 2 == 0:
            win += 1
        pelvis_vel_s = np.convolve(pelvis_vel, np.ones(win)/win, mode='same')
        thorax_vel_s = np.convolve(thorax_vel, np.ones(win)/win, mode='same')
        hand_vel_s = np.convolve(hand_speeds, np.ones(win)/win, mode='same')
        club_vel_s = np.convolve(club_speeds, np.ones(win)/win, mode='same')

        # Find peak frames in downswing window [top_idx, impact_idx + 2]
        ds_end = min(len(frames) - 1, impact_idx + 2)
        ds_window = slice(top_idx, ds_end + 1)

        def get_peak_frame(arr):
            sub = arr[ds_window]
            if len(sub) == 0:
                return top_idx
            return top_idx + int(np.argmax(sub))

        peak_pelvis_f = get_peak_frame(pelvis_vel_s)
        peak_thorax_f = get_peak_frame(thorax_vel_s)
        peak_hands_f = get_peak_frame(hand_vel_s)
        peak_club_f = get_peak_frame(club_vel_s)

        # Sequence order evaluation (Ideal: Pelvis <= Thorax <= Hands <= Club)
        is_pelvis_before_thorax = peak_pelvis_f <= (peak_thorax_f + 1)
        is_thorax_before_hands = peak_thorax_f <= (peak_hands_f + 1)
        is_hands_before_club = peak_hands_f <= (peak_club_f + 1)

        score = 0
        if is_pelvis_before_thorax: score += 35
        if is_thorax_before_hands: score += 35
        if is_hands_before_club: score += 30

        if score >= 80:
            order_summary = "Ideal Kinetic Energy Transfer (Pelvis -> Thorax -> Hands -> Club)"
        elif score >= 60:
            order_summary = "Acceptable Kinematic Sequence with minor energy leak"
        else:
            order_summary = "Out-of-Sequence (Upper body initiated prior to pelvic deceleration)"

        return {
            "efficiency_score": score,
            "order_summary": order_summary,
            "peaks": {
                "pelvis": {"frame": peak_pelvis_f, "timestamp": round(peak_pelvis_f / self.fps, 3)},
                "thorax": {"frame": peak_thorax_f, "timestamp": round(peak_thorax_f / self.fps, 3)},
                "hands": {"frame": peak_hands_f, "timestamp": round(peak_hands_f / self.fps, 3)},
                "clubhead": {"frame": peak_club_f, "timestamp": round(peak_club_f / self.fps, 3)}
            },
            "timeline": {
                "frames": frame_numbers[ds_window],
                "pelvis_speed": [round(float(v), 1) for v in pelvis_vel_s[ds_window]],
                "thorax_speed": [round(float(v), 1) for v in thorax_vel_s[ds_window]],
                "hands_speed": [round(float(v), 1) for v in hand_vel_s[ds_window]],
                "club_speed": [round(float(v), 1) for v in club_vel_s[ds_window]]
            }
        }
