# START HERE — Unified Video Production Studio

One workspace supporting 7 animation styles with shared dependencies and isolated style kits, SFX, textures, and ledgers.

## Available Styles
All styles support **16:9 YouTube Long-form (2–20 min)** and **9:16 Vertical Shorts / Reels (30–90 sec)**.

1. **Documentary (`documentary-videos-studio` / `dossier`)** *(visual system credited to Dossier)*
   - Dark archival desk, physical prints with pins & redaction-tape typewriter labels, red pen circles & strings, living historical maps, continuous camera glides.
2. **Science Explainer (`science-explainer-studio` / `science`)**
   - Kurzgesagt-inspired flat geometric worlds (`cosmos`, `bio`, `quantum`, `earth`), animated atoms, orbits, waves, cutaways, charts, and scale zooms (**100% procedural**).
3. **Stickman 3D (`stickman-3d-studio` / `stickman3d`)**
   - Flat 2D ink stickmen inside painted 3D Three.js worlds with volumetric god-rays, practical rim lights, cast shadows, and selective hero outlines (**100% procedural**).
4. **Blocky Story (`blocky-story-studio` / `blocky`)**
   - Soft-lit Three.js rounded-cube toy-world avatars with knit fabric micro-normals, instant face decal swaps, SSAO/DOF, and fast twist storytelling (**100% procedural**).
5. **Papercraft (`papercraft-studio` / `papercraft`)** *(inspired by `xikhar/papercraft`)*
   - Handcrafted pop-up cardstock dioramas with printed cut edges, folded buildings, world-tinted PCSS shadows, tilt-shift macro lens, warm paper foley, and optional reference/cutout sheets.
6. **Toon World (`toon-world-studio` / `toonworld`)**
   - Original 2D cutout characters & rich architectural 3D worlds/props powered by the `animated-shorts-kit` R3F/EffectComposer look (`patchToon`, `AOPass`, `InkPass`, `LensBlur`, `faceLight`) and subject-fitted camera (**100% procedural**).
7. **Explainer Shorts (`explainer-shorts-studio` / `explainer`)**
   - One-continuous-take cel-inked 3D explainers (`Normal+ID InkPass`, 45° hatched cutaways, scale ladder `L0–L3`, pop-up colour-coded term labels, gauges/counters, 6.5–7 head stand-in cast, and seamless loop endings, **100% procedural**).

## How to Use in Antigravity
1. Open this folder (`videos`) in a new chat.
2. Write: **"MASTER-PROMPT.md padho aur kaam shuru karo."** (or **"Read MASTER-PROMPT.md and start."**) — or name your style upfront (e.g., *"Use science style"* / *"Use toonworld style"*).
3. Gemini checks setup, says **Ready**, confirms the style, and walks step-by-step (waiting for your approval at each stage):
   1. **Topics**: 10 ideas (or give your own topic)
   2. **Research**: verified facts, timeline/mechanism, sources, disputed points
   3. **Format & Length**: **16:9 Long-form** (2–20 min) OR **9:16 Short/Reel** (30–90 sec)
   4. **Script**: full narration + voiceover recording guide (`script_spoken.txt`)
   5. **Shot & Asset List**: procedural plan + any external assets (photos/AI stills for Documentary; optional cutout sheets for Papercraft; 0 images for procedural styles)
   6. **Collect Material**: send voiceover (+ images/cutouts if needed)
   7. Write **`start`**: Gemini builds, mixes SFX, checks QA stills, renders final MP4, and delivers everything neatly inside `99-exports/<style>/<slug>/`:
      - Final MP4 (`99-exports/<style>/<slug>/<slug>.mp4`)
      - Trimmed voiceover (`99-exports/<style>/<slug>/<slug>-voiceover-trimmed.mp3`) for adding music
      - Thumbnail / cover (`99-exports/<style>/<slug>/<slug>-thumbnail.jpg`)
      - Credits (`99-exports/<style>/<slug>/<slug>-credits.txt`)
      - **YouTube & Reel Publishing Kit** (`99-exports/<style>/<slug>/<slug>-publish.md` — titles, description, timestamps, hashtags, tags, pinned comment, thumbnail/cover hook)
   8. **Revisions**: tell the timestamp (`mm:ss`) and what to change.
