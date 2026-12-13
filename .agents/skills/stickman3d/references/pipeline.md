# Stickman 3D Build Pipeline & Voice Sync (Stage 7)

## Voice Sync Rules
- Voice is the single clock. Cuts, pose snaps, expression swaps, and SFX start on exact spoken word frames (`round(word.start * 30)`).
- Trim: `python3 00-setup/tools/voice/trim.py <in_vo> <outdir>` -> `voiceover-trimmed.wav/.mp3`.
- Align: `python3 00-setup/tools/voice/align.py audio.wav script.txt words.json` (`script.txt` = `script_spoken.txt`). Use `spoken.json` next to `script.txt` for any tricky acronyms/slang/names.
- Copy `words.json` to `00-setup/engine/src/videos/<slug>/words.json`.
- **Shot cuts**: Start each shot `t0` on the `start` timestamp of the first word of its clause (`1.2–3.0 s` rhythm).
- **Expression swaps**: Update `faces` on almost every key noun/verb/reaction word (`<= 1.5 s` between swaps).
- **Lip-flap (`talkRanges`)**: For quoted character lines, pass `[localStart, localEnd]` matching the exact quoted words in `words.json`.
- **Captions (9:16)**: Pass `words` + up to 3 `emphasisWords` (hook payoff / punchline words) to `<Stickman3DCaptions words={WORDS} bottom={520} emphasisWords={[...]} />`.
- **End Iris (`endIrisAt`)**: Set to the `end` timestamp of the very last spoken word (6-frame hold + ink-circle iris closes into the `1.0 s` tail).

---

## Stickman 3D Build Pipeline (Run steps in order; paths relative to workspace root)
Let `V=02-videos/stickman3d/<slug>`, `EXP=99-exports/stickman3d/<slug>`, `E=00-setup/engine`, `PUB=$E/public/<slug>`, `SRC=$E/src/videos/<slug>`, `T3=00-setup/tools/stickman3d`.

### 1 Voice prep
- Multiple VO files -> concat into `$V/in/vo.wav` via ffmpeg concat demuxer.
- `python3 00-setup/tools/voice/trim.py $V/in/vo.* $V/vo` -> `voiceover-trimmed.wav/.mp3`.
- Silence map: `ffmpeg -i $V/vo/voiceover-trimmed.wav -af silencedetect=noise=-38dB:d=0.12 -f null - 2> $V/vo/silence.txt`.

### 2 Alignment (word timestamps)
- `$V/vo/script.txt` = contents of `script_spoken.txt` (optional `spoken.json` overrides beside it).
- `python3 00-setup/tools/voice/align.py $V/vo/voiceover-trimmed.wav $V/vo/script.txt $V/vo/words.json`
- Copy `words.json` to `$SRC/words.json`.

### 3 Plan (write `$V/plan.md` before coding)
1. Format from `STATUS.md`: `16:9` (`1920x1080`) or `9:16` (`1080x1920`).
2. Design **original cast** (`FilmSpec.cast`) with distinct outfit colours, body silhouettes, hair/hats, and props (never duplicate outfits in the same shot).
3. Break narration into **1.2–3.0 s clause shots** (`<= 3.5 s`), alternating shot sizes (35% medium/reactions, 20% wides/cross-sections, 20% insert/macro/screens, 10% POV, 15% reveal moves). Check `02-videos/_ledger-stickman3d.md`.
4. Ensure every shot camera keeps moving (`pushIn`, `arcLeft/Right`, `revealPullback`, `snapZoom`, etc.), faces change on key words, and 9:16 hero faces stay in `y ≈ 35–45%` clear of captions at `bottom={520}`.

### 4 Assets
- 100% procedural Canvas2D painted textures + Three.js geometry (zero external downloads).
- Ensure SFX library exists: `python3 $T3/make_sfx_stickman3d.py $E/public/stickman3d/sfx`.

### 5 Build
- Create `$SRC/film.ts` (`FilmSpec`), `$SRC/timeline.json` (SFX + event timestamps), and `$SRC/Video.tsx` rendering `<Stickman3DGate>` + `<Stickman3DStage film={FILM} />` + (for `9:16` only) `<Stickman3DCaptions words={WORDS} bottom={520} />` + `<Audio src={staticFile("<slug>/mix.wav")} />`.
- Register in `$E/src/Root.tsx` (`1920x1080` for 16:9 or `1080x1920` for 9:16, 30 fps, `durationInFrames={Math.ceil((lastWordEnd + 1.0) * 30)}`).
- `cd $E && npx tsc -p .` must pass.

#### timeline.json schema (`tools/stickman3d/mix.py` reads it)
```json
{
  "fps": 30,
  "duration": 58.4,
  "ev": {
    "s01_pop": {"kind": "pop", "t": 0.1},
    "s02_move": {"kind": "move", "t": 1.85},
    "s03_land": {"kind": "land", "t": 4.2},
    "s04_dig": {"kind": "dig", "t": 6.5, "gain": -14}
  },
  "sfx": [
    {"t": 0, "name": "hum", "gain": -32, "loop": true},
    {"t": 12.4, "name": "flush", "gain": -13}
  ]
}
```

### 6 Mix
`python3 $T3/mix.py $SRC/timeline.json $V/vo/voiceover-trimmed.wav $E/public/stickman3d/sfx $PUB/mix.wav`
Check loudness (`-16..-18 LUFS`): `ffmpeg -i $PUB/mix.wav -af loudnorm=print_format=summary -f null -`.

### 7 Pre-Render Validation & Stills QA (prevent render-fail-render loops)
1. **Instant static check (<0.5 s, zero rendering):**
   `node 00-setup/tools/stickman3d/validate_film.mjs <slug> --aspect <9:16|16:9>`
   Fix any shot >3.5s, detached `briefcase`/`gavel`/`boarding-pass`, windowless `godRays`, or indoor `sunglasses-sunset` BEFORE rendering a single frame.
2. **Targeted still inspection (before full render):**
   Render 8–12 hero/transition stills (`node 00-setup/tools/render_stills.mjs <Comp> $V/qa <f1,f2,...>`) covering opening hook, desk/handheld props, close-up screens, and climax slam, and inspect them visually. Confirm: hands sit in front of faces (`facepalm`), props are held in hands (`heldProp`), desk plaques don't block props, screens/signs aren't edge-cropped in 9:16, and faces stay clear of captions.
3. **Only after validation + stills pass**, run the single full render. Do NOT run full-video render-fail-render loops.

### 8 Final Render, QA Gate, Credits & Publishing Kit
1. Render: `cd $E && bash ../tools/render_long.sh <Comp> ../../$EXP/<slug>.mp4 public/<slug>/mix.wav 30` (keeps `.chunks/` by default for fast partial fixes).
2. Inspect contact sheets (`contact_sheets.py` at `--fps 0.5`), verify `ffprobe` duration.
3. Run `qa.py` (`python3 00-setup/tools/qa.py $EXP/<slug>.mp4 ...`); list all QA and visual flaws in chat and **ask the user** if they want to patch/re-render before final sign-off (never silently re-render the full video). When fixing specific shots, use `bash ../tools/patch_video.sh <Comp> ../../$EXP/<slug>.mp4 public/<slug>/mix.wav <t0> <t1>` instead of re-rendering the entire film. Clean `.chunks/` only after user gives the green flag.
4. Copy `$V/vo/voiceover-trimmed.mp3` -> `$EXP/<slug>-voiceover-trimmed.mp3`.
5. Render **style-engine thumbnail** (`<PascalSlug>Thumb` in `$E/src/Root.tsx` -> `$EXP/<slug>-thumbnail.jpg`: `1920x1080`/`1280x720` for 16:9, `1080x1920` center `1:1`/`4:5` grid-safe for 9:16) using the Three.js stickman3d world with eye-catchy cover typography (zero `Stickman3DCaptions`), and inspect it visually.
6. Write `$EXP/<slug>-credits.txt` (factual/story sources).
7. Write `$EXP/<slug>-publish.md` with dedicated **YouTube** (3 Titles, Description, Chapters, Hashtags, Tags) and **Instagram Reels** (hook-first Caption, 5–8 Hashtags, Cover crop note for `<slug>-thumbnail.jpg`) sections plus Pinned Comment & Cover Concept, and display it in the final reply.
8. Update `$V/STATUS.md`, `02-videos/STATUS.md`, and `02-videos/_ledger-stickman3d.md`.
