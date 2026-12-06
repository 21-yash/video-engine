#!/usr/bin/env python3
"""mix.py <timeline.json> <voice.mp3|wav> <sfx_dir> <out.wav>
Mixes voiceover + science synth SFX derived from timeline events (badge->pop, roll->ticks+ping, myth->wrong, fact->correct, formula->chime)."""
import json, os, sys, wave, subprocess, numpy as np
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
from audio_norm import write_normalized_wav

tl, vo, sd, out = sys.argv[1:5]
T = json.load(open(tl))
SR = 48000
N = int(T['duration'] * SR) + SR
raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', vo, '-ac', '1', '-ar', str(SR), '-f', 's16le', '-'], capture_output=True).stdout
v = np.frombuffer(raw, np.int16).astype(np.float32) / 32768
mix = np.zeros(N, np.float32)
mix[:min(len(v), N)] += v[:N]

cache = {}
def load(n):
    if n not in cache:
        with wave.open(f'{sd}/{n}.wav') as w:
            cache[n] = np.frombuffer(w.readframes(w.getnframes()), np.int16).astype(np.float32) / 32768
    return cache[n]

def put(n, t, db, loop=False, offset=0.0):
    x = load(n)[int(offset * SR):]
    a = max(0, int(t * SR))
    if a >= N: return
    g = 10 ** (db / 20)
    if loop:
        x = np.tile(x, int(np.ceil((N - a) / max(1, len(x)))) + 1)
    x = x[:max(0, N - a)]
    mix[a:a + len(x)] += x * g

rng = np.random.default_rng(7)
for k, e in T.get('ev', {}).items():
    kind = e.get('kind', '')
    t0 = float(e.get('t', 0))
    if kind == 'badge':
        put(f'pop{int(rng.integers(3))}', t0, -16 + rng.uniform(-1.5, 1.5))
    elif kind == 'roll':
        t2 = float(e.get('t2', t0 + 0.6))
        steps = int(e.get('ticks', max(4, min(14, abs(int(e.get('to', 10)) - int(e.get('from', 0)))))))
        for i in range(steps):
            u = i / max(1, steps)
            tt = t0 + (t2 - t0) * (1 - np.sqrt(1 - u))
            put('tick', tt, -20)
        put('ping', t2, -17)
    elif kind == 'myth':
        put('wrong', t0, -14)
    elif kind == 'fact':
        put('correct', t0, -14)
    elif kind == 'formula':
        put('chime', t0, -15)
    elif kind == 'bubble':
        put(f'bubble{int(rng.integers(3))}', t0, -17)
    elif kind in ('zap', 'chime'):
        put(kind, t0, -15)

for s in T.get('sfx', []):
    put(s['name'], s['t'], s['gain'], s.get('loop', False), s.get('offset', 0.0))

fade = int(0.5 * SR)
end = int(T['duration'] * SR)
mix = mix[:end]
if len(mix) > fade:
    mix[-fade:] *= np.linspace(1, 0, fade) ** 2
pk = float(np.abs(mix).max())
if pk > 0.89:
    mix = mix / pk * 0.89
write_normalized_wav(mix, SR, out, target_lufs=-17.0, target_tp=-1.5, channels=1)
print('mix ok (-17 LUFS / -1.5 dBTP)', round(len(mix) / SR, 2), 's raw_peak', round(pk, 2))
