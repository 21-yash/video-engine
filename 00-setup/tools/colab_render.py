#!/usr/bin/env python3
"""Package a Remotion studio composition for Google Colab GPU rendering and unpack exports.

Subcommands:
  pack <comp_id> <style> <slug> [--src-slug SLUG] [--thumb-comp COMP] [--chunk-sec 30] [--scale 1.0] [--crf 23] [--no-audio] [--out ZIP]
  unpack <style> <slug> [--input PATH] [--keep-chunks]
"""
from __future__ import annotations

import argparse
import json
import os
import re
import shutil
import subprocess
import sys
import zipfile
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
ENGINE = ROOT / "00-setup" / "engine"
TOOLS = ROOT / "00-setup" / "tools"
STYLES = ("dossier", "science", "stickman3d", "blocky", "papercraft", "toonworld", "explainer")


def pascal_case(slug: str) -> str:
    return "".join(part.capitalize() for part in re.split(r"[-_]+", slug) if part)


def detect_composition_in_root(comp_id: str) -> bool:
    root_tsx = ENGINE / "src" / "Root.tsx"
    if not root_tsx.is_file():
        return False
    text = root_tsx.read_text(encoding="utf-8")
    return bool(re.search(rf"<Composition\b[^>]*\bid=['\"]{re.escape(comp_id)}['\"]", text))


def add_tree_to_zip(zf: zipfile.ZipFile, folder: Path, arc_prefix: Path) -> int:
    count = 0
    if not folder.is_dir():
        return 0
    for root, dirs, files in os.walk(folder):
        dirs[:] = [d for d in dirs if d not in {"node_modules", "__pycache__", ".git", ".chunks"}]
        root_p = Path(root)
        for fname in files:
            if fname in {".DS_Store", "Thumbs.db"}:
                continue
            fpath = root_p / fname
            rel = fpath.relative_to(folder)
            arcname = (arc_prefix / rel).as_posix()
            zf.write(fpath, arcname)
            count += 1
    return count


def cmd_pack(args: argparse.Namespace) -> None:
    src_slug = args.src_slug or args.slug
    vdir = ROOT / "02-videos" / args.style / args.slug
    vdir.mkdir(parents=True, exist_ok=True)

    if not detect_composition_in_root(args.comp_id):
        raise SystemExit(
            f"ERROR: Composition '{args.comp_id}' not found in {(ENGINE / 'src' / 'Root.tsx').relative_to(ROOT)}"
        )

    thumb_comp = args.thumb_comp
    if thumb_comp is None:
        candidate = f"{pascal_case(args.slug)}Thumb"
        if detect_composition_in_root(candidate):
            thumb_comp = candidate

    mix_wav = ENGINE / "public" / src_slug / "mix.wav"
    has_audio = mix_wav.is_file() and not args.no_audio
    if not args.no_audio and not mix_wav.is_file():
        raise SystemExit(
            f"ERROR: missing {mix_wav.relative_to(ROOT)} (run studio.py mix first, or pass --no-audio)"
        )

    out_zip = Path(args.out).resolve() if args.out else (vdir / "colab_render_bundle.zip")
    out_zip.parent.mkdir(parents=True, exist_ok=True)

    job = {
        "comp_id": args.comp_id,
        "thumb_comp": thumb_comp,
        "style": args.style,
        "slug": args.slug,
        "src_slug": src_slug,
        "chunk_sec": args.chunk_sec,
        "scale": args.scale,
        "crf": args.crf,
        "fps": 30,
        "has_audio": has_audio,
    }

    engine_files = (
        "package.json",
        "package-lock.json",
        "tsconfig.json",
        "remotion.config.ts",
    )
    tool_files = (
        "render_long.sh",
        "patch_video.sh",
    )

    file_count = 0
    with zipfile.ZipFile(out_zip, "w", compression=zipfile.ZIP_DEFLATED, compresslevel=6) as zf:
        zf.writestr("render_job.json", json.dumps(job, indent=2) + "\n")
        file_count += 1

        for fname in engine_files:
            fpath = ENGINE / fname
            if fpath.is_file():
                zf.write(fpath, f"00-setup/engine/{fname}")
                file_count += 1

        for fname in tool_files:
            fpath = TOOLS / fname
            if fpath.is_file():
                zf.write(fpath, f"00-setup/tools/{fname}")
                file_count += 1

        # Pack minimal isolated src/ (index.ts, filtered Root.tsx, active style + captions, active video).
        src_root = ENGINE / "src"
        index_ts = src_root / "index.ts"
        if index_ts.is_file():
            zf.write(index_ts, "00-setup/engine/src/index.ts")
            file_count += 1

        root_tsx = src_root / "Root.tsx"
        if root_tsx.is_file():
            target_ids = {args.comp_id} | ({thumb_comp} if thumb_comp else set())
            vid_import_re = re.compile(rf"""['"]\./videos/{re.escape(src_slug)}/""")
            comp_id_re = re.compile(r"""<Composition\b[^>]*\bid=['"]([^'"]+)['"]""")
            filtered_lines = [
                'import React from "react";\n',
                'import { Composition } from "remotion";\n',
            ]
            for ln in root_tsx.read_text(encoding="utf-8").splitlines(keepends=True):
                if vid_import_re.search(ln):
                    filtered_lines.append(ln)
            filtered_lines.append("\nexport const Root: React.FC = () => (\n  <>\n")
            for ln in root_tsx.read_text(encoding="utf-8").splitlines(keepends=True):
                m_comp = comp_id_re.search(ln)
                if m_comp and m_comp.group(1) in target_ids:
                    filtered_lines.append(ln)
            filtered_lines.append("  </>\n);\n")
            zf.writestr("00-setup/engine/src/Root.tsx", "".join(filtered_lines))
            file_count += 1

        styles_root = src_root / "styles"
        for f in sorted(styles_root.iterdir()):
            if f.is_file():
                zf.write(f, f"00-setup/engine/src/styles/{f.name}")
                file_count += 1
        active_style_dir = styles_root / args.style
        if active_style_dir.is_dir():
            file_count += add_tree_to_zip(zf, active_style_dir, Path(f"00-setup/engine/src/styles/{args.style}"))

        active_vid_dir = src_root / "videos" / src_slug
        if active_vid_dir.is_dir():
            file_count += add_tree_to_zip(zf, active_vid_dir, Path(f"00-setup/engine/src/videos/{src_slug}"))

        style_pub = ENGINE / "public" / args.style
        if style_pub.is_dir():
            file_count += add_tree_to_zip(zf, style_pub, Path(f"00-setup/engine/public/{args.style}"))

        slug_pub = ENGINE / "public" / src_slug
        if slug_pub.is_dir():
            file_count += add_tree_to_zip(zf, slug_pub, Path(f"00-setup/engine/public/{src_slug}"))

        # Include any files under engine/public/ imported directly by packed src/ files so `tsc -p .` passes in Colab.
        packed = set(zf.namelist())
        pub_root = (ENGINE / "public").resolve()
        for src_arc in list(packed):
            if not (src_arc.startswith("00-setup/engine/src/") and src_arc.endswith((".ts", ".tsx"))):
                continue
            src_file = ROOT / src_arc
            text = src_file.read_text(encoding="utf-8", errors="replace")
            for m in re.finditer(r"""from\s+["'](\.[^"']+)["']""", text):
                cand = (src_file.parent / m.group(1)).resolve()
                if cand.is_file() and str(cand).startswith(str(pub_root)):
                    arc = Path("00-setup/engine") / cand.relative_to(ENGINE)
                    arc_posix = arc.as_posix()
                    if arc_posix not in packed:
                        zf.write(cand, arc_posix)
                        packed.add(arc_posix)
                        file_count += 1

    size_mb = out_zip.stat().st_size / (1024 * 1024)
    print(f"Created Colab render bundle: {out_zip.relative_to(ROOT)} ({size_mb:.2f} MB, {file_count} files)")
    print(f"Job: comp={args.comp_id}, thumb={thumb_comp or 'none'}, scale={args.scale}, chunk={args.chunk_sec}s, audio={has_audio}")
    print("\nNext steps:")
    print("  1. Open 00-setup/tools/colab_remotion_render.ipynb in Google Colab (T4/L4 GPU) or connect via colab-mcp.")
    print(f"  2. Upload {out_zip.name} (or copy it to Google Drive) and run the notebook cells.")
    print(f"  3. Download {args.slug}_colab_export.zip (or {args.slug}.mp4) and run:")
    print(f"     python 00-setup/tools/studio.py colab-unpack {args.style} {args.slug}")


def find_export_input(style: str, slug: str, explicit: str | None) -> Path:
    if explicit:
        p = Path(explicit).expanduser().resolve()
        if not p.is_file():
            raise SystemExit(f"ERROR: input file not found: {p}")
        return p

    search_dirs = [
        ROOT / "02-videos" / style / slug,
        Path.home() / "Downloads",
    ]
    candidates = [
        f"{slug}_colab_export.zip",
        f"{slug}.mp4",
    ]
    for d in search_dirs:
        for name in candidates:
            cand = d / name
            if cand.is_file():
                return cand
    raise SystemExit(
        f"ERROR: no {slug}_colab_export.zip or {slug}.mp4 found in 02-videos/{style}/{slug}/ or Downloads; pass --input PATH"
    )


def cmd_unpack(args: argparse.Namespace) -> None:
    in_path = find_export_input(args.style, args.slug, args.input)
    exp_dir = ROOT / "99-exports" / args.style / args.slug
    exp_dir.mkdir(parents=True, exist_ok=True)
    out_mp4 = exp_dir / f"{args.slug}.mp4"

    if in_path.suffix.lower() == ".zip":
        with zipfile.ZipFile(in_path, "r") as zf:
            names = zf.namelist()
            for member in names:
                norm = member.replace("\\", "/").lstrip("/")
                if norm.startswith("..") or "/../" in norm:
                    raise SystemExit(f"ERROR: unsafe zip member path: {member}")
                if norm.endswith("/"):
                    continue
                if norm.startswith(".chunks/") and not args.keep_chunks:
                    continue
                target = exp_dir / norm
                target.parent.mkdir(parents=True, exist_ok=True)
                with zf.open(member) as src, open(target, "wb") as dst:
                    shutil.copyfileobj(src, dst)
                print(f"Extracted -> {target.relative_to(ROOT)}")
    elif in_path.suffix.lower() == ".mp4":
        shutil.copy2(in_path, out_mp4)
        print(f"Copied -> {out_mp4.relative_to(ROOT)}")
    else:
        raise SystemExit(f"ERROR: unsupported input type {in_path.suffix} (expected .zip or .mp4)")

    if not out_mp4.is_file():
        raise SystemExit(f"ERROR: expected {out_mp4.relative_to(ROOT)} after unpack, but it is missing")

    if shutil.which("ffprobe"):
        subprocess.run(
            [
                "ffprobe",
                "-v",
                "error",
                "-show_entries",
                "format=duration:stream=codec_name,width,height,r_frame_rate",
                "-of",
                "compact",
                str(out_mp4),
            ],
            check=False,
        )
    print(f"\nReady for QA: python 00-setup/tools/studio.py qa {args.style} {args.slug}")


def build_parser() -> argparse.ArgumentParser:
    ap = argparse.ArgumentParser(description="Package and unpack Remotion renders for Google Colab")
    sub = ap.add_subparsers(dest="cmd", required=True)

    p = sub.add_parser("pack", help="Create colab_render_bundle.zip for a composition")
    p.add_argument("comp_id")
    p.add_argument("style", choices=STYLES)
    p.add_argument("slug")
    p.add_argument("--src-slug", default=None)
    p.add_argument("--thumb-comp", default=None)
    p.add_argument("--chunk-sec", type=int, default=30)
    p.add_argument("--scale", type=float, default=1.0)
    p.add_argument("--crf", type=int, default=23)
    p.add_argument("--no-audio", action="store_true")
    p.add_argument("--out", default=None)
    p.set_defaults(func=cmd_pack)

    p = sub.add_parser("unpack", help="Unpack Colab render zip/mp4 into 99-exports/<style>/<slug>/")
    p.add_argument("style", choices=STYLES)
    p.add_argument("slug")
    p.add_argument("--input", default=None)
    p.add_argument("--keep-chunks", action="store_true")
    p.set_defaults(func=cmd_unpack)

    return ap


def main() -> None:
    args = build_parser().parse_args()
    args.func(args)


if __name__ == "__main__":
    main()
