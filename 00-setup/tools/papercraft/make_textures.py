#!/usr/bin/env python3
"""make_textures.py <out_dir> [--seed 41]
Generates reference cotton-rag paper stock textures in public/papercraft/."""
import argparse
import os
import sys
import numpy as np
from PIL import Image


def make_paper_swatch(size: int, base_rgb: tuple[int, int, int], seed: int) -> Image.Image:
    rng = np.random.default_rng(seed)
    arr = np.zeros((size, size, 3), dtype=np.float32)
    arr[:, :] = base_rgb
    # Low-frequency mottle + fine grain
    low = rng.normal(0, 4.5, (size // 8, size // 8, 1)).astype(np.float32)
    low_img = Image.fromarray(np.clip(low[:, :, 0] + 128, 0, 255).astype(np.uint8), mode="L").resize(
        (size, size), Image.Resampling.BILINEAR
    )
    mottle = (np.asarray(low_img, dtype=np.float32)[:, :, None] - 128.0) * 0.65
    grain = rng.normal(0, 2.8, (size, size, 1)).astype(np.float32)
    arr = np.clip(arr + mottle + grain, 0, 255).astype(np.uint8)
    return Image.fromarray(arr, mode="RGB")


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("out_dir")
    ap.add_argument("--seed", type=int, default=41)
    args = ap.parse_args()
    os.makedirs(args.out_dir, exist_ok=True)
    make_paper_swatch(512, (246, 239, 226), args.seed).save(os.path.join(args.out_dir, "stock-warm.jpg"), quality=92)
    make_paper_swatch(512, (238, 241, 246), args.seed + 1).save(os.path.join(args.out_dir, "stock-cool.jpg"), quality=92)
    make_paper_swatch(512, (232, 211, 172), args.seed + 2).save(os.path.join(args.out_dir, "stock-kraft.jpg"), quality=92)
    print("papercraft textures ok ->", args.out_dir)


if __name__ == "__main__":
    main()
