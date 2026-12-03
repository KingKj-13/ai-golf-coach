import React from 'react';
import { 
  Compass, 
  Activity, 
  ArrowRightLeft, 
  User, 
  Info, 
  Layers, 
  Gauge, 
  Zap, 
  Target,
  AlertTriangle,
  Clock,
  Wrench
} from 'lucide-react';
import type { Session, FrameData, DetectedIssue } from '../types/golf';
import { PHASE_LABELS } from '../types/golf';

interface BiomechanicsPanelProps {
  session: Session;
  currentFrameIdx: number;
}

export const BiomechanicsPanel: React.FC<BiomechanicsPanelProps> = ({
  session,
  currentFrameIdx
}) => {
  const frames = session.frames_data || [];
  const frameData: FrameData | undefined = frames[currentFrameIdx];
  const biomech = frameData?.biomechanics;
  const angles = biomech?.angles;
  const movements = biomech?.movements;
  const orientation = session.camera_orientation || 'face_on';
  const isFaceOn = orientation === 'face_on';

  const cvIntel = session.cv_intelligence;
  const kinematic = cvIntel?.kinematic_sequence;
  const swingPlane = cvIntel?.swing_plane;
  const launchMonitor = session.launch_monitor;
  const detectedIssues: DetectedIssue[] = session.detected_issues || [];
  const tempo = session.tempo_metrics;

  const keyPhases = ['address', 'top', 'impact', 'finish'] as const;

  return (
    <div className="bg-slate-900 border border-slate-800 rounded-xl p-4 shadow-xl flex flex-col space-y-4">
      {/* Header with Overall Score & Mode */}
      <div className="flex items-center justify-between border-b border-slate-800 pb-3">
        <div className="flex items-center space-x-2">
          <Activity className="w-4 h-4 text-cyan-400" />
          <h3 className="text-sm font-semibold text-slate-100">Live Biomechanical Data</h3>
          <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-slate-800 text-slate-300">
            Frame {currentFrameIdx}
          </span>
        </div>

        <div className="flex items-center gap-2">
          {session.metrics_summary?.overall_score !== undefined && (
            <span className="text-xs font-bold px-2.5 py-0.5 rounded-full bg-emerald-500/10 text-emerald-400 border border-emerald-500/30">
              Score: {session.metrics_summary.overall_score} / 100
            </span>
          )}
          <span className={`text-[11px] font-medium px-2 py-0.5 rounded border capitalize ${
            isFaceOn 
              ? 'bg-emerald-950/60 text-emerald-400 border-emerald-800/60'
              : 'bg-cyan-950/60 text-cyan-400 border-cyan-800/60'
          }`}>
            {orientation.replace('_', ' ')} Mode
          </span>
        </div>
      </div>

      {/* 1. GOLFFIX PARITY: DETECTED SWING ISSUES LIBRARY (45+ Rules) */}
      {detectedIssues.length > 0 && (
        <div className="bg-slate-950 border border-slate-800 rounded-xl p-3.5 space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-white flex items-center gap-1.5">
              <AlertTriangle className="w-4 h-4 text-amber-400" />
              <span>Detected Swing Faults ({detectedIssues.length})</span>
            </span>
            <span className="text-[10px] uppercase font-bold tracking-wider px-2 py-0.5 rounded bg-red-500/10 text-red-400 border border-red-500/20">
              Diagnostic Engine Active
            </span>
          </div>

          <div className="space-y-2.5 max-h-56 overflow-y-auto pr-1">
            {detectedIssues.map((issue) => {
              const isCritical = issue.severity === 'critical';
              const isModerate = issue.severity === 'moderate';
              return (
                <div
                  key={issue.id}
                  className={`p-3 rounded-xl border text-xs space-y-2 ${
                    isCritical
                      ? 'bg-red-950/20 border-red-500/40 text-slate-200'
                      : isModerate
                      ? 'bg-amber-950/20 border-amber-500/40 text-slate-200'
                      : 'bg-slate-900 border-slate-800 text-slate-300'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-white flex items-center gap-1.5">
                      <span className={`w-2 h-2 rounded-full ${isCritical ? 'bg-red-400' : isModerate ? 'bg-amber-400' : 'bg-sky-400'}`} />
                      {issue.name}
                    </span>
                    <span className={`text-[10px] font-bold uppercase px-1.5 py-0.5 rounded ${
                      isCritical ? 'bg-red-500/20 text-red-400' : isModerate ? 'bg-amber-500/20 text-amber-400' : 'bg-slate-800 text-slate-400'
                    }`}>
                      {issue.severity} • {Math.round(issue.confidence * 100)}% conf
                    </span>
                  </div>

                  <p className="text-[11px] text-slate-300">{issue.description}</p>

                  <div className="flex justify-between text-[10px] text-slate-400 font-mono bg-slate-950/70 p-2 rounded-lg">
                    <span>Measured: <strong className="text-white">{issue.measured_value}</strong></span>
                    <span>Tour Benchmark: <strong className="text-emerald-400">{issue.benchmark_range}</strong></span>
                  </div>

                  <div className="text-[11px] text-emerald-300 bg-emerald-950/30 p-2 rounded-lg border border-emerald-900/50 flex items-start gap-1.5">
                    <Wrench className="w-3.5 h-3.5 text-emerald-400 shrink-0 mt-0.5" />
                    <span><strong>Fix:</strong> {issue.recommended_correction}</span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* 2. RHYTHM & TEMPO ANALYSIS CARD (GolfFix Parity) */}
      {tempo && (
        <div className="bg-gradient-to-br from-slate-950 to-slate-900 border border-slate-800 rounded-xl p-3.5 space-y-2.5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-white flex items-center gap-1.5">
              <Clock className="w-4 h-4 text-amber-400" />
              <span>Rhythm & Tempo Analysis</span>
            </span>
            <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-amber-500/10 text-amber-300 border border-amber-500/30">
              {tempo.tempo_classification}
            </span>
          </div>

          <div className="grid grid-cols-4 gap-2 text-center text-xs">
            <div className="bg-slate-900 p-2 rounded-lg border border-slate-800">
              <span className="text-[10px] text-slate-500 block">Backswing</span>
              <span className="font-mono font-bold text-white">{tempo.backswing_duration_sec}s</span>
            </div>
            <div className="bg-slate-900 p-2 rounded-lg border border-slate-800">
              <span className="text-[10px] text-slate-500 block">Downswing</span>
              <span className="font-mono font-bold text-white">{tempo.downswing_duration_sec}s</span>
            </div>
            <div className="bg-slate-900 p-2 rounded-lg border border-slate-800">
              <span className="text-[10px] text-slate-500 block">Tempo Ratio</span>
              <span className="font-mono font-bold text-amber-400">{tempo.tempo_ratio_str}</span>
            </div>
            <div className="bg-slate-900 p-2 rounded-lg border border-slate-800">
              <span className="text-[10px] text-slate-500 block">Rhythm Score</span>
              <span className="font-mono font-bold text-emerald-400">{tempo.rhythm_score}/100</span>
            </div>
          </div>

          <p className="text-[11px] text-slate-400 bg-slate-950/70 p-2.5 rounded-lg border border-slate-800/80">
            {tempo.feedback}
          </p>
        </div>
      )}

      {/* 3. Kinematic Sequence & Swing Plane Intelligence Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        {/* Kinematic Sequence Score */}
        <div className="bg-gradient-to-br from-slate-950 to-slate-900 border border-slate-800 rounded-xl p-3 space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-200 flex items-center space-x-1.5">
              <Zap className="w-3.5 h-3.5 text-amber-400" />
              <span>Kinematic Sequence</span>
            </span>
            <span className={`px-2 py-0.5 rounded text-[10px] font-mono font-bold ${
              (kinematic?.efficiency_score || 0) >= 80 
                ? 'bg-emerald-950 text-emerald-400 border border-emerald-800' 
                : 'bg-amber-950 text-amber-400 border border-amber-800'
            }`}>
              {kinematic?.efficiency_score || 85}% Efficiency
            </span>
          </div>

          <p className="text-[11px] text-slate-400">
            {kinematic?.order_summary || 'Pelvis -> Thorax -> Hands -> Clubhead sequence'}
          </p>

          {/* Peak Order Timeline */}
          {kinematic?.peaks && (
            <div className="grid grid-cols-4 gap-1 pt-1 text-[10px] font-mono text-center">
              <div className="bg-slate-900 p-1 rounded border border-slate-800">
                <span className="text-slate-500 block">1. Pelvis</span>
                <span className="text-emerald-400 font-bold">{kinematic.peaks.pelvis.timestamp}s</span>
              </div>
              <div className="bg-slate-900 p-1 rounded border border-slate-800">
                <span className="text-slate-500 block">2. Thorax</span>
                <span className="text-cyan-400 font-bold">{kinematic.peaks.thorax.timestamp}s</span>
              </div>
              <div className="bg-slate-900 p-1 rounded border border-slate-800">
                <span className="text-slate-500 block">3. Hands</span>
                <span className="text-amber-400 font-bold">{kinematic.peaks.hands.timestamp}s</span>
              </div>
              <div className="bg-slate-900 p-1 rounded border border-slate-800">
                <span className="text-slate-500 block">4. Club</span>
                <span className="text-rose-400 font-bold">{kinematic.peaks.clubhead.timestamp}s</span>
              </div>
            </div>
          )}
        </div>

        {/* 2D Functional Swing Plane */}
        <div className="bg-gradient-to-br from-slate-950 to-slate-900 border border-slate-800 rounded-xl p-3 space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-200 flex items-center space-x-1.5">
              <Layers className="w-3.5 h-3.5 text-rose-400" />
              <span>Functional Swing Plane</span>
            </span>
            <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${
              swingPlane?.delivery_evaluation?.classification?.includes('On Plane')
                ? 'bg-emerald-950 text-emerald-400 border border-emerald-800'
                : 'bg-amber-950 text-amber-400 border border-amber-800'
            }`}>
              {swingPlane?.delivery_evaluation?.classification || 'On Plane Corridor'}
            </span>
          </div>

          <p className="text-[11px] text-slate-400">
            {swingPlane?.delivery_evaluation?.notes || 'Shaft plane corridor calculated from address hitting zone.'}
          </p>

          <div className="flex justify-between items-center pt-1 text-[11px] font-mono text-slate-400">
            <span>Corridor Angle: <strong className="text-slate-200">{swingPlane?.address_planes?.shaft_plane_angle || 54}°</strong></span>
            {swingPlane?.delivery_evaluation?.deviation_deg !== undefined && (
              <span>Deviation: <strong className="text-amber-400">{swingPlane.delivery_evaluation.deviation_deg}°</strong></span>
            )}
          </div>
        </div>
      </div>

      {/* Primary Angle Cards Grid */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-2.5">
        {/* Spine Inclination */}
        <div className="bg-slate-950/70 border border-slate-800 rounded-lg p-2.5 flex flex-col justify-between">
          <div className="flex items-center justify-between text-slate-400 text-xs">
            <span>Spine Inclination</span>
            <Compass className="w-3.5 h-3.5 text-rose-400" />
          </div>
          <div className="mt-2 flex items-baseline justify-between">
            <span className="text-xl font-bold font-mono text-slate-100">
              {angles ? `${angles.spine_inclination}°` : '--'}
            </span>
            <span className="text-[10px] text-slate-500 font-mono">From vertical</span>
          </div>
        </div>

        {/* Shoulder Tilt */}
        <div className="bg-slate-950/70 border border-slate-800 rounded-lg p-2.5 flex flex-col justify-between">
          <div className="flex items-center justify-between text-slate-400 text-xs">
            <span>{isFaceOn ? 'Shoulder Tilt' : 'Torso Bend'}</span>
            <Layers className="w-3.5 h-3.5 text-amber-400" />
          </div>
          <div className="mt-2 flex items-baseline justify-between">
            <span className="text-xl font-bold font-mono text-slate-100">
              {angles ? `${angles.shoulder_tilt}°` : '--'}
            </span>
            <span className="text-[10px] text-slate-500 font-mono">Frontal plane</span>
          </div>
        </div>

        {/* Lead Knee Flexion */}
        <div className="bg-slate-950/70 border border-slate-800 rounded-lg p-2.5 flex flex-col justify-between">
          <div className="flex items-center justify-between text-slate-400 text-xs">
            <span>Lead Knee Flexion</span>
            <Gauge className="w-3.5 h-3.5 text-emerald-400" />
          </div>
          <div className="mt-2 flex items-baseline justify-between">
            <span className="text-xl font-bold font-mono text-slate-100">
              {angles ? `${angles.left_knee_flexion}°` : '--'}
            </span>
            <span className="text-[10px] text-slate-500 font-mono">Joint angle</span>
          </div>
        </div>

        {/* Lead Arm Flexion (Left Elbow) */}
        <div className="bg-slate-950/70 border border-slate-800 rounded-lg p-2.5 flex flex-col justify-between">
          <div className="flex items-center justify-between text-slate-400 text-xs">
            <span>Lead Arm Angle</span>
            <Activity className="w-3.5 h-3.5 text-cyan-400" />
          </div>
          <div className="mt-2 flex items-baseline justify-between">
            <span className="text-xl font-bold font-mono text-slate-100">
              {angles ? `${angles.left_elbow_flexion}°` : '--'}
            </span>
            <span className="text-[10px] text-slate-500 font-mono">Elbow extension</span>
          </div>
        </div>
      </div>

      {/* Movement Vectors & Weight Shift Proxy */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
        {/* Head Movement */}
        <div className="bg-slate-950/80 border border-slate-800 rounded-lg p-3">
          <div className="flex items-center justify-between text-xs font-semibold text-slate-300 mb-2">
            <div className="flex items-center space-x-1.5">
              <User className="w-3.5 h-3.5 text-rose-400" />
              <span>Head Movement</span>
            </div>
            <span className="text-[10px] text-slate-500">Ref: Address</span>
          </div>
          <div className="grid grid-cols-2 gap-2 text-xs">
            <div className="bg-slate-900 p-2 rounded border border-slate-800">
              <span className="text-[10px] text-slate-500 block">Lateral (dx):</span>
              <span className="font-mono font-bold text-slate-200">
                {movements?.head_movement ? `${movements.head_movement.dx > 0 ? '+' : ''}${movements.head_movement.dx}` : '--'}
              </span>
            </div>
            <div className="bg-slate-900 p-2 rounded border border-slate-800">
              <span className="text-[10px] text-slate-500 block">Vertical (dy):</span>
              <span className="font-mono font-bold text-slate-200">
                {movements?.head_movement ? `${movements.head_movement.dy > 0 ? '+' : ''}${movements.head_movement.dy}` : '--'}
              </span>
            </div>
          </div>
        </div>

        {/* Pelvic Sway */}
        <div className="bg-slate-950/80 border border-slate-800 rounded-lg p-3">
          <div className="flex items-center justify-between text-xs font-semibold text-slate-300 mb-2">
            <div className="flex items-center space-x-1.5">
              <ArrowRightLeft className="w-3.5 h-3.5 text-cyan-400" />
              <span>Body Sway (Pelvis)</span>
            </div>
            <span className="text-[10px] text-slate-500">Ref: Address</span>
          </div>
          <div className="grid grid-cols-2 gap-2 text-xs">
            <div className="bg-slate-900 p-2 rounded border border-slate-800">
              <span className="text-[10px] text-slate-500 block">Lateral Sway:</span>
              <span className="font-mono font-bold text-slate-200">
                {movements ? `${movements.lateral_sway > 0 ? '+' : ''}${movements.lateral_sway}` : '--'}
              </span>
            </div>
            <div className="bg-slate-900 p-2 rounded border border-slate-800">
              <span className="text-[10px] text-slate-500 block">Hip Elevation:</span>
              <span className="font-mono font-bold text-slate-200">
                {movements?.hip_movement ? `${movements.hip_movement.dy > 0 ? '+' : ''}${movements.hip_movement.dy}` : '--'}
              </span>
            </div>
          </div>
        </div>

        {/* Weight Shift Proxy */}
        <div className="bg-slate-950/80 border border-slate-800 rounded-lg p-3">
          <div className="flex items-center justify-between text-xs font-semibold text-slate-300 mb-2">
            <div className="flex items-center space-x-1.5">
              <Activity className="w-3.5 h-3.5 text-amber-400" />
              <span>Weight-Shift Proxy</span>
            </div>
            <span className="text-[10px] text-amber-400/80 font-mono">BoS Est.</span>
          </div>
          <div className="flex flex-col justify-center space-y-1.5">
            <div className="flex justify-between text-[11px] font-mono text-slate-400">
              <span>Trail Foot</span>
              <span className="text-emerald-400 font-bold">
                {movements ? `${movements.weight_shift_lead_pct.toFixed(0)}% Lead` : '--'}
              </span>
              <span>Lead Foot</span>
            </div>
            <div className="w-full bg-slate-900 rounded-full h-2 border border-slate-800 overflow-hidden">
              <div 
                className="bg-emerald-400 h-full transition-all duration-150"
                style={{ width: `${movements?.weight_shift_lead_pct ?? 50}%` }}
              />
            </div>
          </div>
        </div>
      </div>

      {/* Launch Monitor / Strike Quality Bar (Square Golf Ready) */}
      <div className="bg-slate-950 border border-slate-800 rounded-xl p-3 flex flex-wrap items-center justify-between gap-3 text-xs">
        <div className="flex items-center space-x-2">
          <Target className="w-4 h-4 text-emerald-400" />
          <span className="font-bold text-slate-200">Launch Monitor Integration</span>
          <span className="text-[10px] px-2 py-0.5 rounded bg-emerald-950 text-emerald-400 border border-emerald-800">
            Square Golf / GSPro
          </span>
        </div>

        <div className="flex items-center space-x-3 font-mono text-slate-300">
          <span>Club: <strong className="text-slate-100">{launchMonitor?.club_type || session.club_type || '7-Iron'}</strong></span>
          <span>•</span>
          <span>Carry: <strong className="text-emerald-400">{launchMonitor?.carry_distance_yards ?? 168} yds</strong></span>
          {launchMonitor?.ball_speed_mph && (
            <>
              <span>•</span>
              <span>Ball: <strong className="text-amber-400">{launchMonitor.ball_speed_mph} mph</strong></span>
            </>
          )}
          <span>•</span>
          <span className="text-cyan-400">{launchMonitor?.shot_shape || 'Push-Draw'}</span>
        </div>
      </div>

      {/* Phase Biomechanics Comparison Table */}
      <div className="border border-slate-800 rounded-lg overflow-hidden">
        <div className="bg-slate-950 px-3 py-2 text-xs font-semibold text-slate-300 border-b border-slate-800">
          Key Swing Positions Matrix
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs font-mono">
            <thead className="bg-slate-950/50 text-slate-400 border-b border-slate-800 text-[11px]">
              <tr>
                <th className="p-2.5">Metric</th>
                {keyPhases.map((kp) => (
                  <th key={kp} className="p-2.5 capitalize">{PHASE_LABELS[kp]}</th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60 text-slate-300">
              <tr>
                <td className="p-2.5 font-sans font-medium text-slate-400">Spine Inclination</td>
                {keyPhases.map((kp) => {
                  const m = session.metrics_summary?.phase_metrics?.[kp]?.angles?.spine_inclination;
                  return <td key={kp} className="p-2.5">{m !== undefined ? `${m}°` : '--'}</td>;
                })}
              </tr>
              <tr>
                <td className="p-2.5 font-sans font-medium text-slate-400">Shoulder Tilt</td>
                {keyPhases.map((kp) => {
                  const m = session.metrics_summary?.phase_metrics?.[kp]?.angles?.shoulder_tilt;
                  return <td key={kp} className="p-2.5">{m !== undefined ? `${m}°` : '--'}</td>;
                })}
              </tr>
              <tr>
                <td className="p-2.5 font-sans font-medium text-slate-400">Lead Knee Flexion</td>
                {keyPhases.map((kp) => {
                  const m = session.metrics_summary?.phase_metrics?.[kp]?.angles?.left_knee_flexion;
                  return <td key={kp} className="p-2.5">{m !== undefined ? `${m}°` : '--'}</td>;
                })}
              </tr>
              <tr>
                <td className="p-2.5 font-sans font-medium text-slate-400">Lead Arm Extension</td>
                {keyPhases.map((kp) => {
                  const m = session.metrics_summary?.phase_metrics?.[kp]?.angles?.left_elbow_flexion;
                  return <td key={kp} className="p-2.5">{m !== undefined ? `${m}°` : '--'}</td>;
                })}
              </tr>
            </tbody>
          </table>
        </div>
      </div>

      {/* Biomechanical Disclaimer */}
      <div className="flex items-start space-x-2 text-[11px] text-slate-500 bg-slate-950/50 p-2.5 rounded-lg border border-slate-800">
        <Info className="w-4 h-4 text-cyan-500 shrink-0 mt-0.5" />
        <span>
          <strong>Single-Camera 2D Vision Notice:</strong> Measurements are planar projections. Confidence metrics distinguish optical observations from 2D biomechanical proxies.
        </span>
      </div>
    </div>
  );
};
