"""SQLite Database Layer for local session and swing analysis persistence.
"""
import sqlite3
import json
from datetime import datetime, timezone
from typing import Dict, List, Optional, Any
from pathlib import Path

from backend.app.config import DB_PATH

def get_db_connection() -> sqlite3.Connection:
    conn = sqlite3.connect(str(DB_PATH))
    conn.row_factory = sqlite3.Row
    return conn

def init_db():
    DB_PATH.parent.mkdir(parents=True, exist_ok=True)
    conn = get_db_connection()
    cursor = conn.cursor()
    cursor.execute("""
    CREATE TABLE IF NOT EXISTS sessions (
        session_id TEXT PRIMARY KEY,
        name TEXT,
        recording_timestamp TEXT,
        video_filename TEXT,
        video_path TEXT,
        camera_orientation TEXT DEFAULT 'face_on',
        resolution_width INTEGER,
        resolution_height INTEGER,
        fps REAL,
        duration REAL,
        total_frames INTEGER,
        analysis_status TEXT DEFAULT 'pending',
        detection_confidence REAL DEFAULT 0.0,
        in_frame_rate REAL DEFAULT 0.0,
        phases_json TEXT,
        metrics_summary_json TEXT,
        frames_data_json TEXT,
        launch_monitor_json TEXT,
        cv_intelligence_json TEXT,
        detected_issues_json TEXT,
        tempo_metrics_json TEXT,
        club_type TEXT DEFAULT 'iron',
        notes TEXT DEFAULT '',
        is_favorite INTEGER DEFAULT 0,
        created_at TEXT
    )
    """)

    cursor.execute("""
    CREATE TABLE IF NOT EXISTS drills_history (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        drill_id TEXT,
        drill_name TEXT,
        reps_completed INTEGER,
        notes TEXT,
        completed_at TEXT
    )
    """)

    # Safe migrations for existing DB
    migrations = [
        "ALTER TABLE sessions ADD COLUMN launch_monitor_json TEXT",
        "ALTER TABLE sessions ADD COLUMN cv_intelligence_json TEXT",
        "ALTER TABLE sessions ADD COLUMN detected_issues_json TEXT",
        "ALTER TABLE sessions ADD COLUMN tempo_metrics_json TEXT",
        "ALTER TABLE sessions ADD COLUMN club_type TEXT DEFAULT 'iron'",
        "ALTER TABLE sessions ADD COLUMN notes TEXT DEFAULT ''",
        "ALTER TABLE sessions ADD COLUMN is_favorite INTEGER DEFAULT 0"
    ]
    for m in migrations:
        try:
            cursor.execute(m)
        except Exception:
            pass

    conn.commit()
    conn.close()

class SessionRepository:
    """CRUD repository for swing sessions and drill logs."""

    @staticmethod
    def create_session(session_data: Dict[str, Any]) -> str:
        conn = get_db_connection()
        cursor = conn.cursor()
        now_str = datetime.now(timezone.utc).isoformat()
        cursor.execute("""
        INSERT INTO sessions (
            session_id, name, recording_timestamp, video_filename, video_path,
            camera_orientation, resolution_width, resolution_height, fps, duration,
            total_frames, analysis_status, detection_confidence, in_frame_rate,
            phases_json, metrics_summary_json, frames_data_json, launch_monitor_json,
            cv_intelligence_json, detected_issues_json, tempo_metrics_json, club_type, notes, is_favorite, created_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        """, (
            session_data["session_id"],
            session_data.get("name", f"Swing {datetime.now().strftime('%Y-%m-%d %H:%M')}"),
            session_data.get("recording_timestamp", now_str),
            session_data.get("video_filename", ""),
            session_data.get("video_path", ""),
            session_data.get("camera_orientation", "face_on"),
            session_data.get("resolution_width", 0),
            session_data.get("resolution_height", 0),
            session_data.get("fps", 30.0),
            session_data.get("duration", 0.0),
            session_data.get("total_frames", 0),
            session_data.get("analysis_status", "pending"),
            session_data.get("detection_confidence", 0.0),
            session_data.get("in_frame_rate", 0.0),
            json.dumps(session_data.get("phases", {})),
            json.dumps(session_data.get("metrics_summary", {})),
            json.dumps(session_data.get("frames_data", [])),
            json.dumps(session_data.get("launch_monitor", {})),
            json.dumps(session_data.get("cv_intelligence", {})),
            json.dumps(session_data.get("detected_issues", [])),
            json.dumps(session_data.get("tempo_metrics", {})),
            session_data.get("club_type", "iron"),
            session_data.get("notes", ""),
            session_data.get("is_favorite", 0),
            now_str
        ))
        conn.commit()
        conn.close()
        return session_data["session_id"]

    @staticmethod
    def get_session(session_id: str) -> Optional[Dict[str, Any]]:
        conn = get_db_connection()
        cursor = conn.cursor()
        cursor.execute("SELECT * FROM sessions WHERE session_id = ?", (session_id,))
        row = cursor.fetchone()
        conn.close()
        if not row:
            return None
        return SessionRepository._row_to_dict(row, include_frames=True)

    @staticmethod
    def list_sessions(limit: int = 100) -> List[Dict[str, Any]]:
        conn = get_db_connection()
        cursor = conn.cursor()
        cursor.execute(
            "SELECT * FROM sessions ORDER BY created_at DESC LIMIT ?", (limit,)
        )
        rows = cursor.fetchall()
        conn.close()
        return [SessionRepository._row_to_dict(r, include_frames=False) for r in rows]

    @staticmethod
    def update_session_phases(session_id: str, phases: Dict[str, Any], recalculated_metrics: Optional[Dict[str, Any]] = None) -> bool:
        conn = get_db_connection()
        cursor = conn.cursor()
        if recalculated_metrics:
            cursor.execute("""
            UPDATE sessions 
            SET phases_json = ?, metrics_summary_json = ?
            WHERE session_id = ?
            """, (json.dumps(phases), json.dumps(recalculated_metrics), session_id))
        else:
            cursor.execute("""
            UPDATE sessions 
            SET phases_json = ?
            WHERE session_id = ?
            """, (json.dumps(phases), session_id))
        affected = cursor.rowcount > 0
        conn.commit()
        conn.close()
        return affected

    @staticmethod
    def toggle_favorite(session_id: str) -> bool:
        conn = get_db_connection()
        cursor = conn.cursor()
        cursor.execute("UPDATE sessions SET is_favorite = (1 - is_favorite) WHERE session_id = ?", (session_id,))
        affected = cursor.rowcount > 0
        conn.commit()
        conn.close()
        return affected

    @staticmethod
    def update_notes(session_id: str, notes: str) -> bool:
        conn = get_db_connection()
        cursor = conn.cursor()
        cursor.execute("UPDATE sessions SET notes = ? WHERE session_id = ?", (notes, session_id))
        affected = cursor.rowcount > 0
        conn.commit()
        conn.close()
        return affected

    @staticmethod
    def log_drill_completion(drill_id: str, drill_name: str, reps: int, notes: str = "") -> int:
        conn = get_db_connection()
        cursor = conn.cursor()
        now_str = datetime.now(timezone.utc).isoformat()
        cursor.execute("""
        INSERT INTO drills_history (drill_id, drill_name, reps_completed, notes, completed_at)
        VALUES (?, ?, ?, ?, ?)
        """, (drill_id, drill_name, reps, notes, now_str))
        conn.commit()
        drill_log_id = cursor.lastrowid or 0
        conn.close()
        return drill_log_id

    @staticmethod
    def get_drill_history(limit: int = 50) -> List[Dict[str, Any]]:
        conn = get_db_connection()
        cursor = conn.cursor()
        cursor.execute("SELECT * FROM drills_history ORDER BY completed_at DESC LIMIT ?", (limit,))
        rows = cursor.fetchall()
        conn.close()
        return [dict(r) for r in rows]

    @staticmethod
    def delete_session(session_id: str) -> bool:
        conn = get_db_connection()
        cursor = conn.cursor()
        cursor.execute("DELETE FROM sessions WHERE session_id = ?", (session_id,))
        affected = cursor.rowcount > 0
        conn.commit()
        conn.close()
        return affected

    @staticmethod
    def _row_to_dict(row: sqlite3.Row, include_frames: bool = True) -> Dict[str, Any]:
        d = dict(row)
        d["phases"] = json.loads(d["phases_json"]) if "phases_json" in d and d["phases_json"] else {}
        d["metrics_summary"] = json.loads(d["metrics_summary_json"]) if "metrics_summary_json" in d and d["metrics_summary_json"] else {}
        d["frames_data"] = json.loads(d["frames_data_json"]) if include_frames and "frames_data_json" in d and d["frames_data_json"] else []
        d["launch_monitor"] = json.loads(d["launch_monitor_json"]) if "launch_monitor_json" in d and d["launch_monitor_json"] else {}
        d["cv_intelligence"] = json.loads(d["cv_intelligence_json"]) if "cv_intelligence_json" in d and d["cv_intelligence_json"] else {}
        d["detected_issues"] = json.loads(d["detected_issues_json"]) if "detected_issues_json" in d and d["detected_issues_json"] else []
        d["tempo_metrics"] = json.loads(d["tempo_metrics_json"]) if "tempo_metrics_json" in d and d["tempo_metrics_json"] else {}

        # Remove raw serialized json strings
        d.pop("phases_json", None)
        d.pop("metrics_summary_json", None)
        d.pop("frames_data_json", None)
        d.pop("launch_monitor_json", None)
        d.pop("cv_intelligence_json", None)
        d.pop("detected_issues_json", None)
        d.pop("tempo_metrics_json", None)
        return d
