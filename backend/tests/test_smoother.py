"""
Unit tests for landmark smoothing and missing value handling.
"""
import pytest
from backend.app.pose.smoother import OneEuroFilter, LandmarkTrajectorySmoother

def test_one_euro_filter_initialization():
    f = OneEuroFilter()
    val = f.filter(10.0, 0.0)
    assert val == 10.0

def test_one_euro_filter_reduces_jitter():
    f = OneEuroFilter(min_cutoff=1.0, beta=0.0)
    # Stationary series with high-frequency noise +/- 0.5
    raw_vals = [10.0, 10.5, 9.5, 10.4, 9.6, 10.5, 9.5]
    smoothed = []
    for idx, v in enumerate(raw_vals):
        smoothed.append(f.filter(v, idx * 0.033))
    
    # Variance of smoothed should be significantly less than raw
    import numpy as np
    assert np.var(smoothed) < np.var(raw_vals)

def test_landmark_trajectory_smoother():
    smoother = LandmarkTrajectorySmoother()
    lms = [{"x": 0.5, "y": 0.5, "z": 0.0, "visibility": 0.9} for _ in range(33)]
    
    out1 = smoother.smooth_frame(lms, 0.0)
    assert len(out1) == 33
    assert pytest.approx(out1[0]["x"], abs=1e-3) == 0.5

    # Low visibility landmark should pass through unchanged
    lms[5]["visibility"] = 0.05
    out2 = smoother.smooth_frame(lms, 0.033)
    assert out2[5]["visibility"] == 0.05
