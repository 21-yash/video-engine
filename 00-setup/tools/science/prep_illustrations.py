#!/usr/bin/env python3
"""prep_illustrations.py <in_image> <out.jpg> [--long 1600]
Prepares optional AI flat-vector illustrations or NASA/Wikimedia photos: EXIF transpose, crisp Lanczos resize, slight vibrancy boost.
Prints aspect ratio (w/h) for HeroCard."""
import argparse
from PIL import Image, ImageOps, ImageEnhance

ap = argparse.ArgumentParser()
ap.add_argument('src'); ap.add_argument('dst'); ap.add_argument('--long', type=int, default=1600)
a = ap.parse_args()

im = ImageOps.exif_transpose(Image.open(a.src)).convert('RGB')
orig_max = max(im.size)
s = a.long / max(im.size)
im = im.resize((round(im.width * s), round(im.height * s)), Image.Resampling.LANCZOS)
im = ImageEnhance.Color(im).enhance(1.06)
im = ImageEnhance.Contrast(im).enhance(1.04)
im.save(a.dst, quality=93)
print(f'{a.dst} {im.width}x{im.height} aspect={im.width / im.height:.4f}' + ('  WARNING: source < 800px, may look soft' if orig_max < 800 else ''))
