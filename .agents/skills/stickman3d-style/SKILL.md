---
name: stickman3d-style
description: Locked Flat Ink Stickmen in a Painted 3D World look, character construction, painted 3D diorama rules, lighting presets, camera rhythm, and caption rules for stickman-3d-studio.
---
# Stickman 3D Style Rules
Source of truth: `00-setup/engine/src/styles/stickman3d/tokens.ts` and `kit.tsx`.

## Visual Identity
1. **Flat 2D Ink Stickmen Inside Painted 3D Sets**:
   - Characters are flat 2D vector ink drawings (`#231a17` ink outlines clamped 5–9 px, `#fbfbf9` warm-white oval heads, saturated bean/capsule outfits, rubber-hose quadratic Bézier limbs, dot hands with a tiny 2 px white highlight spark) cylindrical-billboarded around world Y inside fully 3D Three.js sets.
   - Characters receive scene ambient tinting (never pitch black, max 35% drop), a directional crescent shadow aligned to the key light, optional practical rim glow, and cast real cutout shadows via a hidden shadow-caster silhouette mesh.
2. **Painted 3D Sets & Selective Outlines**:
   - Every architectural mesh uses beveled `RoundedBoxGeometry` and Canvas2D hand-painted textures (brush dabs, mortar/tile/panel/soil-strata patterns, grime/AO, wobbly ink cracks).
   - **Selective outlines**: ONLY hero/story props get inverted-hull `#231a17` outlines (with 1-frame ink boil every 3 frames); background walls and floors have NO outlines.
   - Dense set dressing (25+ props, readable in-world signage, animated emissive screens). Explanatory graphics live inside the 3D world (monitors, phones, cross-sections), NEVER flat 2D UI cards.
3. **Never-Stop Camera & Fast Clause Rhythm**:
   - Shots last **1.2–3.0 s** (never > 3.5 s unless continuous follow-through). Cut on key words.
   - The camera **never stops**: every shot moves (`pushIn`, `pullOut`, `arcLeft/Right`, `craneUp/Down`, `revealPullback`, `whipPan`, `snapZoom`, `handheld`).
   - Expressions (`faces.ts`) swap **instantly** (no tweening) on almost every key word (`<= 1.5 s` per expression). Poses snap in **3–5 frames** (`easeOutBack`), with 10–15 frame hold-and-hit on punchlines.
4. **Lighting Presets & Post Chain**:
   - 9 named presets (`day-interior-window`, `night-cell-moon`, `vault-gold`, `canteen-spotlight`, `fluorescent-institutional`, `space-sun`, `control-room-blue`, `night-sleep-blue`, `exterior-sunny`) with volumetric god-rays, practical lights, and `EffectComposer` bloom + grade + vignette + 2% film grain.
5. **Format Text Rule**:
   - **16:9 Long-form**: NO full subtitles — communicate through in-world signs, screens, and physical props.
   - **9:16 Vertical Shorts / Reels**: Render `Stickman3DCaptions` (Poppins ExtraBold 800, white `#ffffff`, bold black stroke, no box, centered at `bottom={520}` / ~73% frame height, safely above `bottom: 360` & `right: 130` UI safe zones; 1 word at a time with `easeOutBack` 4-frame pop; max 3 yellow `#ffd84a` emphasis words per film).
6. **1-of-1 Signature Touches**:
   - Original cast silhouettes only (never copy reference channels); 2px white highlight spark on dot hands; 1-frame ink boil every 3 frames on hero prop outlines; 6-frame hold + ink-circle iris stamp on the final word (`endIrisAt`).

## Bans
- No 3D cylinder/sphere stickman limbs; no `Math.random()` or `Date.now()`; no downloaded textures/models; no static camera or empty rooms; no outlining background walls; no flat 2D infographic overlays; no captions under post-processing; no music bed in mix.
