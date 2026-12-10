---
name: toonworld-style
description: Visual system of toon-world-studio — our original diorama 2D cutout characters, rich 3D sets & props powered by animated-shorts-kit R3F/EffectComposer look (patchToon, AOPass, InkPass, LensBlur, Colour v2, faceLight) and subject-fitted camera.
---
# Visual System: `toon-world-studio` (`00-setup/engine/src/styles/toonworld/`)

**Strict Originality Rule**: Never copy external kits' characters (`goldman`, `magee`, etc.), storefronts, or props. All characters (`charparts.ts` + per-story `ActorConfig[]`), sets (`kits/worlds.tsx`), and props (`kits/props.ts`) are 100% our original procedural studio assets, powered by the `animated-shorts-kit` engine mechanics:

- **Format**:
  - `9:16` Vertical Short / Reel (`1080×1920`, `30 fps`): word-synced 1–3 word `Archivo Black` lowercase white+black-stroke `ToonWorldCaptions` at `70.3%` height.
  - `16:9` YouTube Long-form (`1920×1080`, `30 fps`): NO subtitles; in-world signs, monitors, and plaques carry story text.
- **Lighting & Post-Processing (`look/` + `render/Video.tsx`)**:
  - `LOOK_RAMP` 5-step soft toon ramp + `patchToon` (`premMacro` painterly variation, `premGround` wall-base contact darkening, `premCookie` dappled sunlight, `gloss` specular/fresnel).
  - `EffectComposer` chain: `AOPass` (half-res SSAO + subject light pool, faces excluded) -> `BloomEffect` -> `InkPass` (distance-faded world outlines, `NOINK` excluded) -> `LensBlur` DOF -> `ToneMappingEffect` -> `ColourEffect` (hue-aware vibrance) -> `GradeEffect` -> `NoiseEffect`.
  - Lighting presets (`tod`): `day`, `golden`, `indoor`, `workshop`, `night`, `space`.
- **Original Expressive Cutout Characters (`chars/`)**:
  - `#fdf9f6` superellipse ball heads, `#2b2920` variable-weight brush-ink outlines (`setInkFlip` keeps lower-right stroke weight on mirrored rigs), `faceLight.ts` sun-following 3D ball shading + analytic hat-brim shadows, 21 expressions (`CUTOUT_EXPRS`), 21 FK/IK acting poses (`ACTS`), `seq()` cross-fades, and `autoGaze`.
- **Rich Architectural Worlds & Props (`kits/`)**:
  - Multi-story storefronts with recessed display bays, scalloped striped awnings (`texStripedAwning`), pilasters, cornices, projecting blade signs, varied upper windows (`texUpperWindow`), opposite-side blocks, distant skyline towers, painted sky dome (`texSkyDome`), dense sidewalk life (hydrants, benches, meters, lamps, trees, retro cars) merged via `mergeGeometries`, and wainscoting/windowed interiors.
