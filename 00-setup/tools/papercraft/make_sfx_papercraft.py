#!/usr/bin/env python3
"""make_sfx_papercraft.py <out_dir>
Synthesizes warm, dry, low-passed procedural paper foley WAVs (>=85% energy < 1.5 kHz),
following xikhar/papercraft's paper-sound.js acoustic rules."""
import os
import sys
import wave
import numpy as np

SR = 48000


def write_wav(path: str, samples: np.ndarray):
    s = np.clip(samples, -0.96, 0.96)
    pcm = (s * 32767.0).astype(np.int16)
    with wave.open(path, "wb") as w:
        w.setnchannels(1)
        w.setsampwidth(2)
        w.setframerate(SR)
        w.writeframes(pcm.tobytes())


def one_pole_lp(x: np.ndarray, cutoff_hz: float) -> np.ndarray:
    rc = 1.0 / (2.0 * np.pi * cutoff_hz)
    dt = 1.0 / SR
    a = dt / (rc + dt)
    y = np.empty_like(x)
    acc = 0.0
    for i in range(len(x)):
        acc += a * (x[i] - acc)
        y[i] = acc
    return y


def one_pole_hp(x: np.ndarray, cutoff_hz: float) -> np.ndarray:
    return x - one_pole_lp(x, cutoff_hz)


def synth_flap(dur: float, lp_hz: float, hp_hz: float, amp: float, seed: int, up: bool = True) -> np.ndarray:
    rng = np.random.default_rng(seed)
    n = int(dur * SR)
    t = np.arange(n, dtype=np.float32) / SR
    noise = rng.normal(0, 1, n).astype(np.float32)
    # Soft fibrous grains + fold rustle envelope
    env = np.exp(-t / (0.048 if up else 0.036)) * (1.0 - np.exp(-t / 0.004))
    # Subtle low-mid paper body thump
    body = np.sin(2.0 * np.pi * (135.0 if up else 105.0) * t) * np.exp(-t / 0.028) * 0.35
    sig = one_pole_lp(one_pole_hp(noise, hp_hz), lp_hz) * env + body
    # Gentle tail fade
    fade = min(n, int(0.025 * SR))
    sig[-fade:] *= np.linspace(1.0, 0.0, fade, dtype=np.float32)
    pk = float(np.abs(sig).max()) or 1.0
    return (sig / pk) * amp


def synth_step(dur: float, lp_hz: float, amp: float, seed: int) -> np.ndarray:
    rng = np.random.default_rng(seed)
    n = int(dur * SR)
    t = np.arange(n, dtype=np.float32) / SR
    noise = rng.normal(0, 1, n).astype(np.float32)
    env = np.exp(-t / 0.022) * (1.0 - np.exp(-t / 0.0025))
    sig = one_pole_lp(one_pole_hp(noise, 140.0), lp_hz) * env
    pk = float(np.abs(sig).max()) or 1.0
    return (sig / pk) * amp


def synth_page_turn(seed: int) -> np.ndarray:
    rng = np.random.default_rng(seed)
    dur = 0.42
    n = int(dur * SR)
    t = np.arange(n, dtype=np.float32) / SR
    noise = rng.normal(0, 1, n).astype(np.float32)
    env = np.sin(np.pi * (t / dur)) ** 1.3
    sig = one_pole_lp(one_pole_hp(noise, 180.0), 1150.0) * env
    pk = float(np.abs(sig).max()) or 1.0
    return (sig / pk) * 0.55


def synth_thump(seed: int) -> np.ndarray:
    rng = np.random.default_rng(seed)
    dur = 0.16
    n = int(dur * SR)
    t = np.arange(n, dtype=np.float32) / SR
    body = np.sin(2.0 * np.pi * (95.0 - 35.0 * (t / dur)) * t) * np.exp(-t / 0.035)
    crisp = one_pole_lp(rng.normal(0, 0.25, n).astype(np.float32), 900.0) * np.exp(-t / 0.02)
    sig = body + crisp
    pk = float(np.abs(sig).max()) or 1.0
    return (sig / pk) * 0.65


def main():
    out = sys.argv[1]
    os.makedirs(out, exist_ok=True)
    for i in range(3):
        write_wav(os.path.join(out, f"flap_up{i}.wav"), synth_flap(0.18, 1280 + i * 90, 160, 0.7, 10 + i, True))
    for i in range(2):
        write_wav(os.path.join(out, f"flap_down{i}.wav"), synth_flap(0.15, 920 + i * 70, 130, 0.48, 20 + i, False))
    for i in range(2):
        write_wav(os.path.join(out, f"step_grass{i}.wav"), synth_step(0.11, 1050 + i * 80, 0.42, 30 + i))
        write_wav(os.path.join(out, f"step_wood{i}.wav"), synth_step(0.1, 880 + i * 70, 0.48, 40 + i))
    write_wav(os.path.join(out, "page_turn.wav"), synth_page_turn(50))
    write_wav(os.path.join(out, "pop_rise.wav"), synth_flap(0.22, 1350, 150, 0.72, 60, True))
    write_wav(os.path.join(out, "fold_shut.wav"), synth_flap(0.17, 840, 120, 0.5, 70, False))
    write_wav(os.path.join(out, "thump.wav"), synth_thump(80))
    print("papercraft sfx ok ->", out)


if __name__ == "__main__":
    main()
