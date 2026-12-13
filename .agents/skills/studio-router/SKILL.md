---
name: studio-router
description: Root router for the unified multi-style video studio. Handles Stage 0 style selection (documentary-videos-studio vs science-explainer-studio vs stickman-3d-studio vs blocky-story-studio vs papercraft-studio vs toon-world-studio vs explainer-shorts-studio), shared 16:9 & 9:16 format rules, Stage 7 YouTube/Reel publishing kit, and adding future animation styles.
---
# Studio Router

## 1. Stage 0: Selecting Style
When a new session starts:
1. Check if the user already specified a style (`documentary`, `dossier`, `science`, `stickman3d`, `blocky`, `papercraft`, `toonworld`, `explainer`, etc.).
2. If not specified, ask the user once to choose:
   - `1) documentary-videos-studio` — Dark archival desk, prints, typewriter labels, red pen/strings, historical maps *(credited to Dossier)*. Supports 16:9 Long-form & 9:16 Shorts/Reels.
   - `2) science-explainer-studio` — Kurzgesagt-inspired flat geometric science explainers (100% procedural). Supports 16:9 Long-form & 9:16 Shorts/Reels.
   - `3) stickman-3d-studio` — Flat 2D ink stickmen inside fully 3D hand-painted Three.js worlds with volumetric god-rays, practical rim lights, real cutout shadows, and selective hero outlines (100% procedural). Supports 16:9 Long-form & 9:16 Shorts/Reels.
   - `4) blocky-story-studio` — Soft-lit Three.js rounded-cube toy-world avatars with knit fabric micro-normals, instant face decal swaps, SSAO/DOF, and fast "In this world…" twist storytelling (100% procedural). Supports 16:9 Long-form & 9:16 Shorts/Reels.
   - `5) papercraft-studio` — Handcrafted pop-up cardstock worlds *(inspired by `xikhar/papercraft`)* with thin cut edges, slotted crosses, folded buildings, world-tinted PCSS shadows, tilt-shift macro lens, warm paper foley, and optional reference/cutout sheets. Supports 16:9 Long-form & 9:16 Shorts/Reels.
   - `6) toon-world-studio` — Our original 2D cutout characters & rich architectural 3D worlds/props powered by the `animated-shorts-kit` R3F/EffectComposer look (`patchToon`, `AOPass`, `InkPass`, `LensBlur`, `faceLight`) and word-synced subject-fitted camera travel. Supports 16:9 Long-form & 9:16 Shorts/Reels.
   - `7) explainer-shorts-studio` — One-continuous-take cel-inked 3D explainers (`Normal+ID InkPass`, 45° hatched cutaways, scale ladder `L0–L3`, colour-coded pop-up term labels, gauges/counters, 6.5–7 head stand-in cast, and seamless loop endings). Supports 9:16 Shorts/Reels & 16:9 Long-form.
3. Once chosen, load ONLY that style's consolidated skill (`.agents/skills/dossier/SKILL.md`, `science/SKILL.md`, `stickman3d/SKILL.md`, `blocky/SKILL.md`, `papercraft/SKILL.md`, `toonworld/SKILL.md`, or `explainer/SKILL.md` — loading `<style>/references/` only when at Stage 5 or Stage 7) and its ledger (`02-videos/_ledger-dossier.md`, `02-videos/_ledger-science.md`, `02-videos/_ledger-stickman3d.md`, `02-videos/_ledger-blocky.md`, `02-videos/_ledger-papercraft.md`, `02-videos/_ledger-toonworld.md`, or `02-videos/_ledger-explainer.md`). Keep styles, SFX, textures, and ledgers strictly separated.

## 2. Shared Format Support (All Styles)
- **16:9 Long-form (`1920x1080`, 30 fps)**: 2-20 min. No full subtitles — use style-native callouts or in-world signage/props only.
- **9:16 Vertical Short / Reel (`1080x1920`, 30 fps)**: 30-90 s. Keep visuals centered in upper-middle safe zone (`y` offset upward, bottom 360px and right 130px clear of platform UI) and render the style's phrase-grouped word-by-word captions (`DossierShortCaptions`, `ShortCaptions`, `Stickman3DCaptions`, `BlockyCaptions`, `PapercraftCaptions`, `ToonWorldCaptions`, or `ExplainerCaptions`) from `words.json`.

## 3. Stage 7 Render Target Gate, Thumbnail & YouTube/Instagram Publishing Kit (`99-exports/<style>/<slug>/`)
Before running the final full-length render in Stage 7 (after `check` + targeted `stills` QA pass), **always ask the user** whether to render **Locally (CPU)** (with estimated duration from `ENV-REPORT.md`) or on **Google Colab (GPU)**. If Colab is selected: pack with `python 00-setup/tools/studio.py colab-pack <CompId> <style> <slug>`, connect via `colab-mcp` (`open_colab_browser_connection`) and run `00-setup/tools/colab_remotion_render.ipynb`, then unpack with `studio.py colab-unpack <style> <slug>` and finish with `studio.py qa <style> <slug>`.

Every finished build MUST render `<slug>-thumbnail.jpg` from the **same style engine** (a dedicated `<PascalSlug>Thumb` composition: `1280×720` or `1920×1080` for 16:9; `1080×1920` center `1:1`/`4:5` grid-safe for 9:16, eye-catchy cover typography + hero focal visual) and write `<slug>-publish.md` (alongside `<slug>.mp4`, `<slug>-voiceover-trimmed.mp3`, and `<slug>-credits.txt`) using **plain copy-paste text only in all copyable fields (zero `*`, `` ` ``, or `\$` formatting in titles, descriptions, timestamps, hashtags, tags, captions, or pinned comments)** and present it in the final reply as clean copyable code blocks:
- **YouTube:** 3 Title Options (< 65 chars), Description (2-line hook, summary, credits, CTA, plus 3–5 Hashtags included inside the Description), Chapters/Timestamps, and comma-separated SEO Tags.
- **Instagram Reels:** Hook-first Reel Caption (engaging summary + save/share CTA), 5–8 focused Hashtags (`#Reels` etc.), and Cover note referencing `<slug>-thumbnail.jpg`.
- **Shared:** Pinned Comment (1 engaging question) and Thumbnail / Reel Cover Concept.

## 4. Adding a New Style in the Future
To add a new style (e.g. `whiteboard`, `3d-isometric`, `anime`):
1. Add style tokens & kit in `00-setup/engine/src/styles/<newstyle>/{tokens.ts,kit.tsx}`.
2. Add style-specific tools in `00-setup/tools/<newstyle>/` (textures, SFX synth, mix). Keep shared identical tools in `00-setup/tools/`.
3. Store static textures & SFX in `00-setup/engine/public/<newstyle>/`.
4. Add `02-videos/_ledger-<newstyle>.md` and `.agents/skills/<newstyle>/SKILL.md` (with optional `references/`).
5. Register the style option in `MASTER-PROMPT.md`, `GEMINI.md`, and this router.
