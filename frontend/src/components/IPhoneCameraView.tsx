import React, { useRef, useState, useEffect, useCallback } from 'react';
import { 
  RefreshCw, 
  WifiOff, 
  SwitchCamera, 
  AlertCircle
} from 'lucide-react';

export const IPhoneCameraView: React.FC = () => {
  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const wsRef = useRef<WebSocket | null>(null);
  const pcRef = useRef<RTCPeerConnection | null>(null);

  const [facingMode, setFacingMode] = useState<'environment' | 'user'>('environment');
  const [connectionStatus, setConnectionStatus] = useState<'connecting' | 'connected' | 'disconnected'>('connecting');
  const [isRecording, setIsRecording] = useState<boolean>(false);
  const [recordDuration, setRecordDuration] = useState<number>(0);
  const [actualFps, setActualFps] = useState<number>(0);
  const [resolution, setResolution] = useState<string>('Detecting...');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  // Measure actual camera rendered FPS
  useEffect(() => {
    let frameCount = 0;
    let lastTime = performance.now();
    let animId: number;

    const checkFps = () => {
      frameCount++;
      const now = performance.now();
      if (now - lastTime >= 1000) {
        setActualFps(Math.round((frameCount * 1000) / (now - lastTime)));
        frameCount = 0;
        lastTime = now;
      }
      animId = requestAnimationFrame(checkFps);
    };

    animId = requestAnimationFrame(checkFps);
    return () => cancelAnimationFrame(animId);
  }, []);

  // Timer when Mac triggers recording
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

  // Start iPhone Camera
  const startCamera = useCallback(async () => {
    try {
      setErrorMessage(null);
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((t) => t.stop());
      }

      const constraints: MediaStreamConstraints = {
        video: {
          facingMode: { ideal: facingMode },
          width: { ideal: 1920, min: 1280 },
          height: { ideal: 1080, min: 720 },
          frameRate: { ideal: 60, min: 30 }
        },
        audio: false
      };

      const stream = await navigator.mediaDevices.getUserMedia(constraints);
      streamRef.current = stream;

      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        videoRef.current.play().catch((e) => console.warn('Video play warning:', e));
      }

      const track = stream.getVideoTracks()[0];
      const settings = track.getSettings();
      setResolution(`${settings.width || 1920}x${settings.height || 1080}`);

      // If WebRTC PeerConnection is already active, replace track
      if (pcRef.current) {
        const senders = pcRef.current.getSenders();
        const videoSender = senders.find((s) => s.track?.kind === 'video');
        if (videoSender) {
          videoSender.replaceTrack(track);
        } else {
          pcRef.current.addTrack(track, stream);
        }
      }
    } catch (err: any) {
      console.error('iPhone Camera Error:', err);
      if (err.name === 'NotAllowedError') {
        setErrorMessage('Camera access was denied. Please allow camera permissions in Safari settings.');
      } else if (err.name === 'NotFoundError') {
        setErrorMessage('No camera found on this device.');
      } else {
        setErrorMessage(`Camera error: ${err.message || 'Unable to access camera.'}`);
      }
    }
  }, [facingMode]);

  // Initialize WebRTC and Signaling Connection
  const initWebRTC = useCallback(() => {
    const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
    const wsUrl = `${protocol}//${window.location.host}/ws/signaling/phone`;

    if (wsRef.current) {
      wsRef.current.close();
    }

    const ws = new WebSocket(wsUrl);
    wsRef.current = ws;

    // WebRTC PeerConnection with local STUN for ICE gathering
    const pc = new RTCPeerConnection({
      iceServers: [
        { urls: 'stun:stun.l.google.com:19302' },
        { urls: 'stun:stun1.l.google.com:19302' }
      ]
    });
    pcRef.current = pc;

    // Add camera track if stream is ready
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => {
        pc.addTrack(track, streamRef.current!);
      });
    }

    // Send local ICE candidates to Mac via WebSocket
    pc.onicecandidate = (event) => {
      if (event.candidate && ws.readyState === WebSocket.OPEN) {
        ws.send(JSON.stringify({
          type: 'candidate',
          candidate: event.candidate
        }));
      }
    };

    pc.onconnectionstatechange = () => {
      if (pc.connectionState === 'connected') {
        setConnectionStatus('connected');
      } else if (pc.connectionState === 'disconnected' || pc.connectionState === 'failed') {
        setConnectionStatus('disconnected');
      }
    };

    ws.onopen = async () => {
      setConnectionStatus('connecting');
      // Create and send SDP Offer to Mac
      try {
        const offer = await pc.createOffer({
          offerToReceiveAudio: false,
          offerToReceiveVideo: false
        });
        await pc.setLocalDescription(offer);
        ws.send(JSON.stringify({
          type: 'offer',
          sdp: pc.localDescription
        }));

        // Send initial status
        ws.send(JSON.stringify({
          type: 'PHONE_STATUS',
          status: {
            connected: true,
            resolution,
            fps: actualFps,
            facing: facingMode,
            is_recording: false
          }
        }));
      } catch (e) {
        console.error('Error creating WebRTC offer:', e);
      }
    };

    ws.onmessage = async (event) => {
      try {
        const msg = JSON.parse(event.data);
        if (msg.type === 'answer') {
          // Received SDP Answer from Mac
          await pc.setRemoteDescription(new RTCSessionDescription(msg.sdp));
          setConnectionStatus('connected');
        } else if (msg.type === 'candidate' && msg.candidate) {
          // Received ICE candidate from Mac
          await pc.addIceCandidate(new RTCIceCandidate(msg.candidate));
        } else if (msg.type === 'START_RECORDING') {
          setIsRecording(true);
        } else if (msg.type === 'STOP_RECORDING') {
          setIsRecording(false);
        }
      } catch (e) {
        console.error('Signaling error:', e);
      }
    };

    ws.onclose = () => {
      setConnectionStatus('disconnected');
      // Attempt auto-reconnect after 3 seconds
      setTimeout(() => {
        if (wsRef.current === ws) {
          initWebRTC();
        }
      }, 3000);
    };

    ws.onerror = (e) => {
      console.warn('Signaling socket error:', e);
    };
  }, [actualFps, facingMode, resolution]);

  useEffect(() => {
    startCamera();
    initWebRTC();

    return () => {
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((t) => t.stop());
      }
      if (wsRef.current) {
        wsRef.current.close();
      }
      if (pcRef.current) {
        pcRef.current.close();
      }
    };
  }, [facingMode]);

  const toggleCameraFacing = () => {
    setFacingMode((prev) => (prev === 'environment' ? 'user' : 'environment'));
  };

  return (
    <div className="fixed inset-0 bg-black text-white flex flex-col justify-between overflow-hidden select-none">
      {/* Full-Screen Camera Video Feed */}
      <video
        ref={videoRef}
        playsInline
        muted
        autoPlay
        className="absolute inset-0 w-full h-full object-cover"
      />

      {/* Golfer Stance Silhouette / Alignment Box */}
      <div className="absolute inset-0 pointer-events-none flex items-center justify-center p-6">
        <div className="border-2 border-dashed border-emerald-400/40 rounded-2xl w-4/5 h-4/5 flex flex-col justify-between p-4">
          <div className="text-center">
            <span className="text-[11px] font-mono uppercase tracking-widest text-emerald-400/80 bg-black/60 px-2 py-0.5 rounded">
              Golfer Stance Frame
            </span>
          </div>
          <div className="w-full border-b border-dashed border-emerald-400/30" />
          <div className="text-center">
            <span className="text-[11px] font-mono uppercase tracking-widest text-emerald-400/80 bg-black/60 px-2 py-0.5 rounded">
              Feet Baseline
            </span>
          </div>
        </div>
      </div>

      {/* Top HUD: Status, Resolution, FPS */}
      <header className="relative z-10 p-4 bg-gradient-to-b from-black/80 to-transparent flex items-center justify-between text-xs font-mono">
        {/* Connection status */}
        <div className="flex items-center space-x-2">
          {connectionStatus === 'connected' ? (
            <div className="flex items-center space-x-1.5 bg-emerald-950/80 border border-emerald-500/50 px-2.5 py-1 rounded-full text-emerald-400 font-bold">
              <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
              <span>Streaming to Mac</span>
            </div>
          ) : connectionStatus === 'connecting' ? (
            <div className="flex items-center space-x-1.5 bg-amber-950/80 border border-amber-500/50 px-2.5 py-1 rounded-full text-amber-400">
              <RefreshCw className="w-3 h-3 animate-spin" />
              <span>Connecting to Mac...</span>
            </div>
          ) : (
            <div className="flex items-center space-x-1.5 bg-rose-950/80 border border-rose-500/50 px-2.5 py-1 rounded-full text-rose-400">
              <WifiOff className="w-3 h-3" />
              <span>Disconnected</span>
            </div>
          )}
        </div>

        {/* Stream Specs */}
        <div className="flex items-center space-x-2 bg-black/60 px-2.5 py-1 rounded-md border border-slate-700/60 text-slate-300">
          <span>{resolution}</span>
          <span className="text-slate-500">•</span>
          <span className="text-emerald-400 font-bold">{actualFps} FPS</span>
        </div>
      </header>

      {/* Center: Prominent Synchronized Recording Badge (Triggered by Mac) */}
      {isRecording && (
        <div className="relative z-10 flex flex-col items-center justify-center">
          <div className="bg-rose-600/90 backdrop-blur border-2 border-white/60 px-6 py-2.5 rounded-full flex items-center space-x-3 shadow-2xl animate-pulse">
            <span className="w-3.5 h-3.5 rounded-full bg-white" />
            <span className="text-base font-bold tracking-wider font-mono text-white">
              MAC RECORDING • {Math.floor(recordDuration / 60)}:{(recordDuration % 60).toString().padStart(2, '0')}
            </span>
          </div>
          <span className="text-xs text-white/80 bg-black/50 px-3 py-1 rounded mt-2">
            Swing naturally — Mac is capturing your mechanics
          </span>
        </div>
      )}

      {/* Error message banner */}
      {errorMessage && (
        <div className="relative z-10 m-4 p-3 bg-rose-950/90 border border-rose-600 text-rose-200 rounded-xl text-xs flex items-center space-x-2">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{errorMessage}</span>
        </div>
      )}

      {/* Bottom Controls */}
      <footer className="relative z-10 p-5 bg-gradient-to-t from-black/80 to-transparent flex items-center justify-between">
        <div className="text-[11px] text-slate-400">
          Lens: <strong className="text-slate-200 capitalize">{facingMode === 'environment' ? 'Rear Wide' : 'Front Selfie'}</strong>
        </div>

        <div className="flex items-center space-x-3">
          <button
            onClick={toggleCameraFacing}
            className="flex items-center space-x-1.5 px-4 py-2.5 rounded-xl bg-slate-800/90 border border-slate-700 text-white font-medium text-xs shadow-lg active:scale-95 transition-all"
          >
            <SwitchCamera className="w-4 h-4" />
            <span>Flip Lens</span>
          </button>

          <button
            onClick={() => {
              startCamera();
              initWebRTC();
            }}
            className="p-2.5 rounded-xl bg-slate-800/90 border border-slate-700 text-slate-300 hover:text-white text-xs active:scale-95 transition-all"
            title="Reconnect Stream"
          >
            <RefreshCw className="w-4 h-4" />
          </button>
        </div>
      </footer>
    </div>
  );
};
