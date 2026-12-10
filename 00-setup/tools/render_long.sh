#!/usr/bin/env bash
# usage: render_long.sh <CompId> <out.mp4> <mix.wav> [chunk_seconds=30] [scale=1] [--keep-chunks|--clean-chunks]
# Video is rendered muted in resumable chunks inside <out_dir>/.chunks, then muxed once with mix.wav.
# By default .chunks is KEPT (--keep-chunks) until QA passes and the user gives the final green flag,
# making partial re-renders and shot fixes fast; pass --clean-chunks once approved (or remove .chunks manually).
set -e; C="$1"; OUT="$2"; MIX="$3"; CH="${4:-30}"; SC="${5:-1}"; KEEP="${6:---keep-chunks}"
CONC="${REMOTION_CONC:-$(nproc)}"
FPS=30; TOTAL=$(npx remotion compositions 2>/dev/null | awk -v c="$C" '$1==c{print $4}')
[ -z "$TOTAL" ] && { echo "composition $C not found"; exit 1; }
OUT_DIR="$(dirname "$OUT")"; mkdir -p "$OUT_DIR"
D="$OUT_DIR/.chunks"; mkdir -p "$D"; : > "$D/list.txt"; n=$((CH*FPS)); i=0; s=0
while [ $s -lt $TOTAL ]; do e=$((s+n-1)); [ $e -ge $TOTAL ] && e=$((TOTAL-1)); f="$D/part_$(printf %03d $i).mp4"
  if [ ! -s "$f" ]; then echo "chunk $i: frames $s-$e"; npx remotion render "$C" "$f" --frames=$s-$e --scale=$SC --concurrency=$CONC --timeout=300000 --crf=23 --muted --log=error; fi
  echo "file '$(basename "$f")'" >> "$D/list.txt"; s=$((e+1)); i=$((i+1)); done
ffmpeg -y -v error -f concat -safe 0 -i "$D/list.txt" -i "$MIX" -map 0:v -map 1:a -c:v copy -c:a aac -b:a 256k -shortest "$OUT"
if [ "$KEEP" = "--clean-chunks" ]; then rm -rf "$D"; fi
echo "DONE -> $OUT ($(ffprobe -v error -show_entries format=duration -of csv=p=0 "$OUT") s)"
