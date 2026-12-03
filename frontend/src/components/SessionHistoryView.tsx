import React, { useState, useEffect } from 'react';
import { 
  History, 
  Search, 
  Video, 
  Trash2, 
  ExternalLink, 
  Calendar, 
  ShieldCheck,
  RefreshCw
} from 'lucide-react';
import type { Session } from '../types/golf';
import { getSessions, getSession, deleteSession } from '../services/api';

interface SessionHistoryViewProps {
  onOpenSession: (session: Session) => void;
}

export const SessionHistoryView: React.FC<SessionHistoryViewProps> = ({ onOpenSession }) => {
  const [sessions, setSessions] = useState<Session[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [orientationFilter, setOrientationFilter] = useState<string>('all');
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const loadSessionsList = async () => {
    try {
      setIsLoading(true);
      const list = await getSessions();
      setSessions(list);
    } catch (err) {
      console.error('Failed to load sessions:', err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadSessionsList();
  }, []);

  const handleOpen = async (sessionId: string) => {
    try {
      const full = await getSession(sessionId);
      onOpenSession(full);
    } catch (err) {
      console.error('Failed to load session details:', err);
      alert('Failed to load session details.');
    }
  };

  const handleDelete = async (sessionId: string, e: React.MouseEvent) => {
    e.stopPropagation();
    if (!window.confirm('Are you sure you want to delete this swing session?')) return;
    try {
      setDeletingId(sessionId);
      await deleteSession(sessionId);
      setSessions((prev) => prev.filter((s) => s.session_id !== sessionId));
    } catch (err) {
      console.error('Failed to delete session:', err);
      alert('Failed to delete session.');
    } finally {
      setDeletingId(null);
    }
  };

  const filteredSessions = sessions.filter((s) => {
    const matchesSearch = s.name?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      s.session_id?.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesOrientation = orientationFilter === 'all' || s.camera_orientation === orientationFilter;
    return matchesSearch && matchesOrientation;
  });

  return (
    <div className="max-w-6xl mx-auto space-y-6 pb-12">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-800 pb-4">
        <div>
          <h1 className="text-xl font-bold text-slate-100 flex items-center space-x-2">
            <History className="w-5 h-5 text-emerald-400" />
            <span>Session History</span>
          </h1>
          <p className="text-xs text-slate-400 mt-0.5">
            Review past swings, compare sessions, and revisit biomechanical breakdowns.
          </p>
        </div>

        <button
          onClick={loadSessionsList}
          className="flex items-center space-x-1.5 px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-medium transition-colors"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${isLoading ? 'animate-spin' : ''}`} />
          <span>Refresh</span>
        </button>
      </div>

      {/* Search and Filters */}
      <div className="flex flex-col sm:flex-row items-center justify-between gap-3 bg-slate-900 border border-slate-800 p-3 rounded-xl text-xs">
        <div className="relative w-full sm:w-72">
          <Search className="w-4 h-4 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder="Search sessions..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full bg-slate-950 border border-slate-800 rounded-lg pl-9 pr-3 py-1.5 text-slate-200 placeholder-slate-500 focus:outline-none focus:border-slate-700"
          />
        </div>

        <div className="flex items-center space-x-2 w-full sm:w-auto">
          <span className="text-slate-500">View:</span>
          <select
            value={orientationFilter}
            onChange={(e) => setOrientationFilter(e.target.value)}
            className="bg-slate-950 border border-slate-800 rounded-lg px-2.5 py-1.5 text-slate-300 focus:outline-none"
          >
            <option value="all">All Orientations</option>
            <option value="face_on">Face-On</option>
            <option value="down_the_line">Down-The-Line</option>
          </select>
        </div>
      </div>

      {/* Sessions Grid / Table */}
      {isLoading ? (
        <div className="text-center py-12 text-slate-500 text-sm">
          Loading recorded sessions from local database...
        </div>
      ) : filteredSessions.length === 0 ? (
        <div className="bg-slate-900/40 border border-slate-800/80 rounded-2xl p-12 text-center text-slate-400 space-y-3">
          <Video className="w-10 h-10 text-slate-600 mx-auto" />
          <h3 className="text-base font-semibold text-slate-300">No Swing Sessions Found</h3>
          <p className="text-xs text-slate-500 max-w-sm mx-auto">
            Record a new swing with your camera or import a video file to begin analyzing biomechanics.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredSessions.map((s) => {
            const confPct = Math.round((s.detection_confidence || 0) * 100);
            return (
              <div
                key={s.session_id}
                onClick={() => handleOpen(s.session_id)}
                className="bg-slate-900 border border-slate-800 hover:border-slate-700 rounded-xl p-4 shadow-lg cursor-pointer transition-all hover:-translate-y-0.5 flex flex-col justify-between space-y-3 group"
              >
                <div>
                  <div className="flex items-start justify-between">
                    <div>
                      <h3 className="text-sm font-bold text-slate-100 group-hover:text-emerald-400 transition-colors">
                        {s.name}
                      </h3>
                      <span className="text-[11px] font-mono text-slate-500 flex items-center space-x-1 mt-0.5">
                        <Calendar className="w-3 h-3" />
                        <span>{new Date(s.recording_timestamp || s.created_at || Date.now()).toLocaleDateString()}</span>
                      </span>
                    </div>

                    <span className={`text-[10px] font-mono px-2 py-0.5 rounded border capitalize ${
                      s.camera_orientation === 'face_on'
                        ? 'bg-emerald-950/60 text-emerald-400 border-emerald-800/60'
                        : 'bg-cyan-950/60 text-cyan-400 border-cyan-800/60'
                    }`}>
                      {s.camera_orientation?.replace('_', ' ')}
                    </span>
                  </div>

                  {/* Metadata Chips */}
                  <div className="grid grid-cols-2 gap-2 mt-3 text-[11px] font-mono text-slate-400">
                    <div className="bg-slate-950 p-1.5 rounded border border-slate-800/80">
                      <span className="text-[10px] text-slate-500 block">Resolution:</span>
                      <span>{s.resolution_width}x{s.resolution_height}</span>
                    </div>
                    <div className="bg-slate-950 p-1.5 rounded border border-slate-800/80">
                      <span className="text-[10px] text-slate-500 block">Frame Rate:</span>
                      <span>{s.fps} FPS ({s.total_frames}f)</span>
                    </div>
                  </div>
                </div>

                {/* Footer with Confidence and Actions */}
                <div className="pt-2 border-t border-slate-800 flex items-center justify-between text-xs">
                  <div className="flex items-center space-x-1.5 text-slate-400">
                    <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
                    <span>Quality: <strong className="text-emerald-400 font-mono">{confPct}%</strong></span>
                  </div>

                  <div className="flex items-center space-x-2">
                    <button
                      onClick={(e) => handleDelete(s.session_id, e)}
                      disabled={deletingId === s.session_id}
                      className="p-1 rounded text-slate-500 hover:text-rose-400 hover:bg-slate-800 transition-colors"
                      title="Delete Session"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                    <span className="text-emerald-400 flex items-center space-x-1 text-[11px] font-semibold">
                      <span>Open</span>
                      <ExternalLink className="w-3 h-3" />
                    </span>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
