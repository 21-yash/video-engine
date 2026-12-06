#!/usr/bin/env python3
"""make_textures.py <outdir> [--seed N] : initializes stickman3d public assets folder & deterministic style manifest.
(Painted 3D wall/floor/prop textures are generated deterministically at render time via Canvas2D in painted.ts.)"""
import os, sys, json, argparse

ap = argparse.ArgumentParser()
ap.add_argument("outdir")
ap.add_argument("--seed", type=int, default=21)
args = ap.parse_args()

os.makedirs(args.outdir, exist_ok=True)
os.makedirs(os.path.join(args.outdir, "sfx"), exist_ok=True)
manifest = {
    "style": "stickman-3d-studio",
    "seed": args.seed,
    "proceduralCanvas2D": True,
}
with open(os.path.join(args.outdir, "manifest.json"), "w", encoding="utf-8") as f:
    json.dump(manifest, f, indent=2)
print("stickman3d textures manifest ok:", args.outdir, "seed", args.seed)
