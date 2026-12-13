#!/usr/bin/env python3
"""Unified CLI wrapper around existing 00-setup/tools/ scripts (additive, non-breaking).

Subcommands:
  new <style> <slug> [--aspect 9:16|16:9]
  vo <style> <slug> [--input AUDIO] [--src-slug SLUG]
  mix <style> <slug> [--src-slug SLUG]
  check <style> <slug> [--aspect 9:16|16:9] [--src-slug SLUG] [--export STORY] [--skip-tsc]
  stills <comp_id> <style> <slug> <frames_csv> [--scale N]
  render <comp_id> <style> <slug> [--target ask|local|colab] [--src-slug SLUG] [--chunk-sec 30] [--scale 1]
  colab-pack <comp_id> <style> <slug> [--src-slug SLUG] [--thumb-comp COMP] [--chunk-sec 30] [--scale 1] [--crf 23] [--no-audio]
  colab-unpack <style> <slug> [--input PATH] [--keep-chunks]
  qa <style> <slug> [--fps 0.5]
  archive <slug> [--src-slug SLUG] [--clean]
"""
import argparse
import os
import re
import shutil
import subprocess
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
TOOLS = ROOT / "00-setup" / "tools"
ENGINE = ROOT / "00-setup" / "engine"
STYLES = ("dossier", "science", "stickman3d", "blocky", "papercraft", "toonworld", "explainer")
VALIDATORS = {"blocky", "papercraft", "stickman3d", "explainer"}


def resolve_bash() -> str:
    """Locate Git Bash on Windows or system bash elsewhere."""
    git_bash = Path(r"C:\Program Files\Git\bin\bash.exe")
    if git_bash.is_file():
        return str(git_bash)
    found = shutil.which("bash")
    if not found:
        raise SystemExit("ERROR: bash not found (install Git Bash or add bash to PATH)")
    return found


def bash_env() -> dict:
    """Return env with active Python directory prepended to PATH for bash child scripts."""
    env = os.environ.copy()
    py_dir = str(Path(sys.executable).resolve().parent)
    env["PATH"] = py_dir + os.pathsep + env.get("PATH", "")
    return env


def run(cmd: list[str], cwd: Path = ROOT, env: dict | None = None, check: bool = True) -> int:
    """Print and execute a subprocess cleanly."""
    print("+", " ".join(cmd))
    res = subprocess.run(cmd, cwd=str(cwd), env=env)
    if check and res.returncode != 0:
        raise SystemExit(res.returncode)
    return res.returncode


def pascal_case(slug: str) -> str:
    return "".join(part.capitalize() for part in re.split(r"[-_]+", slug) if part)


def check_publish_md(path: Path) -> list[str]:
    """Check copyable lines in <slug>-publish.md for *, `, or \\$ formatting."""
    issues = []
    for idx, line in enumerate(path.read_text(encoding="utf-8").splitlines(), 1):
        s = line.strip()
        if not s or s.startswith("#") or s == "---":
            continue
        bad = [tok for tok in ("*", "`", r"\$") if tok in line]
        if bad:
            issues.append(f"line {idx}: forbidden formatting {', '.join(bad)}")
    return issues


def cmd_new(args: argparse.Namespace) -> None:
    vdir = ROOT / "02-videos" / args.style / args.slug
    for sub in ("in", "vo"):
        (vdir / sub).mkdir(parents=True, exist_ok=True)
    for d in (
        ENGINE / "src" / "videos" / args.slug,
        ENGINE / "public" / args.slug,
        ROOT / "99-exports" / args.style / args.slug,
    ):
        d.mkdir(parents=True, exist_ok=True)

    status_path = vdir / "STATUS.md"
    if not status_path.exists():
        status_path.write_text(
            f"# {args.slug}\n\n"
            f"- **Style:** `{args.style}`\n"
            f"- **Format:** `{args.aspect}`\n"
            f"- **Stage:** 1\n"
            f"- **Files:** `in/`, `vo/`\n",
            encoding="utf-8",
        )
        print(f"Created {status_path.relative_to(ROOT)}")
    else:
        print(f"Kept existing {status_path.relative_to(ROOT)}")
    print(f"Scaffolded {args.style}/{args.slug} ({args.aspect}).")


def cmd_vo(args: argparse.Namespace) -> None:
    src_slug = args.src_slug or args.slug
    vdir = ROOT / "02-videos" / args.style / args.slug
    vo_dir = vdir / "vo"
    vo_dir.mkdir(parents=True, exist_ok=True)

    if args.input:
        in_audio = Path(args.input).resolve()
    else:
        cands = sorted(
            p for p in (vdir / "in").glob("*")
            if p.suffix.lower() in {".wav", ".mp3", ".m4a", ".ogg", ".flac"}
        )
        if not cands:
            raise SystemExit(f"ERROR: no audio files found in {(vdir / 'in').relative_to(ROOT)}; pass --input")
        if len(cands) > 1:
            raise SystemExit(f"ERROR: multiple audio files in {(vdir / 'in').relative_to(ROOT)}; concat or pass --input")
        in_audio = cands[0]

    run([sys.executable, str(TOOLS / "voice" / "trim.py"), str(in_audio), str(vo_dir)])

    script_txt = vo_dir / "script.txt"
    if not script_txt.exists():
        spoken = vdir / "script_spoken.txt"
        if not spoken.exists():
            raise SystemExit(f"ERROR: missing {script_txt.relative_to(ROOT)} and {spoken.relative_to(ROOT)}")
        shutil.copy2(spoken, script_txt)

    trimmed_wav = vo_dir / "voiceover-trimmed.wav"
    words_json = vo_dir / "words.json"
    run([sys.executable, str(TOOLS / "voice" / "align.py"), str(trimmed_wav), str(script_txt), str(words_json)])

    src_dir = ENGINE / "src" / "videos" / src_slug
    src_dir.mkdir(parents=True, exist_ok=True)
    marked = vdir / "script_marked.txt"
    if args.style == "toonworld" and marked.exists():
        run([
            sys.executable,
            str(TOOLS / "toonworld" / "timeline.py"),
            str(marked),
            str(words_json),
            str(trimmed_wav),
            str(src_dir / "timeline.ts"),
        ])
    else:
        shutil.copy2(words_json, src_dir / "words.json")
        print(f"Copied words.json -> {(src_dir / 'words.json').relative_to(ROOT)}")


def cmd_mix(args: argparse.Namespace) -> None:
    src_slug = args.src_slug or args.slug
    vdir = ROOT / "02-videos" / args.style / args.slug
    tl = ENGINE / "src" / "videos" / src_slug / "timeline.json"
    if not tl.exists():
        tl = vdir / "timeline.json"
    if not tl.exists():
        raise SystemExit(f"ERROR: timeline.json not found in src/videos/{src_slug} or 02-videos/{args.style}/{args.slug}")

    vo_wav = vdir / "vo" / "voiceover-trimmed.wav"
    if not vo_wav.exists():
        raise SystemExit(f"ERROR: missing {vo_wav.relative_to(ROOT)}")

    sfx_dir = ENGINE / "public" / args.style / "sfx"
    out_wav = ENGINE / "public" / src_slug / "mix.wav"
    out_wav.parent.mkdir(parents=True, exist_ok=True)

    run([sys.executable, str(TOOLS / args.style / "mix.py"), str(tl), str(vo_wav), str(sfx_dir), str(out_wav)])
    run(["ffmpeg", "-hide_banner", "-i", str(out_wav), "-af", "loudnorm=print_format=summary", "-f", "null", "-"], check=False)


def cmd_check(args: argparse.Namespace) -> None:
    src_slug = args.src_slug or args.slug
    if not args.skip_tsc:
        npx = "npx.cmd" if os.name == "nt" else "npx"
        run([npx, "tsc", "-p", "."], cwd=ENGINE)

    if args.style == "toonworld":
        ratio = "1.7778" if args.aspect == "16:9" else "0.5625"
        story_path = ENGINE / "src" / "videos" / src_slug / "story.tsx"
        run(["node", str(TOOLS / "toonworld" / "check_gates.mjs"), str(story_path), args.export, ratio])
    elif args.style in VALIDATORS:
        run(["node", str(TOOLS / args.style / "validate_film.mjs"), src_slug, "--aspect", args.aspect])

    pub_md = ROOT / "99-exports" / args.style / args.slug / f"{args.slug}-publish.md"
    if pub_md.exists():
        issues = check_publish_md(pub_md)
        if issues:
            for item in issues[:10]:
                print(f"PUBLISH-LINT WARN ({pub_md.name}): {item}")
            if len(issues) > 10:
                print(f"PUBLISH-LINT WARN ({pub_md.name}): ...and {len(issues) - 10} more line(s)")
        else:
            print(f"PUBLISH-LINT PASS: {pub_md.relative_to(ROOT)}")


def cmd_stills(args: argparse.Namespace) -> None:
    out_dir = ROOT / "02-videos" / args.style / args.slug / "qa"
    cmd = ["node", str(TOOLS / "render_stills.mjs"), args.comp_id, str(out_dir), args.frames]
    if args.scale is not None:
        cmd += ["--scale", str(args.scale)]
    run(cmd)


def resolve_render_target(target: str) -> str:
    if target != "ask":
        return target
    if not sys.stdin.isatty():
        raise SystemExit(
            "Render target not specified: ask the user whether to render locally or on Google Colab, "
            "then re-run with --target local or --target colab."
        )
    while True:
        choice = input("Where do you want to render? [1] Local (CPU)  [2] Google Colab (GPU): ").strip().lower()
        if choice in {"1", "local", "l"}:
            return "local"
        if choice in {"2", "colab", "c"}:
            return "colab"
        print("Please enter 1 (local) or 2 (colab).")


def cmd_render(args: argparse.Namespace) -> None:
    target = resolve_render_target(args.target)
    if target == "colab":
        cmd = [
            sys.executable,
            str(TOOLS / "colab_render.py"),
            "pack",
            args.comp_id,
            args.style,
            args.slug,
            "--chunk-sec",
            str(args.chunk_sec),
            "--scale",
            str(args.scale),
        ]
        if args.src_slug:
            cmd += ["--src-slug", args.src_slug]
        run(cmd)
        return

    src_slug = args.src_slug or args.slug
    bash = resolve_bash()
    out_rel = f"../../99-exports/{args.style}/{args.slug}/{args.slug}.mp4"
    mix_rel = f"public/{src_slug}/mix.wav"
    cmd = [bash, "../tools/render_long.sh", args.comp_id, out_rel, mix_rel, str(args.chunk_sec), str(args.scale)]
    run(cmd, cwd=ENGINE, env=bash_env())


def cmd_colab_pack(args: argparse.Namespace) -> None:
    cmd = [
        sys.executable,
        str(TOOLS / "colab_render.py"),
        "pack",
        args.comp_id,
        args.style,
        args.slug,
        "--chunk-sec",
        str(args.chunk_sec),
        "--scale",
        str(args.scale),
        "--crf",
        str(args.crf),
    ]
    if args.src_slug:
        cmd += ["--src-slug", args.src_slug]
    if args.thumb_comp:
        cmd += ["--thumb-comp", args.thumb_comp]
    if args.no_audio:
        cmd.append("--no-audio")
    if args.out:
        cmd += ["--out", args.out]
    run(cmd)


def cmd_colab_unpack(args: argparse.Namespace) -> None:
    cmd = [sys.executable, str(TOOLS / "colab_render.py"), "unpack", args.style, args.slug]
    if args.input:
        cmd += ["--input", args.input]
    if args.keep_chunks:
        cmd.append("--keep-chunks")
    run(cmd)


def cmd_qa(args: argparse.Namespace) -> None:
    exp_dir = ROOT / "99-exports" / args.style / args.slug
    mp4 = exp_dir / f"{args.slug}.mp4"
    if not mp4.exists():
        raise SystemExit(f"ERROR: missing {mp4.relative_to(ROOT)}")
    run([sys.executable, str(TOOLS / "contact_sheets.py"), str(mp4), str(exp_dir / "qa"), "--fps", str(args.fps)])
    run(["ffprobe", "-v", "error", "-show_entries", "format=duration:stream=codec_name,width,height,r_frame_rate", "-of", "compact", str(mp4)])


def cmd_archive(args: argparse.Namespace) -> None:
    src_slug = args.src_slug or args.slug
    root_tsx = ENGINE / "src" / "Root.tsx"
    lines = root_tsx.read_text(encoding="utf-8").splitlines(keepends=True)
    import_pat = re.compile(rf"['\"]\./videos/{re.escape(src_slug)}/")
    pascal = pascal_case(args.slug)
    src_pascal = pascal_case(src_slug)
    comp_pat = re.compile(rf"<Composition\b[^>]*\bid=['\"](?:{re.escape(pascal)}|{re.escape(src_pascal)})")

    kept = [ln for ln in lines if not import_pat.search(ln) and not comp_pat.search(ln)]
    if len(kept) != len(lines):
        root_tsx.write_text("".join(kept), encoding="utf-8")
        print(f"Unregistered {len(lines) - len(kept)} line(s) for {args.slug} from Root.tsx")
    else:
        print(f"No Root.tsx entries found for {args.slug}")

    if args.clean:
        run([sys.executable, str(TOOLS / "clean_scratch.py"), "--prune-public"])


def build_parser() -> argparse.ArgumentParser:
    ap = argparse.ArgumentParser(description="Unified CLI wrapper for video studio tools")
    sub = ap.add_subparsers(dest="cmd", required=True)

    p = sub.add_parser("new", help="Scaffold a new video workspace")
    p.add_argument("style", choices=STYLES)
    p.add_argument("slug")
    p.add_argument("--aspect", choices=("9:16", "16:9"), default="9:16")
    p.set_defaults(func=cmd_new)

    p = sub.add_parser("vo", help="Trim, align, and sync voiceover")
    p.add_argument("style", choices=STYLES)
    p.add_argument("slug")
    p.add_argument("--input", default=None)
    p.add_argument("--src-slug", default=None)
    p.set_defaults(func=cmd_vo)

    p = sub.add_parser("mix", help="Run style mix.py and check loudness")
    p.add_argument("style", choices=STYLES)
    p.add_argument("slug")
    p.add_argument("--src-slug", default=None)
    p.set_defaults(func=cmd_mix)

    p = sub.add_parser("check", help="Run tsc, style gates/validators, and publish.md lint")
    p.add_argument("style", choices=STYLES)
    p.add_argument("slug")
    p.add_argument("--aspect", choices=("9:16", "16:9"), default="9:16")
    p.add_argument("--src-slug", default=None)
    p.add_argument("--export", default="STORY")
    p.add_argument("--skip-tsc", action="store_true")
    p.set_defaults(func=cmd_check)

    p = sub.add_parser("stills", help="Render targeted pre-render QA stills")
    p.add_argument("comp_id")
    p.add_argument("style", choices=STYLES)
    p.add_argument("slug")
    p.add_argument("frames")
    p.add_argument("--scale", type=float, default=None)
    p.set_defaults(func=cmd_stills)

    p = sub.add_parser("render", help="Render locally or pack for Google Colab (asks if --target omitted)")
    p.add_argument("comp_id")
    p.add_argument("style", choices=STYLES)
    p.add_argument("slug")
    p.add_argument("--target", choices=("ask", "local", "colab"), default="ask")
    p.add_argument("--src-slug", default=None)
    p.add_argument("--chunk-sec", type=int, default=30)
    p.add_argument("--scale", type=float, default=1.0)
    p.set_defaults(func=cmd_render)

    p = sub.add_parser("colab-pack", help="Package composition + assets for Google Colab GPU rendering")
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
    p.set_defaults(func=cmd_colab_pack)

    p = sub.add_parser("colab-unpack", help="Unpack Colab render zip/mp4 into 99-exports/<style>/<slug>/")
    p.add_argument("style", choices=STYLES)
    p.add_argument("slug")
    p.add_argument("--input", default=None)
    p.add_argument("--keep-chunks", action="store_true")
    p.set_defaults(func=cmd_colab_unpack)

    p = sub.add_parser("qa", help="Extract 0.5fps contact sheets and check ffprobe")
    p.add_argument("style", choices=STYLES)
    p.add_argument("slug")
    p.add_argument("--fps", type=float, default=0.5)
    p.set_defaults(func=cmd_qa)

    p = sub.add_parser("archive", help="Unregister finished video from Root.tsx")
    p.add_argument("slug")
    p.add_argument("--src-slug", default=None)
    p.add_argument("--clean", action="store_true")
    p.set_defaults(func=cmd_archive)

    return ap


def main() -> None:
    args = build_parser().parse_args()
    args.func(args)


if __name__ == "__main__":
    main()
