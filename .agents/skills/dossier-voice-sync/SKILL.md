---
name: dossier-voice-sync
description: Voiceover handling for documentary-videos-studio - trimming pauses, pocketsphinx forced alignment, 9:16 DossierShortCaptions sync, and timeline.json events.
---
# Voice Sync Rules
- Voice is the clock. Every element starts at the frame of its word: `frame = round(word.start * 30)`.
- Trim: `python3 00-setup/tools/voice/trim.py <in_vo> <outdir>` keeps pauses `< 0.2 s`, shortens longer ones naturally. Always align the TRIMMED file.
- Align: `python3 00-setup/tools/voice/align.py audio.wav script.txt words.json` (`script.txt` = `script_spoken.txt`). Output `[{word,start,end}]`.
  Unknown words -> `spoken.json` beside `script.txt`: `{"Daladier":"dah lah dee ay","WWII":"world war two"}`.
- Verify: `words.json` word count == `script.txt` words; silences (`silencedetect`) sit between sentences; last word end ~= duration - 1.0 s tail.
- For **9:16 Shorts / Reels**: import or copy `words.json` into `00-setup/engine/src/videos/<slug>/words.json` (or `public/<slug>/words.json`) with `"breakAfter": true` phrase breaks from `align.py`, and pass it to `<DossierShortCaptions words={WORDS as WordTiming[]} bottom={360} />`.
- Typewriter labels start ON the word (or `0.1 s` after); `cps` chosen so the label finishes before the next beat.
- Glides start `0.3-0.5 s` before the target word and land on the word. Nothing new appears in the last `0.9 s` before the camera leaves a spot.
- Without pocketsphinx: fall back to proportional timing across speech segments between silences and notify the user sync is approximate.
