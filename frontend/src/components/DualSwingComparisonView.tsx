import React, { useState, useEffect, useRef } from 'react';
import { 
  Play, 
  Pause, 
  ChevronLeft, 
  ChevronRight, 
  GitCompare, 
  ArrowRightLeft,
  Award,
  User,
  Sparkles
} from 'lucide-react';
import type { Session, SwingPhaseKey, ProSwingArchetype } from '../types/golf';
import { getVideoUrl, getSessions, getSession, getProLibrary } from '../services/api';
import { PHASE_LABELS } from '../types/golf';

interface DualSwingComparisonViewProps {
  initialSession: Session;
}

type CompareMode = 'session' | 'tour_pro';

export const DualSwingComparisonView: React.FC<DualSwingComparisonViewProps> = ({ initialSession }) => {
  const [compareMode, setCompareMode] = useState<CompareMode>('session');
  const [sessionList, setSessionList] = useState<Session[]>([]);
  const [proList, setProList] = useState<ProSwingArchetype[]>([]);
  const [selectedPro, setSelectedPro] = useState<ProSwingArchetype | null>(null);

  const sessionA = initialSession;
  const [sessionB, setSessionB] = useState<Session | null>(null);

  const videoRefA = useRef<HTMLVideoElement>(null);
  const videoRefB = useRef<HTMLVideoElement>(null);

  const [isPlaying, setIsPlaying] = useState<boolean>(false);
  const [frameA, setFrameA] = useState<number>(initialSession.phases?.top?.frame_index || 0);
  const [frameB, setFrameB] = useState<number>(0);
  const [currentPhaseKey, setCurrentPhaseKey] = useState<SwingPhaseKey>('top');

  useEffect(() => {
    async function loadData() {
      try {
        const [sessions, pros] = await Promise.all([
          getSessions(),
          getProLibrary().catch(() => [])
        ]);
        setSessionList(sessions);
        setProList(pros);

        if (pros.length > 0) {
          setSelectedPro(pros[0]);
        }

        if (sessions.length > 1) {
          const other = sessions.find((s) => s.session_id !== initialSession.session_id) || sessions[1];
          const full = await getSession(other.session_id);
          setSessionB(full);
          setFrameB(full.phases?.top?.frame_index || 0);
        }
      } catch (err) {
        console.error('Error loading comparison data:', err);
      }
    }
    loadData();
  }, [initialSession]);

  const handleSelectSessionB = async (id: string) => {
    const full = await getSession(id);
    setSessionB(full);
    setFrameB(full.phases?.[currentPhaseKey]?.frame_index || 0);
  };

  const syncAtPhase = (phaseKey: SwingPhaseKey) => {
    setCurrentPhaseKey(phaseKey);
    const pA = sessionA.phases?.[phaseKey];
    const pB = sessionB?.phases?.[phaseKey];

    if (pA && videoRefA.current) {
      setFrameA(pA.frame_index);
      videoRefA.current.currentTime = pA.frame_index / (sessionA.fps || 30.0);
    }
    if (pB && videoRefB.current && sessionB) {
      setFrameB(pB.frame_index);
      videoRefB.current.currentTime = pB.frame_index / (sessionB.fps || 30.0);
    }
    setIsPlaying(false);
  };

  const stepBoth = (delta: number) => {
    setIsPlaying(false);
    if (videoRefA.current) {
      const nextA = Math.min((sessionA.total_frames || 1) - 1, Math.max(0, frameA + delta));
      setFrameA(nextA);
      videoRefA.current.currentTime = nextA / (sessionA.fps || 30.0);
    }
    if (compareMode === 'session' && videoRefB.current && sessionB) {
      const nextB = Math.min((sessionB.total_frames || 1) - 1, Math.max(0, frameB + delta));
      setFrameB(nextB);
      videoRefB.current.currentTime = nextB / (sessionB.fps || 30.0);
    }
  };

  const togglePlay = () => {
    if (isPlaying) {
      videoRefA.current?.pause();
      if (compareMode === 'session') videoRefB.current?.pause();
      setIsPlaying(false);
    } else {
      videoRefA.current?.play();
      if (compareMode === 'session') videoRefB.current?.play();
      setIsPlaying(true);
    }
  };

  // Extract key comparison angles
  const getPhaseAngle = (session: Session | null, phaseKey: string, metric: string): number | null => {
    if (!session) return null;
    const angles = session.metrics_summary?.phase_metrics?.[phaseKey]?.angles as Record<string, number> | undefined;
    return angles?.[metric] ?? null;
  };

  // Render SVG Pro Stickman Overlay according to phase
  const renderProStickman = (phase: SwingPhaseKey) => {
    const isAddress = phase === 'address';
    const isTop = phase === 'top';
    const isImpact = phase === 'impact';
    const isFinish = phase === 'finish';

    return (
      <svg viewBox="0 0 400 480" className="w-full h-full max-h-[460px] select-none">
        <defs>
          <radialGradient id="proBgGlow" cx="50%" cy="50%" r="60%">
            <stop offset="0%" stopColor="#064e3b" stopOpacity="0.4" />
            <stop offset="100%" stopColor="#022c22" stopOpacity="0.0" />
          </radialGradient>
        </defs>

        <rect width="400" height="480" fill="#030712" />
        <circle cx="200" cy="240" r="180" fill="url(#proBgGlow)" />

        {/* Ground Turf baseline */}
        <line x1="40" y1="440" x2="360" y2="440" stroke="#10b981" strokeWidth="2" strokeOpacity="0.4" strokeDasharray="4 4" />
        <text x="200" y="460" fill="#6ee7b7" fontSize="10" fontFamily="monospace" textAnchor="middle">
          TOUR KINEMATIC BASELINE
        </text>

        {isAddress && (
          <g stroke="#34d399" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" fill="none">
            {/* Head */}
            <circle cx="200" cy="110" r="18" fill="#10b981" />
            {/* Spine */}
            <line x1="200" y1="130" x2="200" y2="240" />
            {/* Shoulders */}
            <line x1="165" y1="150" x2="235" y2="155" />
            {/* Left Arm */}
            <line x1="165" y1="150" x2="190" y2="220" />
            <line x1="190" y1="220" x2="200" y2="280" />
            {/* Right Arm */}
            <line x1="235" y1="155" x2="215" y2="220" />
            <line x1="215" y1="220" x2="200" y2="280" />
            {/* Club Shaft */}
            <line x1="200" y1="280" x2="200" y2="440" stroke="#38bdf8" strokeWidth="3" />
            <circle cx="200" cy="440" r="6" fill="#38bdf8" stroke="none" />
            {/* Pelvis */}
            <line x1="175" y1="240" x2="225" y2="240" />
            {/* Left Leg */}
            <line x1="175" y1="240" x2="165" y2="340" />
            <line x1="165" y1="340" x2="160" y2="440" />
            {/* Right Leg */}
            <line x1="225" y1="240" x2="235" y2="340" />
            <line x1="235" y1="340" x2="240" y2="440" />
            {/* Stance Feet */}
            <line x1="140" y1="440" x2="175" y2="440" stroke="#10b981" strokeWidth="4" />
            <line x1="225" y1="440" x2="260" y2="440" stroke="#10b981" strokeWidth="4" />
          </g>
        )}

        {isTop && (
          <g stroke="#34d399" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" fill="none">
            {/* Head (Centered & Steady) */}
            <circle cx="205" cy="115" r="18" fill="#10b981" />
            {/* Spine (Inclined 29°) */}
            <line x1="205" y1="135" x2="195" y2="240" />
            {/* Shoulders (Rotated 95°) */}
            <line x1="180" y1="145" x2="230" y2="160" />
            {/* Lead Arm (Fully Extended Straight to Top) */}
            <line x1="180" y1="145" x2="235" y2="90" />
            <line x1="235" y1="90" x2="280" y2="70" />
            {/* Trail Arm (Folded 90°) */}
            <line x1="230" y1="160" x2="260" y2="135" />
            <line x1="260" y1="135" x2="280" y2="70" />
            {/* Club Shaft (Parallel at Top) */}
            <line x1="280" y1="70" x2="160" y2="65" stroke="#facc15" strokeWidth="3" />
            <circle cx="160" cy="65" r="6" fill="#facc15" stroke="none" />
            {/* Pelvis (Coiled 45°) */}
            <line x1="180" y1="240" x2="220" y2="240" />
            {/* Lead Leg (Flexed) */}
            <line x1="180" y1="240" x2="175" y2="340" />
            <line x1="175" y1="340" x2="160" y2="440" />
            {/* Trail Leg (Braced & Stable) */}
            <line x1="220" y1="240" x2="230" y2="340" />
            <line x1="230" y1="340" x2="240" y2="440" />
          </g>
        )}

        {isImpact && (
          <g stroke="#34d399" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" fill="none">
            {/* Head (Behind Ball) */}
            <circle cx="215" cy="115" r="18" fill="#10b981" />
            {/* Spine (Lateral secondary tilt) */}
            <line x1="215" y1="135" x2="190" y2="240" />
            {/* Shoulders (Tilted ~35°) */}
            <line x1="175" y1="155" x2="240" y2="175" />
            {/* Lead Arm (Straight down to impact) */}
            <line x1="175" y1="155" x2="185" y2="225" />
            <line x1="185" y1="225" x2="190" y2="285" />
            {/* Trail Arm (Extending into strike) */}
            <line x1="240" y1="175" x2="215" y2="235" />
            <line x1="215" y1="235" x2="190" y2="285" />
            {/* Club Shaft (Forward Shaft Lean) */}
            <line x1="190" y1="285" x2="200" y2="440" stroke="#38bdf8" strokeWidth="3" />
            <circle cx="200" cy="440" r="7" fill="#ffffff" stroke="none" />
            {/* Pelvis (Cleared & Open 40°) */}
            <line x1="165" y1="240" x2="220" y2="235" />
            {/* Lead Leg (Firm, Posting Up 85% Weight) */}
            <line x1="165" y1="240" x2="155" y2="335" />
            <line x1="155" y1="335" x2="150" y2="440" stroke="#34d399" strokeWidth="5" />
            {/* Trail Leg (Heel Banked Inward) */}
            <line x1="220" y1="235" x2="230" y2="340" />
            <line x1="230" y1="340" x2="235" y2="425" />
            <line x1="235" y1="425" x2="245" y2="440" />
          </g>
        )}

        {isFinish && (
          <g stroke="#34d399" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" fill="none">
            {/* Head (Facing Target) */}
            <circle cx="160" cy="100" r="18" fill="#10b981" />
            {/* Spine (Upright Balanced Finish) */}
            <line x1="160" y1="120" x2="160" y2="240" />
            {/* Shoulders (Rotated past target) */}
            <line x1="140" y1="135" x2="185" y2="135" />
            {/* Arms wrapped around neck */}
            <line x1="140" y1="135" x2="180" y2="105" />
            <line x1="185" y1="135" x2="180" y2="105" />
            {/* Club Shaft (Resting across shoulders) */}
            <line x1="180" y1="105" x2="120" y2="120" stroke="#facc15" strokeWidth="3" />
            <circle cx="120" cy="120" r="6" fill="#facc15" stroke="none" />
            {/* Pelvis (Facing Target) */}
            <line x1="145" y1="240" x2="175" y2="240" />
            {/* Lead Leg (Full 95% Weight Support) */}
            <line x1="145" y1="240" x2="150" y2="340" />
            <line x1="150" y1="340" x2="150" y2="440" stroke="#34d399" strokeWidth="5" />
            {/* Trail Leg (On Toe) */}
            <line x1="175" y1="240" x2="210" y2="340" />
            <line x1="210" y1="340" x2="225" y2="435" />
            <circle cx="225" cy="435" r="4" fill="#34d399" />
          </g>
        )}

        {/* Phase Label HUD */}
        <g transform="translate(20, 30)">
          <rect width="160" height="30" rx="8" fill="#0f172a" stroke="#1e293b" />
          <text x="14" y="20" fill="#34d399" fontSize="11" fontFamily="sans-serif" fontWeight="bold">
            TOUR REFERENCE: {PHASE_LABELS[phase]?.toUpperCase()}
          </text>
        </g>
      </svg>
    );
  };

  return (
    <div className="max-w-7xl mx-auto space-y-5 pb-12 text-xs">
      {/* Header & Mode Switcher */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-800 pb-3">
        <div>
          <h1 className="text-xl font-bold text-slate-100 flex items-center space-x-2">
            <GitCompare className="w-5 h-5 text-emerald-400" />
            <span>Dual Swing Comparison & Tour Pro Benchmarking</span>
          </h1>
          <p className="text-slate-400 text-xs mt-0.5">
            Compare mechanics lock-step across swings or benchmark directly against 7 PGA Tour archetypes.
          </p>
        </div>

        {/* Comparison Target Switcher */}
        <div className="flex items-center space-x-1.5 bg-slate-900 p-1 rounded-xl border border-slate-800">
          <button
            onClick={() => setCompareMode('session')}
            className={`flex items-center space-x-1.5 px-3 py-1.5 rounded-lg font-semibold transition-all ${
              compareMode === 'session'
                ? 'bg-emerald-500 text-slate-950 font-bold shadow-md'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <User className="w-3.5 h-3.5" />
            <span>Compare My Swings</span>
          </button>

          <button
            onClick={() => setCompareMode('tour_pro')}
            className={`flex items-center space-x-1.5 px-3 py-1.5 rounded-lg font-semibold transition-all ${
              compareMode === 'tour_pro'
                ? 'bg-emerald-500 text-slate-950 font-bold shadow-md'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <Award className="w-3.5 h-3.5" />
            <span>Benchmark vs PGA Tour Pro</span>
          </button>
        </div>
      </div>

      {/* Sync Position Bar */}
      <div className="bg-slate-900 border border-slate-800 rounded-xl p-3 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center space-x-1.5">
          <span className="text-[10px] text-slate-500 uppercase px-1 font-semibold">Synchronize Key Positions:</span>
          {(['address', 'top', 'impact', 'finish'] as SwingPhaseKey[]).map((phase) => (
            <button
              key={phase}
              onClick={() => syncAtPhase(phase)}
              className={`px-3 py-1 rounded-lg capitalize font-medium transition-all ${
                currentPhaseKey === phase
                  ? 'bg-emerald-500 text-slate-950 font-bold shadow-sm'
                  : 'bg-slate-800 hover:bg-slate-700 text-slate-200'
              }`}
            >
              {PHASE_LABELS[phase]}
            </button>
          ))}
        </div>

        {compareMode === 'tour_pro' && selectedPro && (
          <div className="flex items-center space-x-2 text-xs">
            <span className="text-slate-400">Pro Archetype:</span>
            <select
              value={selectedPro.id}
              onChange={(e) => {
                const found = proList.find((p) => p.id === e.target.value);
                if (found) setSelectedPro(found);
              }}
              className="bg-slate-950 border border-slate-700 text-emerald-400 font-semibold rounded-lg px-2.5 py-1 text-xs focus:outline-none"
            >
              {proList.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name} ({p.category})
                </option>
              ))}
            </select>
          </div>
        )}
      </div>

      {/* Synchronized Side-by-Side Players */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* Swing A Player (Your Swing) */}
        <div className="bg-slate-900 border border-slate-800 rounded-2xl overflow-hidden shadow-xl flex flex-col">
          <div className="p-3 bg-slate-950 border-b border-slate-800 flex items-center justify-between">
            <span className="font-bold text-emerald-400">Player A (Your Swing): {sessionA.name}</span>
            <span className="font-mono text-[11px] text-slate-400">Frame {frameA}</span>
          </div>

          <div className="relative bg-black flex items-center justify-center min-h-[380px]">
            <video
              ref={videoRefA}
              src={getVideoUrl(sessionA.video_filename)}
              playsInline
              muted
              className="max-h-[460px] w-auto mx-auto object-contain"
            />
          </div>
        </div>

        {/* Swing B: Either User Session B OR Tour Pro Reference Studio */}
        <div className="bg-slate-900 border border-slate-800 rounded-2xl overflow-hidden shadow-xl flex flex-col">
          <div className="p-3 bg-slate-950 border-b border-slate-800 flex items-center justify-between">
            {compareMode === 'session' ? (
              <div className="flex items-center space-x-2">
                <span className="font-bold text-cyan-400">Player B:</span>
                <select
                  value={sessionB?.session_id || ''}
                  onChange={(e) => handleSelectSessionB(e.target.value)}
                  className="bg-slate-900 border border-slate-700 text-slate-200 rounded px-2 py-0.5 text-xs focus:outline-none"
                >
                  {sessionList.map((s) => (
                    <option key={s.session_id} value={s.session_id}>
                      {s.name} ({new Date(s.recording_timestamp || s.created_at || Date.now()).toLocaleDateString()})
                    </option>
                  ))}
                </select>
              </div>
            ) : (
              <div className="flex items-center space-x-2">
                <Award className="w-4 h-4 text-emerald-400" />
                <span className="font-bold text-emerald-400">{selectedPro?.name}</span>
              </div>
            )}
            <span className="font-mono text-[11px] text-slate-400">
              {compareMode === 'session' ? `Frame ${frameB}` : `${PHASE_LABELS[currentPhaseKey]?.toUpperCase()}`}
            </span>
          </div>

          <div className="relative bg-black flex items-center justify-center min-h-[380px]">
            {compareMode === 'session' ? (
              sessionB ? (
                <video
                  ref={videoRefB}
                  src={getVideoUrl(sessionB.video_filename)}
                  playsInline
                  muted
                  className="max-h-[460px] w-auto mx-auto object-contain"
                />
              ) : (
                <div className="text-slate-500 font-mono text-xs">Select a second swing above</div>
              )
            ) : (
              /* Tour Pro Reference Studio Model */
              <div className="w-full h-full flex flex-col items-center justify-center p-2">
                {renderProStickman(currentPhaseKey)}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Playback Stepping Controls */}
      <div className="bg-slate-900 border border-slate-800 rounded-xl p-3 flex items-center justify-center space-x-3">
        <button
          onClick={() => stepBoth(-5)}
          className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 font-medium"
        >
          -5 Frames
        </button>
        <button
          onClick={() => stepBoth(-1)}
          className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200"
        >
          <ChevronLeft className="w-4 h-4" />
        </button>
        <button
          onClick={togglePlay}
          className="px-6 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold flex items-center space-x-1.5 shadow-lg"
        >
          {isPlaying ? <Pause className="w-4 h-4 fill-current" /> : <Play className="w-4 h-4 fill-current" />}
          <span>{isPlaying ? 'Pause Video' : 'Play Video'}</span>
        </button>
        <button
          onClick={() => stepBoth(1)}
          className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200"
        >
          <ChevronRight className="w-4 h-4" />
        </button>
        <button
          onClick={() => stepBoth(5)}
          className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 font-medium"
        >
          +5 Frames
        </button>
      </div>

      {/* Differential Delta Comparison Matrix */}
      <div className="bg-slate-900 border border-slate-800 rounded-xl p-4 shadow-xl space-y-3">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-bold uppercase tracking-wider text-slate-200 flex items-center space-x-2">
            <ArrowRightLeft className="w-4 h-4 text-emerald-400" />
            <span>
              {compareMode === 'tour_pro' 
                ? `Biomechanical Variance: You vs ${selectedPro?.name}`
                : `Biomechanical Difference Delta: Swing A vs Swing B`}
            </span>
          </h3>

          <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-slate-800 text-slate-400">
            Tolerance: ±3.0°
          </span>
        </div>

        <div className="overflow-x-auto border border-slate-800 rounded-lg">
          <table className="w-full text-left font-mono text-xs">
            <thead className="bg-slate-950 text-slate-400 text-[11px] border-b border-slate-800">
              <tr>
                <th className="p-3 font-sans">Key Biomechanical Angle</th>
                <th className="p-3">Phase</th>
                <th className="p-3 text-emerald-400 font-sans">Your Swing ({sessionA.name})</th>
                <th className="p-3 text-cyan-400 font-sans">
                  {compareMode === 'tour_pro' ? `Tour Benchmark (${selectedPro?.name})` : `Swing B (${sessionB?.name})`}
                </th>
                <th className="p-3 font-sans">Delta Variance</th>
                <th className="p-3 font-sans">Coaching Diagnosis</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60 text-slate-300">
              {[
                { name: 'Spine Inclination', phase: 'address', key: 'spine_inclination', proKey: 'spine_inclination' },
                { name: 'Spine Inclination', phase: 'top', key: 'spine_inclination', proKey: 'spine_inclination' },
                { name: 'Spine Inclination', phase: 'impact', key: 'spine_inclination', proKey: 'spine_inclination' },
                { name: 'Shoulder Tilt', phase: 'address', key: 'shoulder_tilt', proKey: 'shoulder_tilt' },
                { name: 'Lead Arm Flexion', phase: 'top', key: 'left_elbow_flexion', proKey: 'lead_arm_flex' },
                { name: 'Lead Knee Flexion', phase: 'address', key: 'left_knee_flexion', proKey: 'knee_flexion' },
                { name: 'Lead Knee Flexion', phase: 'impact', key: 'left_knee_flexion', proKey: 'knee_flexion' }
              ].map((row, idx) => {
                const valA = getPhaseAngle(sessionA, row.phase, row.key);
                let valB: number | null = null;

                if (compareMode === 'tour_pro') {
                  const proBenchmarks = selectedPro?.phase_benchmarks?.[row.phase];
                  valB = proBenchmarks?.[row.proKey] ?? null;
                } else {
                  valB = getPhaseAngle(sessionB, row.phase, row.key);
                }

                const delta = (valA !== null && valB !== null) ? (valA - valB) : null;
                const isMatch = delta !== null && Math.abs(delta) <= 3.0;

                return (
                  <tr key={idx} className="hover:bg-slate-800/30">
                    <td className="p-3 font-sans font-medium text-slate-200">{row.name}</td>
                    <td className="p-3 capitalize">{row.phase}</td>
                    <td className="p-3 font-bold text-white">{valA !== null ? `${valA}°` : '--'}</td>
                    <td className="p-3 font-bold text-slate-300">{valB !== null ? `${valB}°` : '--'}</td>
                    <td className="p-3">
                      {delta !== null ? (
                        <span className={`px-2 py-0.5 rounded font-bold ${
                          isMatch 
                            ? 'bg-emerald-950 text-emerald-400 border border-emerald-800' 
                            : Math.abs(delta) <= 7
                            ? 'bg-amber-950 text-amber-400 border border-amber-800'
                            : 'bg-rose-950 text-rose-400 border border-rose-800'
                        }`}>
                          {delta > 0 ? `+${delta.toFixed(1)}°` : `${delta.toFixed(1)}°`}
                        </span>
                      ) : '--'}
                    </td>
                    <td className="p-3 font-sans text-[11px] text-slate-400">
                      {delta === null ? (
                        '--'
                      ) : isMatch ? (
                        <span className="text-emerald-400 flex items-center gap-1">
                          <Sparkles className="w-3 h-3" /> Tour Benchmark Matched
                        </span>
                      ) : delta > 0 ? (
                        <span className="text-amber-300">
                          Angle too steep (+{delta.toFixed(1)}° higher than tour)
                        </span>
                      ) : (
                        <span className="text-rose-300">
                          Angle collapsed ({delta.toFixed(1)}° lower than tour)
                        </span>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
