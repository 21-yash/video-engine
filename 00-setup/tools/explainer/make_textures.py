#!/usr/bin/env python3
"""make_textures.py <outdir> [--seed N] : initializes explainer public assets folder & deterministic style manifest.
(Pegboard dots, hatch cross-sections, tile grids, bricks, banknotes, and grain render via Canvas2D in materials.ts.)"""
import argparse
import json
import os

ap = argparse.ArgumentParser()
ap.add_argument("outdir")
ap.add_argument("--seed", type=int, default=51)
args = ap.parse_args()

os.makedirs(args.outdir, exist_ok=True)
os.makedirs(os.path.join(args.outdir, "sfx"), exist_ok=True)
manifest = {
    "style": "explainer-shorts-studio",
    "seed": args.seed,
    "proceduralCanvas2D": True,
}
with open(os.path.join(args.outdir, "manifest.json"), "w", encoding="utf-8") as f:
    json.dump(manifest, f, indent=2)
print("explainer textures manifest ok:", args.outdir, "seed", args.seed)
