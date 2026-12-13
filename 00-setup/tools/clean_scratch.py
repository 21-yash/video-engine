#!/usr/bin/env python3
"""Safely reclaims scratch disk space without breaking any compositions or exports.
Default mode cleans:
  - 02-videos/<style>/<slug>/qa/ still & contact-sheet folders (when <slug>.mp4 exists)
  - 99-exports/<style>/<slug>/.chunks/ (when <slug>.mp4 exists)
Optional --prune-public removes finished 00-setup/engine/public/<slug>/mix.wav (recreatable via mix.py).
Pass --dry-run to preview without deleting."""
import argparse, os, shutil, glob

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), "../.."))

def dir_bytes(p):
    total = 0
    for r, _, fs in os.walk(p):
        for f in fs:
            try:
                total += os.path.getsize(os.path.join(r, f))
            except OSError:
                pass
    return total

def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--dry-run", action="store_true")
    ap.add_argument("--prune-public", action="store_true")
    args = ap.parse_args()

    targets = []

    for mp4 in glob.glob(os.path.join(ROOT, "99-exports", "*", "*", "*.mp4")):
        exp_dir = os.path.dirname(mp4)
        slug = os.path.basename(exp_dir)
        style = os.path.basename(os.path.dirname(exp_dir))
        if os.path.splitext(os.path.basename(mp4))[0] != slug:
            continue
        chunks = os.path.join(exp_dir, ".chunks")
        if os.path.isdir(chunks):
            targets.append((chunks, dir_bytes(chunks)))
        exp_qa_dir = os.path.join(exp_dir, "qa")
        if os.path.isdir(exp_qa_dir):
            targets.append((exp_qa_dir, dir_bytes(exp_qa_dir)))
        qa_dir = os.path.join(ROOT, "02-videos", style, slug, "qa")
        if os.path.isdir(qa_dir):
            targets.append((qa_dir, dir_bytes(qa_dir)))
        if args.prune_public:
            mix_wav = os.path.join(ROOT, "00-setup", "engine", "public", slug, "mix.wav")
            if os.path.isfile(mix_wav):
                targets.append((mix_wav, os.path.getsize(mix_wav)))

    total_mb = sum(sz for _, sz in targets) / (1024 * 1024)
    for path, sz in targets:
        rel = os.path.relpath(path, ROOT)
        print(f"{'[DRY-RUN] ' if args.dry_run else ''}REMOVE {rel} ({sz / (1024*1024):.1f} MB)")
        if not args.dry_run:
            if os.path.isdir(path):
                shutil.rmtree(path, ignore_errors=True)
            elif os.path.isfile(path):
                os.remove(path)
    print(f"Total {'would free' if args.dry_run else 'freed'}: {total_mb:.1f} MB")

if __name__ == "__main__":
    main()
