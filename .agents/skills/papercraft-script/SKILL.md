---
name: papercraft-script
description: Stages 1-5 of papercraft-studio - storybook, historical, fable, science-journey, or architectural diorama topic ideas, factual research, 16:9 vs 9:16 format selection, visual pop-up script, and shot/reference-image plan.
---
# Papercraft Studio Script Guide (Stages 1-5)

## Stage 1: Topics (10 ideas)
Check `02-videos/_ledger-papercraft.md` to avoid repeating themes, palettes, or structures. Suggest 10 vivid stories suited to miniature pop-up diorama storytelling:
- Journeys & Voyages (Odyssey islands, Silk Road caravans, Magellan's strait, Antarctic crossing)
- Living Worlds & Systems (how a medieval castle town wakes up, a coral reef food web, a Mars dome colony, an ancient harbor)
- Fables & Turning Points (the lighthouse that saved a fleet, a hidden mountain railway, a clockwork village)
Each idea names the **Mood Preset** (`day`, `golden-hour`, `dusk`, `night`, `snow-bright`, `aquatic`, `mist`, etc.) and **Hero Landmark**.

## Stage 2: Research
Verify real dates, geography, architecture, flora/fauna, numbers, and narrative beats. Keep sources ready for `<slug>-credits.txt`.

## Stage 3: Format & Length
Offer:
- `16:9` YouTube Long-form (`2 min` to `20 min`) — scenic glides, chapter beats, `PapercraftCardOverlay` title/location tabs, no subtitles.
- `9:16` Vertical Short / Reel (`30 s` to `90 s`) — brisk 3–5 shot pop-up arc, tighter `closer916` framing, `PapercraftCaptions` above bottom safe zone.

## Stage 4: Script (`script.md` + `script_spoken.txt`)
- Write rhythmic, visual narration (`~2.5 wps` for atmospheric 16:9; `~2.8–3.2 wps` for 9:16 Shorts).
- Every sentence/beat corresponds to a physical pop-up reveal (`hinge` rise), camera glide, mood shift, or actor walk across a built landmark.

## Stage 5: Shot, Reference Image & Asset Plan (`assets.md`)
Plan each shot (`t0..t1`, `mood`, `palette`, `regions`, `pieces`, `actors`, `camera`, `life`) and ask the user whether they want:
- **Option A — Reference Concept Sheet + Cutouts first** (recommended for rich custom worlds/characters): generate 1–3 concept frames + optional character/prop sheet via Antigravity's `image-generator` (or user-provided Google Flow images), inspect them together, then slice cutouts with `extract_cutouts.py` before Stage 7 build.
- **Option B — 100% Procedural Cardstock**: build all sets, landmarks, and articulated card actors purely in code (`sets.ts` + `characters.ts`).
