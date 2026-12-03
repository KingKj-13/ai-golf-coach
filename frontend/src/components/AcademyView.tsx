import React, { useState, useEffect } from 'react';
import { 
  GraduationCap, 
  CheckCircle2, 
  AlertTriangle, 
  Clock, 
  ArrowRight,
  ChevronRight
} from 'lucide-react';
import { getAcademyCurriculum } from '../services/api';
import type { AcademyModule } from '../types/golf';

interface Props {
  onSelectDrill?: (drillId: string) => void;
}

export const AcademyView: React.FC<Props> = ({ onSelectDrill }) => {
  const [modules, setModules] = useState<AcademyModule[]>([]);
  const [selectedModule, setSelectedModule] = useState<AcademyModule | null>(null);

  useEffect(() => {
    loadAcademy();
  }, []);

  const loadAcademy = async () => {
    try {
      const data = await getAcademyCurriculum();
      setModules(data);
      if (data.length > 0) {
        setSelectedModule(data[0]);
      }
    } catch (e) {
      console.error(e);
    }
  };

  return (
    <div className="max-w-6xl mx-auto space-y-8">
      {/* Header */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div className="flex items-center gap-3">
          <div className="p-3 bg-sky-500/10 border border-sky-500/30 rounded-xl">
            <GraduationCap className="w-8 h-8 text-sky-400" />
          </div>
          <div>
            <h1 className="text-2xl font-bold text-white flex items-center gap-2">
              Fundamentals Academy
              <span className="text-xs px-2.5 py-0.5 rounded-full bg-sky-500/20 text-sky-300 border border-sky-500/30 font-medium">
                PGA Master Curriculum
              </span>
            </h1>
            <p className="text-sm text-slate-400 mt-1">
              Deep-dive visual lessons on setup posture, grip pressure, alignment, and dynamic pressure transfer.
            </p>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Module Nav Column */}
        <div className="space-y-3">
          <h2 className="text-sm font-semibold uppercase tracking-wider text-slate-400 px-1">
            Foundation Modules
          </h2>
          {modules.map(mod => {
            const isSelected = selectedModule?.id === mod.id;
            return (
              <button
                key={mod.id}
                onClick={() => setSelectedModule(mod)}
                className={`w-full p-4 rounded-xl border text-left transition-all flex items-center justify-between ${
                  isSelected
                    ? 'bg-sky-500/10 border-sky-500/50 text-white shadow-md'
                    : 'bg-slate-900 border-slate-800 text-slate-400 hover:text-white hover:border-slate-700'
                }`}
              >
                <div>
                  <div className="flex items-center gap-2">
                    <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded bg-slate-800 text-sky-400">
                      {mod.category}
                    </span>
                    <span className="text-xs text-slate-500 flex items-center gap-1">
                      <Clock className="w-3 h-3" />
                      {mod.estimated_minutes}m
                    </span>
                  </div>
                  <p className="font-semibold text-sm mt-1.5 text-white">{mod.title}</p>
                </div>
                <ChevronRight className={`w-4 h-4 shrink-0 transition-transform ${isSelected ? 'text-sky-400 translate-x-1' : 'text-slate-600'}`} />
              </button>
            );
          })}
        </div>

        {/* Lesson Content Column */}
        <div className="lg:col-span-2">
          {selectedModule && (
            <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 sm:p-8 space-y-6">
              <div>
                <span className="text-xs font-semibold uppercase tracking-wider text-sky-400">
                  {selectedModule.category}
                </span>
                <h2 className="text-2xl font-bold text-white mt-1">
                  {selectedModule.title}
                </h2>
                <p className="text-slate-300 text-sm mt-3 leading-relaxed">
                  {selectedModule.summary}
                </p>
              </div>

              {/* Key Checkpoints */}
              <div className="space-y-3 pt-2">
                <h3 className="text-sm font-bold text-emerald-400 uppercase tracking-wider flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4" />
                  Key Execution Checkpoints
                </h3>
                <div className="space-y-2.5">
                  {selectedModule.key_checkpoints.map((cp, idx) => (
                    <div
                      key={idx}
                      className="flex items-start gap-3 p-3.5 rounded-xl bg-slate-950/70 border border-slate-800 text-sm text-slate-200"
                    >
                      <span className="w-5 h-5 rounded-full bg-emerald-500/20 text-emerald-400 text-xs font-bold flex items-center justify-center shrink-0 mt-0.5">
                        {idx + 1}
                      </span>
                      <p>{cp}</p>
                    </div>
                  ))}
                </div>
              </div>

              {/* Common Errors */}
              <div className="space-y-3 pt-2">
                <h3 className="text-sm font-bold text-amber-400 uppercase tracking-wider flex items-center gap-2">
                  <AlertTriangle className="w-4 h-4" />
                  Common Traps & Mechanical Faults
                </h3>
                <div className="space-y-2.5">
                  {selectedModule.common_errors.map((err, idx) => (
                    <div
                      key={idx}
                      className="p-3.5 rounded-xl bg-amber-500/10 border border-amber-500/30 text-sm text-amber-200 flex items-start gap-3"
                    >
                      <span className="w-1.5 h-1.5 rounded-full bg-amber-400 shrink-0 mt-2" />
                      <p>{err}</p>
                    </div>
                  ))}
                </div>
              </div>

              {/* Drills Hook */}
              {selectedModule.drills?.length > 0 && (
                <div className="pt-4 border-t border-slate-800 flex items-center justify-between">
                  <span className="text-xs text-slate-400">Master this module with practice drills</span>
                  <div className="flex gap-2">
                    {selectedModule.drills.map((dId, idx) => (
                      <button
                        key={idx}
                        onClick={() => onSelectDrill && onSelectDrill(dId)}
                        className="text-xs px-3 py-1.5 rounded-lg bg-sky-500/10 hover:bg-sky-500/20 text-sky-400 border border-sky-500/30 font-medium flex items-center gap-1.5 transition-colors"
                      >
                        Practice Drill #{idx + 1}
                        <ArrowRight className="w-3 h-3" />
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
