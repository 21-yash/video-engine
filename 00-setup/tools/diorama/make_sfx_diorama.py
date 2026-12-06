#!/usr/bin/env python3
"""make_sfx_diorama.py <outdir> : comedic & cinematic SFX palette for story-diorama-studio. 48 kHz mono, peak -3 dBFS."""
import numpy as np, wave, sys, os

SR = 48000
out = sys.argv[1]
os.makedirs(out, exist_ok=True)
rng = np.random.default_rng(29)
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

# 1. Heavy button / mallet slam (0.28s)
x = t(0.28)
thump = np.sin(2 * np.pi * (140 * np.exp(-x * 16) + 45) * x) * np.exp(-x * 15)
clack = bp(rng.standard_normal(len(x)), 400, 2800) * np.exp(-x * 45)
save('slam', thump * 0.9 + clack * 0.5)

# 2. Cartoon spring launch upward (0.45s)
x = t(0.45)
f = 180 + 1250 * (x / 0.45) ** 1.6
ph = 2 * np.pi * np.cumsum(f) / SR
air = bp(rng.standard_normal(len(x)), 500, 3200) * np.sin(np.pi * x / 0.45) ** 1.4
save('launch', np.sin(ph) * 0.55 * np.exp(-x * 4) + air * 0.45)

# 3. Ceiling tile / comedic crash (0.42s)
x = t(0.42)
crash = bp(rng.standard_normal(len(x)), 180, 3600) * np.exp(-x * 9)
low = np.sin(2 * np.pi * 78 * x) * np.exp(-x * 11)
save('crash', crash * 0.7 + low * 0.6)

# 4. Door open & door shut
x = t(0.26)
creak = np.sin(2 * np.pi * (340 + 90 * np.sin(x * 28)) * x) * np.sin(np.pi * x / 0.26) * 0.35
latch = bp(rng.standard_normal(len(x)), 900, 4200) * np.exp(-x * 55)
save('door_open', creak + latch * 0.6)

x = t(0.22)
shut_low = np.sin(2 * np.pi * (120 * np.exp(-x * 20) + 42) * x) * np.exp(-x * 18)
shut_cl = bp(rng.standard_normal(len(x)), 350, 2600) * np.exp(-x * 40)
save('door_shut', shut_low + shut_cl * 0.6)

# 5. Sharp mechanical clock tick (0.06s)
x = t(0.06)
tick = np.sin(2 * np.pi * 1650 * x) * np.exp(-x * 140) + bp(rng.standard_normal(len(x)), 1200, 5000) * np.exp(-x * 120) * 0.7
save('tick', tick)

# 6. Sparkle glint / phone deposit ding (0.65s)
x = t(0.65)
ding = (
    np.sin(2 * np.pi * 1174.66 * x) * np.exp(-x * 6.5)
    + 0.65 * np.sin(2 * np.pi * 1760.0 * x) * np.exp(-x * 7.5)
    + 0.35 * np.sin(2 * np.pi * 2349.3 * x) * np.exp(-x * 9.0)
)
save('ding', ding)

# 7. Electrical breaker switch clacks (2 pitch variants)
for i, f0 in enumerate((620, 480)):
    x = t(0.10)
    cl = bp(rng.standard_normal(len(x)), 800, 4500) * np.exp(-x * 75)
    tn = np.sin(2 * np.pi * f0 * x) * np.exp(-x * 55)
    save(f'switch{i}', cl * 0.7 + tn * 0.6)

# 8. Camera whip / pullback whoosh (0.38s)
x = t(0.38)
n = rng.standard_normal(len(x))
segs = np.array_split(n, 5)
y = np.concatenate([bp(seg, 220 + 260 * i, 1100 + 700 * i) for i, seg in enumerate(segs)])
save('whoosh', y * np.sin(np.pi * x / 0.38) ** 2.0)

# 9. Character expression / prop pops (2 variants)
for i, base_f in enumerate((480, 640)):
    x = t(0.09)
    f = base_f * (1 + 0.85 * np.exp(-x * 70))
    ph = 2 * np.pi * np.cumsum(f) / SR
    save(f'pop{i}', np.sin(ph) * np.exp(-x * 42))

# 10. Short comedic alert / siren blip (0.36s)
x = t(0.36)
f = 680 + 240 * np.sin(2 * np.pi * 7.5 * x)
ph = 2 * np.pi * np.cumsum(f) / SR
save('siren', np.sin(ph) * np.sin(np.pi * x / 0.36) ** 0.7)

# 11. Subtle indoor office/room tone (4.0s seamless stereo ambient bed, zero music)
x = t(4.0)
n_l = bp(rng.standard_normal(len(x)), 90, 420)
n_r = bp(rng.standard_normal(len(x)), 95, 430)
hum_l = 0.28 * np.sin(2 * np.pi * 60.0 * x) + 0.14 * np.sin(2 * np.pi * 120.0 * x) + 0.45 * n_l
hum_r = 0.28 * np.sin(2 * np.pi * 60.0 * x + 0.35) + 0.14 * np.sin(2 * np.pi * 120.0 * x + 0.5) + 0.45 * n_r
room_st = np.stack([hum_l, hum_r], axis=1)
room_st = room_st / (np.max(np.abs(room_st)) + 1e-9) * 0.55
with wave.open(f'{out}/room_tone.wav', 'wb') as w:
    w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR)
    w.writeframes((room_st * 32767).astype(np.int16).tobytes())

# 12. Continuous playful-ironic procedural music bed (8.0s seamless 120 BPM stereo loop: warm Rhodes + muted bass pulse + soft pad)
beat_dur = 0.5  # 120 BPM quarter note
loop_dur = 8.0
m_t = t(loop_dur)
M = len(m_t)
music_l = np.zeros(M, np.float32)
music_r = np.zeros(M, np.float32)
# D minor progression: Dm (146.83) -> Bb (116.54) -> Gm (98.00) -> A7 (110.00)
chords = [
    (146.83, [293.66, 349.23, 440.00, 523.25]),
    (116.54, [233.08, 293.66, 349.23, 466.16]),
    (98.00,  [293.66, 349.23, 392.00, 466.16]),
    (110.00, [277.18, 329.63, 440.00, 523.25]),
]
for bar in range(4):
    bass_f, arp = chords[bar]
    bar_t0 = bar * 2.0
    # Warm bass on beats 1 & 3 + gentle bounce on 2.5 & 4
    for b_off, amp in [(0.0, 0.34), (0.75, 0.22), (1.0, 0.30), (1.5, 0.20)]:
        i0 = int((bar_t0 + b_off) * SR)
        nt = t(0.42)
        env = np.exp(-nt * 7.5) * np.minimum(1.0, nt / 0.012)
        tone = (np.sin(2 * np.pi * bass_f * nt) + 0.35 * np.sin(2 * np.pi * bass_f * 2 * nt)) * env * amp
        end_i = min(M, i0 + len(tone))
        music_l[i0:end_i] += tone[:end_i - i0]
        music_r[i0:end_i] += tone[:end_i - i0]
    # Plucky marimba/Rhodes eighth-note pizzicato stereo pan
    for step in range(8):
        freq = arp[step % len(arp)]
        i0 = int((bar_t0 + step * 0.25) * SR)
        nt = t(0.28)
        env = np.exp(-nt * 11.0) * np.minimum(1.0, nt / 0.006)
        pluck = (np.sin(2 * np.pi * freq * nt) + 0.22 * np.sin(2 * np.pi * freq * 2 * nt)) * env * 0.19
        pan = -0.35 if step % 2 == 0 else 0.35
        gl, gr = np.cos((pan + 1) * np.pi / 4), np.sin((pan + 1) * np.pi / 4)
        end_i = min(M, i0 + len(pluck))
        music_l[i0:end_i] += pluck[:end_i - i0] * gl
        music_r[i0:end_i] += pluck[:end_i - i0] * gr
    # Soft warm sustained pad
    i0 = int(bar_t0 * SR)
    pt = t(2.0)
    penv = np.sin(np.pi * pt / 2.0) ** 0.7
    pad_l = (np.sin(2 * np.pi * arp[0] * pt) + 0.7 * np.sin(2 * np.pi * arp[2] * pt + 0.3)) * penv * 0.075
    pad_r = (np.sin(2 * np.pi * arp[0] * 1.003 * pt + 0.6) + 0.7 * np.sin(2 * np.pi * arp[2] * 0.997 * pt)) * penv * 0.075
    end_i = min(M, i0 + len(pad_l))
    music_l[i0:end_i] += pad_l[:end_i - i0]
    music_r[i0:end_i] += pad_r[:end_i - i0]

music_st = np.stack([music_l, music_r], axis=1)
music_st = music_st / (np.max(np.abs(music_st)) + 1e-9) * 0.501
with wave.open(f'{out}/music_bed.wav', 'wb') as w:
    w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR)
    w.writeframes((music_st * 32767).astype(np.int16).tobytes())

print('diorama sfx ok:', sorted(os.listdir(out)))
