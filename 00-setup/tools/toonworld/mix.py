#!/usr/bin/env python3
"""mix.py <timeline.json> <voice.mp3|wav> <sfx_dir> <out.wav>
Mixes stereo voiceover + continuous ducked music bed + stereo room tone + panned diorama SFX,
then masters via two-pass ffmpeg loudnorm to -14 LUFS / -1 dBTP stereo (48 kHz)."""
import json, sys, wave, subprocess, tempfile, os, re, numpy as np

tl, vo, sd, out = sys.argv[1:5]
T = json.load(open(tl))
SR = 48000
N = int(T['duration'] * SR) + SR
raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', vo, '-ac', '1', '-ar', str(SR), '-f', 's16le', '-'], capture_output=True).stdout
v = np.frombuffer(raw, np.int16).astype(np.float32) / 32768.0
mix = np.zeros((N, 2), np.float32)
vn = min(len(v), N)
mix[:vn, 0] += v[:vn] * 0.707
mix[:vn, 1] += v[:vn] * 0.707

# Smooth voice-activity ducking curve for continuous beds
vo_pad = np.zeros(N, np.float32)
vo_pad[:vn] = np.abs(v[:vn])
win = int(0.18 * SR)
kernel = np.ones(win, np.float32) / win
vo_env = np.convolve(vo_pad, kernel, mode='same')
duck = np.where(vo_env > 0.012, 0.56, 1.0).astype(np.float32)
duck = np.convolve(duck, np.ones(int(0.12 * SR), np.float32) / int(0.12 * SR), mode='same')

cache = {}
def load(n):
    if n not in cache:
        with wave.open(f'{sd}/{n}.wav') as w:
            ch = w.getnchannels()
            arr = np.frombuffer(w.readframes(w.getnframes()), np.int16).astype(np.float32) / 32768.0
            if ch == 2:
                arr = arr.reshape(-1, 2)
            else:
                arr = np.stack([arr, arr], axis=1)
            cache[n] = arr
    return cache[n]

def put(n, t, db, loop=False, offset=0.0, pan=0.0, apply_duck=False):
    x = load(n)[int(offset * SR):]
    a = max(0, int(t * SR))
    if a >= N: return
    g = 10 ** (db / 20)
    if loop:
        reps = int(np.ceil((N - a) / max(1, len(x)))) + 1
        x = np.tile(x, (reps, 1))
    x = x[:max(0, N - a)]
    angle = (max(-1.0, min(1.0, pan)) + 1.0) * (np.pi / 4.0)
    gl, gr = np.cos(angle) * g, np.sin(angle) * g
    d = duck[a:a + len(x)] if apply_duck else 1.0
    mix[a:a + len(x), 0] += x[:, 0] * gl * d
    mix[a:a + len(x), 1] += x[:, 1] * gr * d

rng = np.random.default_rng(29)
for k, e in T.get('ev', {}).items():
    kind = e.get('kind', '')
    t0 = float(e.get('t', 0))
    pan = float(e.get('pan', 0.0))
    if kind == 'slam':
        put('slam', t0, -10, pan=pan)
    elif kind == 'launch':
        put('launch', t0, -12, pan=pan)
    elif kind == 'crash':
        put('crash', t0, -11, pan=pan)
    elif kind in ('door_open', 'door_shut'):
        put(kind, t0, -14, pan=pan)
    elif kind == 'tick':
        count = int(e.get('count', 1))
        step = float(e.get('step', 0.5))
        for i in range(count):
            put('tick', t0 + i * step, -16, pan=pan)
    elif kind == 'ding':
        put('ding', t0, -13, pan=pan)
    elif kind == 'switch':
        put(f'switch{int(rng.integers(2))}', t0, -12, pan=pan)
    elif kind == 'pop':
        put(f'pop{int(rng.integers(2))}', t0, -15, pan=pan)
    elif kind == 'siren':
        put('siren', t0, -14, pan=pan)

for s in T.get('sfx', []):
    put(
        s['name'],
        s['t'],
        s['gain'],
        s.get('loop', False),
        s.get('offset', 0.0),
        float(s.get('pan', 0.0)),
        s.get('name') == 'music_bed' or s.get('duck', False),
    )

fade = int(0.5 * SR)
end = int(T['duration'] * SR)
mix = mix[:end]
if len(mix) > fade:
    f_curve = (np.linspace(1, 0, fade) ** 2)[:, None]
    mix[-fade:] *= f_curve
pk = float(np.abs(mix).max())
if pk > 0.89:
    mix = mix / pk * 0.89

os.makedirs(os.path.dirname(os.path.abspath(out)), exist_ok=True)
with tempfile.TemporaryDirectory() as td:
    raw_wav = os.path.join(td, 'raw_stereo.wav')
    with wave.open(raw_wav, 'wb') as w:
        w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR)
        w.writeframes((mix * 32767).astype(np.int16).tobytes())
    # Pass 1: measure true loudness with -1.5 dBTP ceiling so AAC encoding stays strictly <= -1.0 dBTP
    m_res = subprocess.run(
        ['ffmpeg', '-hide_banner', '-i', raw_wav, '-af', 'loudnorm=I=-14:TP=-1.5:LRA=7:print_format=json', '-f', 'null', '-'],
        capture_output=True, text=True
    )
    m = re.search(r'\{[^{}]*"input_i"[^{}]*\}', m_res.stderr, re.S)
    if m:
        d = json.loads(m.group(0))
        af = (
            f"loudnorm=I=-14:TP=-1.5:LRA=7:linear=true:"
            f"measured_I={d['input_i']}:measured_TP={d['input_tp']}:"
            f"measured_LRA={d['input_lra']}:measured_thresh={d['input_thresh']}:offset={d['target_offset']}"
        )
    else:
        af = 'loudnorm=I=-14:TP=-1.5:LRA=7'
    subprocess.run(['ffmpeg', '-y', '-v', 'error', '-i', raw_wav, '-af', af, '-ar', str(SR), '-ac', '2', '-c:a', 'pcm_s16le', out], check=True)

print('mix ok (stereo -14 LUFS / -1 dBTP)', round(len(mix) / SR, 2), 's raw_peak', round(pk, 2))
