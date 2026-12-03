import React, { useState, useEffect } from 'react';
import { 
  Target, 
  AlertCircle, 
  CheckCircle, 
  Flame, 
  Activity, 
  Wrench, 
  ArrowRight
} from 'lucide-react';
import { getShotProblems, diagnoseShotProblem, getSessions } from '../services/api';
import type { ShotFixDiagnosis, Session } from '../types/golf';

interface Props {
  onSelectDrill?: (drillId: string) => void;
}

export const ShotFixView: React.FC<Props> = ({ onSelectDrill }) => {
  const [problems, setProblems] = useState<Array<{ id: string; name: string; tag: string }>>([]);
  const [selectedProblem, setSelectedProblem] = useState<string>('slice');
  const [diagnosis, setDiagnosis] = useState<ShotFixDiagnosis | null>(null);
  const [sessions, setSessions] = useState<Session[]>([]);
  const [selectedSessionId, setSelectedSessionId] = useState<string>('');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    loadProblems();
    loadSessions();
  }, []);

  useEffect(() => {
    if (selectedProblem) {
      runDiagnosis(selectedProblem, selectedSessionId);
    }
  }, [selectedProblem, selectedSessionId]);

  const loadProblems = async () => {
    try {
      const list = await getShotProblems();
      setProblems(list);
    } catch (e) {
      console.error(e);
    }
  };

  const loadSessions = async () => {
    try {
      const list = await getSessions();
      setSessions(list);
      if (list.length > 0) {
        setSelectedSessionId(list[0].session_id);
      }
    } catch (e) {
      console.error(e);
    }
  };

  const runDiagnosis = async (probId: string, sessId?: string) => {
    setLoading(true);
    try {
      const diag = await diagnoseShotProblem(probId, sessId || undefined);
      setDiagnosis(diag);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-6xl mx-auto space-y-8">
      {/* Header */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <div className="flex items-center gap-3">
            <div className="p-3 bg-red-500/10 border border-red-500/30 rounded-xl">
              <Target className="w-8 h-8 text-red-400" />
            </div>
            <div>
              <h1 className="text-2xl font-bold text-white flex items-center gap-2">
                Shot Fix Diagnostic Lessons
                <span className="text-xs px-2.5 py-0.5 rounded-full bg-red-500/20 text-red-300 border border-red-500/30 font-medium">
                  10 Core Pathologies
                </span>
              </h1>
              <p className="text-sm text-slate-400 mt-1">
                Root-cause diagnosis connecting ball flight curvature and strike flaws to your measured swing mechanics.
              </p>
            </div>
          </div>
        </div>

        {sessions.length > 0 && (
          <div className="flex items-center gap-2">
            <span className="text-xs text-slate-400">Diagnose using swing:</span>
            <select
              value={selectedSessionId}
              onChange={(e) => setSelectedSessionId(e.target.value)}
              className="bg-slate-950 border border-slate-800 text-xs text-white rounded-lg px-3 py-2"
            >
              <option value="">Latest / Average Metrics</option>
              {sessions.map(s => (
                <option key={s.session_id} value={s.session_id}>
                  {s.name} ({s.club_type || 'Iron'})
                </option>
              ))}
            </select>
          </div>
        )}
      </div>

      {/* Problem Selector Grid */}
      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-3">
        {problems.map(prob => {
          const isSelected = selectedProblem === prob.id;
          return (
            <button
              key={prob.id}
              onClick={() => setSelectedProblem(prob.id)}
              className={`p-3.5 rounded-xl border text-left transition-all relative overflow-hidden ${
                isSelected
                  ? 'bg-red-500/10 border-red-500/60 text-white shadow-md shadow-red-950/30 ring-1 ring-red-500/30'
                  : 'bg-slate-900 border-slate-800 text-slate-400 hover:text-white hover:border-slate-700'
              }`}
            >
              <span className="text-[10px] uppercase font-bold tracking-wider px-1.5 py-0.5 rounded bg-slate-800 text-slate-300">
                {prob.tag}
              </span>
              <p className="font-semibold text-sm mt-2 text-white">{prob.name.split(' (')[0]}</p>
            </button>
          );
        })}
      </div>

      {/* Diagnosis Results */}
      {loading ? (
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-12 text-center text-slate-400">
          <Activity className="w-8 h-8 text-red-400 animate-spin mx-auto mb-3" />
          Cross-referencing your biomechanical keyframes against {selectedProblem} pathology rules...
        </div>
      ) : diagnosis && (
        <div className="space-y-6">
          {/* Overview Card */}
          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-xl font-bold text-white flex items-center gap-2">
                <Flame className="w-5 h-5 text-red-400" />
                {diagnosis.display_name}
              </h2>
              <span className="text-xs px-3 py-1 rounded-full bg-slate-800 text-slate-300 font-mono">
                {diagnosis.primary_ball_flight_cause}
              </span>
            </div>

            <p className="text-sm text-slate-300 leading-relaxed bg-slate-950/60 p-4 rounded-xl border border-slate-800">
              {diagnosis.overview}
            </p>

            <div className="bg-red-500/10 border border-red-500/30 rounded-xl p-4 flex items-start gap-3">
              <CheckCircle className="w-5 h-5 text-red-400 shrink-0 mt-0.5" />
              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-red-400">Immediate Setup Checkpoint</p>
                <p className="text-sm text-slate-200 mt-1">{diagnosis.immediate_checkpoint}</p>
              </div>
            </div>
          </div>

          {/* Ranked Root Causes */}
          <div className="space-y-4">
            <h3 className="text-lg font-bold text-white flex items-center gap-2">
              <AlertCircle className="w-5 h-5 text-amber-400" />
              Ranked Biomechanical Root Causes in Your Swing
            </h3>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {diagnosis.ranked_causes.map((cause, idx) => (
                <div
                  key={idx}
                  className="bg-slate-900 border border-slate-800 rounded-2xl p-5 space-y-3 relative overflow-hidden"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-red-400 bg-red-500/10 border border-red-500/20 px-2 py-0.5 rounded">
                      Rank #{idx + 1} • {Math.round(cause.confidence * 100)}% Confidence
                    </span>
                  </div>

                  <h4 className="font-bold text-white text-base">{cause.name}</h4>

                  <div className="space-y-2 text-xs">
                    <p className="text-slate-400">
                      <strong className="text-slate-300">Observed Evidence:</strong> {cause.evidence}
                    </p>
                    <p className="text-slate-400">
                      <strong className="text-slate-300">Biomechanical Leak:</strong> {cause.biomechanical_root}
                    </p>
                    <div className="bg-slate-950 border border-slate-800 p-3 rounded-xl text-emerald-400">
                      <strong className="text-emerald-300">Correction: </strong>
                      {cause.recommended_fix}
                    </div>
                  </div>

                  <div className="pt-2 flex justify-end">
                    <button
                      onClick={() => onSelectDrill && onSelectDrill(cause.targeted_drill_id)}
                      className="text-xs font-medium text-red-400 hover:text-red-300 flex items-center gap-1.5 transition-colors"
                    >
                      <Wrench className="w-3.5 h-3.5" />
                      View Targeted Drill
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
