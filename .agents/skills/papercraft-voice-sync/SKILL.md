---
name: papercraft-voice-sync
description: Voiceover trimming, pocketsphinx forced alignment, hinge-rise beat mapping, 9:16 PapercraftCaptions timing, and timeline.json warm paper foley events for papercraft-studio.
---
# Papercraft Voice Sync & Audio Foley

1. **Trim & Align**:
   - `python 00-setup/tools/voice/trim.py <in_vo> <V/vo>` -> `voiceover-trimmed.wav/.mp3`.
   - `python 00-setup/tools/voice/align.py <V/vo/voiceover-trimmed.wav> <V/vo/script.txt> <V/vo/words.json>`.
2. **Visual Sync**:
   - Every shot transition (`t0`), hero pop-up `hingeDelay`, actor walk onset (`moveT0`), and `PapercraftCardOverlay` lands on the exact spoken clause timestamp (`words.json`).
   - Stagger `hingeDelay` across foreground/midground/background pieces (`0.05 s`, `0.22 s`, `0.40 s`) so the diorama unfolds like a real pop-up book opening rather than popping all at once.
3. **Warm Paper Foley (`timeline.json` -> `00-setup/tools/papercraft/mix.py`)**:
   - Allowed event `kind`s: `flap_up`, `flap_down`, `pop_rise`, `fold_shut`, `page_turn`, `thump`, `step_grass0`, `step_grass1`, `step_wood0`, `step_wood1`.
   - **Rule**: Keep consecutive flap events `>= 0.55 s` apart (`mix.py` enforces this automatically), keep foley subtle (`gain: -16` to `-19 dB`), and never add a music bed (`-17 LUFS / -1.5 dBTP` final mix).
4. **9:16 Captions**:
   - `<PapercraftCaptions words={WORDS} film={FILM} bottom={470} />` groups 1–3 words cleanly above the `360px` bottom and `130px` right safe zones. Auto-hidden in `16:9`.
