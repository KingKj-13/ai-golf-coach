import React, { useState, useEffect } from 'react';
import { 
  Trophy, 
  CheckCircle, 
  ShieldCheck, 
  SplitSquareVertical
} from 'lucide-react';
import { getProLibrary } from '../services/api';
import type { ProSwingArchetype } from '../types/golf';

interface Props {
  onCompareWithPro?: (proArchetypeId: string) => void;
}

export const ProLibraryView: React.FC<Props> = ({ onCompareWithPro }) => {
  const [archetypes, setArchetypes] = useState<ProSwingArchetype[]>([]);
  const [selectedPro, setSelectedPro] = useState<ProSwingArchetype | null>(null);

  useEffect(() => {
    loadLibrary();
  }, []);

  const loadLibrary = async () => {
    try {
      const data = await getProLibrary();
      setArchetypes(data);
      if (data.length > 0) {
        setSelectedPro(data[0]);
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
          <div className="p-3 bg-indigo-500/10 border border-indigo-500/30 rounded-xl">
            <Trophy className="w-8 h-8 text-indigo-400" />
          </div>
          <div>
            <h1 className="text-2xl font-bold text-white flex items-center gap-2">
              Professional Reference Library
              <span className="text-xs px-2.5 py-0.5 rounded-full bg-indigo-500/20 text-indigo-300 border border-indigo-500/30 font-medium">
                7 Tour Reference Models
              </span>
            </h1>
            <p className="text-sm text-slate-400 mt-1">
              Benchmark your kinematic keyframes, tempo ratios, and attack angles against verified tour archetypes.
            </p>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Archetypes Selector List */}
        <div className="space-y-3">
          <h2 className="text-sm font-semibold uppercase tracking-wider text-slate-400 px-1">
            Tour Archetypes
          </h2>
          {archetypes.map(arc => {
            const isSelected = selectedPro?.id === arc.id;
            return (
              <button
                key={arc.id}
                onClick={() => setSelectedPro(arc)}
                className={`w-full p-4 rounded-xl border text-left transition-all ${
                  isSelected
                    ? 'bg-indigo-500/10 border-indigo-500/60 text-white shadow-md'
                    : 'bg-slate-900 border-slate-800 text-slate-400 hover:text-white hover:border-slate-700'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded bg-slate-800 text-indigo-400">
                    {arc.category}
                  </span>
                  <span className="text-xs font-mono font-bold text-amber-400">
                    {arc.tempo_ratio} Tempo
                  </span>
                </div>
                <p className="font-semibold text-sm mt-2 text-white">{arc.name}</p>
                <p className="text-xs text-slate-500 mt-1">
                  {arc.club_speed_mph} mph club • {arc.ball_speed_mph} mph ball
                </p>
              </button>
            );
          })}
        </div>

        {/* Selected Archetype Deep Dive */}
        <div className="lg:col-span-2">
          {selectedPro && (
            <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 sm:p-8 space-y-6">
              <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
                <div>
                  <span className="text-xs font-semibold uppercase tracking-wider text-indigo-400">
                    {selectedPro.category}
                  </span>
                  <h2 className="text-2xl font-bold text-white mt-1">
                    {selectedPro.name}
                  </h2>
                </div>

                {onCompareWithPro && (
                  <button
                    onClick={() => onCompareWithPro(selectedPro.id)}
                    className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold flex items-center gap-2 transition-all shadow-md shrink-0"
                  >
                    <SplitSquareVertical className="w-4 h-4" />
                    Compare Your Swing with this Pro
                  </button>
                )}
              </div>

              <p className="text-slate-300 text-sm leading-relaxed bg-slate-950/70 p-4 rounded-xl border border-slate-800">
                {selectedPro.description}
              </p>

              {/* Tour Telemetry Metrics */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div className="bg-slate-950/80 border border-slate-800/80 p-3.5 rounded-xl text-center">
                  <p className="text-[10px] text-slate-400 uppercase tracking-wider">Club Speed</p>
                  <p className="text-lg font-bold text-white mt-1">{selectedPro.club_speed_mph} mph</p>
                </div>
                <div className="bg-slate-950/80 border border-slate-800/80 p-3.5 rounded-xl text-center">
                  <p className="text-[10px] text-slate-400 uppercase tracking-wider">Smash Factor</p>
                  <p className="text-lg font-bold text-emerald-400 mt-1">{selectedPro.smash_factor}</p>
                </div>
                <div className="bg-slate-950/80 border border-slate-800/80 p-3.5 rounded-xl text-center">
                  <p className="text-[10px] text-slate-400 uppercase tracking-wider">Attack Angle</p>
                  <p className="text-lg font-bold text-sky-400 mt-1">{selectedPro.attack_angle_deg}</p>
                </div>
                <div className="bg-slate-950/80 border border-slate-800/80 p-3.5 rounded-xl text-center">
                  <p className="text-[10px] text-slate-400 uppercase tracking-wider">Tour Tempo</p>
                  <p className="text-lg font-bold text-amber-400 mt-1">{selectedPro.tempo_ratio}</p>
                </div>
              </div>

              {/* Key Biomechanical Characteristics */}
              <div className="space-y-3 pt-2">
                <h3 className="text-sm font-bold text-white uppercase tracking-wider flex items-center gap-2">
                  <ShieldCheck className="w-4 h-4 text-emerald-400" />
                  Key Movement Signature & Kinematics
                </h3>
                <div className="space-y-2">
                  {selectedPro.key_characteristics.map((char, idx) => (
                    <div
                      key={idx}
                      className="flex items-start gap-3 p-3 rounded-xl bg-slate-950/60 border border-slate-800 text-xs text-slate-200"
                    >
                      <CheckCircle className="w-4 h-4 text-indigo-400 shrink-0 mt-0.5" />
                      <p>{char}</p>
                    </div>
                  ))}
                </div>
              </div>

              {/* Phase Benchmarks Table */}
              <div className="space-y-3 pt-2">
                <h3 className="text-sm font-bold text-white uppercase tracking-wider">
                  Phase Angle Benchmarks
                </h3>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
                  {Object.entries(selectedPro.phase_benchmarks).map(([phase, angles]) => (
                    <div key={phase} className="bg-slate-950 border border-slate-800 p-3 rounded-xl space-y-1">
                      <p className="font-bold uppercase text-indigo-400">{phase}</p>
                      {Object.entries(angles).map(([k, v]) => (
                        <div key={k} className="flex justify-between text-slate-400 text-[11px]">
                          <span className="capitalize">{k.replace('_', ' ')}:</span>
                          <span className="text-slate-200 font-mono">{v}°</span>
                        </div>
                      ))}
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
