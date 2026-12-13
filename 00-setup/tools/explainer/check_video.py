#!/usr/bin/env python3
"""check_video.py <video.mp4> : post-render explainer-shorts-kit video telemetry check.
Detects hard cuts (<=3, all after 85% runtime), dead seconds (motion < 0.3), and first/last frame loop similarity."""
import argparse
import subprocess
import sys
import numpy as np


def main() -> None:
    ap = argparse.ArgumentParser()
    ap.add_argument("video", help="Path to rendered MP4")
    ap.add_argument("--strict", action="store_true", help="Exit 1 on failure")
    args = ap.parse_args()

    W, H = 72, 128
    raw = subprocess.run(
        ["ffmpeg", "-v", "error", "-i", args.video, "-vf", f"fps=30,scale={W}:{H},format=gray", "-f", "rawvideo", "-"],
        capture_output=True,
    ).stdout
    if not raw:
        raise SystemExit(f"ERROR: failed to decode frames from {args.video}")

    a = np.frombuffer(raw, np.uint8).reshape(-1, H, W).astype(float)
    d = np.abs(np.diff(a, axis=0)).mean((1, 2))
    dur = len(a) / 30.0
    fails = []
    warns = []

    cuts = []
    for i in range(2, len(d) - 2):
        if d[i] > 8.0 and d[i] > 2.0 * d[i - 1] and d[i] > 2.0 * d[i + 1]:
            cuts.append(round((i + 1) / 30.0, 2))

    print(f"video {dur:.1f}s ({len(a)} frames @30fps): hard cuts at {cuts}")
    if len(cuts) > 3:
        fails.append(f"{len(cuts)} hard cuts (max 3)")
    for c in cuts:
        if c < 0.85 * dur:
            fails.append(f"hard cut at {c}s is before 85% runtime ({0.85 * dur:.1f}s)")

    per = [d[i * 30 : (i + 1) * 30].mean() for i in range(len(d) // 30)]
    dead = [i for i, v in enumerate(per) if v < 0.3]
    med_motion = round(float(np.median(per)), 2) if per else 0.0
    print(f"median motion/s: {med_motion} | dead seconds: {dead}")
    if dead:
        fails.append(f"dead seconds (near-zero motion): {dead}")

    sim = 1.0 - float(np.abs(a[0] - a[-1]).mean() / 255.0)
    print(f"first/last frame loop similarity: {sim:.3f}")
    if sim < 0.85:
        warns.append(f"loop similarity {sim:.3f} < 0.85 (first and last frames differ)")

    for w in warns:
        print("WARN:", w)
    for f in fails:
        print("FAIL:", f)
    print("RESULT:", "FAIL" if fails else "PASS", f"({len(fails)} fails, {len(warns)} warns)")
    if args.strict and fails:
        sys.exit(1)


if __name__ == "__main__":
    main()
