"""Acoustic Impact Strike Detector

Extracts audio from recorded golf swings using ffmpeg and analyzes high-frequency
transient acoustic energy to corroborate physical ball impact.
"""

from __future__ import annotations

import logging
import os
import subprocess
import tempfile
from typing import Dict, List, Optional, Tuple
import numpy as np

logger = logging.getLogger("golf_cv.audio")

class AudioImpactDetector:
    """Detects golf ball impact transients from video audio tracks."""

    def __init__(self, sample_rate: int = 16000) -> None:
        self.sample_rate = sample_rate

    def extract_audio_wav(self, video_path: str, output_wav_path: str) -> bool:
        """Extracts mono 16kHz WAV from video using ffmpeg."""
        if not os.path.exists(video_path):
            return False
        try:
            cmd = [
                "ffmpeg",
                "-y",
                "-i", video_path,
                "-vn",
                "-ac", "1",
                "-ar", str(self.sample_rate),
                "-f", "wav",
                output_wav_path
            ]
            result = subprocess.run(
                cmd,
                stdout=subprocess.PIPE,
                stderr=subprocess.PIPE,
                check=True,
                timeout=15
            )
            return os.path.exists(output_wav_path) and os.path.getsize(output_wav_path) > 100
        except Exception as e:
            logger.warning(f"Audio extraction failed for {video_path}: {e}")
            return False

    def detect_impact_spike(
        self,
        video_path: str,
        fps: float = 30.0,
        search_window_sec: Optional[Tuple[float, float]] = None
    ) -> Optional[Dict[str, float]]:
        """
        Analyzes audio track and returns detected impact time in seconds, frame index,
        and acoustic spike confidence.
        """
        with tempfile.NamedTemporaryFile(suffix=".wav", delete=False) as tmp_file:
            tmp_wav = tmp_file.name

        try:
            extracted = self.extract_audio_wav(video_path, tmp_wav)
            if not extracted:
                return None

            # Read wav using scipy
            from scipy.io import wavfile
            sr, data = wavfile.read(tmp_wav)
            if len(data) == 0:
                return None

            data = data.astype(np.float32)
            # Normalize
            max_val = np.max(np.abs(data))
            if max_val > 0:
                data = data / max_val

            # Compute short-time energy with a 5ms window
            frame_len = int(0.005 * sr)
            hop_len = int(0.002 * sr)
            if len(data) < frame_len:
                return None

            # High-pass filter proxy: difference signal (sharp transients)
            diff_data = np.diff(data, prepend=data[0])
            energy = np.convolve(diff_data ** 2, np.ones(frame_len) / frame_len, mode="valid")

            times = np.arange(len(energy)) * (hop_len / sr)

            # Restrict to search window if provided
            if search_window_sec is not None:
                start_sec, end_sec = search_window_sec
                mask = (times >= start_sec) & (times <= end_sec)
                if not np.any(mask):
                    mask = np.ones_like(times, dtype=bool)
            else:
                mask = np.ones_like(times, dtype=bool)

            masked_energy = np.where(mask, energy[:len(times)], 0.0)
            max_idx = np.argmax(masked_energy)
            peak_energy = float(masked_energy[max_idx])

            # Median baseline energy
            baseline = float(np.median(energy)) + 1e-6
            spike_ratio = peak_energy / baseline

            if spike_ratio > 3.0:  # Transient spike detected
                impact_time = float(times[max_idx])
                impact_frame = int(round(impact_time * fps))
                confidence = min(0.99, max(0.5, (spike_ratio - 3.0) / 10.0))
                return {
                    "impact_timestamp_sec": round(impact_time, 3),
                    "impact_frame": impact_frame,
                    "confidence": round(confidence, 3),
                    "spike_ratio": round(spike_ratio, 2)
                }

            return None
        except Exception as e:
            logger.warning(f"Failed to detect impact spike: {e}")
            return None
        finally:
            if os.path.exists(tmp_wav):
                try:
                    os.remove(tmp_wav)
                except OSError:
                    pass
