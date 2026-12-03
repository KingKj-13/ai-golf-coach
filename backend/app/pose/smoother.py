"""
Temporal filter for landmark coordinate smoothing.
Implements One-Euro Filter (adaptive low-pass filter) and Exponential Moving Average
to prevent jitter while preserving quick golf swing transitions.
"""
import math
from typing import Dict, List, Optional, Tuple
import numpy as np

class OneEuroFilter:
    """
    1-Euro Filter for real-time jitter reduction with minimal lag during fast movement.
    Casiez et al., CHI 2012.
    """
    def __init__(self, min_cutoff: float = 1.0, beta: float = 0.05, d_cutoff: float = 1.0):
        self.min_cutoff = float(min_cutoff)
        self.beta = float(beta)
        self.d_cutoff = float(d_cutoff)
        self.x_prev: Optional[float] = None
        self.dx_prev: float = 0.0
        self.t_prev: Optional[float] = None

    def _alpha(self, cutoff: float, dt: float) -> float:
        tau = 1.0 / (2.0 * math.pi * cutoff)
        return 1.0 / (1.0 + tau / dt)

    def filter(self, x: float, timestamp: float) -> float:
        if self.x_prev is None:
            self.x_prev = x
            self.t_prev = timestamp
            self.dx_prev = 0.0
            return x

        dt = timestamp - self.t_prev if self.t_prev is not None else 1.0 / 30.0
        if dt <= 0:
            dt = 1e-4

        # Rate of change
        dx = (x - self.x_prev) / dt
        edx = self._alpha(self.d_cutoff, dt) * dx + (1.0 - self._alpha(self.d_cutoff, dt)) * self.dx_prev
        self.dx_prev = edx

        # Adaptive cutoff
        cutoff = self.min_cutoff + self.beta * abs(edx)
        alpha = self._alpha(cutoff, dt)
        filtered_x = alpha * x + (1.0 - alpha) * self.x_prev

        self.x_prev = filtered_x
        self.t_prev = timestamp
        return filtered_x

    def reset(self):
        self.x_prev = None
        self.dx_prev = 0.0
        self.t_prev = None


class LandmarkTrajectorySmoother:
    """
    Maintains filters for all 33 body landmarks across frames.
    """
    def __init__(self, min_cutoff: float = 1.2, beta: float = 0.08):
        self.min_cutoff = min_cutoff
        self.beta = beta
        # Map: (landmark_idx, coord_idx) -> OneEuroFilter
        self.filters: Dict[Tuple[int, int], OneEuroFilter] = {}

    def smooth_frame(self, landmarks: List[Dict[str, float]], timestamp: float) -> List[Dict[str, float]]:
        """
        Smooths a list of 33 landmark dictionaries: [{'x': ..., 'y': ..., 'z': ..., 'visibility': ...}, ...]
        """
        smoothed = []
        for idx, lm in enumerate(landmarks):
            if lm.get("visibility", 1.0) < 0.2:
                # If visibility is extremely low, pass through or keep previous
                smoothed.append(lm.copy())
                continue

            smoothed_lm = lm.copy()
            for c_idx, coord_key in enumerate(["x", "y", "z"]):
                val = lm.get(coord_key, 0.0)
                filter_key = (idx, c_idx)
                if filter_key not in self.filters:
                    self.filters[filter_key] = OneEuroFilter(min_cutoff=self.min_cutoff, beta=self.beta)
                
                smoothed_lm[coord_key] = self.filters[filter_key].filter(val, timestamp)
            smoothed.append(smoothed_lm)
        return smoothed

    def reset(self):
        self.filters.clear()
