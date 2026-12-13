---
name: toonworld
description: ToonWorld 3D diorama + 2D cutout studio — locked R3F/EffectComposer visual system, Stages 1-5 story formula & Director word-keyed camera plan, and Stage 7 build/gates/QA references (16:9 & 9:16).
---
# ToonWorld Studio (`toon-world-studio`)

Source of truth: `00-setup/engine/src/styles/toonworld/`.

## Reference Files (Progressive Loading)
- **Stage 5 (Cast, Worlds, Props & Camera Recipes)**: Read `references/toolkit.md` for original character options, worlds, props, and `K(...)` recipes.
- **Stage 7 (Build, Voice Sync, Pre-Render Gates & QA)**: Read `references/pipeline.md` (`timeline.py`, `mix.py`, `check_gates.mjs`, 0.5 fps QA, Judge rubric) and `references/api-index.md` (exact `types.ts`, `camera.ts`, `charparts.ts`, `rig.tsx`, `props.ts`, `worlds.tsx`, `gates.ts` signatures — skip reading full implementation files).

---

## Visual System (Locked Look)

**Strict Originality Rule**: Never copy external kits' characters (`goldman`, `magee`, etc.), storefronts, or props. All characters (`charparts.ts` + per-story `ActorConfig[]`), sets (`kits/worlds.tsx`), and props (`kits/props.ts`) are 100% our original procedural studio assets, powered by the `animated-shorts-kit` engine mechanics:

- **Format**:
  - `9:16` Vertical Short / Reel (`1080×1920`, `30 fps`): word-synced 1–3 word `Archivo Black` lowercase white+black-stroke `ToonWorldCaptions` at `70.3%` height.
  - `16:9` YouTube Long-form (`1920×1080`, `30 fps`): NO subtitles; in-world signs, monitors, and plaques carry story text.
- **Lighting & Post-Processing (`look/` + `render/Video.tsx`)**:
  - `LOOK_RAMP` 5-step soft toon ramp + `patchToon` (`premMacro` painterly variation, `premGround` wall-base contact darkening, `premCookie` dappled sunlight, `gloss` specular/fresnel).
  - `EffectComposer` chain: `AOPass` (half-res SSAO + subject light pool, faces excluded) -> `BloomEffect` -> `InkPass` (distance-faded world outlines, `NOINK` excluded) -> `LensBlur` DOF -> `ToneMappingEffect` -> `ColourEffect` (hue-aware vibrance) -> `GradeEffect` -> `NoiseEffect`.
  - Lighting presets (`tod`): `day`, `golden`, `indoor`, `workshop`, `night`, `space`.
- **Original Expressive Cutout Characters (`chars/`)**:
  - `#fdf9f6` superellipse ball heads, `#2b2920` variable-weight brush-ink outlines (`setInkFlip` keeps lower-right stroke weight on mirrored rigs), `faceLight.ts` sun-following 3D ball shading + analytic hat-brim shadows, 21 expressions (`CUTOUT_EXPRS`), 22 FK/IK acting poses (`ACTS`), `seq()` cross-fades, and `autoGaze`.
- **Rich Architectural Worlds & Props (`kits/`)**:
  - Multi-story storefronts with recessed display bays, scalloped striped awnings (`texStripedAwning`), pilasters, cornices, projecting blade signs, varied upper windows (`texUpperWindow`), opposite-side blocks, distant skyline towers, painted sky dome (`texSkyDome`), dense sidewalk life (hydrants, benches, meters, lamps, trees, retro cars) merged via `mergeGeometries`, and wainscoting/windowed interiors.

---

## Story Formula & Director Shot Plan (Stages 1–5)

Follow the `animated-shorts-kit` 4-step story & director workflow using our original `src/styles/toonworld/` characters, sets, and props:

### 1. Story Formula (`02_STORY_FORMULA.md`)
- **Hook (`0–4 s`)**: ONE sharp sentence, zero preamble, no year/"once upon a time" opener. Built on a contradiction or absurd action:
  - Strange action: *"He paid strangers to push empty carts around his store."*
  - Paradox fact: *"Hanoi paid citizens for dead rats, and ended up with thousands more rats."*
- **Story Arc**:
  1. Someone does something that looks stupid or creates a flawed rule.
  2. Others push back with short quoted character lines (`"Just bring the tails."`, `"No way."`). **Only quoted lines lip-sync (`talk: true`)**.
  3. Escalation gets visibly worse (`Grow in threes`: *"One dropped. Then another. Then all eight."*).
  4. **Pivot & Mechanism**: Show the result FIRST, then explain the logic cleanly in 1–3 sentences with small exact numbers.
  5. **Button**: Twist, karma, or callback ending `0.1–0.5 s` after the last spoken word. Zero goodbye or "subscribe".
- **Pace & Length**:
  - `9:16` Shorts: `45–65 s` (`145–250 words`, `3.3–3.8 wps`, longest pause `<= 0.4 s`).
  - `16:9` Long-form: `2–20 min` (`~150 wpm`), modular multi-beat chapters.
  - Author `script_marked.txt` with `[shotname]` markers before the first word of each beat so `timeline.py` maps exact voice timestamps (`SHOT_REAL`, `T(tl, shot, word)`).

### 2. Director Shot Plan (`plan.md`, `03_CAMERA_GRAMMAR.md`)
Before editing `takes.ts`, write a crisp **Director Shot Plan**:
- **Travel Between Subjects Instead of Cutting**: Average shot length `3.4–5.0 s`; camera moving `> 77%` of the time; zero dead static holds.
- **Word-Synced Keys**: Every beat (`Take`) opens on key 0 (`at: SHOT_REAL.<beat>`) and uses `K(T(TIMELINE, '<shot>', '<word>'), sub, size, az, el, fov, {move, dur, push, ...})` to push in on reactions (`53%` push-ins), pull back to reveal (`22%` pull-backs), and `arc` / `pullpush` between characters and hero props (`'prop:<name>'`, `'arms:<who>'`, `['a', 'b']`) on the exact spoken word!
- **3/4 Eye-Level Camera Angles**: Keep street/interior azimuths angled `15°–55°` (`az`) with `el` `4°–10°` so architectural relief, awnings, depth layers, and cast shadows read clearly — never flat `az: 0` wall shots!
- **Document per beat**: `shot | t0..t1 | world + tod | cast paths & poses (walkSeg / carOn / seq / autoGaze) | props (PROPS) | camera keys K(T(...)) + move + size | sfx`.
- **Mandatory Storytelling & Camera Guardrails (Every Future Video)**:
  - **Every sentence = visible act**: Stage new physical actions, props, or set beats per sentence (never static talking heads). Keep `talk: true` across the *entire* spoken character quote/line, not just the first phrase.
  - **Word-key precision**: Verify `T(TIMELINE, shot, word)` targets a unique word in that shot (never an earlier `"the"`/`"a"`). Use `sy` negative (`-0.06..-0.14`) in `9:16` outdoors so the frame rises onto landmarks instead of tilting down onto empty dark road.
  - **Enclosed interiors & clean props**: Interior ceilings/walls extend past `z = +12.5` so pull-backs never show sky; separate kiosks/signs/papers cleanly so no props overlap faces or signage.
  - **Physical continuity**: Vehicles that drive off-frame stay gone; carried/handed props transfer hand-to-hand at hand height (never slide on the floor); characters boarding vehicles vanish inside before the vehicle moves.
  - **Verify `rig.tsx` poses**: Check `ACTS` before assigning (`aim` = hands on chest; `flex` = double-biceps raised hands; use `shrug` + `worried` + `sweat` for caught/worried characters and `point`/`cross` for accusers/officers).
