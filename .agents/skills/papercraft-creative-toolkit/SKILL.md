---
name: papercraft-creative-toolkit
description: Catalogue of papercraft-studio components (src/styles/papercraft/) with 15 piece kinds, articulated zero-clip actors, 10 lighting moods, PaperPost lens, and cutout_image integration.
---
# Papercraft Creative Toolkit
Location: `00-setup/engine/src/styles/papercraft/`

## Core Exports (`kit.tsx` & `tokens.ts`)
- `<PapercraftStage film={FILM} />` — Deterministic Three.js + `BasicShadowMap` PCSS shadows + `PaperPost` tilt-shift macro pipeline.
- `<PapercraftGate thumps={[...]} />` — Tactile page-turn / thump impulse wrapper.
- `<PapercraftCaptions words={WORDS} film={FILM} bottom={470} />` — 9:16 cardstock-tab phrase captions (auto-hidden in 16:9).
- `<PapercraftCardOverlay overlays={FILM.overlays} />` — Optional paper-tab title/chapter callout.

## 10 Lighting Moods (`PAPERCRAFT_LIGHT_PRESETS`)
- `day`, `golden-hour`, `dusk`, `night`, `hard-noon`, `snow-bright`, `soft-spring`, `mist`, `aquatic`, `overcast`.
- Note: Set `palette.haze` to match the world's far tone so `dusk`/`night` haze never leaks another world's colour.

## Ground Regions (`PapercraftGroundRegion`)
- `patch`: torn-edge fibrous paper sheet region (`points` in world `[x, z]`, `color`, `torn: true`).
- `river`: curved water ribbon (`pathLine` + scalloped paper waves + bank lip).
- `road` / `band`: curved dirt/stone road or terrace strip.

## 15 Piece Kinds (`PapercraftPieceSpec`)
- **Slotted Crosses**: `tree_round`, `tree_pine`, `tree_palm`, `lamp_post` (adds warm point light in `dusk`/`night`/`mist`).
- **Clusters & Landforms**: `bush_cluster`, `rock_cluster`, `hill_card`.
- **Folded Volumes**: `house_box`, `tower_prism` (6-sided), `market_stall` (striped awning), `platform_deck`, `bridge`.
- **Specials & Custom Cutouts**: `layered_emblem` (`extrudedLayerStack`), `ship_cutout` (layered hull + sail), `cutout_image` (`imageCard` from `public/<slug>/cutouts/*.png`, optional `imageCross: true`).

## Articulated Actors (`PapercraftActorSpec`)
- Built from Z-separated laminated cards (torso, cloak, head with `neutral | happy | shocked | worried | determined` expression, arms, legs, optional `cap | crown | helmet | hood`) — zero card clipping.
- Deterministic `moveTo`, `moveT0`, `moveT1` walk paths + `pose`: `idle | walk | wave | point | shock | cheer`.
- Or pass `cutoutSrc` to mount an extracted character PNG onto a laminated `imageCard`!

## Ambient Life (`PapercraftLifeSpec`)
- `leaves`, `petals`, `snow`, `embers`, `sparkles`, `ash` — deterministic instanced cut-paper particles drifting across the diorama.
