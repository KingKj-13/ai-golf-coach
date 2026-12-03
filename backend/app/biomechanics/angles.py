"""
Vector and joint angle calculation utilities.
Uses NumPy for fast, stable 2D/pseudo-3D angle measurements.
"""
import math
from typing import Dict, List, Optional, Tuple
import numpy as np

def calculate_angle_3p(
    p1: Tuple[float, float],
    p2: Tuple[float, float],
    p3: Tuple[float, float]
) -> float:
    """
    Calculates the interior angle in degrees at vertex p2 formed by lines p1-p2 and p3-p2.
    Returns angle in degrees [0.0, 180.0].
    """
    v1 = np.array([p1[0] - p2[0], p1[1] - p2[1]], dtype=np.float64)
    v2 = np.array([p3[0] - p2[0], p3[1] - p2[1]], dtype=np.float64)

    norm1 = np.linalg.norm(v1)
    norm2 = np.linalg.norm(v2)

    if norm1 < 1e-6 or norm2 < 1e-6:
        return 0.0

    cosine = np.dot(v1, v2) / (norm1 * norm2)
    # Clip to avoid floating point precision exceeding [-1.0, 1.0]
    cosine = np.clip(cosine, -1.0, 1.0)
    angle_rad = np.arccos(cosine)
    return float(np.degrees(angle_rad))

def calculate_tilt_angle(
    p_left: Tuple[float, float],
    p_right: Tuple[float, float]
) -> float:
    """
    Calculates the tilt angle of a horizontal segment (e.g. shoulders or hips) relative to horizontal.
    p_left: anatomical left joint (on screen, right side in mirror/face-on)
    p_right: anatomical right joint (on screen, left side in mirror/face-on)
    Returns degrees, where positive = left higher than right, negative = right higher than left.
    """
    dx = p_left[0] - p_right[0]
    dy = p_left[1] - p_right[1] # Remember screen y is inverted (downwards)

    if abs(dx) < 1e-6 and abs(dy) < 1e-6:
        return 0.0

    # In screen coordinates, inverted dy means upwards is negative dy
    angle_rad = math.atan2(-dy, dx)
    return float(np.degrees(angle_rad))

def calculate_inclination_from_vertical(
    p_top: Tuple[float, float],
    p_bottom: Tuple[float, float]
) -> float:
    """
    Calculates inclination angle of a vertical segment (e.g., spine) relative to the vertical axis.
    p_top: top point (e.g. mid-shoulder)
    p_bottom: bottom point (e.g. mid-hip)
    Returns degrees from vertical: 0 = perfectly upright.
    """
    dx = p_top[0] - p_bottom[0]
    dy = p_top[1] - p_bottom[1] # Negative when top is above bottom

    # Screen coordinates: vertical upwards vector is (0, -1)
    v_segment = np.array([dx, dy], dtype=np.float64)
    v_vertical = np.array([0.0, -1.0], dtype=np.float64)

    norm = np.linalg.norm(v_segment)
    if norm < 1e-6:
        return 0.0

    cosine = np.dot(v_segment, v_vertical) / norm
    cosine = np.clip(cosine, -1.0, 1.0)
    angle_deg = float(np.degrees(np.arccos(cosine)))

    # Sign indicates lateral direction: positive = tilted towards right of screen
    sign = 1.0 if dx >= 0 else -1.0
    return angle_deg * sign

def calculate_rotation_proxy(
    p_left: Tuple[float, float, float],
    p_right: Tuple[float, float, float]
) -> float:
    """
    Calculates a rotation proxy angle using projected x and relative z coordinates.
    Returns degrees of transverse plane rotation proxy.
    """
    dx = p_left[0] - p_right[0]
    dz = p_left[2] - p_right[2]

    if abs(dx) < 1e-6 and abs(dz) < 1e-6:
        return 0.0

    # Angle in the horizontal transverse plane (X-Z)
    angle_rad = math.atan2(dz, dx)
    return float(np.degrees(angle_rad))
