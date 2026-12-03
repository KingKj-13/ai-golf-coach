import React, { useRef, useState, useEffect, useCallback } from 'react';
import { 
  Camera, 
  Circle, 
  Square, 
  RotateCcw, 
  Upload, 
  Smartphone,
  Video
} from 'lucide-react';
import type { CameraOrientation, Session } from '../types/golf';
import { submitRecordedBlob, uploadVideoFile, getCameraGuidance } from '../services/api';
import { MacCameraHub } from './MacCameraHub';

interface RecordSwingViewProps {
  onSessionReady: (session: Session) => void;
}

type InputSource = 'iphone_wireless' | 'mac_webcam' | 'import_file';

export const RecordSwingView: React.FC<RecordSwingViewProps> = ({ onSessionReady }) => {
  const [inputSource, setInputSource] = useState<InputSource>('iphone_wireless');
  const [orientation, setOrientation] = useState<CameraOrientation>('face_on');
  const [guidance, setGuidance] = useState<any>(null);

  // Local Webcam State (for Fallback/Local Testing)
  const videoRef = useRef<HTMLVideoElement>(null);
  const replayRef = useRef<HTMLVideoElement>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const recordedChunksRef = useRef<Blob[]>([]);

  const [devices, setDevices] = useState<MediaDeviceInfo[]>([]);
  const [selectedDeviceId, setSelectedDeviceId] = useState<string>('');
  const [isRecording, setIsRecording] = useState<boolean>(false);
  const [recordedBlob, setRecordedBlob] = useState<Blob | null>(null);
  const [isAnalyzing, setIsAnalyzing] = useState<boolean>(false);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const [isDragging, setIsDragging] = useState<boolean>(false);

  useEffect(() => {
    getCameraGuidance(orientation)
      .then(setGuidance)
      .catch((err) => console.error('Guidance load error:', err));
  }, [orientation]);

  useEffect(() => {
    if (inputSource !== 'mac_webcam') return;
    async function loadDevices() {
      try {
        const devList = await navigator.mediaDevices.enumerateDevices();
        const videoDevs = devList.filter((d) => d.kind === 'videoinput');
        setDevices(videoDevs);
        if (videoDevs.length > 0 && !selectedDeviceId) {
          setSelectedDeviceId(videoDevs[0].deviceId);
        }
      } catch (e) {
        console.warn('Could not enumerate video devices:', e);
      }
    }
    loadDevices();
  }, [inputSource, selectedDeviceId]);

  const startCamera = useCallback(async () => {
    try {
      if (videoRef.current && videoRef.current.srcObject) {
        const stream = videoRef.current.srcObject as MediaStream;
        stream.getTracks().forEach((t) => t.stop());
      }

      const constraints: MediaStreamConstraints = {
        video: {
          deviceId: selectedDeviceId ? { exact: selectedDeviceId } : undefined,
          width: { ideal: 1920 },
          height: { ideal: 1080 }
        },
        audio: false
      };

      const stream = await navigator.mediaDevices.getUserMedia(constraints);
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        videoRef.current.play();
      }
    } catch (err: any) {
      console.error('Webcam access error:', err);
    }
  }, [selectedDeviceId]);

  const stopCamera = useCallback(() => {
    if (videoRef.current && videoRef.current.srcObject) {
      const stream = videoRef.current.srcObject as MediaStream;
      stream.getTracks().forEach((t) => t.stop());
      videoRef.current.srcObject = null;
    }
  }, []);

  useEffect(() => {
    if (inputSource === 'mac_webcam') {
      startCamera();
    } else {
      stopCamera();
    }
    return () => stopCamera();
  }, [inputSource, startCamera, stopCamera]);

  const handleStartRecording = () => {
    if (!videoRef.current || !videoRef.current.srcObject) return;
    const stream = videoRef.current.srcObject as MediaStream;
    recordedChunksRef.current = [];
    setRecordedBlob(null);

    const mimeType = MediaRecorder.isTypeSupported('video/webm;codecs=vp9')
      ? 'video/webm;codecs=vp9'
      : 'video/webm';

    const recorder = new MediaRecorder(stream, { mimeType });
    recorder.ondataavailable = (event) => {
      if (event.data && event.data.size > 0) {
        recordedChunksRef.current.push(event.data);
      }
    };

    recorder.onstop = () => {
      const blob = new Blob(recordedChunksRef.current, { type: mimeType });
      setRecordedBlob(blob);
      if (replayRef.current) {
        replayRef.current.src = URL.createObjectURL(blob);
      }
    };

    recorder.start(100);
    mediaRecorderRef.current = recorder;
    setIsRecording(true);
  };

  const handleStopRecording = () => {
    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
      mediaRecorderRef.current.stop();
    }
    setIsRecording(false);
  };

  const handleAnalyzeWebcamRecording = async () => {
    if (!recordedBlob) return;
    try {
      setIsAnalyzing(true);
      const session = await submitRecordedBlob(
        recordedBlob,
        orientation,
        `Mac Recording (${orientation.replace('_', ' ').toUpperCase()})`
      );
      stopCamera();
      onSessionReady(session);
    } catch (err: any) {
      console.error('Analysis error:', err);
      alert(err.message || 'Failed to analyze recording.');
    } finally {
      setIsAnalyzing(false);
    }
  };

  const handleFileSelected = async (file: File) => {
    try {
      setIsAnalyzing(true);
      const session = await uploadVideoFile(file, orientation, file.name);
      stopCamera();
      onSessionReady(session);
    } catch (err: any) {
      console.error('File upload error:', err);
      alert(err.message || 'Failed to upload and analyze video.');
    } finally {
      setIsAnalyzing(false);
    }
  };

  return (
    <div className="max-w-6xl mx-auto space-y-6 pb-12">
      {/* Top Header & Input Source Switcher */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-800 pb-4">
        <div>
          <h1 className="text-xl font-bold text-slate-100 flex items-center space-x-2">
            <Camera className="w-5 h-5 text-emerald-400" />
            <span>Record Golf Swing</span>
          </h1>
          <p className="text-xs text-slate-400 mt-0.5">
            Stream high-framerate wireless video from your iPhone or use a local camera. All CV processing runs on this Mac.
          </p>
        </div>

        {/* Source Toggle */}
        <div className="flex items-center space-x-1.5 bg-slate-900 p-1 rounded-xl border border-slate-800 text-xs">
          <button
            onClick={() => setInputSource('iphone_wireless')}
            className={`flex items-center space-x-1.5 px-3 py-1.5 rounded-lg font-bold transition-all ${
              inputSource === 'iphone_wireless'
                ? 'bg-emerald-500 text-slate-950 shadow-md'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <Smartphone className="w-3.5 h-3.5" />
            <span>iPhone Wireless</span>
          </button>

          <button
            onClick={() => setInputSource('mac_webcam')}
            className={`flex items-center space-x-1.5 px-3 py-1.5 rounded-lg font-medium transition-all ${
              inputSource === 'mac_webcam'
                ? 'bg-emerald-500 text-slate-950 font-bold shadow-md'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <Video className="w-3.5 h-3.5" />
            <span>Mac Webcam</span>
          </button>

          <button
            onClick={() => setInputSource('import_file')}
            className={`flex items-center space-x-1.5 px-3 py-1.5 rounded-lg font-medium transition-all ${
              inputSource === 'import_file'
                ? 'bg-emerald-500 text-slate-950 font-bold shadow-md'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <Upload className="w-3.5 h-3.5" />
            <span>Import File</span>
          </button>
        </div>
      </div>

      {/* Camera Guidance Card */}
      {guidance && (
        <div className="bg-slate-900/80 border border-slate-800 rounded-xl p-3.5 text-xs grid grid-cols-1 md:grid-cols-3 gap-3">
          <div className="md:col-span-1 border-r border-slate-800/80 pr-3">
            <span className="font-bold text-slate-200 block">{guidance.title}</span>
            <p className="text-slate-400 mt-1 leading-relaxed">{guidance.positioning}</p>
          </div>
          <div className="text-slate-400 space-y-1">
            <span className="font-semibold text-emerald-400 block">Optimal For:</span>
            <ul className="list-disc list-inside space-y-0.5 text-[11px]">
              {guidance.strengths?.map((s: string, idx: number) => (
                <li key={idx}>{s}</li>
              ))}
            </ul>
          </div>
          <div className="text-slate-400 space-y-1">
            <span className="font-semibold text-amber-400 block">Single-Camera Caveats:</span>
            <ul className="list-disc list-inside space-y-0.5 text-[11px]">
              {guidance.limitations?.map((l: string, idx: number) => (
                <li key={idx}>{l}</li>
              ))}
            </ul>
          </div>
        </div>
      )}

      {/* Main Mode View */}
      {inputSource === 'iphone_wireless' ? (
        <MacCameraHub
          onSessionReady={onSessionReady}
          orientation={orientation}
          onOrientationChange={setOrientation}
        />
      ) : inputSource === 'mac_webcam' ? (
        <div className="space-y-4">
          {/* Webcam display */}
          <div className="bg-slate-950 border border-slate-800 rounded-2xl overflow-hidden relative shadow-2xl min-h-[420px] flex items-center justify-center">
            {!recordedBlob ? (
              <video
                ref={videoRef}
                playsInline
                muted
                className="w-full h-full object-contain max-h-[500px]"
              />
            ) : (
              <video
                ref={replayRef}
                controls
                playsInline
                className="w-full h-full object-contain max-h-[500px]"
              />
            )}
          </div>

          <div className="bg-slate-900 border border-slate-800 rounded-xl p-3 flex flex-wrap items-center justify-between gap-3 text-xs">
            <div className="flex items-center space-x-2">
              <Camera className="w-4 h-4 text-slate-400" />
              <select
                value={selectedDeviceId}
                onChange={(e) => {
                  setSelectedDeviceId(e.target.value);
                  setRecordedBlob(null);
                }}
                className="bg-slate-950 border border-slate-700 text-slate-300 rounded px-2 py-1 text-xs focus:outline-none"
              >
                {devices.map((d) => (
                  <option key={d.deviceId} value={d.deviceId}>
                    {d.label || `Camera ${d.deviceId.slice(0, 5)}`}
                  </option>
                ))}
              </select>
            </div>

            <div className="flex items-center space-x-2">
              {!recordedBlob ? (
                !isRecording ? (
                  <button
                    onClick={handleStartRecording}
                    className="flex items-center space-x-1.5 px-4 py-2 rounded-lg bg-rose-600 hover:bg-rose-500 text-white font-bold"
                  >
                    <Circle className="w-4 h-4 fill-current" />
                    <span>Start Recording</span>
                  </button>
                ) : (
                  <button
                    onClick={handleStopRecording}
                    className="flex items-center space-x-1.5 px-4 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-100 font-bold"
                  >
                    <Square className="w-4 h-4 fill-current text-rose-500" />
                    <span>Stop & Preview</span>
                  </button>
                )
              ) : (
                <>
                  <button
                    onClick={() => {
                      setRecordedBlob(null);
                      startCamera();
                    }}
                    className="flex items-center space-x-1.5 px-3 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300"
                  >
                    <RotateCcw className="w-4 h-4" />
                    <span>Re-record</span>
                  </button>
                  <button
                    onClick={handleAnalyzeWebcamRecording}
                    disabled={isAnalyzing}
                    className="flex items-center space-x-1.5 px-5 py-2 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold"
                  >
                    {isAnalyzing ? 'Analyzing...' : 'Analyze This Swing'}
                  </button>
                </>
              )}
            </div>
          </div>
        </div>
      ) : (
        /* Drag & Drop File Import */
        <div
          onDragOver={(e) => {
            e.preventDefault();
            setIsDragging(true);
          }}
          onDragLeave={() => setIsDragging(false)}
          onDrop={(e) => {
            e.preventDefault();
            setIsDragging(false);
            if (e.dataTransfer.files && e.dataTransfer.files[0]) {
              handleFileSelected(e.dataTransfer.files[0]);
            }
          }}
          onClick={() => fileInputRef.current?.click()}
          className={`border-2 border-dashed rounded-2xl p-12 text-center cursor-pointer transition-all flex flex-col items-center justify-center min-h-[300px] ${
            isDragging
              ? 'border-emerald-400 bg-emerald-500/10'
              : 'border-slate-800 bg-slate-900/50 hover:border-slate-700 hover:bg-slate-900'
          }`}
        >
          <input
            ref={fileInputRef}
            type="file"
            accept="video/*,.mp4,.mov,.webm,.avi"
            className="hidden"
            onChange={(e) => {
              if (e.target.files && e.target.files[0]) {
                handleFileSelected(e.target.files[0]);
              }
            }}
          />
          <div className="w-16 h-16 rounded-2xl bg-slate-800 flex items-center justify-center text-slate-300 mb-4">
            <Upload className="w-8 h-8 text-emerald-400" />
          </div>
          <span className="text-base font-bold text-slate-200">
            Import Existing Golf Swing Video
          </span>
          <p className="text-xs text-slate-400 mt-1 max-w-sm">
            Drag and drop an MP4, MOV, or WebM video or click to browse files. The Mac will run full MediaPipe 33-joint pose analysis.
          </p>
          {isAnalyzing && (
            <span className="mt-4 text-xs text-emerald-400 font-mono animate-pulse">
              Processing video & extracting 33 body landmarks on Mac...
            </span>
          )}
        </div>
      )}
    </div>
  );
};
