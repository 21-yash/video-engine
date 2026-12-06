#!/usr/bin/env python3
"""make_sfx_stickman3d.py <outdir> : procedural comedic/cinematic 3D stickman SFX library. 48 kHz mono, peak -3 dBFS."""
import numpy as np, wave, sys, os

SR = 48000
out = sys.argv[1]
os.makedirs(out, exist_ok=True)
rng = np.random.default_rng(77)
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
    with wave.open(f'{out}/{name}.wav', 'wb') as w:
        w.setnchannels(1)
        w.setsampwidth(2)
        w.setframerate(SR)
        w.writeframes((x * 32767).astype(np.int16).tobytes())

# 1. Character pop-ins (3 pitched variants)
for i, bf in enumerate((480, 620, 760)):
    x = t(0.11)
    f = bf * (1 + 1.15 * np.exp(-x * 60))
    save(f'pop{i}', np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-x * 36))

# 2. Fast camera whoosh / whipPan (0.34s)
x = t(0.34)
n = rng.standard_normal(len(x))
segs = np.array_split(n, 6)
y = np.concatenate([bp(seg, 240 + 320 * i, 1400 + 800 * i) for i, seg in enumerate(segs)])
save('whoosh', y * np.sin(np.pi * x / 0.34) ** 2.0)

# 3. Cartoon squash / thud (landings)
x = t(0.18)
f = 190 * np.exp(-x * 16) + 52
save('thud', np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-x * 16))
x = t(0.15)
f = 160 + 260 * np.sin(np.pi * x / 0.15)
save('squash', np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-x * 18))

# 4. Shovel scrape / dig (0.28s)
x = t(0.28)
grit = bp(rng.standard_normal(len(x)), 900, 4200) * (1 - x / 0.28)
clink = np.sin(2 * np.pi * 1150 * x) * np.exp(-x * 22)
save('dig', grit * 0.75 + clink * 0.35)

# 5. Cash / paper rustle (0.22s)
x = t(0.22)
crisp = bp(rng.standard_normal(len(x)), 1800, 7500)
env = np.sin(np.pi * x / 0.22) ** 0.7 * (0.6 + 0.4 * np.sin(2 * np.pi * 24 * x))
save('cash', crisp * env)

# 6. Heavy door slam / metallic vault clang (0.45s)
x = t(0.45)
boom = np.sin(2 * np.pi * 78 * x) * np.exp(-x * 11)
ring = np.sin(2 * np.pi * 412 * x) * np.exp(-x * 8) * 0.35
snap = bp(rng.standard_normal(len(x)), 300, 2800) * np.exp(-x * 28) * 0.6
save('slam', boom + ring + snap)

# 7. Radio crackle / static burst (0.24s)
x = t(0.24)
stat = bp(rng.standard_normal(len(x)), 1100, 4600)
save('crackle', stat * (0.4 + 0.6 * (rng.random(len(x)) > 0.65)) * np.sin(np.pi * x / 0.24))

# 8. Sparkle shimmer / diamond glint (0.55s)
x = t(0.55)
sh = sum(np.sin(2 * np.pi * f * x) * np.exp(-x * (5 + i)) for i, f in enumerate((1318.5, 1760.0, 2093.0, 2637.0)))
save('sparkle', sh)

# 9. Ice crack / freeze (0.32s)
x = t(0.32)
cr = bp(rng.standard_normal(len(x)), 2200, 8800) * np.exp(-x * 16)
ping = np.sin(2 * np.pi * 2450 * x) * np.exp(-x * 24)
save('ice', cr + 0.5 * ping)

# 10. UI beep & Alarm pulse
x = t(0.12)
save('beep', np.sin(2 * np.pi * 1180 * x) * np.exp(-x * 18))
x = t(0.42)
al = np.sin(2 * np.pi * (880 * (x < 0.2) + 660 * (x >= 0.2)) * x) * np.sin(np.pi * x / 0.42) ** 0.4
save('alarm', al)

# 11. Flush swirl (0.8s)
x = t(0.8)
sw = bp(rng.standard_normal(len(x)), 350, 2600) * (0.4 + 0.6 * np.sin(np.pi * x / 0.8))
tone = np.sin(2 * np.pi * (240 - 110 * x) * x) * 0.35
save('flush', sw + tone)

# 12. Soft tick, chime, footstep, ambient room hum
x = t(0.04)
save('tick', np.sin(2 * np.pi * 1900 * x) * np.exp(-x * 120))
x = t(0.65)
save('chime', (np.sin(2 * np.pi * 880 * x) + 0.5 * np.sin(2 * np.pi * 1320 * x)) * np.exp(-x * 6))
x = t(0.09)
save('footstep', bp(rng.standard_normal(len(x)), 180, 900) * np.exp(-x * 45) + np.sin(2 * np.pi * 110 * x) * np.exp(-x * 38))
x = t(4.0)
hum = (0.45 * np.sin(2 * np.pi * 62 * x) + 0.25 * np.sin(2 * np.pi * 93 * x) + 0.12 * bp(rng.standard_normal(len(x)), 100, 480))
save('hum', hum)

print('stickman3d sfx ok:', sorted(os.listdir(out)))
