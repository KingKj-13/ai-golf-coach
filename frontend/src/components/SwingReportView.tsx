import React from 'react';
import { 
  FileText, 
  Printer, 
  ShieldCheck, 
  AlertTriangle, 
  CheckCircle2, 
  Layers, 
  Activity,
  Compass,
  ArrowLeft
} from 'lucide-react';
import type { Session } from '../types/golf';
import { PHASE_ORDER, PHASE_LABELS } from '../types/golf';

interface SwingReportViewProps {
  session: Session;
  onBackToVideo: () => void;
}

export const SwingReportView: React.FC<SwingReportViewProps> = ({ session, onBackToVideo }) => {
  const summary = session.metrics_summary || {};
  const postureObs = summary.posture_observations || [];
  const movementObs = summary.movement_observations || [];
  const unreliableNotes = summary.unreliable_notes || [];
  const phases = session.phases || {};
  const confidencePct = Math.round((session.detection_confidence || 0) * 100);
  const inFramePct = Math.round((session.in_frame_rate || 0) * 100);

  const handlePrint = () => {
    window.print();
  };

  return (
    <div className="max-w-5xl mx-auto space-y-6 pb-12 print:text-black print:bg-white">
      {/* Top action toolbar (hidden during print) */}
      <div className="flex items-center justify-between print:hidden">
        <button
          onClick={onBackToVideo}
          className="flex items-center space-x-2 px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-medium transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back to Video Player</span>
        </button>

        <button
          onClick={handlePrint}
          className="flex items-center space-x-2 px-4 py-1.5 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs font-bold transition-colors"
        >
          <Printer className="w-4 h-4" />
          <span>Print / Export PDF</span>
        </button>
      </div>

      {/* Main Report Card */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 sm:p-8 shadow-2xl space-y-6 print:border-none print:shadow-none print:p-0">
        {/* Report Header */}
        <div className="border-b border-slate-800 pb-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <div className="flex items-center space-x-3">
              <span className="p-2 rounded-lg bg-emerald-500/10 text-emerald-400 border border-emerald-500/30">
                <FileText className="w-6 h-6" />
              </span>
              <div>
                <h1 className="text-xl font-bold text-slate-100 font-sans tracking-tight">
                  Golf Swing Biomechanics Report
                </h1>
                <p className="text-xs text-slate-400 font-mono mt-0.5">
                  Session ID: {session.session_id} • Recorded: {new Date(session.recording_timestamp || Date.now()).toLocaleString()}
                </p>
              </div>
            </div>
          </div>

          <div className="flex items-center space-x-3">
            <div className="px-3 py-1.5 rounded-lg bg-slate-950 border border-slate-800 text-right">
              <span className="text-[10px] text-slate-500 uppercase font-semibold block">Camera Orientation</span>
              <span className="text-xs font-bold text-emerald-400 font-mono capitalize">
                {session.camera_orientation?.replace('_', ' ')}
              </span>
            </div>
            <div className="px-3 py-1.5 rounded-lg bg-slate-950 border border-slate-800 text-right">
              <span className="text-[10px] text-slate-500 uppercase font-semibold block">Capture Quality</span>
              <span className="text-xs font-bold text-slate-200 font-mono">
                {session.resolution_width}x{session.resolution_height} @ {session.fps}fps
              </span>
            </div>
          </div>
        </div>

        {/* Confidence & Framing Scorecard */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="bg-slate-950 border border-slate-800 rounded-xl p-4 flex items-center justify-between">
            <div>
              <span className="text-xs text-slate-400 font-medium block">Pose Detection Confidence</span>
              <span className="text-2xl font-bold font-mono text-emerald-400 mt-1 block">
                {confidencePct}%
              </span>
              <span className="text-[11px] text-slate-500">
                {confidencePct >= 80 ? 'High confidence tracking' : 'Moderate tracking quality'}
              </span>
            </div>
            <ShieldCheck className="w-8 h-8 text-emerald-500/40" />
          </div>

          <div className="bg-slate-950 border border-slate-800 rounded-xl p-4 flex items-center justify-between">
            <div>
              <span className="text-xs text-slate-400 font-medium block">In-Frame Continuity Rate</span>
              <span className="text-2xl font-bold font-mono text-cyan-400 mt-1 block">
                {inFramePct}%
              </span>
              <span className="text-[11px] text-slate-500">
                {inFramePct >= 80 ? 'Subject fully within camera margins' : 'Marginal boundary clipping detected'}
              </span>
            </div>
            <Layers className="w-8 h-8 text-cyan-500/40" />
          </div>
        </div>

        {/* 1. Swing Phases Section */}
        <div className="space-y-3">
          <h2 className="text-sm font-bold uppercase tracking-wider text-slate-300 flex items-center space-x-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-400" />
            <span>1. Detected Swing Keyframe Phases</span>
          </h2>
          <div className="border border-slate-800 rounded-xl overflow-hidden bg-slate-950">
            <table className="w-full text-left text-xs font-mono">
              <thead className="bg-slate-900/80 text-slate-400 border-b border-slate-800 text-[11px]">
                <tr>
                  <th className="p-3">Phase Position</th>
                  <th className="p-3">Frame Index</th>
                  <th className="p-3">Timestamp</th>
                  <th className="p-3">Detection Confidence</th>
                  <th className="p-3">Detection Method</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/60 text-slate-300">
                {PHASE_ORDER.map((key) => {
                  const p = phases[key];
                  if (!p) return null;
                  return (
                    <tr key={key} className="hover:bg-slate-900/30">
                      <td className="p-3 font-sans font-bold text-slate-200">{PHASE_LABELS[key]}</td>
                      <td className="p-3 text-emerald-400">Frame {p.frame_index}</td>
                      <td className="p-3">{p.timestamp?.toFixed(3)}s</td>
                      <td className="p-3">{Math.round((p.confidence || 0.8) * 100)}%</td>
                      <td className="p-3 text-slate-400 capitalize">
                        {p.method?.replace(/_/g, ' ') || 'Kinematic Trajectory'}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>

        {/* 2. Available Biomechanical Measurements Table */}
        <div className="space-y-3">
          <h2 className="text-sm font-bold uppercase tracking-wider text-slate-300 flex items-center space-x-2">
            <Activity className="w-4 h-4 text-cyan-400" />
            <span>2. Keyframe Biomechanical Angle Measurements</span>
          </h2>
          <div className="border border-slate-800 rounded-xl overflow-hidden bg-slate-950">
            <table className="w-full text-left text-xs font-mono">
              <thead className="bg-slate-900/80 text-slate-400 border-b border-slate-800 text-[11px]">
                <tr>
                  <th className="p-3 font-sans">Biomechanical Metric</th>
                  <th className="p-3">Address</th>
                  <th className="p-3">Top</th>
                  <th className="p-3">Impact (Est.)</th>
                  <th className="p-3">Finish</th>
                  <th className="p-3 font-sans">Measurement Plane</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/60 text-slate-300">
                <tr>
                  <td className="p-3 font-sans font-medium text-slate-300">Spine Inclination</td>
                  <td className="p-3">{summary.phase_metrics?.address?.angles?.spine_inclination ?? '--'}°</td>
                  <td className="p-3">{summary.phase_metrics?.top?.angles?.spine_inclination ?? '--'}°</td>
                  <td className="p-3">{summary.phase_metrics?.impact?.angles?.spine_inclination ?? '--'}°</td>
                  <td className="p-3">{summary.phase_metrics?.finish?.angles?.spine_inclination ?? '--'}°</td>
                  <td className="p-3 text-slate-400 font-sans">Sagittal/Frontal 2D</td>
                </tr>
                <tr>
                  <td className="p-3 font-sans font-medium text-slate-300">Shoulder Tilt</td>
                  <td className="p-3">{summary.phase_metrics?.address?.angles?.shoulder_tilt ?? '--'}°</td>
                  <td className="p-3">{summary.phase_metrics?.top?.angles?.shoulder_tilt ?? '--'}°</td>
                  <td className="p-3">{summary.phase_metrics?.impact?.angles?.shoulder_tilt ?? '--'}°</td>
                  <td className="p-3">{summary.phase_metrics?.finish?.angles?.shoulder_tilt ?? '--'}°</td>
                  <td className="p-3 text-slate-400 font-sans">Frontal 2D</td>
                </tr>
                <tr>
                  <td className="p-3 font-sans font-medium text-slate-300">Lead Knee Flexion</td>
                  <td className="p-3">{summary.phase_metrics?.address?.angles?.left_knee_flexion ?? '--'}°</td>
                  <td className="p-3">{summary.phase_metrics?.top?.angles?.left_knee_flexion ?? '--'}°</td>
                  <td className="p-3">{summary.phase_metrics?.impact?.angles?.left_knee_flexion ?? '--'}°</td>
                  <td className="p-3">{summary.phase_metrics?.finish?.angles?.left_knee_flexion ?? '--'}°</td>
                  <td className="p-3 text-slate-400 font-sans">Joint Interior</td>
                </tr>
                <tr>
                  <td className="p-3 font-sans font-medium text-slate-300">Trail Knee Flexion</td>
                  <td className="p-3">{summary.phase_metrics?.address?.angles?.right_knee_flexion ?? '--'}°</td>
                  <td className="p-3">{summary.phase_metrics?.top?.angles?.right_knee_flexion ?? '--'}°</td>
                  <td className="p-3">{summary.phase_metrics?.impact?.angles?.right_knee_flexion ?? '--'}°</td>
                  <td className="p-3">{summary.phase_metrics?.finish?.angles?.right_knee_flexion ?? '--'}°</td>
                  <td className="p-3 text-slate-400 font-sans">Joint Interior</td>
                </tr>
                <tr>
                  <td className="p-3 font-sans font-medium text-slate-300">Lead Arm Flexion</td>
                  <td className="p-3">{summary.phase_metrics?.address?.angles?.left_elbow_flexion ?? '--'}°</td>
                  <td className="p-3">{summary.phase_metrics?.top?.angles?.left_elbow_flexion ?? '--'}°</td>
                  <td className="p-3">{summary.phase_metrics?.impact?.angles?.left_elbow_flexion ?? '--'}°</td>
                  <td className="p-3">{summary.phase_metrics?.finish?.angles?.left_elbow_flexion ?? '--'}°</td>
                  <td className="p-3 text-slate-400 font-sans">Elbow Extension</td>
                </tr>
                <tr>
                  <td className="p-3 font-sans font-medium text-slate-300">Shoulder Rotation Proxy</td>
                  <td className="p-3">{summary.phase_metrics?.address?.angles?.shoulder_rotation_proxy ?? '--'}°</td>
                  <td className="p-3">{summary.phase_metrics?.top?.angles?.shoulder_rotation_proxy ?? '--'}°</td>
                  <td className="p-3">{summary.phase_metrics?.impact?.angles?.shoulder_rotation_proxy ?? '--'}°</td>
                  <td className="p-3">{summary.phase_metrics?.finish?.angles?.shoulder_rotation_proxy ?? '--'}°</td>
                  <td className="p-3 text-slate-400 font-sans">X-Z Plane Projection</td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>

        {/* 3. Objective Posture & Movement Observations */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {/* Posture Observations */}
          <div className="bg-slate-950 border border-slate-800 rounded-xl p-4 space-y-2">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-300 flex items-center space-x-1.5">
              <Compass className="w-3.5 h-3.5 text-emerald-400" />
              <span>3. Objective Posture Observations</span>
            </h3>
            <ul className="space-y-1.5 text-xs text-slate-400 list-disc list-inside">
              {postureObs.map((obs, idx) => (
                <li key={idx} className="leading-relaxed">{obs}</li>
              ))}
            </ul>
          </div>

          {/* Movement Observations */}
          <div className="bg-slate-950 border border-slate-800 rounded-xl p-4 space-y-2">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-300 flex items-center space-x-1.5">
              <Activity className="w-3.5 h-3.5 text-cyan-400" />
              <span>4. Objective Movement Observations</span>
            </h3>
            <ul className="space-y-1.5 text-xs text-slate-400 list-disc list-inside">
              {movementObs.map((obs, idx) => (
                <li key={idx} className="leading-relaxed">{obs}</li>
              ))}
            </ul>
          </div>
        </div>

        {/* 5. Missing or Unreliable Measurements / Limitations */}
        <div className="bg-slate-950/80 border border-amber-900/30 rounded-xl p-4 space-y-2">
          <h3 className="text-xs font-bold uppercase tracking-wider text-amber-400 flex items-center space-x-1.5">
            <AlertTriangle className="w-4 h-4 text-amber-400" />
            <span>5. Technical Caveats & Measurement Limitations</span>
          </h3>
          <p className="text-xs text-slate-400 leading-relaxed">
            Phase 1 operates on a single stationary camera. The following measurements have inherent limitations in 2D projection:
          </p>
          <ul className="space-y-1 text-xs text-slate-400 list-disc list-inside">
            {unreliableNotes.map((note, idx) => (
              <li key={idx}>{note}</li>
            ))}
            <li>Impact timing is an approximation derived from body wrist kinematic reversals; clubhead contact cannot be definitively confirmed without Phase 2 high-frame-rate club tracking.</li>
            <li>Rotation values are 2D projected approximations and should not be used as clinical 3D skeletal data.</li>
          </ul>
        </div>
      </div>
    </div>
  );
};
