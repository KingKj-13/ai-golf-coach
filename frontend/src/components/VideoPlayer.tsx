import React, { useRef, useState, useEffect, useCallback } from 'react';
import { 
  Play, 
  Pause, 
  ChevronLeft, 
  ChevronRight, 
  ChevronsLeft, 
  ChevronsRight, 
  RotateCcw,
  Eye, 
  EyeOff, 
  Crosshair, 
  Layers,
  Compass
} from 'lucide-react';
import type { Session, FrameData } from '../types/golf';
import { SKELETON_CONNECTIONS } from '../types/golf';
import { getVideoUrl } from '../services/api';

interface VideoPlayerProps {
  session: Session;
  currentFrameIdx: number;
  onFrameChange: (frameIdx: number) => void;
  loopSegment?: { start: number; end: number } | null;
}

export const VideoPlayer: React.FC<VideoPlayerProps> = ({
  session,
  currentFrameIdx,
  onFrameChange,
  loopSegment
}) => {
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  
  const [isPlaying, setIsPlaying] = useState(false);
  const [playbackSpeed, setPlaybackSpeed] = useState<number>(0.5);
  const [showSkeleton, setShowSkeleton] = useState(true);
  const [showAngles, setShowAngles] = useState(true);
  const [showClub, setShowClub] = useState(true);
  const [showPlane, setShowPlane] = useState(true);
  const [showFraming, setShowFraming] = useState(true);
  const [isLooping, setIsLooping] = useState(false);

  const fps = session.fps || 30.0;
  const totalFrames = session.total_frames || 1;
  const frames = session.frames_data || [];
  const planeData = session.cv_intelligence?.swing_plane?.address_planes;

  // Sync video time to currentFrameIdx when frame changed externally
  useEffect(() => {
    if (!videoRef.current) return;
    const targetTime = currentFrameIdx / fps;
    if (Math.abs(videoRef.current.currentTime - targetTime) > 0.04) {
      videoRef.current.currentTime = targetTime;
    }
  }, [currentFrameIdx, fps]);

  // Adjust playback speed
  useEffect(() => {
    if (videoRef.current) {
      videoRef.current.playbackRate = playbackSpeed;
    }
  }, [playbackSpeed]);

  // Animation frame loop to render skeleton and sync current frame
  const renderCanvas = useCallback(() => {
    const video = videoRef.current;
    const canvas = canvasRef.current;
    if (!video || !canvas) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // Match canvas dimensions to video display size
    const width = video.clientWidth;
    const height = video.clientHeight;
    if (canvas.width !== width || canvas.height !== height) {
      canvas.width = width;
      canvas.height = height;
    }

    ctx.clearRect(0, 0, width, height);

    // Current frame from video time
    const calcFrameIdx = Math.min(
      totalFrames - 1,
      Math.max(0, Math.round(video.currentTime * fps))
    );

    // Handle loop segment if active
    if (isLooping && loopSegment) {
      if (calcFrameIdx >= loopSegment.end || calcFrameIdx < loopSegment.start) {
        video.currentTime = loopSegment.start / fps;
        return;
      }
    }

    if (calcFrameIdx !== currentFrameIdx && !video.paused) {
      onFrameChange(calcFrameIdx);
    }

    const frameData: FrameData | undefined = frames[calcFrameIdx];
    if (!frameData) return;

    // 1. Draw Functional Swing Plane Lines if enabled
    if (showPlane && planeData && planeData.valid && planeData.ball_pos) {
      const bx = planeData.ball_pos[0] * width;
      const by = planeData.ball_pos[1] * height;

      // Draw Ball Node
      ctx.beginPath();
      ctx.arc(bx, by, 6, 0, 2 * Math.PI);
      ctx.fillStyle = '#ffffff';
      ctx.shadowColor = '#ffffff';
      ctx.shadowBlur = 10;
      ctx.fill();
      ctx.shadowBlur = 0;

      // Shaft Plane (Gold Line)
      if (planeData.mid_hands) {
        const hx = planeData.mid_hands[0] * width;
        const hy = planeData.mid_hands[1] * height;
        const dx = hx - bx;
        const dy = hy - by;
        ctx.strokeStyle = 'rgba(245, 158, 11, 0.7)'; // Amber
        ctx.lineWidth = 1.8;
        ctx.setLineDash([5, 5]);
        ctx.beginPath();
        ctx.moveTo(bx, by);
        ctx.lineTo(bx + dx * 2.2, by + dy * 2.2);
        ctx.stroke();
      }

      // Shoulder Plane (Red/Rose Line)
      if (planeData.mid_shoulder) {
        const sx = planeData.mid_shoulder[0] * width;
        const sy = planeData.mid_shoulder[1] * height;
        const dx = sx - bx;
        const dy = sy - by;
        ctx.strokeStyle = 'rgba(244, 63, 94, 0.7)'; // Rose
        ctx.lineWidth = 1.8;
        ctx.setLineDash([5, 5]);
        ctx.beginPath();
        ctx.moveTo(bx, by);
        ctx.lineTo(bx + dx * 1.8, by + dy * 1.8);
        ctx.stroke();
        ctx.setLineDash([]);
      }
    }

    // 2. Draw Golf Club Shaft & Clubhead if enabled
    if (showClub && frameData.club && frameData.club.has_club && frameData.club.grip_pos && frameData.club.clubhead_pos) {
      const gx = frameData.club.grip_pos[0] * width;
      const gy = frameData.club.grip_pos[1] * height;
      const hx = frameData.club.clubhead_pos[0] * width;
      const hy = frameData.club.clubhead_pos[1] * height;

      // Glowing Shaft Line
      ctx.strokeStyle = '#f59e0b';
      ctx.lineWidth = 3.5;
      ctx.shadowColor = '#f59e0b';
      ctx.shadowBlur = 12;
      ctx.beginPath();
      ctx.moveTo(gx, gy);
      ctx.lineTo(hx, hy);
      ctx.stroke();

      // Clubhead Node
      ctx.beginPath();
      ctx.arc(hx, hy, 7, 0, 2 * Math.PI);
      ctx.fillStyle = '#fef08a';
      ctx.fill();
      ctx.shadowBlur = 0;

      // Club speed readout badge
      if (frameData.club.clubhead_speed_proxy && frameData.club.clubhead_speed_proxy > 0.05) {
        drawBadge(ctx, `Club Speed Proxy: ${frameData.club.clubhead_speed_proxy.toFixed(1)}`, hx + 12, hy, '#78350f');
      }
    }

    const lms = frameData.landmarks;
    if (!lms || lms.length < 33) return;

    // 3. Draw Framing Boundary Guidance if enabled
    if (showFraming && frameData.framing) {
      const margin = 16;
      ctx.strokeStyle = frameData.framing.in_frame ? 'rgba(16, 185, 129, 0.4)' : 'rgba(239, 68, 68, 0.7)';
      ctx.lineWidth = 1.5;
      ctx.setLineDash([4, 4]);
      ctx.strokeRect(margin, margin, width - margin * 2, height - margin * 2);
      ctx.setLineDash([]);
    }

    // 4. Draw Skeleton Bones
    if (showSkeleton) {
      ctx.lineWidth = 2.5;
      SKELETON_CONNECTIONS.forEach(([i, j]) => {
        if (i < lms.length && j < lms.length) {
          const pt1 = lms[i];
          const pt2 = lms[j];
          if ((pt1.visibility ?? 1) > 0.3 && (pt2.visibility ?? 1) > 0.3) {
            const x1 = pt1.x * width;
            const y1 = pt1.y * height;
            const x2 = pt2.x * width;
            const y2 = pt2.y * height;

            const grad = ctx.createLinearGradient(x1, y1, x2, y2);
            grad.addColorStop(0, '#06b6d4');
            grad.addColorStop(1, '#10b981');
            ctx.strokeStyle = grad;
            ctx.beginPath();
            ctx.moveTo(x1, y1);
            ctx.lineTo(x2, y2);
            ctx.stroke();
          }
        }
      });

      // 5. Draw Landmark Joint Nodes
      lms.forEach((pt, idx) => {
        if ((pt.visibility ?? 1) > 0.3) {
          const px = pt.x * width;
          const py = pt.y * height;

          ctx.beginPath();
          ctx.arc(px, py, 4, 0, 2 * Math.PI);
          if ([15, 16].includes(idx)) {
            ctx.fillStyle = '#f59e0b';
            ctx.shadowColor = '#f59e0b';
            ctx.shadowBlur = 8;
          } else if ([11, 12, 23, 24].includes(idx)) {
            ctx.fillStyle = '#10b981';
            ctx.shadowColor = '#10b981';
            ctx.shadowBlur = 6;
          } else {
            ctx.fillStyle = '#38bdf8';
            ctx.shadowColor = 'transparent';
            ctx.shadowBlur = 0;
          }
          ctx.fill();
        }
      });
      ctx.shadowBlur = 0;
    }

    // 6. Draw Angle Overlays on Joints
    if (showAngles && frameData.biomechanics?.angles) {
      const angles = frameData.biomechanics.angles;
      ctx.font = 'bold 11px -apple-system, BlinkMacSystemFont, monospace';
      ctx.fillStyle = '#ffffff';

      if (lms.length > 25 && (lms[25].visibility ?? 1) > 0.4) {
        const kx = lms[25].x * width + 10;
        const ky = lms[25].y * height;
        drawBadge(ctx, `${angles.left_knee_flexion}°`, kx, ky, '#047857');
      }

      if (lms.length > 13 && (lms[13].visibility ?? 1) > 0.4) {
        const ex = lms[13].x * width + 10;
        const ey = lms[13].y * height;
        drawBadge(ctx, `${angles.left_elbow_flexion}°`, ex, ey, '#0284c7');
      }

      if (lms.length > 24) {
        const sx = ((lms[11].x + lms[12].x) / 2) * width;
        const sy = ((lms[11].y + lms[12].y) / 2) * height;
        const hx = ((lms[23].x + lms[24].x) / 2) * width;
        const hy = ((lms[23].y + lms[24].y) / 2) * height;

        ctx.strokeStyle = 'rgba(244, 63, 94, 0.8)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(hx, hy);
        ctx.lineTo(sx, sy);
        ctx.stroke();

        drawBadge(ctx, `Spine ${angles.spine_inclination}°`, sx - 35, sy - 18, '#be123c');
      }
    }
  }, [currentFrameIdx, fps, frames, isLooping, loopSegment, onFrameChange, planeData, showAngles, showClub, showFraming, showPlane, showSkeleton, totalFrames]);

  function drawBadge(ctx: CanvasRenderingContext2D, text: string, x: number, y: number, bgColor: string) {
    const textWidth = ctx.measureText(text).width;
    ctx.fillStyle = bgColor;
    ctx.beginPath();
    ctx.roundRect(x - 4, y - 11, textWidth + 8, 16, 3);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.fillText(text, x, y + 1);
  }

  useEffect(() => {
    let animId: number;
    const loop = () => {
      renderCanvas();
      animId = requestAnimationFrame(loop);
    };
    animId = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(animId);
  }, [renderCanvas]);

  const stepFrames = (delta: number) => {
    if (!videoRef.current) return;
    if (isPlaying) {
      videoRef.current.pause();
      setIsPlaying(false);
    }
    const nextFrame = Math.min(totalFrames - 1, Math.max(0, currentFrameIdx + delta));
    onFrameChange(nextFrame);
    videoRef.current.currentTime = nextFrame / fps;
  };

  const togglePlay = () => {
    if (!videoRef.current) return;
    if (isPlaying) {
      videoRef.current.pause();
      setIsPlaying(false);
    } else {
      videoRef.current.play();
      setIsPlaying(true);
    }
  };

  const handleSliderChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const frame = parseInt(e.target.value, 10);
    onFrameChange(frame);
    if (videoRef.current) {
      videoRef.current.currentTime = frame / fps;
    }
  };

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (['INPUT', 'TEXTAREA'].includes((e.target as HTMLElement)?.tagName)) return;
      if (e.code === 'Space') {
        e.preventDefault();
        togglePlay();
      } else if (e.code === 'ArrowLeft') {
        e.preventDefault();
        stepFrames(-1);
      } else if (e.code === 'ArrowRight') {
        e.preventDefault();
        stepFrames(1);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isPlaying, currentFrameIdx]);

  return (
    <div className="bg-slate-900 border border-slate-800 rounded-xl overflow-hidden shadow-2xl flex flex-col">
      {/* Top Header / Status bar */}
      <div className="px-4 py-2.5 bg-slate-950 border-b border-slate-800 flex flex-wrap items-center justify-between gap-2 text-xs">
        <div className="flex items-center space-x-3">
          <span className="font-mono text-emerald-400 font-semibold uppercase tracking-wider">
            {session.name}
          </span>
          <span className="text-slate-500">•</span>
          <span className="text-slate-400 font-mono">
            {session.resolution_width}x{session.resolution_height} @ {session.fps}fps
          </span>
        </div>

        {/* Overlay Toggles: Skeleton, Club Tracker, Swing Plane, Angles */}
        <div className="flex items-center space-x-1.5 flex-wrap">
          <button
            onClick={() => setShowClub(!showClub)}
            title="Toggle Club Shaft & Head Tracker"
            className={`flex items-center space-x-1 px-2.5 py-1 rounded transition-colors ${
              showClub ? 'bg-amber-500/20 text-amber-300 border border-amber-500/30' : 'bg-slate-800 text-slate-400'
            }`}
          >
            <Compass className="w-3.5 h-3.5" />
            <span>Club</span>
          </button>

          <button
            onClick={() => setShowPlane(!showPlane)}
            title="Toggle 2D Functional Swing Plane"
            className={`flex items-center space-x-1 px-2.5 py-1 rounded transition-colors ${
              showPlane ? 'bg-rose-500/20 text-rose-300 border border-rose-500/30' : 'bg-slate-800 text-slate-400'
            }`}
          >
            <Layers className="w-3.5 h-3.5" />
            <span>Plane</span>
          </button>

          <button
            onClick={() => setShowSkeleton(!showSkeleton)}
            title="Toggle Skeleton Overlay"
            className={`flex items-center space-x-1 px-2.5 py-1 rounded transition-colors ${
              showSkeleton ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30' : 'bg-slate-800 text-slate-400'
            }`}
          >
            {showSkeleton ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
            <span>Skeleton</span>
          </button>

          <button
            onClick={() => setShowAngles(!showAngles)}
            title="Toggle Joint Angle Overlays"
            className={`flex items-center space-x-1 px-2.5 py-1 rounded transition-colors ${
              showAngles ? 'bg-cyan-500/20 text-cyan-300 border border-cyan-500/30' : 'bg-slate-800 text-slate-400'
            }`}
          >
            <Crosshair className="w-3.5 h-3.5" />
            <span>Angles</span>
          </button>

          <button
            onClick={() => setShowFraming(!showFraming)}
            title="Toggle Framing Boundary"
            className={`flex items-center space-x-1 px-2.5 py-1 rounded transition-colors ${
              showFraming ? 'bg-slate-700 text-slate-200' : 'bg-slate-800 text-slate-500'
            }`}
          >
            <Layers className="w-3.5 h-3.5" />
            <span>Bounds</span>
          </button>
        </div>
      </div>

      {/* Main Video Display Area with Synchronous Canvas */}
      <div className="relative bg-black flex items-center justify-center min-h-[380px] max-h-[580px] overflow-hidden">
        <video
          ref={videoRef}
          src={getVideoUrl(session.video_filename)}
          className="max-h-[580px] w-auto mx-auto object-contain"
          playsInline
          muted
          onEnded={() => setIsPlaying(false)}
        />
        <canvas
          ref={canvasRef}
          className="absolute inset-0 w-full h-full pointer-events-none"
        />

        {/* Current Frame Stamp in corner */}
        <div className="absolute bottom-3 left-3 px-2 py-1 bg-black/75 backdrop-blur rounded border border-slate-700 font-mono text-[11px] text-slate-300">
          Frame: <span className="text-emerald-400 font-bold">{currentFrameIdx}</span> / {totalFrames - 1} 
          <span className="text-slate-500 ml-2">({(currentFrameIdx / fps).toFixed(2)}s)</span>
        </div>
      </div>

      {/* Scrubber Slider */}
      <div className="px-4 pt-3 pb-1 bg-slate-950/70 border-t border-slate-800">
        <input
          type="range"
          min={0}
          max={totalFrames - 1}
          value={currentFrameIdx}
          onChange={handleSliderChange}
          className="w-full h-1.5 bg-slate-800 rounded-lg appearance-none cursor-pointer accent-emerald-400 hover:accent-emerald-300 focus:outline-none"
        />
      </div>

      {/* Control Bar: Playback buttons, stepping, speed, looping */}
      <div className="px-4 py-3 bg-slate-950 flex flex-wrap items-center justify-between gap-3 text-xs">
        <div className="flex items-center space-x-1.5">
          <button
            onClick={() => stepFrames(-5)}
            title="Step Back 5 Frames"
            className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 transition-colors"
          >
            <ChevronsLeft className="w-4 h-4" />
          </button>

          <button
            onClick={() => stepFrames(-1)}
            title="Step Back 1 Frame (Arrow Left)"
            className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 transition-colors"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>

          <button
            onClick={togglePlay}
            title={isPlaying ? "Pause (Space)" : "Play (Space)"}
            className="px-4 py-1.5 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-semibold flex items-center space-x-1 transition-all"
          >
            {isPlaying ? <Pause className="w-4 h-4 fill-current" /> : <Play className="w-4 h-4 fill-current" />}
            <span>{isPlaying ? 'Pause' : 'Play'}</span>
          </button>

          <button
            onClick={() => stepFrames(1)}
            title="Step Forward 1 Frame (Arrow Right)"
            className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 transition-colors"
          >
            <ChevronRight className="w-4 h-4" />
          </button>

          <button
            onClick={() => stepFrames(5)}
            title="Step Forward 5 Frames"
            className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 transition-colors"
          >
            <ChevronsRight className="w-4 h-4" />
          </button>
        </div>

        {/* Speed Selector */}
        <div className="flex items-center space-x-1 bg-slate-900 p-1 rounded-lg border border-slate-800">
          <span className="text-[10px] text-slate-500 uppercase px-1 font-semibold">Speed:</span>
          {[0.1, 0.25, 0.5, 0.75, 1.0].map((rate) => (
            <button
              key={rate}
              onClick={() => setPlaybackSpeed(rate)}
              className={`px-2 py-0.5 rounded font-mono text-[11px] transition-colors ${
                playbackSpeed === rate
                  ? 'bg-emerald-500 text-slate-950 font-bold'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              {rate}x
            </button>
          ))}
        </div>

        {/* Phase Loop Action */}
        <div className="flex items-center space-x-2">
          {loopSegment && (
            <button
              onClick={() => setIsLooping(!isLooping)}
              className={`flex items-center space-x-1.5 px-3 py-1 rounded-lg font-medium transition-colors ${
                isLooping
                  ? 'bg-amber-500/20 text-amber-300 border border-amber-500/40'
                  : 'bg-slate-800 text-slate-400 hover:text-slate-200'
              }`}
            >
              <RotateCcw className={`w-3.5 h-3.5 ${isLooping ? 'animate-spin' : ''}`} />
              <span>Loop Phase</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
