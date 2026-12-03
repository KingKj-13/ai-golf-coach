import type {
  Session,
  CameraOrientation,
  PhaseInfo,
  LaunchMonitorData,
  AcademyModule,
  DrillItem,
  DrillLog,
  ProSwingArchetype,
  DailyReport,
  MonthlyReport,
  ShotFixDiagnosis
} from '../types/golf';

const API_BASE = '/api';

export async function checkBackendHealth() {
  const res = await fetch(`${API_BASE}/health`);
  if (!res.ok) throw new Error('Backend health check failed');
  return res.json();
}

export async function getCameraGuidance(orientation: CameraOrientation) {
  const res = await fetch(`${API_BASE}/guidance?orientation=${orientation}`);
  if (!res.ok) throw new Error('Failed to load guidance');
  return res.json();
}

export async function getSessions(): Promise<Session[]> {
  const res = await fetch(`${API_BASE}/sessions`);
  if (!res.ok) throw new Error('Failed to fetch sessions');
  const data = await res.json();
  return data.sessions || [];
}

export async function getSession(sessionId: string): Promise<Session> {
  const res = await fetch(`${API_BASE}/sessions/${sessionId}`);
  if (!res.ok) throw new Error('Failed to fetch session details');
  return res.json();
}

export async function deleteSession(sessionId: string): Promise<boolean> {
  const res = await fetch(`${API_BASE}/sessions/${sessionId}`, {
    method: 'DELETE'
  });
  if (!res.ok) throw new Error('Failed to delete session');
  const data = await res.json();
  return data.status === 'deleted';
}

export async function toggleSessionFavorite(sessionId: string): Promise<number> {
  const res = await fetch(`${API_BASE}/sessions/${sessionId}/favorite`, {
    method: 'POST'
  });
  if (!res.ok) throw new Error('Failed to toggle favorite');
  const data = await res.json();
  return data.is_favorite;
}

export async function updateSessionNotes(sessionId: string, notes: string): Promise<boolean> {
  const res = await fetch(`${API_BASE}/sessions/${sessionId}/notes`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ notes })
  });
  return res.ok;
}

export async function uploadVideoFile(
  file: File,
  orientation: CameraOrientation,
  name?: string,
  clubType: string = 'iron'
): Promise<Session> {
  const formData = new FormData();
  formData.append('file', file);
  formData.append('camera_orientation', orientation);
  formData.append('club_type', clubType);
  if (name) formData.append('name', name);

  const res = await fetch(`${API_BASE}/sessions/upload`, {
    method: 'POST',
    body: formData
  });

  if (!res.ok) {
    const err = await res.json().catch(() => ({ detail: 'Upload failed' }));
    throw new Error(err.detail || 'Upload failed');
  }

  return res.json();
}

export async function uploadRecordedVideo(
  blob: Blob,
  orientation: CameraOrientation,
  name?: string,
  clubType: string = 'iron'
): Promise<Session> {
  const formData = new FormData();
  formData.append('file', blob, 'recorded_swing.webm');
  formData.append('camera_orientation', orientation);
  formData.append('club_type', clubType);
  if (name) formData.append('name', name);

  const res = await fetch(`${API_BASE}/sessions/record`, {
    method: 'POST',
    body: formData
  });

  if (!res.ok) {
    const err = await res.json().catch(() => ({ detail: 'Record processing failed' }));
    throw new Error(err.detail || 'Record processing failed');
  }

  return res.json();
}

export async function updatePhases(
  sessionId: string,
  phases: Record<string, PhaseInfo>
): Promise<Session> {
  const res = await fetch(`${API_BASE}/sessions/${sessionId}/phases`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ phases })
  });

  if (!res.ok) throw new Error('Failed to update phases');
  return res.json();
}

export const updateSessionPhases = updatePhases;
export const submitRecordedBlob = uploadRecordedVideo;

export async function fetchPerformanceTrends() {
  const res = await fetch(`${API_BASE}/sessions/trends`);
  if (!res.ok) throw new Error('Failed to fetch performance trends');
  return res.json();
}

export async function compareSwings(sessionIdA: string, sessionIdB: string) {
  const res = await fetch(`${API_BASE}/sessions/compare/${sessionIdA}/${sessionIdB}`);
  if (!res.ok) throw new Error('Failed to compare swings');
  return res.json();
}

export function getVideoUrl(sessionId: string): string {
  return `${API_BASE}/sessions/${sessionId}/video`;
}

// ---------------------------------------------------------------------------
// COACH, SHOT FIX, ACADEMY, DRILLS, PRO LIBRARY, REPORTS, LAUNCH MONITOR
// ---------------------------------------------------------------------------

export async function askAICoach(question: string) {
  const res = await fetch(`${API_BASE}/coach/ask`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ question })
  });
  if (!res.ok) throw new Error('Failed to get coaching response');
  return res.json();
}

export async function getCoachContext() {
  const res = await fetch(`${API_BASE}/coach/context`);
  if (!res.ok) throw new Error('Failed to get coaching history');
  return res.json();
}

export async function getShotProblems(): Promise<Array<{ id: string; name: string; tag: string }>> {
  const res = await fetch(`${API_BASE}/shot-fix/problems`);
  if (!res.ok) throw new Error('Failed to fetch shot problems');
  return res.json();
}

export async function diagnoseShotProblem(problemType: string, sessionId?: string): Promise<ShotFixDiagnosis> {
  const res = await fetch(`${API_BASE}/shot-fix/diagnose`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ problem_type: problemType, session_id: sessionId })
  });
  if (!res.ok) throw new Error('Failed to diagnose shot problem');
  return res.json();
}

export async function getAcademyCurriculum(): Promise<AcademyModule[]> {
  const res = await fetch(`${API_BASE}/academy/curriculum`);
  if (!res.ok) throw new Error('Failed to fetch academy curriculum');
  return res.json();
}

export async function getDrillsCatalog(): Promise<DrillItem[]> {
  const res = await fetch(`${API_BASE}/drills/catalog`);
  if (!res.ok) throw new Error('Failed to fetch drills catalog');
  return res.json();
}

export async function logDrillCompletion(
  drillId: string,
  drillName: string,
  reps: number,
  notes?: string
): Promise<{ status: string; log_id: number }> {
  const res = await fetch(`${API_BASE}/drills/log`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ drill_id: drillId, drill_name: drillName, reps, notes })
  });
  if (!res.ok) throw new Error('Failed to log drill');
  return res.json();
}

export async function getDrillHistory(): Promise<DrillLog[]> {
  const res = await fetch(`${API_BASE}/drills/history`);
  if (!res.ok) throw new Error('Failed to fetch drill history');
  return res.json();
}

export async function getProLibrary(): Promise<ProSwingArchetype[]> {
  const res = await fetch(`${API_BASE}/pro-library`);
  if (!res.ok) throw new Error('Failed to fetch professional library');
  return res.json();
}

export async function getDailyReport(date?: string, club: string = 'all'): Promise<DailyReport> {
  const params = new URLSearchParams();
  if (date) params.append('date', date);
  if (club) params.append('club', club);
  const res = await fetch(`${API_BASE}/reports/daily?${params.toString()}`);
  if (!res.ok) throw new Error('Failed to fetch daily report');
  return res.json();
}

export async function getMonthlyReport(yearMonth?: string, club: string = 'all'): Promise<MonthlyReport> {
  const params = new URLSearchParams();
  if (yearMonth) params.append('year_month', yearMonth);
  if (club) params.append('club', club);
  const res = await fetch(`${API_BASE}/reports/monthly?${params.toString()}`);
  if (!res.ok) throw new Error('Failed to fetch monthly report');
  return res.json();
}

export async function simulateLaunchMonitor(clubType: string = 'driver', shotShape: string = 'straight'): Promise<LaunchMonitorData> {
  const res = await fetch(`${API_BASE}/launch-monitor/simulate`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ club_type: clubType, shot_shape: shotShape })
  });
  if (!res.ok) throw new Error('Failed to simulate shot');
  return res.json();
}

export async function correlateSessionLM(sessionId: string) {
  const res = await fetch(`${API_BASE}/launch-monitor/correlate/${sessionId}`);
  if (!res.ok) throw new Error('Failed to correlate launch monitor data');
  return res.json();
}
