#!/usr/bin/env python3
"""make_sfx_explainer.py <outdir> : procedural 48 kHz mono SFX palette for explainer-shorts-studio."""
import os
import sys
import wave
import numpy as np

SR = 48000
out = sys.argv[1]
os.makedirs(out, exist_ok=True)
rng = np.random.default_rng(51)
t = lambda d: np.arange(int(SR * d)) / SR


def bp(x, lo, hi):
    X = np.fft.rfft(x)
    f = np.fft.rfftfreq(len(x), 1 / SR)
    X[(f < lo) | (f > hi)] = 0
    return np.fft.irfft(X, len(x))


def save(name, x):
    x = x / (np.max(np.abs(x)) + 1e-9) * 0.708
    n = min(int(0.004 * SR), len(x) // 4)
    if n > 0:
        x[:n] *= np.linspace(0, 1, n)
        x[-n:] *= np.linspace(1, 0, n)
    with wave.open(f"{out}/{name}.wav", "wb") as w:
        w.setnchannels(1)
        w.setsampwidth(2)
        w.setframerate(SR)
        w.writeframes((x * 32767).astype(np.int16).tobytes())


# 1. Label pop-in (soft upward bloop, 3 pitch variants)
for i, base_f in enumerate((520, 620, 740)):
    x = t(0.085)
    f = base_f * (1.0 + 0.9 * np.exp(-x * 65))
    ph = 2 * np.pi * np.cumsum(f) / SR
    save(f"label_pop{i}", np.sin(ph) * np.exp(-x * 40))
save("label_pop", np.sin(2 * np.pi * np.cumsum(580 * (1 + 0.85 * np.exp(-t(0.085) * 65))) / SR) * np.exp(-t(0.085) * 40))

# 2. Marker X scribble / nope blip (0.14s)
x = t(0.14)
f_x = 340 - 160 * (x / 0.14)
scribble = bp(rng.standard_normal(len(x)), 650, 3200) * np.exp(-x * 24) * 0.5
tone_x = np.sin(2 * np.pi * np.cumsum(f_x) / SR) * np.exp(-x * 22) * 0.7
save("marker_x", scribble + tone_x)

# 3. Counter ratchet tick (0.045s)
x = t(0.045)
tick = np.sin(2 * np.pi * 1450 * x) * np.exp(-x * 130) + bp(rng.standard_normal(len(x)), 1200, 4800) * np.exp(-x * 110) * 0.65
save("ratchet_tick", tick)

# 4. Pressure rising hiss (0.6s filtered rising sweep)
x = t(0.6)
segs = np.array_split(rng.standard_normal(len(x)), 6)
hiss = np.concatenate([bp(seg, 400 + 350 * i, 1800 + 600 * i) for i, seg in enumerate(segs)])
save("pressure_hiss", hiss * np.sin(np.pi * x / 0.6) ** 0.8)

# 5. Primer / spark zap (0.12s)
x = t(0.12)
snap = bp(rng.standard_normal(len(x)), 1400, 6200) * np.exp(-x * 80)
zap = np.sin(2 * np.pi * (980 * np.exp(-x * 28) + 280) * x) * np.exp(-x * 32)
save("spark_zap", snap * 0.75 + zap * 0.65)

# 6. Cartoon dry impact pop / blast (0.18s)
x = t(0.18)
f_p = 240 * np.exp(-x * 32) + 65
pop = np.sin(2 * np.pi * np.cumsum(f_p) / SR) * np.exp(-x * 22)
puff_n = bp(rng.standard_normal(len(x)), 300, 2200) * np.exp(-x * 30)
save("cartoon_pop", pop * 0.85 + puff_n * 0.45)

# 7. Camera push-in / dive-through soft whoosh (0.35s)
x = t(0.35)
segs = np.array_split(rng.standard_normal(len(x)), 5)
whoosh = np.concatenate([bp(seg, 200 + 240 * i, 950 + 550 * i) for i, seg in enumerate(segs)])
save("whoosh", whoosh * np.sin(np.pi * x / 0.35) ** 2.0)

# 8. Cash / paper rustle (0.32s)
x = t(0.32)
rustle = bp(rng.standard_normal(len(x)), 1500, 5600) * (0.4 + 0.6 * np.abs(np.sin(2 * np.pi * 11 * x))) * np.sin(np.pi * x / 0.32)
save("cash_rustle", rustle)

# 9. Dye splat + puff (0.28s)
x = t(0.28)
splat_f = 180 + 260 * np.sin(2 * np.pi * 16 * x) * np.exp(-x * 12)
splat = np.sin(2 * np.pi * np.cumsum(splat_f) / SR) * np.exp(-x * 14) + bp(rng.standard_normal(len(x)), 400, 2800) * np.exp(-x * 20) * 0.7
save("dye_splat", splat)

# 10. Puff burst (soft white balls pop-in, 0.16s)
x = t(0.16)
puff = bp(rng.standard_normal(len(x)), 280, 1800) * np.exp(-x * 25) + np.sin(2 * np.pi * 220 * x) * np.exp(-x * 35) * 0.45
save("puff", puff)

# 11. Rewind tape blip (0.22s)
x = t(0.22)
f_r = 420 + 680 * (x / 0.22) ** 1.4
rew = np.sin(2 * np.pi * np.cumsum(f_r) / SR) * np.sin(np.pi * x / 0.22)
save("rewind", rew)

# 12. Check / correct PIN ding (0.35s)
x = t(0.35)
ding = (
    np.sin(2 * np.pi * 1046.5 * x) * np.exp(-x * 8)
    + 0.6 * np.sin(2 * np.pi * 1567.98 * x) * np.exp(-x * 10)
)
save("ding", ding)

# 13. Error buzz (wrong PIN / lockout, 0.24s)
x = t(0.24)
buzz = (np.sin(2 * np.pi * 150 * x) + 0.45 * np.sin(2 * np.pi * 225 * x)) * np.sin(np.pi * x / 0.24) ** 0.5
save("error_buzz", buzz)

print("explainer sfx ok:", sorted(os.listdir(out)))
