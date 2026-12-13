---
name: stickman3d
description: Consolidated skill for stickman-3d-studio covering Flat 2D Ink Stickmen in Painted 3D Worlds Visual Identity, Bans, and Stages 1-5 Script & Planning. Read references/toolkit.md in Stage 5 and references/pipeline.md in Stage 7 after "start".
---
# Stickman 3D Style & Production Guide (`stickman-3d-studio`)
Source of truth: `00-setup/engine/src/styles/stickman3d/tokens.ts` and `kit.tsx`.

> **Lazy-loaded references:**
> - **Stage 5 (Shot & Asset Plan):** Read [`references/toolkit.md`](references/toolkit.md) for the full `src/styles/stickman3d/kit.tsx` cast, sets, props, lighting presets, FX, and camera recipes.
> - **Stage 7 (Build after `"start"`):** Read [`references/pipeline.md`](references/pipeline.md) for voice prep, alignment, instant face/pose word sync, `Stickman3DCaptions`, `timeline.json` schema, SFX mix, static validation, QA, render, credits, and publishing kit.

---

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

---

## Writing & Planning (Stages 1–5)

### Topics (Stage 1)
Strong topics follow **"sounds fake / absurd rule → broken → weird consequence → real clever mechanism → satisfying button"**:
- Real-world engineering quirks (spacecraft rules, submarine systems, aviation interlocks)
- Clever historical/modern schemes, hidden institutional rules, bizarre legal loopholes
- Check `02-videos/_ledger-stickman3d.md` to avoid repeats.

### Research (Stage 2)
Verify the exact real-world mechanism step-by-step (cause -> physical/logical chain -> real outcome) and check every fact/number/date. Frame fiction clearly as a story if fictional.

### Format & Script (Stages 3–4)
- **9:16 Vertical Short / Reel (`30–90 s`, ideal `52–62 s` = `145–170 words`)** or **16:9 Long-form (`2–20 min`)**.
- Tone: third-person present-tense narration, dry and confident, with 1–3 short quoted character lines delivered deadpan.
- **8-Beat Arc (for 60s Short; expand chapters proportionally for 16:9)**:
  1. **Hook (0–4 s)**: Paradoxical rule/claim; show the punchiest visual immediately.
  2. **Rule / Setup (4–10 s)**: Establish world, authority, and stakes.
  3. **Skeptic (10–15 s)**: Relatable character dismisses it with a deadpan quote.
  4. **Action (15–20 s)**: Someone breaks the rule / does the thing anyway.
  5. **Weird Consequence + Escalation (20–30 s)**: Strange visual payoff + authority arrives.
  6. **Pivot (~30 s)**: Ask the viewer's question out loud (`"But how...?"` / `"You see..."`).
  7. **Mechanism (30–50 s)**: Step-by-step real explanation — **every clause = one distinct visual** (cross-section, exploded view, macro, screen reveal).
  8. **Button (50–60 s)**: Tie back to the hook on a wide moving shot + end-frame iris stamp.
- **Writing Rules**:
  - Every sentence must be **filmable** (concrete nouns and physical actions). 6–14 words per sentence, contractions welcome, put the most visual noun at the end of the sentence (where the cut & caption land).
  - `script_spoken.txt`: spell out every number, unit, and acronym exactly as spoken.

### Shot & Asset Plan (Stage 5)
Read [`references/toolkit.md`](references/toolkit.md) for the exact cast, set, prop, lighting, FX, and camera options.
**100% Procedural in Three.js + Remotion** (zero image/model downloads needed; only the **voiceover** is required in Stage 6).
Split narration into **clauses** (1 clause = 1 shot, `1.2–3.0 s`). For each shot list:
`shot# | t_est | clause | set + lighting preset | cast + pose + face swaps | camera move + transition | SFX`.

> **Stage 7 Build:** Once the user says `"start"`, read [`references/pipeline.md`](references/pipeline.md) and execute steps in order.
