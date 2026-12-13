# Blocky Story Build Pipeline & Voice Sync (Stage 7)

## Voice Sync Rules
- Voice drives everything: cuts, face decal swaps, pose shifts, overlays, and SFX start on exact spoken word timestamps (`round(word.start * 30)`).
- **Trim**: `python3 00-setup/tools/voice/trim.py <in_vo> <outdir>` -> `voiceover-trimmed.wav/.mp3`.
- **Align**: `python3 00-setup/tools/voice/align.py <trimmed.wav> <script.txt> <words.json>` (`script.txt` = `script_spoken.txt`, optional `spoken.json` beside it). Copy `words.json` to `00-setup/engine/src/videos/<slug>/words.json`.
- **Cut alignment**: Every shot `t0` MUST land on the `start` of a sentence's first word or a chant onset — never mid-word. Hook shot `t1 <= 2.2 s`. Average shot `2.0–2.5 s`.
- **Face decal snaps**: Trigger `faces: [{ at, face }]` on the exact local offset of the motivating word (e.g., `neutral -> o_mouth -> smile` or `shocked -> sweat_shock`).
- **Captions (9:16)**: Pass `words` and `film` to `<BlockyCaptions words={WORDS} film={FILM} />`. Use `film.emphasisWords` (`danger`, `success`, `teamA`, `teamB`) for `#E1335D` / `#4CD964` / team colour highlights, and `shot.chantCaption` for ALL-CAPS shouted chants.
- **Silence beat**: Mark `[SILENCE]` gaps in `film.silenceBeats` and `timeline.json` (and cut any external music bed during that window).

---

## Blocky Story Build Pipeline (Run steps in order; paths relative to workspace root)
Let `V=02-videos/blocky/<slug>`, `EXP=99-exports/blocky/<slug>`, `E=00-setup/engine`, `PUB=$E/public/<slug>`, `SRC=$E/src/videos/<slug>`, `TB=00-setup/tools/blocky`.

### 1 Voice prep
- Concat multiple VO files if needed -> `$V/in/vo.wav`.
- `python3 00-setup/tools/voice/trim.py $V/in/vo.* $V/vo` -> `voiceover-trimmed.wav/.mp3`.

### 2 Alignment (word timestamps)
- `$V/vo/script.txt` = contents of `script_spoken.txt` (optional `spoken.json` overrides beside it).
- `python3 00-setup/tools/voice/align.py $V/vo/voiceover-trimmed.wav $V/vo/script.txt $V/vo/words.json`
- Copy `words.json` to `$SRC/words.json`.

### 3 Plan (write `$V/plan.md` before coding)
1. Confirm format (`9:16` `1080x1920` or `16:9` `1920x1080`) from `STATUS.md`.
2. Define original `teams` (names, saturated colours, chant text) and `cast` (never reuse reference names/chants).
3. Map every clause & chant to a shot (`hook <= 2.2 s`, average `2.0–2.5 s`, twist by `<= 82%` runtime) using the 15 `BlockyShotCode`s. Check `02-videos/_ledger-blocky.md`.

### 4 Assets
- 100% procedural Canvas2D + Three.js `RoundedBoxGeometry`.
- Ensure SFX library exists: `python3 $TB/make_sfx_blocky.py $E/public/blocky/sfx`.

### 5 Build
- Create `$SRC/film.ts` (`BlockyFilmSpec`), `$SRC/timeline.json`, and `$SRC/Video.tsx` rendering `<BlockyGate>` + `<BlockyStage film={FILM} />` + (for `9:16`) `<BlockyCaptions words={WORDS} film={FILM} />` + `<Audio src={staticFile("<slug>/mix.wav")} />`.
- Register in `$E/src/Root.tsx` (`fps=30`, `durationInFrames={Math.ceil((lastWordEnd + 1.0) * 30)}`).
- `cd $E && npx tsc -p .` must pass.

#### timeline.json schema (`tools/blocky/mix.py` reads it)
```json
{
  "fps": 30,
  "duration": 38.5,
  "ev": {
    "s02_glitch": {"kind": "glitch", "t": 5.0},
    "s06_impact": {"kind": "impact", "t": 18.2},
    "s07_pop": {"kind": "bubble_pop", "t": 21.4},
    "s09_win": {"kind": "ding", "t": 27.5},
    "s10_twist": {"kind": "sting", "t": 34.8}
  },
  "sfx": [
    {"t": 21.0, "name": "crowd_roar", "gain": -16}
  ]
}
```

### 6 Mix
`python3 $TB/mix.py $SRC/timeline.json $V/vo/voiceover-trimmed.wav $E/public/blocky/sfx $PUB/mix.wav`
Verify `-16..-18 LUFS`: `ffmpeg -i $PUB/mix.wav -af loudnorm=print_format=summary -f null -`.

### 7 Static Validation & Stills QA
1. `node 00-setup/tools/blocky/validate_film.mjs <slug> --aspect <9:16|16:9>`
2. Render 6–10 targeted stills (`node 00-setup/tools/render_stills.mjs <Comp> $V/qa <f1,f2,...>`) covering frame 0 (`HOME_WIDE`), chant MCU, mid-story special shot, climax/impact, and twist reveal ECU; inspect visually before full render.

### 8 Final Render, QA Gate, Credits & Publishing Kit
1. Render: `cd $E && bash ../tools/render_long.sh <Comp> ../../$EXP/<slug>.mp4 public/<slug>/mix.wav 30` (keep `.chunks/` until final user green flag).
2. Inspect contact sheets (`contact_sheets.py --fps 0.5`) and `qa.py`; list any flaws in chat and ask user before cleaning `.chunks/`.
3. Copy `$V/vo/voiceover-trimmed.mp3` -> `$EXP/<slug>-voiceover-trimmed.mp3`.
4. Render **style-engine thumbnail** (`<PascalSlug>Thumb` in `$E/src/Root.tsx` -> `$EXP/<slug>-thumbnail.jpg`: `1920x1080`/`1280x720` for 16:9, `1080x1920` center `1:1`/`4:5` grid-safe for 9:16) from the Three.js blocky engine with eye-catchy cover typography (zero `BlockyCaptions`), and inspect it visually.
5. Write `$EXP/<slug>-credits.txt` and `$EXP/<slug>-publish.md` with dedicated **YouTube** and **Instagram Reels** sections (and display publishing kit in final reply).
6. Update `$V/STATUS.md`, `02-videos/STATUS.md`, and `02-videos/_ledger-blocky.md`.
