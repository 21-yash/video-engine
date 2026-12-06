---
name: science-voice-sync
description: Voiceover trimming, pocketsphinx forced alignment for scientific terms, 9:16 ShortCaptions word grouping, and timeline.json SFX event mapping for science-explainer-studio.
---
# Science Voice Sync Rules
- Voice is the single clock. Every animation and SFX starts on its spoken word frame: `frame = round(word.start * 30)`.
- Trim: `python3 00-setup/tools/voice/trim.py <in_vo> <outdir>` keeps pauses `< 0.2 s` and tightens long pauses naturally. Always align the TRIMMED file.
- Align: `python3 00-setup/tools/voice/align.py audio.wav script.txt words.json`.
- Scientific terms / units / formulas: put phonetic overrides in `spoken.json` beside `script.txt`, e.g.:
  `{"exoplanet":"ex oh plan et","photosynthesis":"foe toe sin thuh sis","GHz":"gig ah hertz","DNA":"dee en ay"}`.
- Verify: `words.json` word count matches `script.txt`; silences sit cleanly between sentences; last word end ~= duration - 1.0 s tail.
- For **9:16 Shorts / Reels**: copy `words.json` to `00-setup/engine/src/videos/<slug>/words.json` (or `public/<slug>/words.json`) and tag `"breakAfter": true` at sentence/clause boundaries from `script_spoken.txt` so `ShortCaptions` (`bottom=360`) groups phrases cleanly instead of breaking mid-phrase.
- Glides start `0.25-0.45 s` before the target word and settle on the word.
- Nothing new enters in the final `0.8 s` before the camera glides away.
- Without pocketsphinx: fall back to silence-segment proportional timing and notify the viewer sync is approximate.
