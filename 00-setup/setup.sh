#!/usr/bin/env bash
# Unified Video Studio - one-command setup. Run from workspace root:  bash 00-setup/setup.sh
# Idempotent: safe to run again. Works on Windows Git Bash, Linux, and macOS (CPU-only is fine).
set -u; ROOT="$(cd "$(dirname "$0")/.." && pwd)"; S="$ROOT/00-setup"; E="$S/engine"; cd "$ROOT"
say() { printf "\n== %s\n" "$*"; }; fail=0

say "1/7 system tools"
need() { command -v "$1" >/dev/null 2>&1; }
for c in node npm ffmpeg ffprobe; do need $c && echo "ok $c" || { echo "MISSING $c"; fail=1; }; done
PY=""
for cand in "${LOCALAPPDATA:-}/Programs/Python/Python313/python.exe" "${LOCALAPPDATA:-}/Programs/Python/Python312/python.exe" "$(command -v python3 2>/dev/null || true)" "$(command -v python 2>/dev/null || true)"; do
  if [ -n "$cand" ] && [ -x "$cand" ] && "$cand" -c "import sys" >/dev/null 2>&1; then PY="$cand"; break; fi
done
[ -n "$PY" ] && echo "ok python ($PY)" || { echo "MISSING python"; fail=1; }
NODEV=$(node -p 'process.versions.node.split(".")[0]' 2>/dev/null || echo 0); [ "$NODEV" -ge 18 ] || { echo "Node >= 18 required (found $NODEV)"; fail=1; }

say "2/7 python libs (numpy, pillow, pocketsphinx)"
if [ -n "$PY" ]; then
  "$PY" -c "import numpy, PIL; print('ok numpy/pillow')" || fail=1
  "$PY" -c "import pocketsphinx; print('ok pocketsphinx')" 2>/dev/null || echo "WARN pocketsphinx not installed -> alignment fallback (silence-map) will be used"
fi

say "3/7 shared engine dependencies (Remotion)"
if [ ! -e "$E/node_modules" ]; then
  ( cd "$E" && npm install --no-audit --no-fund --loglevel=error ) || fail=1
fi
[ -e "$E/node_modules" ] && echo "ok node_modules" || fail=1

say "4/7 style textures + SFX libraries (strictly separated)"
if [ -n "$PY" ]; then
  "$PY" "$S/tools/dossier/make_textures.py" "$E/public/dossier" --seed 3 || fail=1
  "$PY" "$S/tools/dossier/make_sfx_dossier.py" "$E/public/dossier/sfx" | tail -1 || fail=1
  "$PY" "$S/tools/science/make_textures.py" "$E/public/science" --seed 7 --theme cosmos || fail=1
  "$PY" "$S/tools/science/make_sfx_science.py" "$E/public/science/sfx" | tail -1 || fail=1
  "$PY" "$S/tools/stickman3d/make_textures.py" "$E/public/stickman3d" --seed 21 || fail=1
  "$PY" "$S/tools/stickman3d/make_sfx_stickman3d.py" "$E/public/stickman3d/sfx" | tail -1 || fail=1
  "$PY" "$S/tools/blocky/make_textures.py" "$E/public/blocky" --seed 31 || fail=1
  "$PY" "$S/tools/blocky/make_sfx_blocky.py" "$E/public/blocky/sfx" | tail -1 || fail=1
  "$PY" "$S/tools/papercraft/make_textures.py" "$E/public/papercraft" --seed 41 || fail=1
  "$PY" "$S/tools/papercraft/make_sfx_papercraft.py" "$E/public/papercraft/sfx" | tail -1 || fail=1
  "$PY" "$S/tools/toonworld/make_sfx_toonworld.py" "$E/public/toonworld/sfx" | tail -1 || fail=1
  "$PY" "$S/tools/explainer/make_textures.py" "$E/public/explainer" --seed 51 || fail=1
  "$PY" "$S/tools/explainer/make_sfx_explainer.py" "$E/public/explainer/sfx" | tail -1 || fail=1
fi

say "5/7 environment report"
bash "$S/tools/env_report.sh" "$ROOT/ENV-REPORT.md" >/dev/null && sed -n '1,12p' "$ROOT/ENV-REPORT.md"

say "6/7 historical basemap smoke test (optional, for documentary-videos-studio)"
bash "$S/tools/dossier/fetch_basemap.sh" 1938 "$ROOT/01-assets/maps" || echo "WARN basemap host unreachable -> maps can be drawn schematically or from user-supplied map images"

say "7/7 self-test (typecheck, stills for both styles, speed benchmark)"
mkdir -p "$ROOT/99-exports/_selftest"
cd "$E"
npx tsc -p . || fail=1
npx remotion still SelfTestDossier "$ROOT/99-exports/_selftest/selftest-dossier.jpg" --frame=90 --log=error && echo "still -> 99-exports/_selftest/selftest-dossier.jpg" || fail=1
npx remotion still SelfTestScience "$ROOT/99-exports/_selftest/selftest-science.jpg" --frame=75 --log=error && echo "still -> 99-exports/_selftest/selftest-science.jpg" || fail=1
npx remotion still SelfTestStickman3D "$ROOT/99-exports/_selftest/selftest-stickman3d.jpg" --frame=30 --log=error && echo "still -> 99-exports/_selftest/selftest-stickman3d.jpg" || fail=1
npx remotion still SelfTestStickman3DShort "$ROOT/99-exports/_selftest/selftest-stickman3d-short.jpg" --frame=110 --log=error && echo "still -> 99-exports/_selftest/selftest-stickman3d-short.jpg" || fail=1
npx remotion still SelfTestBlocky "$ROOT/99-exports/_selftest/selftest-blocky.jpg" --frame=15 --log=error && echo "still -> 99-exports/_selftest/selftest-blocky.jpg" || fail=1
npx remotion still SelfTestBlockyShort "$ROOT/99-exports/_selftest/selftest-blocky-short.jpg" --frame=72 --log=error && echo "still -> 99-exports/_selftest/selftest-blocky-short.jpg" || fail=1
npx remotion still SelfTestPapercraft "$ROOT/99-exports/_selftest/selftest-papercraft.jpg" --frame=75 --log=error && echo "still -> 99-exports/_selftest/selftest-papercraft.jpg" || fail=1
npx remotion still SelfTestPapercraftShort "$ROOT/99-exports/_selftest/selftest-papercraft-short.jpg" --frame=75 --log=error && echo "still -> 99-exports/_selftest/selftest-papercraft-short.jpg" || fail=1
npx remotion still SelfTestExplainer "$ROOT/99-exports/_selftest/selftest-explainer.jpg" --frame=45 --log=error && echo "still -> 99-exports/_selftest/selftest-explainer.jpg" || fail=1
npx remotion still SelfTestExplainerShort "$ROOT/99-exports/_selftest/selftest-explainer-short.jpg" --frame=90 --log=error && echo "still -> 99-exports/_selftest/selftest-explainer-short.jpg" || fail=1
t0=$(date +%s); npx remotion render SelfTestScience "$ROOT/99-exports/_selftest/selftest.mp4" --frames=0-59 --concurrency=2 --log=error || fail=1; t1=$(date +%s)
if [ -n "$PY" ]; then
  SPF=$("$PY" -c "print(round(max(0.01, ($t1-$t0))/60,3))")
  echo "render speed ~${SPF}s/frame (includes bundling) -> 60s Short ~ $("$PY" -c "print(round($SPF*1800/60, 1))") min | 10-min Video ~ $("$PY" -c "print(round($SPF*18000/60, 1))") min"
  echo "render_s_per_frame=$SPF" >> "$ROOT/ENV-REPORT.md"
fi
[ $fail = 0 ] && { echo "SETUP OK" | tee "$ROOT/00-setup/SETUP-OK"; } || echo "SETUP FINISHED WITH ERRORS (see above)"
