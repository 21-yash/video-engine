---
name: stickman3d-voice-sync
description: Voiceover trimming, pocketsphinx forced alignment, instant face/pose word sync, 9:16 Stickman3DCaptions timing, and timeline.json SFX events for stickman-3d-studio.
---
# Stickman 3D Voice Sync Rules
- Voice is the single clock. Cuts, pose snaps, expression swaps, and SFX start on exact spoken word frames (`round(word.start * 30)`).
- Trim: `python3 00-setup/tools/voice/trim.py <in_vo> <outdir>` -> `voiceover-trimmed.wav/.mp3`.
- Align: `python3 00-setup/tools/voice/align.py audio.wav script.txt words.json` (`script.txt` = `script_spoken.txt`). Use `spoken.json` next to `script.txt` for any tricky acronyms/slang/names.
- Copy `words.json` to `00-setup/engine/src/videos/<slug>/words.json`.
- **Shot cuts**: Start each shot `t0` on the `start` timestamp of the first word of its clause (`1.2–3.0 s` rhythm).
- **Expression swaps**: Update `faces` on almost every key noun/verb/reaction word (`<= 1.5 s` between swaps).
- **Lip-flap (`talkRanges`)**: For quoted character lines, pass `[localStart, localEnd]` matching the exact quoted words in `words.json`.
- **Captions (9:16)**: Pass `words` + up to 3 `emphasisWords` (hook payoff / punchline words) to `<Stickman3DCaptions words={WORDS} bottom={520} emphasisWords={[...]} />`.
- **End Iris (`endIrisAt`)**: Set to the `end` timestamp of the very last spoken word (6-frame hold + ink-circle iris closes into the `1.0 s` tail).
