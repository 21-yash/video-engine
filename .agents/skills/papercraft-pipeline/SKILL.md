---
name: papercraft-pipeline
description: Stage 7 build for papercraft-studio (after user says "start") - optional reference/cutout extraction, voice prep, word alignment, PapercraftFilmSpec build, paper foley mix, validation, QA, render, credits, and publishing kit.
---
# Papercraft Studio Build Pipeline (Stage 7)
Paths relative to workspace root:
Let `V=02-videos/papercraft/<slug>`, `EXP=99-exports/papercraft/<slug>`, `E=00-setup/engine`, `PUB=$E/public/<slug>`, `SRC=$E/src/videos/<slug>`, `TP=00-setup/tools/papercraft`.

## 1 Reference & Cutout Prep (if using generated/Flow cutout sheets)
- If cutout sheets exist in `$V/refs/`, slice them cleanly:
  `python $TP/extract_cutouts.py $V/refs/<sheet>.png --out $PUB/cutouts --names <n1,n2,...> --key auto --despill 2 --sheet-preview`
- Inspect `_preview.png` before referencing `cutouts/<name>.png` in `film.ts`.

## 2 Voice Prep & Alignment
- `python 00-setup/tools/voice/trim.py $V/in/vo.* $V/vo`
- `python 00-setup/tools/voice/align.py $V/vo/voiceover-trimmed.wav $V/vo/script.txt $V/vo/words.json`
- Copy `words.json` -> `$SRC/words.json`.

## 3 Plan & Assets
- Write `$V/plan.md` mapping shots (`worldId` reuse where continuous), palettes, lighting moods, and hinge timings. Check `02-videos/_ledger-papercraft.md`.
- Ensure SFX library exists: `python $TP/make_sfx_papercraft.py $E/public/papercraft/sfx`.

## 4 Build (`$SRC/film.ts`, `$SRC/timeline.json`, `$SRC/Video.tsx`)
- Export `PapercraftFilmSpec` in `film.ts`, render `<PapercraftGate>` + `<PapercraftStage film={FILM} />` + `<PapercraftCardOverlay overlays={FILM.overlays} />` + `<PapercraftCaptions words={WORDS} film={FILM} />` + `<Audio src={staticFile("<slug>/mix.wav")} />`.
- Register `<Composition>` in `$E/src/Root.tsx` (`1920x1080` or `1080x1920`, `fps=30`).
- `cd $E && npx tsc -p .` must pass.

## 5 Mix & Validate
- `python $TP/mix.py $SRC/timeline.json $V/vo/voiceover-trimmed.wav $E/public/papercraft/sfx $PUB/mix.wav`
- `node $TP/validate_film.mjs <slug> --aspect <16:9|9:16>`

## 6 Stills QA, Render & Delivery
- Render key stills first (`node 00-setup/tools/render_stills.mjs <Comp> $V/qa <f1,f2,...>`) and inspect visually (ground past edges, shadows tinted, no edge-on slivers, sharp tilt-shift band on subject, 9:16 safe area).
- Render full video: `cd $E && bash ../tools/render_long.sh <Comp> ../../$EXP/<slug>.mp4 public/<slug>/mix.wav 30`
- Run `contact_sheets.py` + `qa.py`, list any flaws for user sign-off before deleting `.chunks/`.
- Render **style-engine thumbnail** (`<PascalSlug>Thumb` in `$E/src/Root.tsx` -> `$EXP/<slug>-thumbnail.jpg`: `1920x1080`/`1280x720` for 16:9, `1080x1920` center `1:1`/`4:5` grid-safe for 9:16) from the Three.js papercraft diorama with eye-catchy cover typography (zero `PapercraftCaptions`), and inspect it visually.
- Deliver `$EXP/<slug>.mp4`, `<slug>-voiceover-trimmed.mp3`, `<slug>-thumbnail.jpg`, `<slug>-credits.txt` (include `Visual system: Papercraft (inspired by xikhar/papercraft)` + factual/image sources), and `<slug>-publish.md` (with dedicated **YouTube** and **Instagram Reels** sections).
- Update `$V/STATUS.md`, `02-videos/STATUS.md`, and `02-videos/_ledger-papercraft.md`.
