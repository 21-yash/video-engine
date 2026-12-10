---
name: papercraft-style
description: Locked Pop-Up Papercraft Diorama 3D look (adapted from xikhar/papercraft), cardstock cut edges, world-tinted PCSS shadows, tilt-shift macro lens, 10 lighting moods, and optional reference/cutout image workflow.
---
# Papercraft Studio Style Rules
Source of truth: `00-setup/engine/src/styles/papercraft/` (`tokens.ts`, `sets.ts`, `characters.ts`, `kit.tsx`, `paperkit-2d.js`, `paperkit-3d.js`). Visual system credited to `xikhar/papercraft`.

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
