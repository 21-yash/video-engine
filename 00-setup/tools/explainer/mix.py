#!/usr/bin/env python3
"""mix.py <timeline.json> <voice.mp3|wav> <sfx_dir> <out.wav>
Mixes voiceover + explainer SFX cues (no music bed by default; mastered to -16 LUFS / -1.5 dBTP)."""
import json
import os
import subprocess
import sys
import wave
import numpy as np

sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
from audio_norm import write_normalized_wav

tl, vo, sd, out = sys.argv[1:5]
T = json.load(open(tl, encoding="utf-8"))
SR = 48000
N = int(T["duration"] * SR) + SR
raw = subprocess.run(
    ["ffmpeg", "-v", "error", "-i", vo, "-ac", "1", "-ar", str(SR), "-f", "s16le", "-"],
    capture_output=True,
).stdout
v = np.frombuffer(raw, np.int16).astype(np.float32) / 32768.0
mix = np.zeros(N, np.float32)
mix[: min(len(v), N)] += v[:N]

cache = {}


def load_clip(path_or_name):
    if path_or_name not in cache:
        p = path_or_name if os.path.isfile(path_or_name) else f"{sd}/{path_or_name}.wav"
        if p.endswith(".wav") and os.path.isfile(p):
            with wave.open(p) as w:
                cache[path_or_name] = (
                    np.frombuffer(w.readframes(w.getnframes()), np.int16).astype(np.float32) / 32768.0
                )
        else:
            r = subprocess.run(
                ["ffmpeg", "-v", "error", "-i", p, "-ac", "1", "-ar", str(SR), "-f", "s16le", "-"],
                capture_output=True,
            ).stdout
            cache[path_or_name] = np.frombuffer(r, np.int16).astype(np.float32) / 32768.0
    return cache[path_or_name]


def put(name, t, db, loop=False, offset=0.0):
    x = load_clip(name)[int(offset * SR) :]
    a = max(0, int(t * SR))
    if a >= N:
        return
    g = 10 ** (db / 20)
    if loop:
        x = np.tile(x, int(np.ceil((N - a) / max(1, len(x)))) + 1)
    x = x[: max(0, N - a)]
    mix[a : a + len(x)] += x * g


rng = np.random.default_rng(51)
for _, e in T.get("ev", {}).items():
    kind = e.get("kind", "")
    t0 = float(e.get("t", 0))
    if kind in ("label_pop", "pop"):
        put(f"label_pop{int(rng.integers(3))}", t0, float(e.get("gain", -13)))
    elif kind in (
        "marker_x",
        "ratchet_tick",
        "pressure_hiss",
        "spark_zap",
        "cartoon_pop",
        "whoosh",
        "cash_rustle",
        "dye_splat",
        "puff",
        "rewind",
        "ding",
        "error_buzz",
    ):
        put(kind, t0, float(e.get("gain", -13)))

for s in T.get("sfx", []):
    put(s["name"], s["t"], s.get("gain", -13), s.get("loop", False), s.get("offset", 0.0))

fade = int(0.15 * SR)
end = int(T["duration"] * SR)
mix = mix[:end]
if len(mix) > fade:
    mix[-fade:] *= np.linspace(1, 0, fade) ** 2
pk = float(np.abs(mix).max())
if pk > 0.89:
    mix = mix / pk * 0.89
write_normalized_wav(mix, SR, out, target_lufs=-16.0, target_tp=-1.5, channels=1)
print("explainer mix ok (-16 LUFS / -1.5 dBTP)", round(len(mix) / SR, 2), "s raw_peak", round(pk, 2))
