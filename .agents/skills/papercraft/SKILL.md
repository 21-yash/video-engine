---
name: papercraft
description: Consolidated skill for papercraft-studio covering Pop-Up Papercraft Diorama 3D Visual Identity (7 Material Laws, optional reference/cutout workflow, 16:9 vs 9:16 rules) and Stages 1-5 Script & Planning. Read references/toolkit.md in Stage 5 and references/pipeline.md in Stage 7 after "start".
---
# Papercraft Studio Style & Production Guide (`papercraft-studio`)
Source of truth: `00-setup/engine/src/styles/papercraft/` (`tokens.ts`, `sets.ts`, `characters.ts`, `kit.tsx`, `paperkit-2d.js`, `paperkit-3d.js`).
Visual system credited to `xikhar/papercraft`.

> **Lazy-loaded references:**
> - **Stage 5 (Shot & Asset Plan):** Read [`references/toolkit.md`](references/toolkit.md) for the full `src/styles/papercraft/` 15 piece kinds, articulated zero-clip actors, 10 lighting moods, `PaperPost` lens, and `cutout_image` integration.
> - **Stage 7 (Build after `"start"`):** Read [`references/pipeline.md`](references/pipeline.md) for optional reference/cutout extraction, voice prep, word alignment, hinge-rise beat mapping, `PapercraftCaptions` timing, warm paper foley `timeline.json`, validation, QA, render, credits, and publishing kit.

---

## Visual Identity (7 Material Laws)
1. **Everything is a flat cardstock sheet with thickness**:
   - Card thickness = `1.5–3%` of hero height (`0.08 u` at `3.6 u` hero). Never zero-thickness stickers or sculpted clay/foam blobs.
   - Upright round pieces (`tree_round`, `tree_pine`, `tree_palm`, `lamp_post`) are **slotted crosses** (`crossCard`, both planes printed). Buildings (`house_box`, `tower_prism`, `market_stall`) are **folded boxes/prisms** (`boxFold`, `prismFold`). Low pieces (`bush_cluster`, `rock_cluster`, `hill_card`) are single or layered cards facing the camera.
2. **Dead Matte Cotton-Rag Paper**:
   - Diffuse BRDF only (`wrap ~0.3`, no specular sheen, clipped pixels < 1%). Two-octave fibre + mottling fixed to surface via `paperTextures`.
3. **Cut Edges (Silhouette Line + Lit Highlight Only)**:
   - Thin dark ink line (`#3a291c`) around cut silhouettes + pale highlight ONLY on edges facing the key light (`rimLight`). Folds (`bottom`) get zero cut rim. Card sides get a darkened copy of the print (`edgeColorFor`), never a white sticker halo.
4. **One Key From Side + World-Tinted PCSS Shadows**:
   - Key light 45–65° off camera axis, 45–55° up (20–35° at golden hour/dusk), frontal fill ~1/3 of key.
   - Contact-hardening PCSS shadows (`BasicShadowMap` + `enableSoftShadows`) tinted by `PAPER_LIGHT.leak` (never neutral grey or black). Every standing card gets base contact darkening (`contact`).
5. **Every Print is a Layered Paper Collage**:
   - Minimum 3 tonal values, stepped bands/ornaments/dots/ribs, lip + short shadow, and contrasting accent — never bare flat fills or thin line drawings on white.
6. **Macro Tilt-Shift Lens Looking 40–55° Down**:
   - Printed ground sheet extends past every frame edge (`150×130` units; no sky, horizon, table, or book edge in frame).
   - `PaperPost` applies depth + screen-height tilt-shift DOF (`focusBand ~0.24`), warm gobo light falloff, 1px silhouette depth line, AO tinted in shadow hue, ACES grade, haze, and subtle vignette.
7. **Calm Hinge Motion & Warm Paper Foley**:
   - Pieces fold up on `hinge` axes (`-90° -> 0°`) with a single ~10% springy overshoot settled by `~1.0 s`.
   - Paper foley (`make_sfx_papercraft.py`) is dry, warm (`>=85%` energy `< 1.5 kHz`), and sparse (`>= 0.55 s` between flap sounds).

## Reference Images & Cutout Sheets (Recommended First Step)
Per `xikhar/papercraft`, before coding a complex story world, you may generate **reference concept frames** and/or **cutout sprite sheets**:
- **How**: Use Antigravity's `image-generator` subagent directly (or user-supplied images from Google Flow / external tools).
- **Concept references** (`02-videos/papercraft/<slug>/refs/`): Generate 1–3 macro papercraft frames (setting mood, palette, key landmark, character layout) at the target camera (`40–55°` down, tilt-shift macro cardstock, no sculpted clay/plastic).
- **Cutout sheets** (optional laminated `imageCard` assets): Generate flat frontal pieces on a solid magenta (`#FF00FF`) or chroma-green key backdrop with wide gaps, no cast shadows, and thin dark cut outlines. Slice them cleanly with `00-setup/tools/papercraft/extract_cutouts.py <sheet.png> --out 00-setup/engine/public/<slug>/cutouts --names a,b,c --despill 2 --sheet-preview`.
- **100% procedural fallback**: Everything also builds 100% procedurally with zero external images (`sets.ts` + `characters.ts`).

## Format Text Rules
- **16:9 Long-form (`1920×1080`)**: NO full subtitles (`PapercraftCaptions` auto-hides). Use optional `PapercraftCardOverlay` cardstock tabs sparingly at chapter beats.
- **9:16 Vertical Shorts/Reels (`1080×1920`)**: Subject automatically zoomed (`closer916 = 1.33`) and lifted above lower-third UI (`bottom: 360px`, `right: 130px` clear); render `PapercraftCaptions` at `bottom={470}`.

---

## Script & Planning Guide (Stages 1–5)

### Stage 1: Topics (10 ideas)
Check `02-videos/_ledger-papercraft.md` to avoid repeating themes, palettes, or structures. Suggest 10 vivid stories suited to miniature pop-up diorama storytelling:
- Journeys & Voyages (Odyssey islands, Silk Road caravans, Magellan's strait, Antarctic crossing)
- Living Worlds & Systems (how a medieval castle town wakes up, a coral reef food web, a Mars dome colony, an ancient harbor)
- Fables & Turning Points (the lighthouse that saved a fleet, a hidden mountain railway, a clockwork village)
Each idea names the **Mood Preset** (`day`, `golden-hour`, `dusk`, `night`, `snow-bright`, `aquatic`, `mist`, etc.) and **Hero Landmark**.

### Stage 2: Research
Verify real dates, geography, architecture, flora/fauna, numbers, and narrative beats. Keep sources ready for `<slug>-credits.txt`.

### Stage 3: Format & Length
Offer:
- `16:9` YouTube Long-form (`2 min` to `20 min`) — scenic glides, chapter beats, `PapercraftCardOverlay` title/location tabs, no subtitles.
- `9:16` Vertical Short / Reel (`30 s` to `90 s`) — brisk 3–5 shot pop-up arc, tighter `closer916` framing, `PapercraftCaptions` above bottom safe zone.

### Stage 4: Script (`script.md` + `script_spoken.txt`)
- Write rhythmic, visual narration (`~2.5 wps` for atmospheric 16:9; `~2.8–3.2 wps` for 9:16 Shorts).
- Every sentence/beat corresponds to a physical pop-up reveal (`hinge` rise), camera glide, mood shift, or actor walk across a built landmark.

### Stage 5: Shot, Reference Image & Asset Plan (`assets.md`)
Read [`references/toolkit.md`](references/toolkit.md) for the full catalogue of 15 piece kinds, ground regions, articulated actors, 10 lighting moods, and ambient life.
Plan each shot (`t0..t1`, `mood`, `palette`, `regions`, `pieces`, `actors`, `camera`, `life`) and ask the user whether they want:
- **Option A — Reference Concept Sheet + Cutouts first** (recommended for rich custom worlds/characters): generate 1–3 concept frames + optional character/prop sheet via Antigravity's `image-generator` (or user-provided Google Flow images), inspect them together, then slice cutouts with `extract_cutouts.py` before Stage 7 build.
- **Option B — 100% Procedural Cardstock**: build all sets, landmarks, and articulated card actors purely in code (`sets.ts` + `characters.ts`).

> **Stage 7 Build:** Once the user says `"start"`, read [`references/pipeline.md`](references/pipeline.md) and execute steps in order.
