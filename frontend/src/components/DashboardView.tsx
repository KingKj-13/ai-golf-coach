import React, { useState, useEffect } from 'react';
import { 
  Activity, 
  Camera, 
  Upload, 
  Play, 
  History, 
  ShieldCheck, 
  TrendingUp, 
  ArrowRight,
  Sparkles
} from 'lucide-react';
import type { Session } from '../types/golf';
import { getSessions, getSession } from '../services/api';

interface DashboardViewProps {
  onNavigateToRecord: () => void;
  onOpenSession: (session: Session) => void;
}

export const DashboardView: React.FC<DashboardViewProps> = ({
  onNavigateToRecord,
  onOpenSession
}) => {
  const [recentSessions, setRecentSessions] = useState<Session[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);

  useEffect(() => {
    async function load() {
      try {
        setIsLoading(true);
        const list = await getSessions();
        setRecentSessions(list.slice(0, 5));
      } catch (e) {
        console.error('Failed to load recent sessions', e);
      } finally {
        setIsLoading(false);
      }
    }
    load();
  }, []);

  const handleSelectSession = async (sessionId: string) => {
    try {
      const full = await getSession(sessionId);
      onOpenSession(full);
    } catch (e) {
      console.error('Could not load session', e);
    }
  };

  const totalSessions = recentSessions.length;
  const avgConfidence = totalSessions > 0
    ? Math.round((recentSessions.reduce((acc, s) => acc + (s.detection_confidence || 0), 0) / totalSessions) * 100)
    : 92;

  return (
    <div className="max-w-6xl mx-auto space-y-6 pb-12">
      {/* Hero Welcome / Action Banner */}
      <div className="bg-gradient-to-r from-slate-900 via-slate-900 to-slate-950 border border-slate-800 rounded-2xl p-6 sm:p-8 shadow-2xl relative overflow-hidden">
        <div className="relative z-10 max-w-2xl space-y-3">
          <div className="inline-flex items-center space-x-2 px-2.5 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 text-xs font-mono">
            <Sparkles className="w-3.5 h-3.5" />
            <span>Single-Camera Computer Vision Golf Mechanics</span>
          </div>

          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-100 tracking-tight">
            AI Golf Swing Analysis Dashboard
          </h1>

          <p className="text-xs sm:text-sm text-slate-400 leading-relaxed">
            Record swings live or import videos. Automatically track 33 body landmarks, detect 8 swing phases, inspect body angles, and review structured biomechanical reports.
          </p>

          <div className="flex flex-wrap items-center gap-3 pt-2">
            <button
              onClick={onNavigateToRecord}
              className="flex items-center space-x-2 px-5 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-xs transition-all shadow-lg shadow-emerald-950"
            >
              <Camera className="w-4 h-4" />
              <span>Record Live Swing</span>
            </button>

            <button
              onClick={onNavigateToRecord}
              className="flex items-center space-x-2 px-4 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 font-semibold text-xs border border-slate-700 transition-colors"
            >
              <Upload className="w-4 h-4" />
              <span>Import Video File</span>
            </button>
          </div>
        </div>

        {/* Ambient background glow */}
        <div className="absolute right-0 top-0 bottom-0 w-96 bg-emerald-500/5 blur-3xl pointer-events-none" />
      </div>

      {/* Overview Stat Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-slate-900 border border-slate-800 rounded-xl p-4 flex items-center justify-between">
          <div>
            <span className="text-xs text-slate-400 font-medium block">Swings Recorded</span>
            <span className="text-2xl font-bold font-mono text-slate-100 mt-1 block">
              {totalSessions}
            </span>
            <span className="text-[11px] text-slate-500">Stored locally in SQLite</span>
          </div>
          <div className="p-3 rounded-lg bg-emerald-500/10 text-emerald-400">
            <Activity className="w-5 h-5" />
          </div>
        </div>

        <div className="bg-slate-900 border border-slate-800 rounded-xl p-4 flex items-center justify-between">
          <div>
            <span className="text-xs text-slate-400 font-medium block">Avg Detection Quality</span>
            <span className="text-2xl font-bold font-mono text-cyan-400 mt-1 block">
              {avgConfidence}%
            </span>
            <span className="text-[11px] text-slate-500">MediaPipe full landmark confidence</span>
          </div>
          <div className="p-3 rounded-lg bg-cyan-500/10 text-cyan-400">
            <ShieldCheck className="w-5 h-5" />
          </div>
        </div>

        <div className="bg-slate-900 border border-slate-800 rounded-xl p-4 flex items-center justify-between">
          <div>
            <span className="text-xs text-slate-400 font-medium block">Detected Phases</span>
            <span className="text-2xl font-bold font-mono text-amber-400 mt-1 block">
              8 Positions
            </span>
            <span className="text-[11px] text-slate-500">Address to Finish trajectory</span>
          </div>
          <div className="p-3 rounded-lg bg-amber-500/10 text-amber-400">
            <TrendingUp className="w-5 h-5" />
          </div>
        </div>
      </div>

      {/* Recent Sessions Overview */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 shadow-xl space-y-4">
        <div className="flex items-center justify-between border-b border-slate-800 pb-3">
          <div className="flex items-center space-x-2">
            <History className="w-4 h-4 text-emerald-400" />
            <h2 className="text-sm font-bold text-slate-100 uppercase tracking-wider">
              Recent Swing Analyses
            </h2>
          </div>
        </div>

        {isLoading ? (
          <div className="py-8 text-center text-xs text-slate-500 font-mono">
            Loading recent sessions...
          </div>
        ) : recentSessions.length === 0 ? (
          <div className="py-10 text-center text-slate-400 space-y-2">
            <p className="text-sm">No swings recorded yet.</p>
            <p className="text-xs text-slate-500">
              Click &quot;Record Live Swing&quot; or &quot;Import Video File&quot; above to process your first swing.
            </p>
          </div>
        ) : (
          <div className="divide-y divide-slate-800/80">
            {recentSessions.map((session) => (
              <div
                key={session.session_id}
                onClick={() => handleSelectSession(session.session_id)}
                className="py-3 flex items-center justify-between cursor-pointer hover:bg-slate-800/40 px-3 rounded-xl transition-colors group"
              >
                <div className="flex items-center space-x-3">
                  <div className="w-9 h-9 rounded-lg bg-slate-800 flex items-center justify-center text-slate-300 group-hover:text-emerald-400 transition-colors">
                    <Play className="w-4 h-4 fill-current" />
                  </div>
                  <div>
                    <h3 className="text-xs font-bold text-slate-200 group-hover:text-emerald-400 transition-colors">
                      {session.name}
                    </h3>
                    <div className="flex items-center space-x-2 text-[11px] font-mono text-slate-500 mt-0.5">
                      <span className="capitalize">{session.camera_orientation?.replace('_', ' ')}</span>
                      <span>•</span>
                      <span>{session.fps} FPS</span>
                      <span>•</span>
                      <span>{session.total_frames} frames ({session.duration}s)</span>
                    </div>
                  </div>
                </div>

                <div className="flex items-center space-x-3 text-xs">
                  <span className="hidden sm:inline font-mono text-emerald-400 font-semibold">
                    {Math.round((session.detection_confidence || 0.9) * 100)}% Quality
                  </span>
                  <div className="p-1 rounded bg-slate-800 group-hover:bg-emerald-500 group-hover:text-slate-950 transition-colors text-slate-400">
                    <ArrowRight className="w-4 h-4" />
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
