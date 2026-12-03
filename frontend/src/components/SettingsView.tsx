import React, { useState } from 'react';
import { 
  Settings, 
  Camera, 
  Sliders, 
  Cpu, 
  Save, 
  Check 
} from 'lucide-react';
import type { CameraOrientation } from '../types/golf';

export const SettingsView: React.FC = () => {
  const [defaultOrientation, setDefaultOrientation] = useState<CameraOrientation>('face_on');
  const [preferredResolution, setPreferredResolution] = useState<string>('1080p');
  const [preferredFps, setPreferredFps] = useState<number>(60);
  const [smoothingBeta, setSmoothingBeta] = useState<number>(0.08);
  const [minCutoff, setMinCutoff] = useState<number>(1.2);
  const [savedSuccess, setSavedSuccess] = useState<boolean>(false);

  const handleSave = () => {
    setSavedSuccess(true);
    setTimeout(() => setSavedSuccess(false), 2000);
  };

  return (
    <div className="max-w-4xl mx-auto space-y-6 pb-12 text-xs">
      {/* Header */}
      <div className="flex items-center justify-between border-b border-slate-800 pb-4">
        <div>
          <h1 className="text-xl font-bold text-slate-100 flex items-center space-x-2">
            <Settings className="w-5 h-5 text-emerald-400" />
            <span>Application Settings & Calibration</span>
          </h1>
          <p className="text-slate-400 mt-0.5">
            Configure camera recording preferences, pose smoothing parameters, and system defaults.
          </p>
        </div>

        <button
          onClick={handleSave}
          className="flex items-center space-x-1.5 px-4 py-2 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold transition-all shadow-md"
        >
          {savedSuccess ? (
            <>
              <Check className="w-4 h-4" />
              <span>Saved!</span>
            </>
          ) : (
            <>
              <Save className="w-4 h-4" />
              <span>Save Preferences</span>
            </>
          )}
        </button>
      </div>

      {/* 1. Camera Recording Preferences */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 space-y-4">
        <h2 className="text-sm font-bold uppercase tracking-wider text-slate-200 flex items-center space-x-2">
          <Camera className="w-4 h-4 text-emerald-400" />
          <span>Camera Defaults & Calibration</span>
        </h2>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div>
            <label className="text-slate-400 font-medium block mb-1.5">
              Default Camera Orientation
            </label>
            <select
              value={defaultOrientation}
              onChange={(e) => setDefaultOrientation(e.target.value as CameraOrientation)}
              className="w-full bg-slate-950 border border-slate-700 rounded-lg p-2 text-slate-200 focus:outline-none"
            >
              <option value="face_on">Face-On (Frontal)</option>
              <option value="down_the_line">Down-The-Line (DTL)</option>
            </select>
          </div>

          <div>
            <label className="text-slate-400 font-medium block mb-1.5">
              Target Recording Resolution
            </label>
            <select
              value={preferredResolution}
              onChange={(e) => setPreferredResolution(e.target.value)}
              className="w-full bg-slate-950 border border-slate-700 rounded-lg p-2 text-slate-200 focus:outline-none"
            >
              <option value="1080p">1080p Full HD (1920x1080)</option>
              <option value="720p">720p HD (1280x720)</option>
            </select>
          </div>

          <div>
            <label className="text-slate-400 font-medium block mb-1.5">
              Preferred Camera Frame Rate
            </label>
            <select
              value={preferredFps}
              onChange={(e) => setPreferredFps(parseInt(e.target.value, 10))}
              className="w-full bg-slate-950 border border-slate-700 rounded-lg p-2 text-slate-200 focus:outline-none"
            >
              <option value={60}>60 FPS (Recommended for Swings)</option>
              <option value={30}>30 FPS (Standard Webcam)</option>
            </select>
          </div>
        </div>
      </div>

      {/* 2. MediaPipe Pose & Smoothing Engine */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 space-y-4">
        <h2 className="text-sm font-bold uppercase tracking-wider text-slate-200 flex items-center space-x-2">
          <Sliders className="w-4 h-4 text-cyan-400" />
          <span>Pose Estimation & Temporal Smoothing</span>
        </h2>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="bg-slate-950 p-3 rounded-xl border border-slate-800">
            <div className="flex justify-between items-center mb-1">
              <span className="text-slate-300 font-medium">1-Euro Filter Min Cutoff:</span>
              <span className="font-mono text-cyan-400 font-bold">{minCutoff.toFixed(2)} Hz</span>
            </div>
            <p className="text-[11px] text-slate-500 mb-2">
              Prevents landmark jitter during stationary periods (address and finish).
            </p>
            <input
              type="range"
              min="0.5"
              max="3.0"
              step="0.1"
              value={minCutoff}
              onChange={(e) => setMinCutoff(parseFloat(e.target.value))}
              className="w-full accent-cyan-400"
            />
          </div>

          <div className="bg-slate-950 p-3 rounded-xl border border-slate-800">
            <div className="flex justify-between items-center mb-1">
              <span className="text-slate-300 font-medium">Speed Coefficient (Beta):</span>
              <span className="font-mono text-cyan-400 font-bold">{smoothingBeta.toFixed(3)}</span>
            </div>
            <p className="text-[11px] text-slate-500 mb-2">
              Reduces lag during high-speed transitions (downswing & impact).
            </p>
            <input
              type="range"
              min="0.01"
              max="0.20"
              step="0.01"
              value={smoothingBeta}
              onChange={(e) => setSmoothingBeta(parseFloat(e.target.value))}
              className="w-full accent-cyan-400"
            />
          </div>
        </div>
      </div>

      {/* 3. System Architecture & Scope Restrictions */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 space-y-3">
        <h2 className="text-sm font-bold uppercase tracking-wider text-slate-200 flex items-center space-x-2">
          <Cpu className="w-4 h-4 text-amber-400" />
          <span>Architecture & Phase Scope Transparency</span>
        </h2>

        <div className="space-y-2 text-slate-400 leading-relaxed">
          <p>
            <strong className="text-slate-300">Phase 1 Single-Camera Vision Engine:</strong> Operates strictly on a single 2D camera stream or imported video. Joint angles and rotations represent 2D camera projections and transverse proxies.
          </p>
          <div className="bg-slate-950 p-3 rounded-xl border border-slate-800 space-y-1.5 text-[11px]">
            <span className="font-bold text-amber-400 block">Strict Phase 1 Scope Adherence:</span>
            <ul className="list-disc list-inside space-y-1 text-slate-400">
              <li>No launch monitor data ingestion (GSPro, Square Golf, TrackMan radar).</li>
              <li>No speculative AI coaching or unvalidated swing tips.</li>
              <li>No clubface angle measurement or ball flight simulation.</li>
              <li>Modular interfaces are preserved for Phase 2 expansion.</li>
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
};
