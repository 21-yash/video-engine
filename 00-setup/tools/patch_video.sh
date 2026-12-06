#!/usr/bin/env bash
# usage: patch_video.sh <CompId> <out.mp4> <mix.wav> <start_sec> <end_sec> [scale=1]
# Renders ONLY the specified [start_sec, end_sec] time range (30 fps) and splices it seamlessly
# into an existing <out.mp4>, avoiding full multi-minute re-renders when fixing specific shots.
# Run from 00-setup/engine:  bash ../tools/patch_video.sh MyComp ../../99-exports/slug/slug.mp4 public/slug/mix.wav 12.3 14.5
set -euo pipefail
C="$1"; OUT="$2"; MIX="$3"; T0="$4"; T1="$5"; SC="${6:-1}"
FPS=30
if [ ! -s "$OUT" ]; then echo "Existing MP4 not found: $OUT"; exit 1; fi
TOTAL=$(npx remotion compositions 2>/dev/null | awk -v c="$C" '$1==c{print $4}')
[ -z "$TOTAL" ] && { echo "composition $C not found"; exit 1; }

F0=$(awk -v t="$T0" -v f="$FPS" 'BEGIN{v=int(t*f); if(v<0)v=0; print v}')
F1=$(awk -v t="$T1" -v f="$FPS" -v tot="$TOTAL" 'BEGIN{v=int(t*f+0.999); if(v>=tot)v=tot-1; print v}')
echo "Patching $C frames $F0..$F1 (${T0}s..${T1}s of $TOTAL total frames)"

OUT_DIR="$(dirname "$OUT")"
D="$OUT_DIR/.chunks/patch_${F0}_${F1}"
mkdir -p "$D"
PATCH_VID="$D/patch.mp4"
npx remotion render "$C" "$PATCH_VID" --frames="${F0}-${F1}" --scale="$SC" --concurrency=$(nproc) --crf=23 --muted --log=error

LIST="$D/concat.txt"
: > "$LIST"
if [ "$F0" -gt 0 ]; then
  PRE="$D/pre.mp4"
  ffmpeg -y -v error -i "$OUT" -vf "trim=start_frame=0:end_frame=$F0,setpts=PTS-STARTPTS" -c:v libx264 -crf 18 -preset fast -pix_fmt yuv420p -an "$PRE"
  echo "file 'pre.mp4'" >> "$LIST"
fi
echo "file 'patch.mp4'" >> "$LIST"
if [ "$F1" -lt $((TOTAL - 1)) ]; then
  POST="$D/post.mp4"
  NEXT=$((F1 + 1))
  ffmpeg -y -v error -i "$OUT" -vf "trim=start_frame=$NEXT,setpts=PTS-STARTPTS" -c:v libx264 -crf 18 -preset fast -pix_fmt yuv420p -an "$POST"
  echo "file 'post.mp4'" >> "$LIST"
fi

TMP_OUT="$D/patched_out.mp4"
ffmpeg -y -v error -f concat -safe 0 -i "$LIST" -i "$MIX" -map 0:v -map 1:a -c:v copy -c:a aac -b:a 256k -shortest "$TMP_OUT"
mv "$TMP_OUT" "$OUT"
echo "PATCHED -> $OUT ($(ffprobe -v error -show_entries format=duration -of csv=p=0 "$OUT") s)"
