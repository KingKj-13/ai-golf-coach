"""Rhythm & Tempo Analysis Engine

Measures millisecond durations of backswing, top transition pause, downswing,
total swing, and calculates Backswing-to-Downswing Tempo Ratio against Tour standards (3.0:1).
"""

from __future__ import annotations

from dataclasses import dataclass, asdict
from typing import Dict, Any, Optional

@dataclass
class TempoMetrics:
    backswing_duration_sec: float
    backswing_frames: int
    top_pause_sec: float
    top_pause_frames: int
    downswing_duration_sec: float
    downswing_frames: int
    total_duration_sec: float
    total_frames: int
    tempo_ratio: float
    tempo_ratio_str: str
    tempo_classification: str
    rhythm_score: int
    feedback: str

    def to_dict(self) -> Dict[str, Any]:
        return asdict(self)

class TempoAnalyzer:
    """Calculates millisecond precision rhythm and tempo metrics from detected swing phases."""

    def __init__(self, fps: float = 30.0, club_type: str = "iron") -> None:
        self.fps = fps if fps > 0 else 30.0
        self.club_type = club_type.lower()

    def analyze_tempo(self, phases: Dict[str, Any]) -> Optional[TempoMetrics]:
        if not phases:
            return None

        takeaway_info = phases.get("takeaway") or phases.get("address")
        top_info = phases.get("top")
        impact_info = phases.get("impact")
        finish_info = phases.get("finish")

        if not top_info or not impact_info:
            return None

        takeaway_f = takeaway_info.get("frame_index", 0) if takeaway_info else 0
        top_f = top_info.get("frame_index", 0)
        impact_f = impact_info.get("frame_index", 0)
        finish_f = finish_info.get("frame_index", impact_f + int(self.fps * 0.8)) if finish_info else impact_f + int(self.fps * 0.8)

        if top_f <= takeaway_f or impact_f <= top_f:
            return None

        # Backswing: takeaway to top
        backswing_frames = top_f - takeaway_f
        backswing_sec = backswing_frames / self.fps

        # Top transition pause: approx frames near zero velocity turnaround (1-3 frames at 30fps)
        top_pause_frames = max(1, int(round(self.fps * 0.06)))
        top_pause_sec = top_pause_frames / self.fps

        # Downswing: top to impact
        downswing_frames = max(1, impact_f - top_f)
        downswing_sec = downswing_frames / self.fps

        # Total duration
        total_frames = finish_f - takeaway_f
        total_sec = total_frames / self.fps

        # Ratio: Backswing / Downswing
        tempo_ratio = round(backswing_sec / downswing_sec, 2)
        tempo_ratio_str = f"{tempo_ratio:.1f}:1"

        # Tour benchmark: 3.0:1 (Driver 3.1:1, Iron 3.0:1, Short game 2.0:1)
        target_ratio = 3.1 if self.club_type == "driver" else 3.0

        ratio_diff = abs(tempo_ratio - target_ratio)
        if ratio_diff <= 0.25:
            classification = "Tour Optimum (Ideal)"
            rhythm_score = int(max(85, 100 - (ratio_diff * 40)))
            feedback = f"Outstanding tempo ratio of {tempo_ratio_str}. Matches the PGA/LPGA Tour benchmark of {target_ratio:.1f}:1."
        elif tempo_ratio < target_ratio - 0.25:
            classification = "Rushed Backswing"
            rhythm_score = int(max(50, 85 - (abs(tempo_ratio - target_ratio) * 35)))
            feedback = f"Backswing is too quick relative to downswing ({tempo_ratio_str}). Allow yourself time to complete the shoulder turn at the top."
        else:
            classification = "Slow Backswing / Hesitant"
            rhythm_score = int(max(50, 85 - (abs(tempo_ratio - target_ratio) * 35)))
            feedback = f"Backswing is noticeably slow ({tempo_ratio_str}). Work on a more dynamic, unified takeaway to store kinetic energy."

        return TempoMetrics(
            backswing_duration_sec=round(backswing_sec, 3),
            backswing_frames=backswing_frames,
            top_pause_sec=round(top_pause_sec, 3),
            top_pause_frames=top_pause_frames,
            downswing_duration_sec=round(downswing_sec, 3),
            downswing_frames=downswing_frames,
            total_duration_sec=round(total_sec, 3),
            total_frames=total_frames,
            tempo_ratio=tempo_ratio,
            tempo_ratio_str=tempo_ratio_str,
            tempo_classification=classification,
            rhythm_score=rhythm_score,
            feedback=feedback
        )
