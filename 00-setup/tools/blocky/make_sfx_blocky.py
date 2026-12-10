#!/usr/bin/env python3
"""make_sfx_blocky.py <outdir> : procedural toy-world comedic story SFX library. 48 kHz mono, peak -3 dBFS."""
import os
import sys
import wave
import numpy as np

SR = 48000
out = sys.argv[1]
os.makedirs(out, exist_ok=True)
rng = np.random.default_rng(109)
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


# 1. Toy pop-ins (3 pitches)
for i, bf in enumerate((420, 560, 700)):
    x = t(0.11)
    f = bf * (1 + 1.2 * np.exp(-x * 58))
    save(f"pop{i}", np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-x * 34))

# 2. Glitch / cut whoosh (0.30s)
x = t(0.30)
n = rng.standard_normal(len(x))
segs = np.array_split(n, 5)
y = np.concatenate([bp(seg, 300 + 360 * i, 1800 + 900 * i) for i, seg in enumerate(segs)])
save("whoosh", y * np.sin(np.pi * x / 0.30) ** 1.8)

# 3. Impact frame deep boom (0.48s)
x = t(0.48)
boom_f = 155 * np.exp(-x * 13) + 44
boom = np.sin(2 * np.pi * np.cumsum(boom_f) / SR) * np.exp(-x * 7.5)
punch = bp(rng.standard_normal(len(x)), 140, 1800) * np.exp(-x * 26) * 0.55
save("boom", boom + punch)

# 4. Bubble pop (0.14s)
x = t(0.14)
f = 320 + 960 * (x / 0.14) ** 1.4
save("bubble_pop", np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-x * 28))

# 5. Victory / sign-change ding (0.65s)
x = t(0.65)
ding = (
    np.sin(2 * np.pi * 1046.5 * x) * np.exp(-x * 5.2)
    + 0.6 * np.sin(2 * np.pi * 1318.5 * x) * np.exp(-x * 6.0)
    + 0.45 * np.sin(2 * np.pi * 1568.0 * x) * np.exp(-x * 6.5)
)
save("ding", ding)

# 6. Crowd roar / cheer bed (1.4s)
x = t(1.4)
crowd = bp(rng.standard_normal(len(x)), 320, 2600)
env = np.sin(np.pi * x / 1.4) ** 0.55 * (0.75 + 0.25 * np.sin(2 * np.pi * 6.0 * x))
save("crowd_roar", crowd * env)

# 7. Door slam (0.38s)
x = t(0.38)
thump = np.sin(2 * np.pi * 88 * x) * np.exp(-x * 14)
wood = bp(rng.standard_normal(len(x)), 220, 2400) * np.exp(-x * 24) * 0.75
save("door_slam", thump + wood)

# 8. Twist reveal comedic sting / record scratch (0.36s)
x = t(0.36)
f = 920 - 650 * (x / 0.36) + 180 * np.sin(2 * np.pi * 28 * x)
scratch = np.sin(2 * np.pi * np.cumsum(np.maximum(80, f)) / SR) * np.exp(-x * 7.5)
grit = bp(rng.standard_normal(len(x)), 800, 4200) * np.exp(-x * 14) * 0.4
save("sting", scratch + grit)

# 9. Countdown numeral beep (0.14s)
x = t(0.14)
save("countdown_beep", np.sin(2 * np.pi * 880 * x) * np.exp(-x * 18))

# 10. UI tick (0.04s)
x = t(0.04)
save("tick", np.sin(2 * np.pi * 1950 * x) * np.exp(-x * 115))

print("blocky sfx ready:", out)
