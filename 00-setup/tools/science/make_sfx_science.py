#!/usr/bin/env python3
"""make_sfx_science.py <outdir> : clean synth SFX palette for Science-Explainer-studio. 48 kHz mono, peak -3 dBFS."""
import numpy as np, wave, sys, os

SR = 48000
out = sys.argv[1]
os.makedirs(out, exist_ok=True)
rng = np.random.default_rng(42)
t = lambda d: np.arange(int(SR * d)) / SR

def bp(x, lo, hi):
    X = np.fft.rfft(x); f = np.fft.rfftfreq(len(x), 1 / SR)
    X[(f < lo) | (f > hi)] = 0
    return np.fft.irfft(X, len(x))

def save(name, x):
    x = x / (np.max(np.abs(x)) + 1e-9) * 0.708
    n = min(int(0.004 * SR), len(x) // 4)
    if n > 0:
        x[:n] *= np.linspace(0, 1, n); x[-n:] *= np.linspace(1, 0, n)
    with wave.open(f'{out}/{name}.wav', 'wb') as w:
        w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR)
        w.writeframes((x * 32767).astype(np.int16).tobytes())

# 1. Clean UI pops (3 pitch variants for badges/icons)
for i, base_f in enumerate((520, 660, 780)):
    x = t(0.11)
    f = base_f * (1 + 0.9 * np.exp(-x * 65))
    ph = 2 * np.pi * np.cumsum(f) / SR
    save(f'pop{i}', np.sin(ph) * np.exp(-x * 38))

# 2. Organic bubbles (3 variants for molecules/cells)
for i, base_f in enumerate((340, 440, 560)):
    x = t(0.16)
    f = base_f + 420 * (x / 0.16) ** 1.3
    ph = 2 * np.pi * np.cumsum(f) / SR
    save(f'bubble{i}', np.sin(ph) * np.sin(np.pi * x / 0.16) ** 0.8 * np.exp(-x * 14))

# 3. Crystalline harmonic chime (formula / key insight)
x = t(0.85)
chime = (
    np.sin(2 * np.pi * 880 * x) * np.exp(-x * 5.0)
    + 0.6 * np.sin(2 * np.pi * 1318.5 * x) * np.exp(-x * 6.0)
    + 0.35 * np.sin(2 * np.pi * 1760 * x) * np.exp(-x * 7.5)
)
save('chime', chime)

# 4. Smooth airy camera whoosh (0.42s)
x = t(0.42)
n = rng.standard_normal(len(x))
segs = np.array_split(n, 6)
y = np.concatenate([bp(seg, 250 + 280 * i, 1200 + 800 * i) for i, seg in enumerate(segs)])
save('whoosh', y * np.sin(np.pi * x / 0.42) ** 2.2)

# 5. Cosmic sub-swell (1.4s deep reveal)
x = t(1.4)
f = 55 + 45 * (x / 1.4)
ph = 2 * np.pi * np.cumsum(f) / SR
sub = np.sin(ph) + 0.4 * np.sin(2 * ph)
air = bp(rng.standard_normal(len(x)), 180, 1400) * 0.25
save('swell', (sub + air) * np.sin(np.pi * x / 1.4) ** 1.6)

# 6. Crisp digital tick (NumberCounter)
x = t(0.04)
save('tick', np.sin(2 * np.pi * 2200 * x) * np.exp(-x * 130) + 0.3 * np.sin(2 * np.pi * 4400 * x) * np.exp(-x * 180))

# 7. Clean completion ping (counter finish)
x = t(0.35)
save('ping', (np.sin(2 * np.pi * 1567.98 * x) + 0.4 * np.sin(2 * np.pi * 3135.96 * x)) * np.exp(-x * 11))

# 8. Soft energy/electron zap (0.28s)
x = t(0.28)
f = 1400 * np.exp(-x * 9) + 180
ph = 2 * np.pi * np.cumsum(f) / SR
save('zap', (np.sin(ph) + 0.25 * np.sin(2 * ph)) * np.exp(-x * 10))

# 9. Warm cosmic ambient hum (4.0s seamless-friendly pad)
x = t(4.0)
hum = (
    0.45 * np.sin(2 * np.pi * 65.41 * x)
    + 0.30 * np.sin(2 * np.pi * 98.00 * x)
    + 0.15 * np.sin(2 * np.pi * 130.81 * x)
    + 0.08 * bp(rng.standard_normal(len(x)), 120, 600)
)
hum *= 0.85 + 0.15 * np.sin(2 * np.pi * 0.25 * x)
save('hum', hum)

# 10. Chapter warp transition (0.65s shimmer + sweep)
x = t(0.65)
f = 220 + 880 * (x / 0.65) ** 1.5
ph = 2 * np.pi * np.cumsum(f) / SR
sweep = np.sin(ph) * 0.6 + bp(rng.standard_normal(len(x)), 400, 4500) * 0.5
save('warp', sweep * np.sin(np.pi * x / 0.65) ** 1.4)

# 11. Myth strikethrough (gentle muted low double-thud)
x = t(0.32)
th1 = np.sin(2 * np.pi * 190 * x) * np.exp(-x * 26) * (x < 0.14)
th2 = np.sin(2 * np.pi * 145 * np.maximum(0, x - 0.12)) * np.exp(-np.maximum(0, x - 0.12) * 24) * (x >= 0.12)
save('wrong', th1 + th2)

# 12. Fact reveal (bright ascending two-note triad)
x = t(0.48)
n1 = np.sin(2 * np.pi * 587.33 * x) * np.exp(-x * 9)
n2 = np.sin(2 * np.pi * 880.00 * np.maximum(0, x - 0.09)) * np.exp(-np.maximum(0, x - 0.09) * 8) * (x >= 0.09)
save('correct', n1 + n2)

print('science sfx ok:', sorted(os.listdir(out)))
