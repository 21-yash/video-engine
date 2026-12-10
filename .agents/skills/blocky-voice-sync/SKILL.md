---
name: blocky-voice-sync
description: Voiceover trimming, pocketsphinx forced alignment, word-synced face decal snaps, BlockyCaptions karaoke/chant timing, and timeline.json SFX events for blocky-story-studio.
---
# Blocky Story Voice Sync Rules
- Voice drives everything: cuts, face decal swaps, pose shifts, overlays, and SFX start on exact spoken word timestamps (`round(word.start * 30)`).
- **Trim**: `python3 00-setup/tools/voice/trim.py <in_vo> <outdir>` -> `voiceover-trimmed.wav/.mp3`.
- **Align**: `python3 00-setup/tools/voice/align.py <trimmed.wav> <script.txt> <words.json>` (`script.txt` = `script_spoken.txt`, optional `spoken.json` beside it). Copy `words.json` to `00-setup/engine/src/videos/<slug>/words.json`.
- **Cut alignment**: Every shot `t0` MUST land on the `start` of a sentence's first word or a chant onset — never mid-word. Hook shot `t1 <= 2.2 s`. Average shot `2.0–2.5 s`.
- **Face decal snaps**: Trigger `faces: [{ at, face }]` on the exact local offset of the motivating word (e.g., `neutral -> o_mouth -> smile` or `shocked -> sweat_shock`).
- **Captions (9:16)**: Pass `words` and `film` to `<BlockyCaptions words={WORDS} film={FILM} />`. Use `film.emphasisWords` (`danger`, `success`, `teamA`, `teamB`) for `#E1335D` / `#4CD964` / team colour highlights, and `shot.chantCaption` for ALL-CAPS shouted chants.
- **Silence beat**: Mark `[SILENCE]` gaps in `film.silenceBeats` and `timeline.json` (and cut any external music bed during that window).
