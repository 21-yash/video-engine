---
name: science-style
description: Locked Kurzgesagt-inspired flat-geometric look, color themes, motion curves, smart hybrid caption rules (16:9 vs 9:16), and science SFX design rules for science-explainer-studio.
---
# Science Style Rules
Source of truth: `MASTER-PROMPT.md` §3B + `00-setup/engine/src/styles/science/tokens.ts`.

## Visual Identity
1. **Rich Flat Geometric Worlds (3-Layer Depth)**: deep gradient backdrops (`cosmos`, `bio`, `quantum`, `earth`), subtle twinkling stars, `ZoneAtmosphere` color-temperature shifts per chapter, `ParallaxLayer`/`ParallaxSvg` (`depth < 1` distant structures, `depth > 1` foreground bokeh via `DepthMotes`), and crisp bold vector shapes (solid color-blocking + rim highlights + soft outer halos, not thin wireframes on a blank grid).
2. **Hero-First Choreography (No Blank-Canvas Starts)**: NEVER land the camera on an empty backdrop waiting for small elements to pop in. The chapter's hero object enters **large in front of the camera** (`HeroGroup` / `HeroStage` at `1.5x–2.0x` scale or tight camera close-up `z: 1.45–1.8`), then settles onto its canvas spot as supporting elements weave around it.
3. **Full-Frame Composition & Visual Variety (No Cookie-Cutter Boxes)**: Fill `70%+` of the active `9:16` frame (`900–980 px` wide heroes) — avoid shrinking every scene into the same small rounded-square box in the middle third of the screen. Alternate layouts every beat (full-bleed ocean/landscape cutaways, side-by-side duels, macro molecule spotlights, optical zoom dives, real-world anchors).
4. **Real-World Anchors & Side-by-Side Comparisons**: Never rely on abstract diagrams alone — anchor abstract physics with stylized real-world objects (iceberg `90% below / 10% above`, glass of water, burst bottle/pipe, human scale). Whenever comparing two states/densities/values (`1.000` vs `0.917`, before vs after), place both **side-by-side in one single high-impact frame**.
5. **Literal Physical Action, Environmental Grounding & Sequential Focus Pulling (`FocusSpotlight`)**:
   - Act out the narration literally and spotlight named parts on cue: if cooling/heating, show a **true continuous color/temperature gradient (`0 °C -> 4 °C`)**; if shrinking/weighing down, physically compress the block; when naming actors (`Oxygen` vs `Hydrogen`), label (`O`, `H`) and pulse-highlight each actor on its spoken word.
   - **Sequential Focus Pulling (`FocusSpotlight`)**: When a scene has 2–3 sub-mechanisms mentioned sequentially (e.g., air mixture -> pressure dial -> mountain jump, or eardrum -> engine stall), NEVER leave all of them sitting equal-sized in a static grid. Pull each active panel **front-and-center in front of the camera (`1.45x–1.75x`)** as it is narrated while inactive siblings step back (`dimmedScale`, `dimmedOpacity`).
   - **Literal Environmental Grounding**: Never draw "ground", "ocean", or "sky" as bare flat colored slabs — build recognizable layered terrain (grass, hills, trees, soil/rock strata), wave basins, or sky domes that visibly react when impacted (e.g., green terrain scorching to glowing crimson/amber when UV beams hit).
   - **Every Pivot Sentence Gets Its Own Frame**: Never hold a previous metaphor across a distinct narrative pivot sentence (e.g., *"Instead, the chaos depends on one huge twist"*). Give every pivot its own visual beat/emblem before transitioning to the split/consequence.
   - **Continuous Timer SFX**: Any visible countdown or timer must pair with rhythmic multi-tick `tick` cues across its full duration in `timeline.json` (not just one lone tick).
6. **Continuous Camera & Scale**: one continuous world per chapter (`ScienceWorldCam`). Never hold a nearly static camera for `4+ s` — keep continuous drift/push (`10–18%` zoom or `±1.5°` tilt), multi-step scale dives (`z: 0.88` → `z: 2.0`), and direct zoom-ins onto whichever element is currently being discussed. Never leave `> 0.8 s` of empty space before a zone's hero appears.
7. **9:16 Vertical Layout & Mobile Legibility Floor**:
   - **16:9 Long-form**: NO full subtitles. Communicate via `BadgeLabel`, `FormulaCard`, `NumberCounter`, `BarCompare`, `MythVsFact`, and diagram annotations.
   - **9:16 Vertical Shorts / Reels**:
     - **Top Callout Band (`y_screen ≈ 170–290 px`)**: Place `BadgeLabel` / `FormulaCard` / `MythVsFact` at the TOP safe zone so callouts never collide with `ShortCaptions` below. Keep max 1 concise callout per beat.
     - **Middle Hero Stage (`y_screen ≈ 320–1260 px`)**: Massive `900+ px` hero visuals filling top-to-caption space without empty dead zones.
     - **Caption Band (`bottom: 360px`, `right: 130px` clear)**: `ShortCaptions` sits around `72–80%` frame height — safely above Shorts/Reels bottom UI — and chunks **at phrase/pause boundaries** (punctuation, `breakAfter`, `>=85ms` pauses, clause starters), never arbitrary mid-phrase 3-word cuts.
     - **Mobile Phone Font Sizes**: Headlines `42–56 px`, sub-labels `26–32 px`, in-SVG labels `36–54 px` (ban tiny `18 px` labels unreadable on phones).

## Bans
- No archival sepia paper, no scratchy film grain, no redaction tape, no gore.
- No hard-cut slideshows without a camera glide or `WarpFlash`.
- No blank-canvas waiting rooms (> `0.8 s` empty grid) or slide-deck card stacking in 9:16.
- No cluttered paragraphs on screen — max 4-8 words per badge/card.
- No raw unstyled screenshots or watermarked stock images.
- No music bed in the mix (viewer adds music later using `<slug>-voiceover-trimmed.mp3`).

## Motion Numbers
- Spring `pop`: `{ damping: 14, stiffness: 220, mass: 0.7 }` (badges, icons, orbs)
- Spring `snappy`: `{ damping: 18, stiffness: 300, mass: 0.5 }` (captions, pills, ticks)
- Hero-to-canvas settle: `0.55 - 0.85 s` ease-in-out from `1.5x–1.9x` close-up to `1.0x` resting spot + subtle continuous float.
- Camera glide: `0.45 - 0.85 s` ease-in-out `(0.65, 0, 0.35, 1)` + continuous `10–18%` push/drift per beat.
- Bar / arrow / wave reveal: `0.45 - 0.8 s` ease-out cubic.
- `WarpFlash` chapter transition: `0.45 s` radial energy pulse (fire only after previous beat's cards are clear of the frame).
