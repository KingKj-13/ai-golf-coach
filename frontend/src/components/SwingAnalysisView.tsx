import React, { useState } from 'react';
import type { Session, SwingPhaseKey } from '../types/golf';
import { VideoPlayer } from './VideoPlayer';
import { SwingTimeline } from './SwingTimeline';
import { BiomechanicsPanel } from './BiomechanicsPanel';
import { SwingReportView } from './SwingReportView';
import { DrivingRangeView } from './DrivingRangeView';
import { FileText, Video as VideoIcon, Target } from 'lucide-react';

interface SwingAnalysisViewProps {
  session: Session;
  onSessionUpdated: (updatedSession: Session) => void;
}

export const SwingAnalysisView: React.FC<SwingAnalysisViewProps> = ({
  session,
  onSessionUpdated
}) => {
  const [currentFrameIdx, setCurrentFrameIdx] = useState<number>(() => {
    return session.phases?.address?.frame_index ?? 0;
  });
  const [activeTab, setActiveTab] = useState<'interactive' | 'range' | 'report'>('interactive');
  const [loopSegment, setLoopSegment] = useState<{ start: number; end: number } | null>(null);

  const handleSelectPhase = (phaseKey: SwingPhaseKey, frameIdx: number) => {
    setCurrentFrameIdx(frameIdx);

    const phases = session.phases || {};
    const keys: SwingPhaseKey[] = ['address', 'takeaway', 'backswing', 'top', 'downswing', 'impact', 'follow_through', 'finish'];
    const currPos = keys.indexOf(phaseKey);
    const nextKey = keys[currPos + 1];
    if (nextKey && phases[nextKey]) {
      setLoopSegment({
        start: frameIdx,
        end: phases[nextKey].frame_index
      });
    } else {
      setLoopSegment(null);
    }
  };

  return (
    <div className="max-w-7xl mx-auto space-y-4 pb-12">
      {/* Top Toggle Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-800 pb-3">
        <div className="flex items-center space-x-2">
          <button
            onClick={() => setActiveTab('interactive')}
            className={`flex items-center space-x-2 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
              activeTab === 'interactive'
                ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <VideoIcon className="w-3.5 h-3.5" />
            <span>Interactive Video & Biomechanics</span>
          </button>

          <button
            onClick={() => setActiveTab('range')}
            className={`flex items-center space-x-2 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
              activeTab === 'range'
                ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <Target className="w-3.5 h-3.5" />
            <span>2D Driving Range & Dispersion</span>
          </button>

          <button
            onClick={() => setActiveTab('report')}
            className={`flex items-center space-x-2 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
              activeTab === 'report'
                ? 'bg-cyan-500/20 text-cyan-400 border border-cyan-500/30'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <FileText className="w-3.5 h-3.5" />
            <span>Structured Swing Report</span>
          </button>
        </div>

        <div className="text-xs text-slate-400 font-mono">
          Session: <span className="text-slate-200 font-semibold">{session.name}</span>
        </div>
      </div>

      {activeTab === 'report' ? (
        <SwingReportView
          session={session}
          onBackToVideo={() => setActiveTab('interactive')}
        />
      ) : activeTab === 'range' ? (
        <DrivingRangeView
          session={session}
          onSessionUpdated={onSessionUpdated}
        />
      ) : (
        /* Main Interactive Analysis Layout: Video & Timeline on Left, Biomechanics on Right */
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          <div className="lg:col-span-7 space-y-4">
            <VideoPlayer
              session={session}
              currentFrameIdx={currentFrameIdx}
              onFrameChange={setCurrentFrameIdx}
              loopSegment={loopSegment}
            />

            <SwingTimeline
              session={session}
              currentFrameIdx={currentFrameIdx}
              onSelectPhase={handleSelectPhase}
              onSessionUpdated={onSessionUpdated}
            />
          </div>

          <div className="lg:col-span-5 space-y-4">
            <BiomechanicsPanel
              session={session}
              currentFrameIdx={currentFrameIdx}
            />
          </div>
        </div>
      )}
    </div>
  );
};
