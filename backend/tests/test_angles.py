"""
Unit tests for angle and vector calculations.
"""
import pytest
import numpy as np
from backend.app.biomechanics.angles import (
    calculate_angle_3p,
    calculate_tilt_angle,
    calculate_inclination_from_vertical,
    calculate_rotation_proxy
)

def test_calculate_angle_3p_right_angle():
    # Right angle: (0, 1) - (0, 0) - (1, 0) -> 90 degrees
    p1 = (0.0, 1.0)
    vertex = (0.0, 0.0)
    p3 = (1.0, 0.0)
    angle = calculate_angle_3p(p1, vertex, p3)
    assert pytest.approx(angle, abs=1e-2) == 90.0

def test_calculate_angle_3p_straight_line():
    # Straight line: (-1, 0) - (0, 0) - (1, 0) -> 180 degrees
    p1 = (-1.0, 0.0)
    vertex = (0.0, 0.0)
    p3 = (1.0, 0.0)
    angle = calculate_angle_3p(p1, vertex, p3)
    assert pytest.approx(angle, abs=1e-2) == 180.0

def test_calculate_angle_3p_zero_length():
    p1 = (0.0, 0.0)
    vertex = (0.0, 0.0)
    p3 = (1.0, 0.0)
    angle = calculate_angle_3p(p1, vertex, p3)
    assert angle == 0.0

def test_calculate_tilt_angle_horizontal():
    # Perfectly level shoulders
    p_left = (0.6, 0.3)
    p_right = (0.4, 0.3)
    tilt = calculate_tilt_angle(p_left, p_right)
    assert pytest.approx(tilt, abs=1e-2) == 0.0

def test_calculate_tilt_angle_positive():
    # Left higher than right (in screen coords, smaller y means higher)
    p_left = (0.6, 0.2)
    p_right = (0.4, 0.3)
    tilt = calculate_tilt_angle(p_left, p_right)
    assert tilt > 0.0

def test_calculate_inclination_from_vertical():
    # Perfectly vertical segment: top at (0.5, 0.2), bottom at (0.5, 0.6)
    p_top = (0.5, 0.2)
    p_bottom = (0.5, 0.6)
    inclination = calculate_inclination_from_vertical(p_top, p_bottom)
    assert pytest.approx(abs(inclination), abs=1e-2) == 0.0

    # 45 degree tilt to right
    p_top_tilted = (0.9, 0.2)
    p_bottom_tilted = (0.5, 0.6)
    incl_tilted = calculate_inclination_from_vertical(p_top_tilted, p_bottom_tilted)
    assert pytest.approx(incl_tilted, abs=1.0) == 45.0
