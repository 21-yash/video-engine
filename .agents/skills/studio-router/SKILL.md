---
name: studio-router
description: Root router for the unified multi-style video studio. Handles Stage 0 style selection (documentary-videos-studio vs science-explainer-studio vs story-diorama-studio vs stickman-3d-studio), shared 16:9 & 9:16 format rules, Stage 7 YouTube/Reel publishing kit, and adding future animation styles.
---
# Studio Router

## 1. Stage 0: Selecting Style
When a new session starts:
1. Check if the user already specified a style (`documentary`, `dossier`, `science`, `diorama`, `story`, etc.).
2. If not specified, ask the user once to choose:
   - `1) documentary-videos-studio` — Dark archival desk, prints, typewriter labels, red pen/strings, historical maps *(credited to Dossier)*. Supports 16:9 Long-form & 9:16 Shorts/Reels.
   - `2) science-explainer-studio` — Kurzgesagt-inspired flat geometric science explainers (100% procedural). Supports 16:9 Long-form & 9:16 Shorts/Reels.
   - `3) story-diorama-studio` — 2.5D cinematic stick-character dioramas with bold ink outlines, dual-tone lighting shafts, rack-focus camera pulls, and in-world prop storytelling (100% procedural). Supports 16:9 Long-form & 9:16 Shorts/Reels.
   - `4) stickman-3d-studio` — Flat 2D ink stickmen inside fully 3D hand-painted Three.js worlds with volumetric god-rays, practical rim lights, real cutout shadows, and selective hero outlines (100% procedural). Supports 16:9 Long-form & 9:16 Shorts/Reels.
3. Once chosen, load ONLY that style's skills (`dossier-*`, `science-*`, `diorama-*`, or `stickman3d-*`) and its ledger (`02-videos/_ledger-dossier.md`, `02-videos/_ledger-science.md`, `02-videos/_ledger-diorama.md`, or `02-videos/_ledger-stickman3d.md`). Keep styles, SFX, textures, and ledgers strictly separated.

## 2. Shared Format Support (Both Styles)
- **16:9 Long-form (`1920x1080`, 30 fps)**: 2-20 min. No full subtitles — use style-native callouts only.
- **9:16 Vertical Short / Reel (`1080x1920`, 30 fps)**: 30-90 s. Keep visuals centered in upper-middle safe zone (`y` offset upward, bottom 360px and right 130px clear of platform UI) and render the style's phrase-grouped word-by-word captions (`DossierShortCaptions`, `ShortCaptions`, `DioramaShortCaptions`, or `Stickman3DCaptions`) from `words.json`.

## 3. Stage 7 Mandatory YouTube & Reel Publishing Kit (`99-exports/<style>/<slug>/<slug>-publish.md`)
Every finished build MUST write `99-exports/<style>/<slug>/<slug>-publish.md` (alongside `<slug>.mp4`, `<slug>-voiceover-trimmed.mp3`, and `<slug>-credits.txt` inside `99-exports/<style>/<slug>/`, where `<style>` is `dossier`, `science`, `diorama`, or `stickman3d`) and present it in the final reply:
- **3 Title Options** (< 65 chars, curiosity + search clarity)
- **Description** (2-line hook, concise summary, factual/credit links, CTA)
- **Chapters / Timestamps** (`00:00 ...` for 16:9; optional beat list for 9:16)
- **Hashtags** (3-5 focused tags; include `#Shorts` `#Reels` for 9:16)
- **YouTube Tags / Keywords** (comma-separated)
- **Pinned Comment** (1 engaging question)
- **Thumbnail / Reel Cover Text** (2-4 words + visual still suggestion)

## 4. Adding a New Style in the Future
To add a 3rd style (e.g. `whiteboard`, `3d-isometric`, `anime`):
1. Add style tokens & kit in `00-setup/engine/src/styles/<newstyle>/{tokens.ts,kit.tsx}`.
2. Add style-specific tools in `00-setup/tools/<newstyle>/` (textures, SFX synth, mix). Keep shared identical tools in `00-setup/tools/`.
3. Store static textures & SFX in `00-setup/engine/public/<newstyle>/`.
4. Add `02-videos/_ledger-<newstyle>.md` and `.agents/skills/<newstyle>-*/SKILL.md`.
5. Register the style option in `MASTER-PROMPT.md`, `GEMINI.md`, and this router.
