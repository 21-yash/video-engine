#!/usr/bin/env python3
"""make_textures.py <public_dir> [--seed N] [--theme cosmos|bio|quantum|earth]
Procedural cosmic/nebula backdrop + subtle soft-glow overlay for Science-Explainer-studio (no film grain)."""
import os, argparse, numpy as np
from PIL import Image

THEMES = {
    'cosmos':  ((8, 12, 31),   (24, 38, 88),  (0, 180, 216)),
    'bio':     ((6, 26, 34),   (15, 64, 78),  (6, 214, 160)),
    'quantum': ((15, 8, 36),   (44, 20, 88),  (131, 56, 236)),
    'earth':   ((7, 25, 43),   (18, 62, 98),  (76, 201, 240)),
}

ap = argparse.ArgumentParser()
ap.add_argument('pub')
ap.add_argument('--seed', type=int, default=7)
ap.add_argument('--theme', choices=THEMES.keys(), default='cosmos')
a = ap.parse_args()
os.makedirs(a.pub, exist_ok=True)
rng = np.random.default_rng(a.seed)

def fbm(w, h, octaves=5, base=3):
    out = np.zeros((h, w), np.float32); amp = 1.0; tot = 0.0
    for o in range(octaves):
        n = base * 2 ** o
        g = rng.random((n + 1, int(n * w / h) + 2)).astype(np.float32)
        out += amp * np.asarray(Image.fromarray((g * 255).astype(np.uint8)).resize((w, h), Image.Resampling.BICUBIC), np.float32) / 255.0
        tot += amp; amp *= 0.52
    out /= tot
    return (out - out.min()) / (out.max() - out.min() + 1e-6)

dark, mid, glow = [np.array(c, np.float32) for c in THEMES[a.theme]]
n1 = fbm(1920, 1080, octaves=5, base=3) ** 1.35
n2 = fbm(1920, 1080, octaves=4, base=2) ** 2.2
bg = dark * (1 - n1[..., None]) + mid * n1[..., None] + glow * (n2[..., None] * 0.22)
Image.fromarray(bg.clip(0, 255).astype(np.uint8)).save(f'{a.pub}/backdrop.jpg', quality=92)

# Subtle square nebula glow plate (reusable across themes via blend/opacity)
neb = fbm(1024, 1024, octaves=4, base=2) ** 1.8
neb_rgb = (mid * 0.6 * (1 - neb[..., None]) + glow * neb[..., None])
Image.fromarray(neb_rgb.clip(0, 255).astype(np.uint8)).save(f'{a.pub}/nebula.jpg', quality=90)
print(f'science textures ok ({a.theme}, seed={a.seed}) -> {a.pub}')
