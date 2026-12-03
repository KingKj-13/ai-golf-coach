"""
Integration tests for FastAPI endpoints.
"""
import pytest
from fastapi.testclient import TestClient
from backend.app.main import app
from backend.app.storage.database import SessionRepository

client = TestClient(app)

def test_health_endpoint():
    response = client.get("/api/health")
    assert response.status_code == 200
    data = response.json()
    assert data["status"] == "healthy"
    assert data["model_loaded"] is True

def test_camera_guidance_endpoint():
    res_face_on = client.get("/api/guidance?orientation=face_on")
    assert res_face_on.status_code == 200
    assert "Face-On" in res_face_on.json()["title"]

    res_dtl = client.get("/api/guidance?orientation=down_the_line")
    assert res_dtl.status_code == 200
    assert "Down-the-Line" in res_dtl.json()["title"]

def test_list_and_get_sessions():
    # List sessions
    res = client.get("/api/sessions")
    assert res.status_code == 200
    sessions = res.json()["sessions"]
    assert len(sessions) >= 1
    session_id = sessions[0]["session_id"]

    # Get specific session details
    detail_res = client.get(f"/api/sessions/{session_id}")
    assert detail_res.status_code == 200
    detail = detail_res.json()
    assert detail["session_id"] == session_id
    assert "phases" in detail
    assert "address" in detail["phases"]
    assert "finish" in detail["phases"]

def test_update_phases_endpoint():
    res = client.get("/api/sessions")
    session_id = res.json()["sessions"][0]["session_id"]

    # Fetch current session
    current = client.get(f"/api/sessions/{session_id}").json()
    phases = current["phases"]
    phases["impact"]["frame_index"] = 48 # manual correction

    update_res = client.put(f"/api/sessions/{session_id}/phases", json={"phases": phases})
    assert update_res.status_code == 200
    updated = update_res.json()
    assert updated["phases"]["impact"]["frame_index"] == 48

def test_stream_video_endpoint():
    res = client.get("/api/sessions")
    first = res.json()["sessions"][0]
    vid_res = client.get(f"/api/videos/{first['video_filename']}")
    assert vid_res.status_code in [200, 206]

def test_network_info_endpoint():
    res = client.get("/api/network/info")
    assert res.status_code == 200
    data = res.json()
    assert "local_ip" in data
    assert "camera_url" in data
    assert "qr_code_data_url" in data
    assert data["camera_url"].startswith("https://")
