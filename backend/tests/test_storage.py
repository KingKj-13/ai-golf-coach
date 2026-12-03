"""
Unit tests for SQLite Session Repository.
"""
import uuid
import pytest
from backend.app.storage.database import init_db, SessionRepository

def test_session_lifecycle(tmp_path):
    init_db()
    s_id = str(uuid.uuid4())
    session_data = {
        "session_id": s_id,
        "name": "Test Swing 1",
        "video_filename": "test.mp4",
        "video_path": "/path/to/test.mp4",
        "camera_orientation": "face_on",
        "resolution_width": 1920,
        "resolution_height": 1080,
        "fps": 30.0,
        "duration": 2.5,
        "total_frames": 75,
        "analysis_status": "completed",
        "detection_confidence": 0.95,
        "in_frame_rate": 0.98,
        "phases": {
            "address": {"frame_index": 5, "timestamp": 0.166},
            "top": {"frame_index": 35, "timestamp": 1.166}
        },
        "metrics_summary": {
            "posture_observations": ["Good spine stability"]
        },
        "frames_data": [
            {"frame_index": 0, "detected": True, "landmarks": []}
        ]
    }

    # Create
    created_id = SessionRepository.create_session(session_data)
    assert created_id == s_id

    # Get
    retrieved = SessionRepository.get_session(s_id)
    assert retrieved is not None
    assert retrieved["session_id"] == s_id
    assert retrieved["name"] == "Test Swing 1"
    assert retrieved["phases"]["top"]["frame_index"] == 35
    assert len(retrieved["frames_data"]) == 1

    # Update phases
    new_phases = {
        "address": {"frame_index": 6, "timestamp": 0.2},
        "top": {"frame_index": 36, "timestamp": 1.2}
    }
    updated = SessionRepository.update_session_phases(s_id, new_phases)
    assert updated is True

    retrieved2 = SessionRepository.get_session(s_id)
    assert retrieved2["phases"]["address"]["frame_index"] == 6

    # List
    sessions = SessionRepository.list_sessions(limit=10)
    assert any(s["session_id"] == s_id for s in sessions)

    # Delete
    deleted = SessionRepository.delete_session(s_id)
    assert deleted is True
    assert SessionRepository.get_session(s_id) is None
