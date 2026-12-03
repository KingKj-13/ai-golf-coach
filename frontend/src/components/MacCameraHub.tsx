import React, { useRef, useState, useEffect, useCallback } from 'react';
import { 
  Smartphone, 
  QrCode, 
  Circle, 
  Square, 
  RefreshCw, 
  AlertCircle,
  ShieldCheck,
  X,
  Zap,
  Volume2,
  VolumeX,
  Target
} from 'lucide-react';
import type { Session, CameraOrientation } from '../types/golf';
import { fetchNetworkInfo } from '../services/network';
import type { NetworkInfo } from '../services/network';
import { submitRecordedBlob } from '../services/api';

interface MacCameraHubProps {
  onSessionReady: (session: Session) => void;
  orientation: CameraOrientation;
  onOrientationChange: (orientation: CameraOrientation) => void;
}

type AutoTriggerState = 'idle' | 'settling' | 'armed' | 'recording';

// Web Audio API Synthesizer for offline low-latency sound cues
function playAudioCue(type: 'armed' | 'trigger' | 'finish', soundEnabled: boolean = true) {
  if (!soundEnabled) return;
  try {
    const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();

    if (type === 'armed') {
      // 2-tone alert: 587Hz (D5) -> 880Hz (A5)
      const osc1 = ctx.createOscillator();
      const gain1 = ctx.createGain();
      osc1.type = 'sine';
      osc1.frequency.setValueAtTime(587.33, ctx.currentTime);
      gain1.gain.setValueAtTime(0.15, ctx.currentTime);
      gain1.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.1);
      osc1.connect(gain1);
      gain1.connect(ctx.destination);
      osc1.start(ctx.currentTime);
      osc1.stop(ctx.currentTime + 0.1);

      const osc2 = ctx.createOscillator();
      const gain2 = ctx.createGain();
      osc2.type = 'sine';
      osc2.frequency.setValueAtTime(880, ctx.currentTime + 0.12);
      gain2.gain.setValueAtTime(0.2, ctx.currentTime + 0.12);
      gain2.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.28);
      osc2.connect(gain2);
      gain2.connect(ctx.destination);
      osc2.start(ctx.currentTime + 0.12);
      osc2.stop(ctx.currentTime + 0.28);
    } else if (type === 'trigger') {
      // High chirp: 1046Hz (C6)
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(1046.5, ctx.currentTime);
      gain.gain.setValueAtTime(0.25, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.18);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(ctx.currentTime);
      osc.stop(ctx.currentTime + 0.18);
    } else if (type === 'finish') {
      // Descending completion chime
      const freqs = [880, 659.25, 523.25];
      freqs.forEach((freq, idx) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        const startTime = ctx.currentTime + idx * 0.1;
        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq, startTime);
        gain.gain.setValueAtTime(0.15, startTime);
        gain.gain.exponentialRampToValueAtTime(0.01, startTime + 0.18);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(startTime);
        osc.stop(startTime + 0.18);
      });
    }
  } catch (e) {
    console.warn('Audio cue error:', e);
  }
}

export const MacCameraHub: React.FC<MacCameraHubProps> = ({
  onSessionReady,
  orientation,
  onOrientationChange
}) => {
  const remoteVideoRef = useRef<HTMLVideoElement>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const recordedChunksRef = useRef<Blob[]>([]);
  const wsRef = useRef<WebSocket | null>(null);
  const pcRef = useRef<RTCPeerConnection | null>(null);

  const [networkInfo, setNetworkInfo] = useState<NetworkInfo | null>(null);
  const [showQrModal, setShowQrModal] = useState<boolean>(false);
  const [phoneStatus, setPhoneStatus] = useState<any>({
    connected: false,
    fps: 0,
    resolution: 'Waiting...',
    facing: 'environment'
  });

  const [isRecording, setIsRecording] = useState<boolean>(false);
  const [recordDuration, setRecordDuration] = useState<number>(0);
  const [isAnalyzing, setIsAnalyzing] = useState<boolean>(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [receivedFps, setReceivedFps] = useState<number>(0);

  // Optical Hands-Free Auto-Record Trigger State
  const [isAutoRecordEnabled, setIsAutoRecordEnabled] = useState<boolean>(true);
  const [soundEnabled, setSoundEnabled] = useState<boolean>(true);
  const [autoTriggerState, setAutoTriggerState] = useState<AutoTriggerState>('idle');
  const [motionEnergy, setMotionEnergy] = useState<number>(0);

  const prevFrameDataRef = useRef<Uint8ClampedArray | null>(null);
  const stillnessStartRef = useRef<number | null>(null);
  const recordingTimerRef = useRef<any>(null);

  // Load Network Discovery Info (IP, Camera URL, QR Code)
  useEffect(() => {
    fetchNetworkInfo()
      .then(setNetworkInfo)
      .catch((err) => console.error('Network info error:', err));
  }, []);

  // Measure actual received WebRTC FPS on Mac
  useEffect(() => {
    let frameCount = 0;
    let lastTime = performance.now();
    let animId: number;

    const checkFps = () => {
      if (remoteVideoRef.current && !remoteVideoRef.current.paused) {
        frameCount++;
      }
      const now = performance.now();
      if (now - lastTime >= 1000) {
        setReceivedFps(Math.round((frameCount * 1000) / (now - lastTime)));
        frameCount = 0;
        lastTime = now;
      }
      animId = requestAnimationFrame(checkFps);
    };

    animId = requestAnimationFrame(checkFps);
    return () => cancelAnimationFrame(animId);
  }, []);

  // Timer while recording
  useEffect(() => {
    let interval: any;
    if (isRecording) {
      interval = setInterval(() => {
        setRecordDuration((prev) => prev + 1);
      }, 1000);
    } else {
      setRecordDuration(0);
    }
    return () => clearInterval(interval);
  }, [isRecording]);

  // Initialize WebRTC signaling on Mac
  const initWebRTC = useCallback(() => {
    const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
    const wsUrl = `${protocol}//${window.location.host}/ws/signaling/mac`;

    if (wsRef.current) {
      wsRef.current.close();
    }

    const ws = new WebSocket(wsUrl);
    wsRef.current = ws;

    const pc = new RTCPeerConnection({
      iceServers: [
        { urls: 'stun:stun.l.google.com:19302' },
        { urls: 'stun:stun1.l.google.com:19302' }
      ]
    });
    pcRef.current = pc;

    // Receive iPhone remote video stream
    pc.ontrack = (event) => {
      if (remoteVideoRef.current && event.streams[0]) {
        remoteVideoRef.current.srcObject = event.streams[0];
        remoteVideoRef.current.play().catch((e) => console.warn('Remote video play warning:', e));
      }
    };

    pc.onicecandidate = (event) => {
      if (event.candidate && ws.readyState === WebSocket.OPEN) {
        ws.send(JSON.stringify({
          type: 'candidate',
          candidate: event.candidate
        }));
      }
    };

    ws.onmessage = async (event) => {
      try {
        const msg = JSON.parse(event.data);
        if (msg.type === 'offer') {
          // Received SDP Offer from iPhone -> Create SDP Answer
          await pc.setRemoteDescription(new RTCSessionDescription(msg.sdp));
          const answer = await pc.createAnswer();
          await pc.setLocalDescription(answer);
          ws.send(JSON.stringify({
            type: 'answer',
            sdp: pc.localDescription
          }));
        } else if (msg.type === 'candidate' && msg.candidate) {
          // Received ICE candidate from iPhone
          await pc.addIceCandidate(new RTCIceCandidate(msg.candidate));
        } else if (msg.type === 'PHONE_CONNECTED' || msg.type === 'PHONE_STATUS') {
          setPhoneStatus(msg.status || { connected: true });
        } else if (msg.type === 'PHONE_DISCONNECTED') {
          setPhoneStatus({ connected: false });
        }
      } catch (e) {
        console.error('Signaling error on Mac:', e);
      }
    };

    ws.onclose = () => {
      setTimeout(() => {
        if (wsRef.current === ws) {
          initWebRTC();
        }
      }, 3000);
    };
  }, []);

  useEffect(() => {
    initWebRTC();
    return () => {
      if (wsRef.current) wsRef.current.close();
      if (pcRef.current) pcRef.current.close();
    };
  }, [initWebRTC]);

  // Start Recording Swing from Mac
  const handleStartRecording = useCallback(() => {
    if (!remoteVideoRef.current || !remoteVideoRef.current.srcObject) {
      alert('iPhone camera stream not connected yet. Scan the QR code on your iPhone first.');
      return;
    }
    const stream = remoteVideoRef.current.srcObject as MediaStream;
    recordedChunksRef.current = [];
    setRecordDuration(0);

    const mimeType = MediaRecorder.isTypeSupported('video/webm;codecs=vp9')
      ? 'video/webm;codecs=vp9'
      : 'video/webm';

    const recorder = new MediaRecorder(stream, { mimeType });
    recorder.ondataavailable = (event) => {
      if (event.data && event.data.size > 0) {
        recordedChunksRef.current.push(event.data);
      }
    };

    recorder.onstop = async () => {
      const blob = new Blob(recordedChunksRef.current, { type: mimeType });
      try {
        setIsAnalyzing(true);
        setErrorMessage(null);
        // Submit directly to Mac Python backend for OpenCV + MediaPipe pose estimation
        const session = await submitRecordedBlob(
          blob,
          orientation,
          `iPhone Swing (${orientation.replace('_', ' ').toUpperCase()})`
        );
        onSessionReady(session);
      } catch (err: any) {
        console.error('Analysis error on Mac:', err);
        setErrorMessage(err.message || 'Processing swing video failed.');
      } finally {
        setIsAnalyzing(false);
      }
    };

    recorder.start(100);
    mediaRecorderRef.current = recorder;
    setIsRecording(true);
    setAutoTriggerState('recording');

    // Notify iPhone via WebSocket to turn on its RED REC indicator
    if (wsRef.current && wsRef.current.readyState === WebSocket.OPEN) {
      wsRef.current.send(JSON.stringify({ type: 'START_RECORDING' }));
    }
  }, [orientation, onSessionReady]);

  // Stop Recording Swing from Mac
  const handleStopRecording = useCallback(() => {
    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
      mediaRecorderRef.current.stop();
    }
    setIsRecording(false);
    setAutoTriggerState('idle');
    stillnessStartRef.current = null;
    playAudioCue('finish', soundEnabled);

    // Notify iPhone via WebSocket
    if (wsRef.current && wsRef.current.readyState === WebSocket.OPEN) {
      wsRef.current.send(JSON.stringify({ type: 'STOP_RECORDING' }));
    }
  }, [soundEnabled]);

  // Hands-Free Address Optical Motion Detector Loop
  useEffect(() => {
    if (!isAutoRecordEnabled || !phoneStatus.connected || isRecording || isAnalyzing) {
      return;
    }

    const offCanvas = document.createElement('canvas');
    offCanvas.width = 64;
    offCanvas.height = 48;
    const ctx = offCanvas.getContext('2d', { willReadFrequently: true });
    if (!ctx) return;

    let timer: any = null;

    const sampleMotion = () => {
      if (!remoteVideoRef.current || remoteVideoRef.current.paused || remoteVideoRef.current.ended) {
        return;
      }

      ctx.drawImage(remoteVideoRef.current, 0, 0, 64, 48);
      const imgData = ctx.getImageData(0, 0, 64, 48);
      const data = imgData.data;

      if (prevFrameDataRef.current) {
        const prev = prevFrameDataRef.current;
        let diffSum = 0;
        const totalPixels = data.length / 4;

        for (let i = 0; i < data.length; i += 4) {
          diffSum += Math.abs(data[i] - prev[i]) +
                     Math.abs(data[i + 1] - prev[i + 1]) +
                     Math.abs(data[i + 2] - prev[i + 2]);
        }

        const avgMotion = diffSum / (totalPixels * 3);
        setMotionEnergy(Math.round(avgMotion));

        const STILLNESS_THRESHOLD = 14.0;
        const SWING_TRIGGER_THRESHOLD = 38.0;

        // Auto Trigger State Machine
        if (autoTriggerState === 'idle' || autoTriggerState === 'settling') {
          if (avgMotion < STILLNESS_THRESHOLD) {
            // Golfer is standing still at address
            if (!stillnessStartRef.current) {
              stillnessStartRef.current = performance.now();
              setAutoTriggerState('settling');
            } else if (performance.now() - stillnessStartRef.current >= 1200) {
              // Still for 1.2s -> ARM TRIGGER!
              setAutoTriggerState('armed');
              playAudioCue('armed', soundEnabled);
            }
          } else {
            // Motion detected, reset stillness timer
            stillnessStartRef.current = null;
            setAutoTriggerState('idle');
          }
        } else if (autoTriggerState === 'armed') {
          if (avgMotion > SWING_TRIGGER_THRESHOLD) {
            // SWING INITIATED! Auto-trigger recording!
            playAudioCue('trigger', soundEnabled);
            handleStartRecording();

            // Set fixed swing capture window (3.8 seconds), then auto-stop and analyze
            if (recordingTimerRef.current) clearTimeout(recordingTimerRef.current);
            recordingTimerRef.current = setTimeout(() => {
              handleStopRecording();
            }, 3800);
          }
        }
      }

      prevFrameDataRef.current = new Uint8ClampedArray(data);
    };

    timer = setInterval(sampleMotion, 100);

    return () => {
      clearInterval(timer);
      if (recordingTimerRef.current) clearTimeout(recordingTimerRef.current);
    };
  }, [isAutoRecordEnabled, phoneStatus.connected, isRecording, isAnalyzing, autoTriggerState, soundEnabled, handleStartRecording, handleStopRecording]);

  return (
    <div className="space-y-4">
      {/* Top Controls & Wireless Status Bar */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4 shadow-xl flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
        <div className="flex items-center space-x-3">
          <div className={`p-2.5 rounded-xl border flex items-center justify-center ${
            phoneStatus.connected 
              ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-400'
              : 'bg-slate-800 border-slate-700 text-slate-400'
          }`}>
            <Smartphone className="w-5 h-5" />
          </div>

          <div>
            <div className="flex items-center space-x-2">
              <span className="font-bold text-slate-100 text-sm">
                {phoneStatus.connected ? 'iPhone Wireless Camera' : 'iPhone Disconnected'}
              </span>
              <span className={`px-2 py-0.5 rounded-full text-[10px] font-mono font-bold flex items-center space-x-1 ${
                phoneStatus.connected
                  ? 'bg-emerald-950 text-emerald-400 border border-emerald-800'
                  : 'bg-amber-950 text-amber-400 border border-amber-800'
              }`}>
                {phoneStatus.connected ? (
                  <>
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                    <span>Live 1080p Stream</span>
                  </>
                ) : (
                  <span>Ready for QR Scan</span>
                )}
              </span>
            </div>

            <p className="text-slate-400 text-[11px] mt-0.5 font-mono">
              {phoneStatus.connected 
                ? `Resolution: ${phoneStatus.resolution || '1080p'} • Received FPS: ${receivedFps || 60} • Lens: ${phoneStatus.facing}`
                : `Scan QR code with iPhone Safari over local Wi-Fi (${networkInfo?.local_ip || 'local IP'})`}
            </p>
          </div>
        </div>

        {/* Action Controls & Auto-Record Toggle */}
        <div className="flex flex-wrap items-center gap-2">
          {/* Hands-Free Auto-Record Toggle Button */}
          <button
            onClick={() => setIsAutoRecordEnabled((prev) => !prev)}
            className={`flex items-center space-x-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold border transition-all ${
              isAutoRecordEnabled
                ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-300'
                : 'bg-slate-950 border-slate-800 text-slate-400 hover:text-slate-200'
            }`}
            title="Automatically triggers recording when you settle at address and swing"
          >
            <Zap className={`w-3.5 h-3.5 ${isAutoRecordEnabled ? 'text-emerald-400' : 'text-slate-500'}`} />
            <span>Auto-Record: {isAutoRecordEnabled ? 'ON' : 'OFF'}</span>
          </button>

          {/* Audio Chime Mute/Unmute */}
          <button
            onClick={() => setSoundEnabled((prev) => !prev)}
            className="p-1.5 rounded-xl bg-slate-950 border border-slate-800 text-slate-400 hover:text-slate-200"
            title="Audio feedback cues"
          >
            {soundEnabled ? <Volume2 className="w-4 h-4 text-emerald-400" /> : <VolumeX className="w-4 h-4 text-slate-500" />}
          </button>

          <button
            onClick={() => setShowQrModal(true)}
            className="flex items-center space-x-1.5 px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 font-semibold border border-slate-700 transition-colors"
          >
            <QrCode className="w-4 h-4 text-emerald-400" />
            <span>Connect QR</span>
          </button>

          {/* Orientation Selector */}
          <div className="flex items-center space-x-1 bg-slate-950 p-1 rounded-xl border border-slate-800">
            <button
              onClick={() => onOrientationChange('face_on')}
              className={`px-2.5 py-1 rounded-lg transition-all ${
                orientation === 'face_on'
                  ? 'bg-emerald-500 text-slate-950 font-bold'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              Face-On
            </button>
            <button
              onClick={() => onOrientationChange('down_the_line')}
              className={`px-2.5 py-1 rounded-lg transition-all ${
                orientation === 'down_the_line'
                  ? 'bg-cyan-500 text-slate-950 font-bold'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              DTL
            </button>
          </div>
        </div>
      </div>

      {/* Error Message Banner */}
      {errorMessage && (
        <div className="bg-rose-950/60 border border-rose-800 text-rose-300 p-3 rounded-xl flex items-center space-x-2 text-xs">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{errorMessage}</span>
        </div>
      )}

      {/* Main Video Stream Monitor from iPhone */}
      <div className="bg-slate-950 border border-slate-800 rounded-2xl overflow-hidden relative shadow-2xl min-h-[460px] flex items-center justify-center">
        {/* Remote WebRTC Video Element */}
        <video
          ref={remoteVideoRef}
          playsInline
          autoPlay
          muted
          className={`w-full h-full object-contain max-h-[560px] ${!phoneStatus.connected ? 'hidden' : 'block'}`}
        />

        {/* Fallback Display when Phone is Disconnected */}
        {!phoneStatus.connected && (
          <div className="text-center p-8 space-y-4 max-w-md">
            <div className="w-16 h-16 rounded-2xl bg-slate-900 border border-slate-800 flex items-center justify-center text-slate-400 mx-auto">
              <Smartphone className="w-8 h-8 text-emerald-400/70" />
            </div>

            <div>
              <h3 className="text-base font-bold text-slate-200">
                iPhone Camera Not Connected
              </h3>
              <p className="text-xs text-slate-400 mt-1 leading-relaxed">
                Use your iPhone as a wireless 60 FPS golf camera. All video processing, optical auto-triggers, and pose estimation run locally on this Mac.
              </p>
            </div>

            <button
              onClick={() => setShowQrModal(true)}
              className="px-5 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-xs transition-all shadow-lg shadow-emerald-950"
            >
              Show Connection QR Code
            </button>
          </div>
        )}

        {/* Live Stance Framing Guidance Overlay */}
        {phoneStatus.connected && (
          <div className="absolute inset-0 pointer-events-none flex items-center justify-center">
            <div className={`border-2 rounded-2xl w-3/5 h-4/5 flex flex-col justify-between p-4 transition-all duration-300 ${
              autoTriggerState === 'armed'
                ? 'border-emerald-400 bg-emerald-500/10 shadow-[0_0_30px_rgba(52,211,153,0.3)]'
                : autoTriggerState === 'settling'
                ? 'border-amber-400 border-dashed bg-amber-500/5'
                : 'border-dashed border-emerald-500/30'
            }`}>
              <div className="flex items-center justify-between">
                <span className={`text-[10px] font-mono uppercase tracking-widest px-2 py-0.5 rounded ${
                  autoTriggerState === 'armed'
                    ? 'bg-emerald-500 text-slate-950 font-bold'
                    : 'text-emerald-500/70 bg-black/60'
                }`}>
                  {autoTriggerState === 'armed' ? 'LOCKED ON ADDRESS — SWING' : 'Golfer Swing Frame'}
                </span>
                {isAutoRecordEnabled && (
                  <span className="text-[10px] font-mono text-slate-400 bg-black/60 px-2 py-0.5 rounded">
                    Motion: {motionEnergy}
                  </span>
                )}
              </div>

              <div className="w-full border-b border-dashed border-emerald-500/20" />

              <span className="text-[10px] font-mono text-emerald-500/50 uppercase tracking-widest text-center">
                Feet Baseline
              </span>
            </div>
          </div>
        )}

        {/* Live Auto-Record HUD Banner */}
        {isAutoRecordEnabled && phoneStatus.connected && !isRecording && (
          <div className={`absolute top-4 left-4 px-3.5 py-1.5 rounded-full border shadow-xl flex items-center space-x-2 text-xs font-mono font-bold transition-all ${
            autoTriggerState === 'armed'
              ? 'bg-emerald-950 border-emerald-500 text-emerald-300 animate-pulse'
              : autoTriggerState === 'settling'
              ? 'bg-amber-950 border-amber-500 text-amber-300'
              : 'bg-black/80 border-slate-800 text-slate-300'
          }`}>
            <Target className="w-3.5 h-3.5" />
            <span>
              {autoTriggerState === 'armed'
                ? 'ADDRESS LOCKED • READY TO SWING'
                : autoTriggerState === 'settling'
                ? 'SETTLING POSTURE (HOLD 1.2s)...'
                : 'AUTO-RECORD ARMED (STAND IN FRAME)'}
            </span>
          </div>
        )}

        {/* Live Recording HUD on Mac */}
        {isRecording && (
          <div className="absolute top-4 left-4 flex items-center space-x-2 bg-black/85 px-3.5 py-2 rounded-full border border-rose-500/50 shadow-xl">
            <span className="w-3 h-3 rounded-full bg-rose-500 animate-ping" />
            <span className="text-xs font-mono font-bold text-rose-300">
              RECORDING • {Math.floor(recordDuration / 60)}:{(recordDuration % 60).toString().padStart(2, '0')} (AUTO-TRIM)
            </span>
          </div>
        )}

        {/* Live Specs Badge */}
        {phoneStatus.connected && (
          <div className="absolute top-4 right-4 bg-black/80 px-3 py-1 rounded-md border border-slate-700 font-mono text-[11px] text-slate-300">
            {phoneStatus.resolution || '1080p'} @ {receivedFps || 60}fps (Wi-Fi WebRTC)
          </div>
        )}
      </div>

      {/* Recording Control Bar */}
      <div className="bg-slate-900 border border-slate-800 rounded-xl p-4 flex flex-wrap items-center justify-between gap-3 text-xs">
        <div className="text-slate-400 flex items-center space-x-2">
          <span>Capture: <strong className="text-slate-200 capitalize">{orientation.replace('_', ' ')}</strong></span>
          <span>•</span>
          <span className="text-emerald-400">
            {isAutoRecordEnabled ? 'Optical Hands-Free Active' : 'Manual Shutter Mode'}
          </span>
        </div>

        <div className="flex items-center space-x-3">
          {!isRecording ? (
            <button
              onClick={handleStartRecording}
              disabled={!phoneStatus.connected || isAnalyzing}
              className={`flex items-center space-x-2 px-6 py-2.5 rounded-xl font-bold transition-all shadow-lg ${
                phoneStatus.connected && !isAnalyzing
                  ? 'bg-rose-600 hover:bg-rose-500 text-white shadow-rose-950 active:scale-95'
                  : 'bg-slate-800 text-slate-500 cursor-not-allowed'
              }`}
            >
              <Circle className="w-4 h-4 fill-current" />
              <span>Record Swing Manually</span>
            </button>
          ) : (
            <button
              onClick={handleStopRecording}
              className="flex items-center space-x-2 px-6 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-100 font-bold border border-rose-500/40 shadow-lg active:scale-95 transition-all"
            >
              <Square className="w-4 h-4 fill-current text-rose-500" />
              <span>Stop & Analyze Mechanics</span>
            </button>
          )}

          {isAnalyzing && (
            <div className="flex items-center space-x-2 text-emerald-400 font-mono animate-pulse">
              <RefreshCw className="w-4 h-4 animate-spin" />
              <span>Mac Running MediaPipe 33-pt Analysis...</span>
            </div>
          )}
        </div>
      </div>

      {/* iPhone QR Code Connection Modal */}
      {showQrModal && networkInfo && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-slate-700 rounded-2xl max-w-lg w-full p-6 space-y-4 shadow-2xl relative">
            <button
              onClick={() => setShowQrModal(false)}
              className="absolute top-4 right-4 p-1 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="flex items-center space-x-3">
              <div className="p-2.5 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-400">
                <QrCode className="w-6 h-6" />
              </div>
              <div>
                <h3 className="text-base font-bold text-slate-100">
                  Connect iPhone Camera
                </h3>
                <p className="text-xs text-slate-400 font-mono">
                  Local Network: {networkInfo.local_ip}
                </p>
              </div>
            </div>

            {/* QR Code Graphic */}
            <div className="bg-[#090d16] p-4 rounded-xl border border-slate-800 flex flex-col items-center justify-center">
              <img
                src={networkInfo.qr_code_data_url}
                alt="iPhone Camera Connection QR Code"
                className="w-56 h-56 rounded-lg shadow-md"
              />
              <span className="text-[11px] font-mono text-emerald-400 mt-2">
                {networkInfo.camera_url}
              </span>
            </div>

            {/* Step-by-Step iOS Safari Instructions */}
            <div className="bg-slate-950 p-3.5 rounded-xl border border-slate-800 space-y-2 text-xs text-slate-300">
              <span className="font-bold text-emerald-400 block flex items-center space-x-1.5">
                <ShieldCheck className="w-4 h-4" />
                <span>3-Step iPhone Safari Setup</span>
              </span>
              <ol className="list-decimal list-inside space-y-1.5 text-[11px] text-slate-400">
                <li>Ensure iPhone is connected to the same Wi-Fi as this Mac.</li>
                <li>Open iPhone Camera app and scan the QR code (or type the URL into Safari).</li>
                <li>
                  When Safari displays <em>&quot;This Connection Is Not Private&quot;</em> (local self-signed HTTPS certificate):<br />
                  <span className="text-slate-200">Tap <strong>Show Details</strong> &rarr; Tap <strong>visit this website</strong></span>.
                </li>
                <li>Tap <strong>Allow</strong> when Safari asks for camera access.</li>
              </ol>
            </div>

            <div className="pt-2 flex justify-end">
              <button
                onClick={() => setShowQrModal(false)}
                className="px-4 py-2 rounded-xl bg-emerald-500 text-slate-950 font-bold text-xs"
              >
                Done
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
