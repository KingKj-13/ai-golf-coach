import React, { useState, useEffect } from 'react';
import { 
  TrendingUp, 
  Activity, 
  ShieldCheck, 
  Zap, 
  Layers, 
  RefreshCw 
} from 'lucide-react';
import { fetchPerformanceTrends } from '../services/api';

export const PerformanceTrendsView: React.FC = () => {
  const [trendsData, setTrendsData] = useState<any[]>([]);
  const [consistencyScore, setConsistencyScore] = useState<number>(88);
  const [isLoading, setIsLoading] = useState<boolean>(true);

  const loadTrends = async () => {
    try {
      setIsLoading(true);
      const res = await fetchPerformanceTrends();
      setTrendsData(res.trends || []);
      setConsistencyScore(res.overall_consistency_score || 88);
    } catch (e) {
      console.error('Failed to load performance trends:', e);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadTrends();
  }, []);

  // Calculate statistics
  const totalSwings = trendsData.length;
  const avgKinematic = totalSwings > 0
    ? Math.round(trendsData.reduce((acc, t) => acc + (t.kinematic_efficiency || 70), 0) / totalSwings)
    : 85;

  const onPlaneCount = trendsData.filter((t) => t.plane_classification?.includes('On Plane')).length;
  const onPlanePct = totalSwings > 0 ? Math.round((onPlaneCount / totalSwings) * 100) : 100;

  return (
    <div className="max-w-6xl mx-auto space-y-6 pb-12 text-xs">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-800 pb-4">
        <div>
          <h1 className="text-xl font-bold text-slate-100 flex items-center space-x-2">
            <TrendingUp className="w-5 h-5 text-emerald-400" />
            <span>Session Performance Trends & Consistency</span>
          </h1>
          <p className="text-slate-400 text-xs mt-0.5">
            Identify recurring swing patterns, posture stability, and kinetic sequencing improvements across practice sessions.
          </p>
        </div>

        <button
          onClick={loadTrends}
          className="flex items-center space-x-1.5 px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs transition-colors"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${isLoading ? 'animate-spin' : ''}`} />
          <span>Refresh Analytics</span>
        </button>
      </div>

      {/* High-Level Metric Scorecards */}
      <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4 flex items-center justify-between">
          <div>
            <span className="text-slate-400 block font-medium">Session Consistency</span>
            <span className="text-2xl font-bold font-mono text-emerald-400 mt-1 block">
              {consistencyScore}%
            </span>
            <span className="text-[10px] text-slate-500">Posture stability score</span>
          </div>
          <div className="p-3 rounded-xl bg-emerald-500/10 text-emerald-400">
            <ShieldCheck className="w-6 h-6" />
          </div>
        </div>

        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4 flex items-center justify-between">
          <div>
            <span className="text-slate-400 block font-medium">Kinematic Transfer</span>
            <span className="text-2xl font-bold font-mono text-cyan-400 mt-1 block">
              {avgKinematic}%
            </span>
            <span className="text-[10px] text-slate-500">Pelvis-to-clubhead sequence</span>
          </div>
          <div className="p-3 rounded-xl bg-cyan-500/10 text-cyan-400">
            <Zap className="w-6 h-6" />
          </div>
        </div>

        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4 flex items-center justify-between">
          <div>
            <span className="text-slate-400 block font-medium">Swing Plane Alignment</span>
            <span className="text-2xl font-bold font-mono text-amber-400 mt-1 block">
              {onPlanePct}%
            </span>
            <span className="text-[10px] text-slate-500">On-plane delivery corridor</span>
          </div>
          <div className="p-3 rounded-xl bg-amber-500/10 text-amber-400">
            <Layers className="w-6 h-6" />
          </div>
        </div>

        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4 flex items-center justify-between">
          <div>
            <span className="text-slate-400 block font-medium">Swings Evaluated</span>
            <span className="text-2xl font-bold font-mono text-slate-100 mt-1 block">
              {totalSwings}
            </span>
            <span className="text-[10px] text-slate-500">Local Mac database</span>
          </div>
          <div className="p-3 rounded-xl bg-slate-800 text-slate-300">
            <Activity className="w-6 h-6" />
          </div>
        </div>
      </div>

      {/* Historical Swings Table with Biomechanical Readouts */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 shadow-xl space-y-4">
        <h3 className="text-sm font-bold uppercase tracking-wider text-slate-200 flex items-center space-x-2">
          <Activity className="w-4 h-4 text-emerald-400" />
          <span>Biomechanical Evolution Across Recorded Swings</span>
        </h3>

        {isLoading ? (
          <div className="py-8 text-center text-slate-500 font-mono">
            Calculating performance trends...
          </div>
        ) : trendsData.length === 0 ? (
          <div className="py-8 text-center text-slate-400">
            Record at least 1 swing to begin tracking session trends.
          </div>
        ) : (
          <div className="overflow-x-auto border border-slate-800 rounded-xl">
            <table className="w-full text-left font-mono text-xs">
              <thead className="bg-slate-950 text-slate-400 text-[11px] border-b border-slate-800">
                <tr>
                  <th className="p-3 font-sans">Swing</th>
                  <th className="p-3">Spine at Top</th>
                  <th className="p-3">Shoulder Turn</th>
                  <th className="p-3">Impact Knee</th>
                  <th className="p-3">Kinematic Score</th>
                  <th className="p-3 font-sans">Delivery Plane</th>
                  <th className="p-3">Confidence</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/60 text-slate-300">
                {trendsData.map((t, idx) => (
                  <tr key={idx} className="hover:bg-slate-800/30">
                    <td className="p-3 font-sans font-bold text-slate-100">
                      {t.name}
                    </td>
                    <td className="p-3">{t.spine_at_top ? `${t.spine_at_top}°` : '--'}</td>
                    <td className="p-3">{t.shoulder_turn_top ? `${t.shoulder_turn_top}°` : '--'}</td>
                    <td className="p-3">{t.lead_knee_impact ? `${t.lead_knee_impact}°` : '--'}</td>
                    <td className="p-3">
                      <span className="font-bold text-emerald-400">{t.kinematic_efficiency}%</span>
                    </td>
                    <td className="p-3 font-sans">
                      <span className={`px-2 py-0.5 rounded text-[11px] font-semibold ${
                        t.plane_classification?.includes('On Plane')
                          ? 'bg-emerald-950 text-emerald-400 border border-emerald-800'
                          : 'bg-amber-950 text-amber-400 border border-amber-800'
                      }`}>
                        {t.plane_classification || 'On Plane'}
                      </span>
                    </td>
                    <td className="p-3 text-slate-400">{t.detection_confidence}%</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};
