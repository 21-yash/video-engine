#!/usr/bin/env python3
"""mix.py <timeline.json> <voice.mp3|wav> <sfx_dir> <out.wav>
Mixes voiceover + warm papercraft foley events from timeline.json (no music bed; -17 LUFS / -1.5 dBTP).
Enforces papercraft sound discipline: >= 0.55s spacing between consecutive flap events."""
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


def load_clip(name: str):
    if name not in cache:
        p = name if os.path.isfile(name) else f"{sd}/{name}.wav"
        with wave.open(p) as w:
            cache[name] = np.frombuffer(w.readframes(w.getnframes()), np.int16).astype(np.float32) / 32768.0
    return cache[name]


def put(name: str, t: float, db: float):
    x = load_clip(name)
    a = max(0, int(t * SR))
    if a >= N:
        return
    g = 10 ** (db / 20)
    x = x[: max(0, N - a)]
    mix[a : a + len(x)] += x * g


rng = np.random.default_rng(41)
last_flap_t = -99.0
events = sorted(T.get("ev", {}).values(), key=lambda e: float(e.get("t", 0)))
for e in events:
    kind = e.get("kind", "")
    t0 = float(e.get("t", 0))
    gain = float(e.get("gain", -16))
    if kind in ("flap_up", "pop_rise"):
        if t0 - last_flap_t < 0.55:
            continue
        last_flap_t = t0
        put(f"flap_up{int(rng.integers(3))}" if kind == "flap_up" else "pop_rise", t0, gain)
    elif kind in ("flap_down", "fold_shut"):
        if t0 - last_flap_t < 0.55:
            continue
        last_flap_t = t0
        put(f"flap_down{int(rng.integers(2))}" if kind == "flap_down" else "fold_shut", t0, gain - 3)
    elif kind in ("page_turn", "thump", "step_grass0", "step_grass1", "step_wood0", "step_wood1"):
        put(kind, t0, gain)

for s in T.get("sfx", []):
    put(s["name"], float(s["t"]), float(s.get("gain", -17)))

fade = int(0.3 * SR)
end = int(T["duration"] * SR)
mix = mix[:end]
if len(mix) > fade:
    mix[-fade:] *= np.linspace(1, 0, fade) ** 2
pk = float(np.abs(mix).max())
if pk > 0.89:
    mix = mix / pk * 0.89
write_normalized_wav(mix, SR, out, target_lufs=-17.0, target_tp=-1.5, channels=1)
print("papercraft mix ok (-17 LUFS / -1.5 dBTP)", round(len(mix) / SR, 2), "s raw_peak", round(pk, 2))
