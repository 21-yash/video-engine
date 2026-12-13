# Science Voice Sync & Stage 7 Build Pipeline

## Voice Sync Rules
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

---

## Stage 7 Build Pipeline (Run steps in order; paths relative to workspace root)
Let `V=02-videos/science/<slug>`, `EXP=99-exports/science/<slug>`, `E=00-setup/engine`, `PUB=$E/public/<slug>`, `SRC=$E/src/videos/<slug>`, `TS=00-setup/tools/science`.

### 1. Voice prep
- Several VO files -> concat into `$V/in/vo.wav` using ffmpeg concat demuxer.
- `python3 00-setup/tools/voice/trim.py $V/in/vo.* $V/vo` -> `voiceover-trimmed.wav/.mp3`.
- Silence map: `ffmpeg -i $V/vo/voiceover-trimmed.wav -af silencedetect=noise=-38dB:d=0.12 -f null - 2> $V/vo/silence.txt`.

### 2. Alignment (word timestamps)
- `$V/vo/script.txt` = contents of `script_spoken.txt`. Optional `spoken.json` overrides beside it (`{"Hz":"hertz","DNA":"D N A","CO2":"C O two"}`).
- `python3 00-setup/tools/voice/align.py $V/vo/voiceover-trimmed.wav $V/vo/script.txt $V/vo/words.json`
- For **9:16 Shorts / Reels**: copy `words.json` to `$SRC/words.json` (and `$PUB/words.json` if needed) for `ShortCaptions`.
- Sanity check: long silences in `silence.txt` fall between sentences; last word end ~= audio length.

### 3. Plan (write `$V/plan.md` before coding)
1. Format & resolution: `16:9` (`1920x1080`) or `9:16` (`1080x1920`) from `STATUS.md`.
2. Theme & Chapters: pick base theme (`cosmos | bio | quantum | earth`) + `ZoneAtmosphere` color shifts per zone. Each chapter = one world zone (`~4000x2500 px` for 16:9, or `~2400x4200 px` for 9:16) with `ParallaxSvg`/`DepthMotes` depth layers.
3. Per beat: `word -> hero entrance (HeroGroup/HeroStage) -> literal visual mechanism -> grammar# -> continuous camera move -> SFX`. Check `02-videos/_ledger-science.md` so adjacent beats never repeat.
4. Scale & layout:
   - In 16:9: clean world coordinates `(x, y)`, >= 40 px margins. No full subtitles; use `BadgeLabel`, `FormulaCard`, `NumberCounter`, `BarCompare`, `MythVsFact`.
   - In 9:16: fill `70%+` of active frame (`900–980 px` wide heroes; vary containers/layouts every beat + include real-world anchors & side-by-side comparisons). Place the single concise callout (`42–56 px` headline, `26+ px` sub-label) in the **TOP safe zone** (`camY - 680`), hero in middle, and `ShortCaptions` at `bottom: 360` (`right: 130` clear) with phrase-boundary `breakAfter` grouping.
5. Camera keys `{t,x,y,z,r}`: keep continuous drift/zoom (`10-18%` push or subtle tilt — avoid 5s+ static holds); glides `0.45-0.85 s`; scale zooms `z: 0.65 -> z: 1.6`. Never leave `> 0.8 s` empty grid waiting for a zone's hero to appear.
6. Chapter change: `WarpFlash` transition (only after previous cards leave frame) + `ZoneAtmosphere` shift + big glide/dive to a fresh world zone.

### 4. Assets
- Optional flat-vector illustrations (only if user supplied custom art): `python3 $TS/prep_illustrations.py $V/in/<file> $PUB/<file>`. Otherwise 100% procedural SVG in Remotion.
- Textures: `python3 $TS/make_textures.py $E/public/science --seed <new number> --theme <cosmos|bio|quantum|earth>` (record seed in `_ledger-science.md`).
- Science SFX library is in `$E/public/science/sfx` (`pop0..2`, `chime`, `bubble0..2`, `whoosh`, `swell`, `tick`, `ping`, `zap`, `hum`, `warp`, `wrong`, `correct`).

### 5. Build
- Reference `02-videos/_example-science-demo/World.tsx` (do NOT copy its layout).
- Create `$SRC/timeline.json` from `words.json`, `$SRC/Video.tsx` (or `Chapter*.tsx`) playing `staticFile("<slug>/mix.wav")` once at top level.
- For 9:16 Shorts / Reels, render `<ShortCaptions words={words} bottom={360} />` as a top-level screen-space overlay.
- Register in `$E/src/Root.tsx`:
  - `16:9`: `<Composition id="<PascalSlug>" component={Video} width={1920} height={1080} fps={30} durationInFrames={Math.ceil(duration*30)} />`
  - `9:16`: `<Composition id="<PascalSlug>" component={Video} width={1080} height={1920} fps={30} durationInFrames={Math.ceil(duration*30)} />`
- `cd $E && npx tsc -p .` must pass.

#### `timeline.json` schema (seconds; `tools/science/mix.py` reads it)
```json
{ "fps": 30, "duration": 62.5,
  "ev": {
    "<id>": {"kind":"badge","t":1.2,"label":"SUPERMASSIVE"},
    "<id>": {"kind":"roll","t":4.1,"t2":5.0,"from":0,"to":400,"ticks":10},
    "<id>": {"kind":"myth","t":8.5},
    "<id>": {"kind":"fact","t":10.2},
    "<id>": {"kind":"pop|chime|bubble|zap|formula","t":12.4}
  },
  "sfx": [ {"t":0,"name":"hum","gain":-31,"loop":true}, {"t":5.8,"name":"whoosh","gain":-14} ] }
```

### 6. Mix
`python3 $TS/mix.py $SRC/timeline.json $V/vo/voiceover-trimmed.wav $E/public/science/sfx $PUB/mix.wav`
Check loudness (`-16..-18 LUFS`): `ffmpeg -i $PUB/mix.wav -af loudnorm=print_format=summary -f null -`.

### 7. QA (before final render)
- Stills at 8-15 key moments (`node 00-setup/tools/render_stills.mjs <Comp> $V/qa <f1,f2,...>` — single bundle & single Chrome instance) — inspect visually! Verify: no blank-canvas starts (`> 0.8 s` empty grid), hero objects fill `65%+` of upper frame, max 1 card per 9:16 beat, every distinct sentence/pivot has its own visual frame, sequential sub-panels use `FocusSpotlight` to pull front-and-center when spoken, real-world surfaces ("ground", "ocean", "sky") are literally grounded (not flat colored slabs), countdowns have continuous multi-tick SFX, no overlapping/clipped labels, `WarpFlash` clears previous cards cleanly, and `9:16` safe zone (`bottom: 360px`, `right: 130px`) is respected.
- **Post-Render Inspection**: After rendering the final MP4, run `contact_sheets.py`, inspect all generated sheets + `ffprobe` streams, and review honestly for any remaining visual, timing, or audio flaws.

### 8. Final Render, QA Gate, Credits & YouTube/Reel Publishing Kit
1. Render: `cd $E && bash ../tools/render_long.sh <Comp> ../../$EXP/<slug>.mp4 public/<slug>/mix.wav 30` (chunks live in `$EXP/.chunks` and stay until final green flag so `patch_video.sh` can re-render single shots cleanly).
2. Run `contact_sheets.py` on final MP4 and inspect, verify `ffprobe` duration, **list any visual/QA flaws in chat, and ask the user** if they want to patch or re-render before cleaning `.chunks/`.
3. Copy `$V/vo/voiceover-trimmed.mp3` -> `$EXP/<slug>-voiceover-trimmed.mp3`.
4. Render **style-engine thumbnail**: register `<PascalSlug>Thumb` in `$E/src/Root.tsx` (`1920x1080` or `1280x720` for 16:9; `1080x1920` center `1:1`/`4:5` grid-safe for 9:16) using `kit.tsx` + style visuals with eye-catchy cover typography (zero `ShortCaptions`), then render `npx remotion still <PascalSlug>Thumb ../../$EXP/<slug>-thumbnail.jpg --frame=0 --image-format=jpeg --jpeg-quality=92 --log=error` and inspect it visually.
5. Write `$EXP/<slug>-credits.txt` (factual/scientific sources; no studio credit required).
6. **Write `$EXP/<slug>-publish.md`** (and display it in the final reply):
   - **YouTube:** 3 high-CTR Title options (< 65 chars), Description (2-line hook, summary, scientific sources, CTA), Chapters/Timestamps, 3–5 Hashtags, and YouTube SEO Tags.
   - **Instagram Reels:** Hook-first Reel Caption + save/share CTA, 5–8 Instagram Hashtags (`#Reels` etc.), and Cover crop note for `<slug>-thumbnail.jpg`.
   - **Shared:** Pinned Comment question + Thumbnail / Cover concept.
7. Update `$V/STATUS.md`, `02-videos/STATUS.md`, and `02-videos/_ledger-science.md`.
