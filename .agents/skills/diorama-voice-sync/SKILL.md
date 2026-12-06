---
name: diorama-voice-sync
description: Voiceover trimming, pocketsphinx forced alignment, 9:16 DioramaShortCaptions grouping, rack-focus beat offsets, and timeline.json SFX event mapping for story-diorama-studio.
---
# Diorama Voice Sync Rules
- Voice is the master clock. Every character reaction, switch flip, door swing, and SFX lands on its spoken word frame: `frame = round(word.start * 30)`.
- **Never lip-sync character mouths to narration**: keep `talkOpen: 0` unless that character is speaking dialogue.
- Trim: `python3 00-setup/tools/voice/trim.py <in_vo> <outdir>` trims long pauses cleanly. Always align the TRIMMED file.
- Align: `python3 00-setup/tools/voice/align.py audio.wav script.txt words.json`.
- Put tricky names/terms in `spoken.json` beside `script.txt` (e.g. `{"oidashibeya":"oh ee dah shee bay ah"}`).
- For **9:16 Shorts / Reels**: copy `words.json` to `00-setup/engine/src/videos/<slug>/words.json` and pass to `<DioramaShortCaptions words={words} containerRef={captionRef} bottom={DIORAMA_ROOM_GRADES[mood].captionDefaultBottom} chunkSize={2} />` (`72px` heavy grotesque, white default, `12px` outline, 3-frame pop, exact next-word cutoff, auto-avoiding faces, signs, and key props via `Diorama3DCanvas` `protectedTargets`).
- Rack-focus shifts (`rackFocusPreset`) and camera glides start `0.20–0.35 s` before the key reveal word and settle right on the word.
- Use hard cuts by default for punchlines; reserve short dissolves (`0.3–0.4 s`) only for time jumps or "imagine" transitions.
- Without pocketsphinx: fall back to silence-segment proportional timing and notify the viewer sync is approximate.
