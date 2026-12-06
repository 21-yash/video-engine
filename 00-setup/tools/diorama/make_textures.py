#!/usr/bin/env python3
"""make_textures.py <public_dir> [--seed N]
Procedural plaster wall grain & twilight sky noise plates for story-diorama-studio."""
import os, argparse, numpy as np
from PIL import Image

ap = argparse.ArgumentParser()
ap.add_argument('pub')
ap.add_argument('--seed', type=int, default=11)
a = ap.parse_args()
os.makedirs(a.pub, exist_ok=True)
rng = np.random.default_rng(a.seed)

def fbm(w, h, octaves=4, base=4):
    out = np.zeros((h, w), np.float32); amp = 1.0; tot = 0.0
    for o in range(octaves):
        n = base * 2 ** o
        g = rng.random((n + 1, int(n * w / h) + 2)).astype(np.float32)
        out += amp * np.asarray(Image.fromarray((g * 255).astype(np.uint8)).resize((w, h), Image.Resampling.BICUBIC), np.float32) / 255.0
        tot += amp; amp *= 0.5
    out /= tot
    return (out - out.min()) / (out.max() - out.min() + 1e-6)

# Subtle warm-neutral plaster/paper wall texture (overlay blend)
grain = fbm(1024, 1024, octaves=5, base=6)
fine = rng.normal(0.5, 0.08, (1024, 1024)).clip(0, 1).astype(np.float32)
wall = (0.72 * grain + 0.28 * fine) * 255.0
wall_rgb = np.stack([wall, wall * 0.99, wall * 0.96], axis=-1).clip(0, 255).astype(np.uint8)
Image.fromarray(wall_rgb).save(f'{a.pub}/wall_grain.jpg', quality=90)

# Twilight city sky backdrop (deep indigo -> violet -> coral sunset horizon)
h, w = 1920, 1080
y = np.linspace(0, 1, h, dtype=np.float32)[:, None]
top = np.array([9, 24, 68], np.float32)
mid = np.array([45, 58, 128], np.float32)
hor = np.array([242, 107, 107], np.float32)
sky = np.where(y < 0.65, top * (1 - y / 0.65) + mid * (y / 0.65), mid * (1 - (y - 0.65) / 0.35) + hor * ((y - 0.65) / 0.35))
clouds = (fbm(w, h, octaves=4, base=3) - 0.5) * 22.0
sky_rgb = (sky[:, None, :] if sky.ndim == 2 else sky) + clouds[..., None]
Image.fromarray(sky_rgb.clip(0, 255).astype(np.uint8)).save(f'{a.pub}/twilight_sky.jpg', quality=92)
print(f'diorama textures ok (seed={a.seed}) -> {a.pub}')
