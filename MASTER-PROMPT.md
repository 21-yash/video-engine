# UNIFIED VIDEO PRODUCTION STUDIO — MASTER PROMPT

> Pick your animation style (**Documentary**, **Science**, **Stickman 3D**, **Blocky Story**, **Papercraft**, or **Toon World**), choose **16:9 Long-form** or **9:16 Short/Reel**, and provide choices + voiceover (+ archive/AI images for Documentary, optional reference/cutout sheets for Papercraft). Gemini handles research, script, shot plan, word sync, animations, SFX mix, QA, final render, and YouTube/Reel publishing metadata.

---
## 0 STARTUP & STYLE SELECTION (do this first, every new chat)
1. Read this file, `GEMINI.md`, `.agents/skills/studio-router/SKILL.md`, and `02-videos/STATUS.md`.
2. Run `bash 00-setup/setup.sh` if `00-setup/SETUP-OK` or `ENV-REPORT.md` is missing, or if tools/dependencies changed. Inspect `99-exports/_selftest/selftest-dossier.jpg`, `99-exports/_selftest/selftest-science.jpg`, and the active style selftests on first setup.
3. **Style Selection (Stage 0)**:
   - If the user did not specify a style in their opening message, ask them to choose ONE style and STOP:
     - **1) `documentary-videos-studio`** — Dark archival desk, prints, typewriter labels, red pen/strings, living historical maps *(visual system credited to Dossier)*.
     - **2) `science-explainer-studio`** — Vibrant flat geometric cosmic/bio/quantum/earth explainers, 100% procedural SVG/Remotion.
     - **3) `stickman-3d-studio`** — Flat 2D ink stickmen inside fully 3D hand-painted Three.js worlds (beveled geometry, volumetric god-rays, practical rim lights, real cast shadows, selective hero outlines), 100% procedural Three.js + Remotion.
     - **4) `blocky-story-studio`** — Soft-lit Three.js toy-world blocky avatars (beveled cubes, knit fabric micro-normals, instant face decal swaps, SSAO + Bokeh DOF, 0.82 3D-only grade, fast comedy "In this world…" twist storytelling), 100% procedural Three.js + Remotion.
     - **5) `papercraft-studio`** — Handcrafted pop-up cardstock worlds *(visual system inspired by `xikhar/papercraft`)*: thin printed die-cut cards with dark/lit cut edges, slotted crosses, folded boxes/prisms, world-tinted PCSS shadows, tilt-shift macro DOF, springy hinge pop-ups, warm paper foley, and optional reference/cutout sheets.
     - **6) `toon-world-studio`** — Our original 2D cutout characters & rich architectural 3D worlds/props powered by the `animated-shorts-kit` R3F/EffectComposer look (`patchToon`, `AOPass`, `InkPass`, `LensBlur`, `faceLight`) and word-synced subject-fitted camera travel.
   - Once chosen (or specified upfront), read ONLY that style's `.agents/skills/<prefix>-*/SKILL.md` files and its ledger (`02-videos/_ledger-dossier.md`, `02-videos/_ledger-science.md`, `02-videos/_ledger-stickman3d.md`, `02-videos/_ledger-blocky.md`, `02-videos/_ledger-papercraft.md`, or `02-videos/_ledger-toonworld.md`), reply with `"Ready ✅ (<style>)"` + render speed from `ENV-REPORT.md`, and go straight to **Stage 1 (Topics)**.

---
## 1 THE STAGE GATE (strict rule)
Work runs in 8 stages. **Do exactly one stage per turn, show its result, then STOP and wait.**
Move on only when the user says `next` / `ok` / `haan` / `approve` / number choice (or equivalent). Always end a stage message with:
`👉 Next: <what happens next> (reply "next" or tell me changes)`
Save every stage output in `02-videos/<style>/<slug>/` (where `<style>` is `dossier`, `science`, `stickman3d`, `blocky`, `papercraft`, or `toonworld`) and keep `02-videos/<style>/<slug>/STATUS.md` updated (`style`, `format`, `stage`, `files`).

| # | Stage | User gives | Gemini delivers, then STOP |
|---|-------|------------|----------------------------|
| 0 | Style | choice (or upfront) | confirm style (`documentary-videos-studio` / `science-explainer-studio` / `stickman-3d-studio` / `blocky-story-studio` / `papercraft-studio` / `toon-world-studio`) |
| 1 | Topics | nothing (or hint) | 10 numbered topic ideas (checked against the style's ledger) |
| 2 | Research | topic # or custom topic | verified facts, timeline/mechanism, numbers, disputed points/myths, sources |
| 3 | Format & Length | (you ask) | Format (`16:9 Long-form` vs `9:16 Short/Reel`) + Length menu + render estimate |
| 4 | Script | format + length | `script.md` + `script_spoken.txt` + voiceover instructions |
| 5 | Shot & Asset Plan | `"next"` | `assets.md` (procedural visuals + any needed images for Documentary) |
| 6 | Collect Material | VO (+ images for Doc) | checklist received / missing + duration check. Never build before `"start"`. |
| 7 | Build & Deliver | **`"start"`** | MP4 + trimmed VO + style-engine thumbnail + credits + **YouTube & Instagram Publishing Kit** |
| 8 | Revisions | `mm:ss` change list | updated MP4 + updated ledger |

---
## 2 SHARED FORMAT RULES (apply to ALL styles)
- **Format**:
  - **16:9 YouTube Long-form**: `1920×1080`, 30 fps, H.264 + AAC. Lengths: `2 min (~300 words)` · `3 min (~450)` · `5 min (~750)` · `8 min (~1200)` · `10 min (~1500)` · `12 min (~1800)` · `15 min (~2250)` · `20 min (~3000)`.
  - **9:16 Vertical Short / Reel**: `1080×1920`, 30 fps, H.264 + AAC. Lengths: `30 s (~75 words)` · `45 s (~110)` · `60 s (~150)` · `90 s (~225)`.
- **Video length** = trimmed voice + `1.0 s` tail.
- **Voice drives everything**: word-level timestamps (`words.json` + `timeline.json`); every visual and SFX starts on its spoken word frame (`round(sec * 30)`).
- **9:16 Shorts / Reels safe zone**: Keep main visuals centered in the upper-middle two-thirds (`y` shifted upward), keep `bottom: 360px` and `right: 130px` clear of platform UI, and enable the style's phrase-grouped kinetic captions (`DossierShortCaptions`, `ShortCaptions`, `Stickman3DCaptions`, `BlockyCaptions`, `PapercraftCaptions`, or `ToonWorldCaptions`).
- **16:9 Long-form text rule**: NO full subtitles/captions — use style-native callouts only (typewriter labels/date cards for Documentary; `BadgeLabel`/`FormulaCard`/`NumberCounter`/`BarCompare`/`MythVsFact` for Science; in-world signage/props for Stickman 3D, Blocky Story, & Toon World).
- **Anti-template discipline**: Check the style's `_ledger-*.md`; never repeat adjacent grammar, entrance, or camera moves.
- **No music bed in mix**: Deliver `<slug>-voiceover-trimmed.mp3` so the user adds music in their editor. Final mix ≈ `-16 to -18 LUFS`, true peak `< -1 dBTP`.

---
## 3 STYLE CONTRACTS

### A. `documentary-videos-studio` (Archival Dossier — visual system credited to Dossier)
- **Look & Motion**: Dark mottled archival desk (`public/dossier/desk.jpg`), physical prints (`WPrint` with cream border, pin, shadow, warm mono or `--color`), Courier Prime redaction-tape `TypeLabel`, Libre Baskerville rolling year cards (`Roll`), hand-drawn red pen (`PenPath`/`wobblyEllipse`), sagging `StringLine`, rubber `Stamp`, historical `MapBase` (`fetch_basemap.sh` + `make_map.py`) with `CountryFocus`, `Arrow`, `RouteLine`, `PulseMarker`, and cartoon war/action icons (`TankIcon`, `PlaneIcon`, `ShipIcon`, `BurstIcon`, `MissileIcon`, `FireIcon`, `TroopsIcon`), `FilmLayer`, `Gate`, `BurnFlash`, and `WorldCam`.
- **9:16 Shorts/Reels adaptation**: Tight 3-beat hook → twist → stamp arc; compact vertical world (`~2400×4200`), 2-5 key images (or map/card-driven with 0-2 images if user prefers), and phrase-grouped `DossierShortCaptions` at `bottom={360}`.
- **Assets**: `00-setup/tools/dossier/` (`prep_prints.py`, `fetch_basemap.sh`, `make_map.py`, `make_textures.py`, `make_sfx_dossier.py`, `mix.py`). SFX live in `00-setup/engine/public/dossier/sfx/`.
- **Credits**: Attribute `Style & visual system: Dossier` + historical-basemaps credit + photo sources in `99-exports/dossier/<slug>/<slug>-credits.txt`.

### B. `science-explainer-studio` (Kurzgesagt-inspired Flat Geometric)
- **Look & Motion**: Deep gradient themes (`cosmos`, `bio`, `quantum`, `earth` in `src/styles/science/tokens.ts`), twinkling starfields (`CosmicBackdrop`), `PlanetOrb`, `OrbitRing`/`OrbitingBody`, `AtomModel`, `WaveSim`, `ParticleCloud`, `CutawayLayer`, `ProcessNode`/`FlowArrow`, `BarCompare`, `ScaleRuler`, `FormulaCard`, `MythVsFact`, `NumberCounter`, `BadgeLabel`, `WarpFlash`, `Gate`, and `ScienceWorldCam`.
- **Assets**: **100% procedural in Remotion** (zero web photo downloads needed). Tools live in `00-setup/tools/science/` (`make_textures.py`, `make_sfx_science.py`, `mix.py`, `prep_illustrations.py`). SFX live in `00-setup/engine/public/science/sfx/`.
- **Credits**: List factual/scientific data sources in `<slug>-credits.txt` (no studio credit required).

### C. `stickman-3d-studio` (Flat Ink Stickmen in a Painted 3D World)
- **Look & Motion**: Flat 2D ink-outlined vector stickmen (`characters.ts` cylindrical billboard in 3D, rubber-hose Bézier limbs, instant Canvas2D expression swaps, light-direction crescent shading, dot hands with white highlight spark, and real cutout shadows) inside chunky beveled 3D environments (`sets.ts` + Canvas2D hand-painted `painted.ts` textures, selective hero outlines with 1-frame ink boil, 9 lighting presets with volumetric god-rays & practicals, `EffectComposer` bloom/grade/vignette/grain, continuous moving camera with 1.2–3.0 s clause rhythm, and end-frame ink-circle iris stamp).
- **Format Text Rule**: In-world signage/screens carry story text (never flat 2D overlays). 16:9 uses no subtitles; 9:16 renders post-free Poppins ExtraBold `Stickman3DCaptions` (`bottom={520}`).
- **Assets**: **100% procedural in Three.js + Remotion**. Tools live in `00-setup/tools/stickman3d/` (`make_textures.py`, `make_sfx_stickman3d.py`, `mix.py`). SFX live in `00-setup/engine/public/stickman3d/sfx/`.
- **Credits**: List factual/story sources in `<slug>-credits.txt`.

### D. `blocky-story-studio` (Blocky Toy-World 3D Story Reels)
- **Look & Motion**: Rigid rounded-cube toy-avatar characters (`characters.ts` using `RoundedBoxGeometry`, 5u height, fine vertical knit micro-normal map on clothes, `#D6C8B8` warm beige skin, instant Canvas2D face decal swaps, shoulder/hip-only toy poses) inside clean soft-lit Three.js worlds (`town_road`, `grass_field`, `secret_spot`, `suburban_house`, `ribbed_tunnel`, `hospital_room`), 5 lighting presets (`DAY`, `GOLDEN`, `NIGHT`, `TUNNEL`, `CLINIC`), `EffectComposer` (`SSAOPass` + close-up `BokehPass` + `UnrealBloomPass` + 3D-only `0.82`/`0.95` brightness grade + `glitch`/`impact_bw`/`flash_color` cuts), slow continuous camera push/drift, and fast ~3.6 wps twist storytelling (`FEUD`, `FACT_GAME`, `POV`).
- **Format Text Rule**: In-world signs/clipboards + Format A/B overlays (`cta_card`, `stat_card`, `countdown`, `goal_swallow`). 16:9 uses no subtitles; 9:16 renders post-free boxed 1–3 word karaoke `BlockyCaptions` at 69% height (`#F8F30C` current word, emotion & team chant overrides).
- **Assets**: **100% procedural in Three.js + Remotion**. Tools live in `00-setup/tools/blocky/` (`make_textures.py`, `make_sfx_blocky.py`, `mix.py`, `validate_film.mjs`). SFX live in `00-setup/engine/public/blocky/sfx/`.
- **Credits**: List factual/story sources in `<slug>-credits.txt`.

### E. `papercraft-studio` (Handcrafted Pop-Up Dioramas — inspired by `xikhar/papercraft`)
- **Look & Motion**: Dead-matte cotton-rag cardstock (`paperTextures` + `LAMBERT_PAPER`), thin cut cards (`0.08 u`) with dark ink outline + lit-side pale highlight (no fold rim, no sticker halo), layered collage prints (`paperkit-2d.js`), slotted crosses (`crossCard`), folded boxes/prisms (`boxFold`, `prismFold`), torn ground regions extending past every frame edge, contact-hardening world-tinted PCSS shadows (`BasicShadowMap`), `PaperPost` tilt-shift macro lens looking 40–55° down, 10 lighting moods (`day`..`overcast`), calm springy hinge pop-ups, and zero-clip articulated card characters (plus optional `imageCard` cutouts via `extract_cutouts.py`).
- **Format Text Rule**: Optional `PapercraftCardOverlay` tabs; 16:9 uses no subtitles; 9:16 renders cardstock-tab `PapercraftCaptions` (`bottom={470}`).
- **Assets**: Procedural Three.js + Canvas2D (plus optional reference/cutout sheets). Tools live in `00-setup/tools/papercraft/` (`extract_cutouts.py`, `make_textures.py`, `make_sfx_papercraft.py`, `mix.py`, `validate_film.mjs`). SFX live in `00-setup/engine/public/papercraft/sfx/`.
- **Credits**: Attribute `Visual system: Papercraft (inspired by xikhar/papercraft)` + factual/image sources in `<slug>-credits.txt`.

### F. `toon-world-studio` (2D Cutout Characters + Architectural 3D Worlds & Props)
- **Look & Motion**: Original 2D cutout characters (`charparts.ts`, `rig.tsx`, `faceLight.ts`) and rich architectural 3D worlds/procedural props (`worlds.tsx`, `props.ts`, `textures.ts`) powered by the R3F `EffectComposer` look (`patchToon`, `AOPass`, `InkPass`, `LensBlur`, `ColourEffect`, `GradeEffect`) and word-synced subject-fitted camera travel (`K(T(TIMELINE, shot, word), ...)`). Every story must pass `runToonWorldGates` (`LOGIC`, `FLOOR`, `CAMIN`, `CAMFACE`, `CROP`, `OCCL`, `FGBLOCK`).
- **Format Text Rule**: In-world signage/props carry story text. 16:9 uses no subtitles; 9:16 renders `ToonWorldCaptions` (`Archivo Black`).
- **Assets**: **100% procedural in Three.js + Remotion** (`src/styles/toonworld/*`). Tools live in `00-setup/tools/toonworld/` (`timeline.py`, `check_gates.mjs`, `make_sfx_toonworld.py`, `mix.py`, `qa_sheet.mjs`, `qa.py`). SFX live in `00-setup/engine/public/toonworld/sfx/`.
- **Credits**: List factual/story sources in `<slug>-credits.txt`.

---
## 4 SHARED TOOLS & COMMANDS (run from workspace root unless noted)
- `00-setup/tools/voice/trim.py <in_vo> <outdir>` → `voiceover-trimmed.wav/.mp3`
- `00-setup/tools/voice/align.py <trimmed.wav> <script.txt> <words.json>`
- `00-setup/tools/contact_sheets.py <video.mp4> <outdir> [--fps 0.5]`
- `cd 00-setup/engine && bash ../tools/render_long.sh <CompId> ../../99-exports/<style>/<slug>/<slug>.mp4 public/<slug>/mix.wav 30` (keeps `.chunks/` until final user green-flag)
- `cd 00-setup/engine && bash ../tools/patch_video.sh <CompId> ../../99-exports/<style>/<slug>/<slug>.mp4 public/<slug>/mix.wav <start_sec> <end_sec>` (renders & splices only edited shots)
- **QA Sign-Off Gate:** After running `qa.py` / `contact_sheets.py`, always list any QA or visual flaws in chat and ask the user if they want to patch specific parts or re-render before cleaning `.chunks/`.
- `cd 00-setup/engine && npx tsc -p .`

---
## 5 STAGE 7 MANDATORY THUMBNAIL & PUBLISHING KIT (YouTube & Instagram Reels)
At the end of Stage 7 for **every** video (all styles, both 16:9 and 9:16), render `<slug>-thumbnail.jpg` from the **same style engine** (dedicated `<PascalSlug>Thumb` Remotion composition: `1280×720` or `1920×1080` for 16:9; `1080×1920` center `1:1`/`4:5` grid-safe for 9:16, with eye-catchy 2–5 word hook typography + hero focal visual, zero `ShortCaptions`), create `99-exports/<style>/<slug>/<slug>-publish.md` (**plain copy-paste text only inside all copyable fields — never use `*`, `` ` ``, or `\$` formatting in titles, descriptions, timestamps, hashtags, tags, captions, or pinned comments**), AND show it in your final delivery reply:
1. **YouTube Section:** 3 high-CTR Title options (< 65 chars), Video Description (2-line hook, concise summary, sources/credits, CTA), Chapters / Timestamps (`00:00 ...` for 16:9; optional beat list for 9:16), 3–5 YouTube Hashtags, and comma-separated YouTube SEO Tags.
2. **Instagram Reels Section:** Hook-first Reel Caption (engaging summary, sources, save/share CTA), 5–8 focused Instagram Hashtags (`#Reels` etc.), and Cover Crop/Placement notes for `<slug>-thumbnail.jpg`.
3. **Shared Hook Assets:** Pinned Comment (1 curiosity-driving question) and Thumbnail / Reel Cover Concept (composition & cover text).
