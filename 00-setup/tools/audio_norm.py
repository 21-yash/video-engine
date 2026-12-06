#!/usr/bin/env python3
"""Shared two-pass ffmpeg loudnorm helper for studio mix.py scripts."""
import json
import os
import re
import subprocess
import tempfile
import wave
import numpy as np


def write_normalized_wav(mix: np.ndarray, sr: int, out_path: str, target_lufs: float = -17.0, target_tp: float = -1.5, channels: int = 1) -> None:
    """Write float32 audio array to out_path mastered via two-pass ffmpeg loudnorm."""
    os.makedirs(os.path.dirname(os.path.abspath(out_path)), exist_ok=True)
    pcm = (np.clip(mix, -1.0, 1.0) * 32767).astype(np.int16).tobytes()
    with tempfile.TemporaryDirectory() as td:
        raw_wav = os.path.join(td, "raw.wav")
        with wave.open(raw_wav, "wb") as w:
            w.setnchannels(channels)
            w.setsampwidth(2)
            w.setframerate(sr)
            w.writeframes(pcm)
        m_res = subprocess.run(
            ["ffmpeg", "-hide_banner", "-i", raw_wav, "-af", f"loudnorm=I={target_lufs}:TP={target_tp}:LRA=7:print_format=json", "-f", "null", "-"],
            capture_output=True,
            text=True,
        )
        m = re.search(r'\{[^{}]*"input_i"[^{}]*\}', m_res.stderr, re.S)
        if m:
            d = json.loads(m.group(0))
            af = (
                f"loudnorm=I={target_lufs}:TP={target_tp}:LRA=7:linear=true:"
                f"measured_I={d['input_i']}:measured_TP={d['input_tp']}:"
                f"measured_LRA={d['input_lra']}:measured_thresh={d['input_thresh']}:offset={d['target_offset']}"
            )
        else:
            af = f"loudnorm=I={target_lufs}:TP={target_tp}:LRA=7"
        subprocess.run(["ffmpeg", "-y", "-v", "error", "-i", raw_wav, "-af", af, "-ar", str(sr), "-ac", str(channels), "-c:a", "pcm_s16le", out_path], check=True)
