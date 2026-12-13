# Dossier Build Pipeline & Voice Sync (Stage 7)

## Voice Sync Rules
- Voice is the clock. Every element starts at the frame of its word: `frame = round(word.start * 30)`.
- Trim: `python3 00-setup/tools/voice/trim.py <in_vo> <outdir>` keeps pauses `< 0.2 s`, shortens longer ones naturally. Always align the TRIMMED file.
- Align: `python3 00-setup/tools/voice/align.py audio.wav script.txt words.json` (`script.txt` = `script_spoken.txt`). Output `[{word,start,end}]`.
  Unknown words -> `spoken.json` beside `script.txt`: `{"Daladier":"dah lah dee ay","WWII":"world war two"}`.
- Verify: `words.json` word count == `script.txt` words; silences (`silencedetect`) sit between sentences; last word end ~= duration - 1.0 s tail.
- For **9:16 Shorts / Reels**: import or copy `words.json` into `00-setup/engine/src/videos/<slug>/words.json` (or `public/<slug>/words.json`) with `"breakAfter": true` phrase breaks from `align.py`, and pass it to `<DossierShortCaptions words={WORDS as WordTiming[]} bottom={360} />`.
- Typewriter labels start ON the word (or `0.1 s` after); `cps` chosen so the label finishes before the next beat.
- Glides start `0.3-0.5 s` before the target word and land on the word. Nothing new appears in the last `0.9 s` before the camera leaves a spot.
- Without pocketsphinx: fall back to proportional timing across speech segments between silences and notify the user sync is approximate.

---

## Documentary Build Pipeline (Run steps in order; paths relative to workspace root)
Let `V=02-videos/dossier/<slug>`, `EXP=99-exports/dossier/<slug>`, `E=00-setup/engine`, `PUB=$E/public/<slug>`, `SRC=$E/src/videos/<slug>`, `TD=00-setup/tools/dossier`.

### 1 Voice prep
- Multiple VO files -> join in order into `$V/in/vo.wav` via ffmpeg concat demuxer.
- `python3 00-setup/tools/voice/trim.py $V/in/vo.* $V/vo` -> `voiceover-trimmed.wav/.mp3`.
- Silence map: `ffmpeg -i $V/vo/voiceover-trimmed.wav -af silencedetect=noise=-38dB:d=0.12 -f null - 2> $V/vo/silence.txt`.

### 2 Alignment (word timestamps)
- `$V/vo/script.txt` = contents of `script_spoken.txt`. Optional `spoken.json` overrides beside it.
- `python3 00-setup/tools/voice/align.py $V/vo/voiceover-trimmed.wav $V/vo/script.txt $V/vo/words.json`
- For **9:16 Shorts / Reels**: also copy `words.json` to `$SRC/words.json` for `DossierShortCaptions`.
- Sanity: long silences in `silence.txt` fall between sentences in `words.json`; last word end ~= audio length.

### 3 Plan (write `$V/plan.md` before coding; keep it short)
1. Format from `STATUS.md`: `16:9` (`1920x1080`) or `9:16` (`1080x1920`).
2. Chapters: `30-120 s` each for 16:9; tight `3` zones for 9:16 (`~2400x4200` world, visuals centered slightly high so `bottom: 360` & `right: 130` stay clear for phrase-grouped `DossierShortCaptions`).
3. Per beat: `word -> visual -> grammar# -> camera move -> SFX`. Check `02-videos/_ledger-dossier.md` to avoid repeats.
   - **Pacing Rule:** Aim for a visual beat every **1.5–2.5 s**; NO dead/static window **> 2.5 s** where only subtitles move. Every newspaper/letter/telegram/logbook mention must drop or focus a matching paper artifact (`NewspaperClip` / `WPrint` / dossier sheet).
4. Camera keys `{t,x,y,z,r}`: hold = repeated values; slow `3-7 %` push per beat; maps use `(leave, z~=1) -> (midpoint, z 0.55, roll +-2deg) -> (target, z 1.4-1.7)`.

### 4 Assets
- Prints: `python3 $TD/prep_prints.py $V/in/<file> $PUB/<file> [--color]`.
- Maps: `bash $TD/fetch_basemap.sh <year> 01-assets/maps` -> `python3 $TD/make_map.py 01-assets/maps/world_<Y>.geojson $PUB/map_<name>.json --lon0 .. --lon1 .. --lat-top ..`.
- Textures: `python3 $TD/make_textures.py $E/public/dossier --seed <new number>` (record seed in `_ledger-dossier.md`).
- SFX library is in `$E/public/dossier/sfx` (`key0-3`, `carriage`, `paper`, `whip`, `boom`, `burst`, `stamp`, `pen`, `string`, `pin`, `tick`, `beep`, `projector`, `flash`, `plane`, `tank`).

### 5 Build
- Reference `02-videos/_example-ww2/World.tsx` (do NOT copy its layout). Create `$SRC/timeline.json`, `$SRC/Chapter01.tsx`..., `$SRC/Video.tsx` playing `staticFile("<slug>/mix.wav")` once at top level.
- For **9:16 Shorts / Reels**, render `<DossierShortCaptions words={WORDS as WordTiming[]} bottom={360} />` above `<FilmLayer />` (or right under vignette).
- Register in `$E/src/Root.tsx`:
  - `16:9`: `<Composition id="<PascalSlug>" component={Video} width={1920} height={1080} fps={30} durationInFrames={Math.ceil(duration*30)} />`
  - `9:16`: `<Composition id="<PascalSlug>" component={Video} width={1080} height={1920} fps={30} durationInFrames={Math.ceil(duration*30)} />`
- `cd $E && npx tsc -p .` must pass.

#### timeline.json schema (seconds; `tools/dossier/mix.py` reads it)
```json
{ "fps": 30, "duration": 62.5,
  "ev": { "<id>": {"kind":"type","t":3.47,"text":"04:45 HRS","cps":18,"ding":true},
          "<id>": {"kind":"roll","t":1.23,"t2":2.03,"from":1931,"to":1939},
          "<id>": {"kind":"draw|hit|drop|icon|focus","t":5.75,"dur":0.5} },
  "sfx": [ {"t":0,"name":"projector","gain":-27,"loop":true}, {"t":6.13,"name":"boom","gain":-8} ] }
```

### 6 Mix
`python3 $TD/mix.py $SRC/timeline.json $V/vo/voiceover-trimmed.wav $E/public/dossier/sfx $PUB/mix.wav`
Check loudness (`-16..-18 LUFS`): `ffmpeg -i $PUB/mix.wav -af loudnorm=print_format=summary -f null -`.

### 7 QA (before final render)
- **Timeline Pacing Audit:** Check `timeline.json` event timestamps — verify max gap between consecutive visual/camera beats is `<= 2.5 s` (no 4–8 s dead holds where only captions move).
- Stills at 8-15 key frames (`node 00-setup/tools/render_stills.mjs <Comp> $V/qa <f1,f2,...>`) — inspect them! Verify no overlaps, no clipped labels, and in 9:16 verify `bottom: 360` & `right: 130` safe zones.

### 8 Final Render, QA Gate, Credits & YouTube/Reel Publishing Kit
1. Render: `cd $E && bash ../tools/render_long.sh <Comp> ../../$EXP/<slug>.mp4 public/<slug>/mix.wav 30` (chunks live in `$EXP/.chunks` and stay until final green flag so `patch_video.sh` can fix individual shots quickly).
2. Inspect contact sheets (`contact_sheets.py` at `--fps 0.5`), verify `ffprobe` duration, **list any visual/QA flaws in chat, and ask the user** if they want to patch or re-render before cleaning `.chunks/`.
3. Copy `$V/vo/voiceover-trimmed.mp3` -> `$EXP/<slug>-voiceover-trimmed.mp3`.
4. Render **style-engine thumbnail** (`<PascalSlug>Thumb` in `$E/src/Root.tsx` -> `$EXP/<slug>-thumbnail.jpg`: `1920x1080` or `1280x720` for 16:9, `1080x1920` center `1:1`/`4:5` grid-safe for 9:16) using Dossier's archival desk/prints/labels with eye-catchy cover typography (zero `DossierShortCaptions`), and inspect it visually.
5. Write `$EXP/<slug>-credits.txt` including:
   - `Style & visual system: Dossier`
   - `Historical borders: historical-basemaps by Andre Ourednik (github.com/aourednik/historical-basemaps)` (if maps used)
   - Photo/image sources list.
6. **Write `$EXP/<slug>-publish.md`** (and display it in the final reply) with dedicated **YouTube** (3 Titles < 65 chars, Description, Chapters/Beats, Hashtags, SEO Tags) and **Instagram Reels** (hook-first Caption + save/share CTA, 5–8 Hashtags, Cover crop note for `<slug>-thumbnail.jpg`) sections plus Pinned Comment & Cover Concept.
7. Update `$V/STATUS.md`, `02-videos/STATUS.md`, and `02-videos/_ledger-dossier.md`.
