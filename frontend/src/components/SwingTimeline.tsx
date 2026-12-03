import React, { useState } from 'react';
import { Edit2, Check, Save, AlertTriangle } from 'lucide-react';
import type { Session, SwingPhaseKey, PhaseInfo } from '../types/golf';
import { PHASE_ORDER, PHASE_LABELS } from '../types/golf';
import { updateSessionPhases } from '../services/api';

interface SwingTimelineProps {
  session: Session;
  currentFrameIdx: number;
  onSelectPhase: (phaseKey: SwingPhaseKey, frameIdx: number) => void;
  onSessionUpdated: (updatedSession: Session) => void;
}

export const SwingTimeline: React.FC<SwingTimelineProps> = ({
  session,
  currentFrameIdx,
  onSelectPhase,
  onSessionUpdated
}) => {
  const [isEditMode, setIsEditMode] = useState(false);
  const [editedPhases, setEditedPhases] = useState<Record<string, PhaseInfo>>(session.phases || {});
  const [isSaving, setIsSaving] = useState(false);
  const [saveSuccess, setSaveSuccess] = useState(false);

  const totalFrames = session.total_frames || 1;
  const fps = session.fps || 30.0;

  // Determine which phase interval we are currently in
  const getCurrentActivePhase = (): SwingPhaseKey => {
    let activeKey: SwingPhaseKey = 'address';
    for (let i = 0; i < PHASE_ORDER.length; i++) {
      const key = PHASE_ORDER[i];
      const pInfo = session.phases?.[key];
      if (pInfo && currentFrameIdx >= pInfo.frame_index) {
        activeKey = key;
      }
    }
    return activeKey;
  };

  const activePhase = getCurrentActivePhase();

  const handleSetCurrentFrameForPhase = (phaseKey: SwingPhaseKey) => {
    const updated = {
      ...editedPhases,
      [phaseKey]: {
        ...editedPhases[phaseKey],
        frame_index: currentFrameIdx,
        timestamp: Number((currentFrameIdx / fps).toFixed(4)),
        method: 'manual_override',
        notes: 'Manually verified by user'
      }
    };
    setEditedPhases(updated);
  };

  const handleFrameInputChange = (phaseKey: SwingPhaseKey, value: number) => {
    const clamped = Math.max(0, Math.min(totalFrames - 1, value));
    const updated = {
      ...editedPhases,
      [phaseKey]: {
        ...editedPhases[phaseKey],
        frame_index: clamped,
        timestamp: Number((clamped / fps).toFixed(4)),
        method: 'manual_override'
      }
    };
    setEditedPhases(updated);
  };

  const handleSaveCorrections = async () => {
    try {
      setIsSaving(true);
      const updated = await updateSessionPhases(session.session_id, editedPhases);
      onSessionUpdated(updated);
      setSaveSuccess(true);
      setTimeout(() => {
        setSaveSuccess(false);
        setIsEditMode(false);
      }, 1500);
    } catch (err) {
      console.error('Failed to update phases:', err);
      alert('Failed to save manual phase adjustments.');
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="bg-slate-900 border border-slate-800 rounded-xl p-4 shadow-xl">
      {/* Header */}
      <div className="flex items-center justify-between mb-3">
        <div className="flex items-center space-x-2">
          <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">
            Swing Phase Navigation
          </span>
          <span className="text-[11px] px-2 py-0.5 rounded bg-slate-800 text-slate-300 font-mono">
            8 Key Positions
          </span>
        </div>

        <div className="flex items-center space-x-2">
          {!isEditMode ? (
            <button
              onClick={() => {
                setEditedPhases(session.phases || {});
                setIsEditMode(true);
              }}
              className="flex items-center space-x-1.5 px-2.5 py-1 rounded bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-medium transition-colors"
            >
              <Edit2 className="w-3.5 h-3.5" />
              <span>Correct Timestamps</span>
            </button>
          ) : (
            <div className="flex items-center space-x-2">
              <button
                onClick={() => setIsEditMode(false)}
                className="px-2.5 py-1 rounded bg-slate-800 hover:bg-slate-700 text-slate-400 text-xs transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={handleSaveCorrections}
                disabled={isSaving}
                className="flex items-center space-x-1 px-3 py-1 rounded bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs font-bold transition-colors"
              >
                {saveSuccess ? (
                  <>
                    <Check className="w-3.5 h-3.5" />
                    <span>Saved!</span>
                  </>
                ) : (
                  <>
                    <Save className="w-3.5 h-3.5" />
                    <span>{isSaving ? 'Saving...' : 'Save Changes'}</span>
                  </>
                )}
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Visual Timeline Bar with Pins */}
      <div className="relative w-full h-8 bg-slate-950 rounded-lg border border-slate-800 mb-4 px-2 flex items-center">
        {/* Progress bar fill up to current video scrubber */}
        <div 
          className="absolute left-0 top-0 bottom-0 bg-emerald-500/10 rounded-l-lg pointer-events-none"
          style={{ width: `${(currentFrameIdx / Math.max(1, totalFrames - 1)) * 100}%` }}
        />

        {/* Current Playhead Line */}
        <div 
          className="absolute top-0 bottom-0 w-0.5 bg-emerald-400 z-10 pointer-events-none shadow-sm"
          style={{ left: `${(currentFrameIdx / Math.max(1, totalFrames - 1)) * 100}%` }}
        />

        {/* Phase Keyframe Pins */}
        {PHASE_ORDER.map((key) => {
          const p = (isEditMode ? editedPhases : session.phases)?.[key];
          if (!p) return null;
          const pct = Math.min(100, Math.max(0, (p.frame_index / Math.max(1, totalFrames - 1)) * 100));
          const isSelected = activePhase === key;

          return (
            <div
              key={key}
              onClick={() => onSelectPhase(key, p.frame_index)}
              title={`${PHASE_LABELS[key]}: Frame ${p.frame_index} (${p.timestamp}s)`}
              className={`absolute top-1/2 -translate-y-1/2 -translate-x-1/2 w-4 h-4 rounded-full cursor-pointer flex items-center justify-center transition-transform hover:scale-125 z-20 ${
                isSelected
                  ? 'bg-emerald-400 ring-4 ring-emerald-400/20'
                  : key === 'impact'
                  ? 'bg-amber-400 ring-2 ring-amber-400/30'
                  : 'bg-slate-700 hover:bg-slate-500'
              }`}
              style={{ left: `${pct}%` }}
            >
              <div className="w-1.5 h-1.5 rounded-full bg-slate-950" />
            </div>
          );
        })}
      </div>

      {/* Phase Buttons / Editor Grid */}
      <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-2">
        {PHASE_ORDER.map((key) => {
          const p = (isEditMode ? editedPhases : session.phases)?.[key];
          const isSelected = activePhase === key;
          const frameIdx = p ? p.frame_index : 0;
          const isImpact = key === 'impact';

          return (
            <div
              key={key}
              className={`rounded-lg p-2.5 flex flex-col justify-between border transition-all ${
                isSelected
                  ? 'bg-emerald-950/40 border-emerald-500/50 shadow-sm'
                  : isImpact
                  ? 'bg-slate-950 border-amber-500/30 hover:border-amber-500/60'
                  : 'bg-slate-950/60 border-slate-800 hover:border-slate-700'
              }`}
            >
              <button
                type="button"
                onClick={() => p && onSelectPhase(key, frameIdx)}
                className="text-left w-full focus:outline-none"
              >
                <div className="flex items-center justify-between">
                  <span className={`text-[11px] font-bold ${
                    isSelected ? 'text-emerald-400' : isImpact ? 'text-amber-400' : 'text-slate-300'
                  }`}>
                    {PHASE_LABELS[key]}
                  </span>
                  {isImpact && (
                    <span className="text-[9px] px-1 py-0.2 rounded bg-amber-950 text-amber-400 border border-amber-800">
                      Approx
                    </span>
                  )}
                </div>
                <div className="mt-1 flex items-baseline space-x-1">
                  <span className="text-xs font-mono font-semibold text-slate-100">
                    F:{frameIdx}
                  </span>
                  <span className="text-[10px] font-mono text-slate-500">
                    ({p?.timestamp?.toFixed(2)}s)
                  </span>
                </div>
              </button>

              {/* Edit Controls when in Edit Mode */}
              {isEditMode && (
                <div className="mt-2 pt-2 border-t border-slate-800/80 flex flex-col space-y-1">
                  <button
                    onClick={() => handleSetCurrentFrameForPhase(key)}
                    className="w-full py-1 rounded bg-slate-800 hover:bg-slate-700 text-emerald-400 font-mono text-[10px] text-center"
                    title={`Set Frame ${currentFrameIdx} as ${PHASE_LABELS[key]}`}
                  >
                    Set to Curr (F:{currentFrameIdx})
                  </button>
                  <div className="flex items-center justify-between space-x-1">
                    <button
                      onClick={() => handleFrameInputChange(key, frameIdx - 1)}
                      className="px-1.5 py-0.5 rounded bg-slate-800 text-slate-300 text-[10px]"
                    >
                      -1
                    </button>
                    <input
                      type="number"
                      value={frameIdx}
                      onChange={(e) => handleFrameInputChange(key, parseInt(e.target.value, 10) || 0)}
                      className="w-12 text-center bg-slate-900 border border-slate-700 rounded text-[11px] font-mono text-slate-200 py-0.5"
                    />
                    <button
                      onClick={() => handleFrameInputChange(key, frameIdx + 1)}
                      className="px-1.5 py-0.5 rounded bg-slate-800 text-slate-300 text-[10px]"
                    >
                      +1
                    </button>
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* Phase 1 Impact Limitation Disclaimer */}
      <div className="mt-3 flex items-start space-x-2 text-[11px] text-slate-400 bg-slate-950/40 p-2 rounded-lg border border-slate-800/60">
        <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
        <span>
          <strong className="text-slate-300">Phase 1 Impact Detection Note:</strong> Impact position is approximated using kinematic hand velocity inflections. Phase 2 extension points will add high-speed clubhead and acoustic detection. Use manual timestamp correction if needed.
        </span>
      </div>
    </div>
  );
};
