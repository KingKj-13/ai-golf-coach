import React, { useState, useEffect } from 'react';
import { 
  Dumbbell, 
  CheckCircle, 
  PlusCircle, 
  History, 
  Search
} from 'lucide-react';
import { getDrillsCatalog, logDrillCompletion, getDrillHistory } from '../services/api';
import type { DrillItem, DrillLog } from '../types/golf';

interface Props {
  initialDrillId?: string;
}

export const FocusDrillsView: React.FC<Props> = ({ initialDrillId }) => {
  const [drills, setDrills] = useState<DrillItem[]>([]);
  const [history, setHistory] = useState<DrillLog[]>([]);
  const [selectedCategory, setSelectedCategory] = useState<string>('All');
  const [searchQuery, setSearchQuery] = useState<string>('');
  
  // Logging Modal state
  const [loggingDrill, setLoggingDrill] = useState<DrillItem | null>(null);
  const [repCount, setRepCount] = useState<number>(15);
  const [logNotes, setLogNotes] = useState<string>('');
  const [logSuccess, setLogSuccess] = useState<boolean>(false);

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      const [drillsData, historyData] = await Promise.all([
        getDrillsCatalog(),
        getDrillHistory()
      ]);
      setDrills(drillsData);
      setHistory(historyData);

      if (initialDrillId) {
        const found = drillsData.find(d => d.id === initialDrillId);
        if (found) {
          setLoggingDrill(found);
          setRepCount(found.recommended_reps || 15);
        }
      }
    } catch (e) {
      console.error(e);
    }
  };

  const categories = ['All', ...Array.from(new Set(drills.map(d => d.category)))];

  const filteredDrills = drills.filter(d => {
    const matchesCat = selectedCategory === 'All' || d.category === selectedCategory;
    const matchesSearch = d.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
                          d.instructions.some(i => i.toLowerCase().includes(searchQuery.toLowerCase()));
    return matchesCat && matchesSearch;
  });

  const handleLogRep = async () => {
    if (!loggingDrill) return;
    try {
      await logDrillCompletion(loggingDrill.id, loggingDrill.name, repCount, logNotes);
      setLogSuccess(true);
      const updatedHistory = await getDrillHistory();
      setHistory(updatedHistory);
      setTimeout(() => {
        setLogSuccess(false);
        setLoggingDrill(null);
        setLogNotes('');
      }, 1200);
    } catch (e) {
      console.error(e);
    }
  };

  return (
    <div className="max-w-6xl mx-auto space-y-8">
      {/* Header */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div className="flex items-center gap-3">
          <div className="p-3 bg-amber-500/10 border border-amber-500/30 rounded-xl">
            <Dumbbell className="w-8 h-8 text-amber-400" />
          </div>
          <div>
            <h1 className="text-2xl font-bold text-white flex items-center gap-2">
              Focus Drills & Practice Reps
              <span className="text-xs px-2.5 py-0.5 rounded-full bg-amber-500/20 text-amber-300 border border-amber-500/30 font-medium">
                {drills.length} Drills Available
              </span>
            </h1>
            <p className="text-sm text-slate-400 mt-1">
              Prescribed biomechanical drills targeting posture, 3:1 tempo, swing plane, and pelvic clearance.
            </p>
          </div>
        </div>

        {/* Total logged reps badge */}
        <div className="bg-slate-950 border border-slate-800 rounded-xl p-3 px-5 text-right">
          <span className="text-xs text-slate-400">Total Practice Reps Logged</span>
          <p className="text-xl font-bold text-amber-400">
            {history.reduce((acc, h) => acc + (h.reps_completed || 0), 0)} Reps
          </p>
        </div>
      </div>

      {/* Filter & Search Bar */}
      <div className="flex flex-col sm:flex-row gap-3 items-center justify-between">
        <div className="flex flex-wrap gap-2 w-full sm:w-auto">
          {categories.map(cat => (
            <button
              key={cat}
              onClick={() => setSelectedCategory(cat)}
              className={`text-xs px-3.5 py-1.5 rounded-xl border font-medium transition-all ${
                selectedCategory === cat
                  ? 'bg-amber-500/20 text-amber-300 border-amber-500/40 shadow-sm'
                  : 'bg-slate-900 border-slate-800 text-slate-400 hover:text-white hover:border-slate-700'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>

        <div className="relative w-full sm:w-64">
          <Search className="w-4 h-4 text-slate-500 absolute left-3 top-3" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search drills..."
            className="w-full bg-slate-900 border border-slate-800 rounded-xl pl-9 pr-4 py-2 text-xs text-white placeholder-slate-500 focus:border-amber-500"
          />
        </div>
      </div>

      {/* Drills Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
        {filteredDrills.map(drill => (
          <div
            key={drill.id}
            className="bg-slate-900 border border-slate-800 hover:border-slate-700 rounded-2xl p-6 flex flex-col justify-between space-y-4 transition-all shadow-md"
          >
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded bg-slate-800 text-amber-400">
                  {drill.category}
                </span>
                <span className={`text-[10px] font-bold px-2 py-0.5 rounded ${
                  drill.difficulty === 'Beginner' ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20' :
                  drill.difficulty === 'Intermediate' ? 'bg-amber-500/10 text-amber-400 border border-amber-500/20' :
                  'bg-red-500/10 text-red-400 border border-red-500/20'
                }`}>
                  {drill.difficulty}
                </span>
              </div>

              <h3 className="font-bold text-white text-base leading-snug">{drill.name}</h3>

              {drill.key_feeling && (
                <div className="bg-slate-950/80 border border-slate-800/80 p-3 rounded-xl text-xs text-amber-200/90 italic">
                  "{drill.key_feeling}"
                </div>
              )}

              <div className="space-y-1.5 pt-1 text-xs text-slate-300">
                {drill.instructions.map((step, sIdx) => (
                  <p key={sIdx} className="flex items-start gap-2">
                    <span className="w-4 h-4 rounded-full bg-slate-800 text-slate-400 text-[10px] flex items-center justify-center shrink-0 mt-0.5 font-bold">
                      {sIdx + 1}
                    </span>
                    <span>{step}</span>
                  </p>
                ))}
              </div>
            </div>

            <div className="pt-4 border-t border-slate-800/80 flex items-center justify-between">
              <span className="text-xs text-slate-500">
                Target: {drill.recommended_reps} reps
              </span>
              <button
                onClick={() => {
                  setLoggingDrill(drill);
                  setRepCount(drill.recommended_reps || 15);
                }}
                className="px-3.5 py-1.5 rounded-xl bg-amber-500/20 hover:bg-amber-500/30 text-amber-300 border border-amber-500/40 text-xs font-semibold flex items-center gap-1.5 transition-all"
              >
                <PlusCircle className="w-3.5 h-3.5" />
                Log Reps
              </button>
            </div>
          </div>
        ))}
      </div>

      {/* Completion History */}
      {history.length > 0 && (
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 space-y-4">
          <h3 className="text-base font-bold text-white flex items-center gap-2">
            <History className="w-4 h-4 text-amber-400" />
            Recent Drill Practice History
          </h3>

          <div className="divide-y divide-slate-800 max-h-64 overflow-y-auto">
            {history.map((log) => (
              <div key={log.id} className="py-3 flex items-center justify-between text-xs">
                <div>
                  <p className="font-semibold text-white">{log.drill_name}</p>
                  {log.notes && <p className="text-slate-400 italic mt-0.5">{log.notes}</p>}
                </div>
                <div className="text-right">
                  <span className="px-2.5 py-1 rounded-full bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 font-bold">
                    +{log.reps_completed} reps
                  </span>
                  <p className="text-[10px] text-slate-500 mt-1">
                    {new Date(log.completed_at).toLocaleDateString()}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Log Reps Modal */}
      {loggingDrill && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 max-w-md w-full space-y-5 shadow-2xl">
            <div>
              <span className="text-xs font-bold uppercase text-amber-400">{loggingDrill.category}</span>
              <h3 className="text-lg font-bold text-white mt-1">{loggingDrill.name}</h3>
            </div>

            <div className="space-y-3">
              <label className="text-xs text-slate-400 block font-medium">Repetitions Completed</label>
              <div className="flex items-center gap-3">
                {[10, 15, 20, 25, 30].map(cnt => (
                  <button
                    key={cnt}
                    type="button"
                    onClick={() => setRepCount(cnt)}
                    className={`flex-1 py-2 text-xs font-bold rounded-lg border transition-all ${
                      repCount === cnt
                        ? 'bg-amber-500 text-slate-950 border-amber-500'
                        : 'bg-slate-950 border-slate-800 text-slate-300 hover:text-white'
                    }`}
                  >
                    {cnt}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs text-slate-400 block font-medium">Practice Notes (Optional)</label>
              <textarea
                value={logNotes}
                onChange={(e) => setLogNotes(e.target.value)}
                placeholder="Felt solid lead side pressure shift, right elbow tucked smoothly..."
                className="w-full bg-slate-950 border border-slate-800 rounded-xl p-3 text-xs text-white placeholder-slate-500 h-20 focus:border-amber-500"
              />
            </div>

            <div className="flex justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={() => setLoggingDrill(null)}
                className="px-4 py-2 text-xs rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 transition-colors"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleLogRep}
                className="px-5 py-2 text-xs rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold flex items-center gap-1.5 transition-all shadow-md"
              >
                {logSuccess ? (
                  <>
                    <CheckCircle className="w-4 h-4 text-emerald-800" />
                    Saved!
                  </>
                ) : (
                  <>Save to Practice Log</>
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
