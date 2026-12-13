# Explainer Shorts Stage 7 Build, Gates, QA & Delivery Pipeline

## 1. File Layout (`00-setup/engine/src/videos/<slug>/`)
- `words.json`: forced alignment output from `00-setup/tools/voice/align.py`.
- `timeline.json`: `{ duration, ev: { ... }, sfx: [...] }` driving SFX cues in `00-setup/tools/explainer/mix.py`.
- `film.ts`: exports `FILM: ExplainerFilmSpec` (shots, cast, labels, counters, gauges, icons, loop).
- `Video.tsx`: exports `<PascalSlug>Short` / `<PascalSlug>Long` (wrapping `<ExplainerGate><ExplainerStage film={FILM} words={WORDS} /></ExplainerGate>` + `<Audio src={staticFile('<slug>/mix.wav')} />`) and `<PascalSlug>Thumb` (`<ExplainerThumb film={FILM} title="..." subtitle="..." />`), registered in `00-setup/engine/src/Root.tsx`.

## 2. Voice, Alignment & SFX Mix
1. Trim pauses (`<= 0.25 s` gaps for relentless ~2.9 w/s delivery):
   `python 00-setup/tools/voice/trim.py <in_vo> 02-videos/explainer/<slug>/vo`
2. Align words:
   `python 00-setup/tools/voice/align.py 02-videos/explainer/<slug>/vo/voiceover-trimmed.wav 02-videos/explainer/<slug>/script_spoken.txt 02-videos/explainer/<slug>/vo/words.json`
3. Copy `words.json` to `00-setup/engine/src/videos/<slug>/words.json`.
4. Build `timeline.json` with exact word-anchored SFX cues (`label_pop`, `marker_x`, `ratchet_tick`, `pressure_hiss`, `spark_zap`, `cartoon_pop`, `whoosh`, `cash_rustle`, `dye_splat`, `puff`, `rewind`, `ding`, `error_buzz` — max 1 SFX per 0.6 s, never covering word start by <80 ms).
5. Mix audio (`-16 LUFS`, `<= -1.5 dBTP`, zero music bed):
   `python 00-setup/tools/explainer/mix.py 00-setup/engine/src/videos/<slug>/timeline.json 02-videos/explainer/<slug>/vo/voiceover-trimmed.wav 00-setup/engine/public/explainer/sfx 00-setup/engine/public/<slug>/mix.wav`

## 3. Mandatory Pre-Render Gates (ZERO render while any fail!)
1. Typecheck:
   `cd 00-setup/engine; npx tsc -p .`
2. Static Film Gate:
   `node 00-setup/tools/explainer/validate_film.mjs <slug> --aspect 9:16`
   Verifies: hard cuts (`<=3`, `>=85%` runtime), continuous camera positions (no unintended teleports), scale rung transitions (`L0..L3`), label spacing (`>=2.5 s`, max 1 simultaneous), actor limits (`<=3`), loop start/end match, and originality (blocks `@codebruh`).

## 4. Render & Post-Render QA
1. Render 3–4 representative stills (`npx remotion still ...`) and verify via `read_file`.
2. Render full MP4 via `00-setup/tools/render_long.sh` (keep `.chunks/` until user signs off).
3. Run post-render video telemetry check:
   `python 00-setup/tools/explainer/check_video.py 99-exports/explainer/<slug>/<slug>.mp4 --strict`
   Verifies: hard cuts, zero dead seconds, and first/last frame loop similarity (`>= 0.85`).
4. Extract 0.5 fps contact sheets (`python 00-setup/tools/contact_sheets.py ... --fps 0.5`) and inspect every `sheet_*.jpg` with `read_file`.
5. Score 1–10 across Hook, Clarity, Camera, Staging, Look, Type & UI, Sound, Loop (all >= 7, avg >= 8).
6. Deliver `<slug>.mp4`, `<slug>-voiceover-trimmed.mp3`, `<slug>-thumbnail.jpg`, `<slug>-credits.txt`, and `<slug>-publish.md` inside `99-exports/explainer/<slug>/`.
