---
name: toonworld-voice-sync
description: Voiceover trimming, pocketsphinx alignment, timeline.py identity timeline generation (WORDS, CAPS, SHOT_REAL, T(tl, shot, word)), lip-sync rules, and stereo SFX mix for toon-world-studio.
---
# ToonWorld Voice Sync & Timeline Rules

- **Voice drives everything** (identity timeline: `warp(t) = t`, `SHOT_REAL` = exact word start seconds).
- **Only quoted character lines lip-sync (`talk: true`)**: narrator beats use silent acting poses and listening moods (`neutral`, `worried`, `think`, `shock`, `smug`).
- **Pipeline**:
  1. Trim raw VO pauses (`<= 0.4 s`): `python 00-setup/tools/voice/trim.py <in_vo> <outdir>` -> `voiceover-trimmed.wav/.mp3`.
  2. Align words: `python 00-setup/tools/voice/align.py voiceover-trimmed.wav script_spoken.txt words.json` (put tricky spellings in `spoken.json`).
  3. Generate `timeline.ts` from `script_marked.txt` (with `[shotname]` tags):
     `python 00-setup/tools/toonworld/timeline.py script_marked.txt words.json voiceover-trimmed.wav 00-setup/engine/src/videos/<slug>/timeline.ts`
  4. Reference exact word times in `takes.ts` via `T(TIMELINE, '<shot>', '<word>')` and trigger `KICKS` / `FLASHES` / prop pops on exact word timestamps.
  5. Master stereo mix (`-14 LUFS`, `<= -1.0 dBTP` via `00-setup/tools/toonworld/mix.py`):
     `python 00-setup/tools/toonworld/mix.py timeline.json voiceover-trimmed.wav 00-setup/engine/public/toonworld/sfx 00-setup/engine/public/<slug>/mix.wav`
- **Captions (`9:16`)**: `timeline.py` builds `CAPS` (1–3 words, breaks on punctuation or `> 0.25 s` pause) rendered automatically by `ToonWorldCaptions` in `Video.tsx` (disabled in `16:9`).
