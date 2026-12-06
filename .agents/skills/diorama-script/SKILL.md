---
name: diorama-script
description: Stages 1-5 of story-diorama-studio - human-interest/ironic/hidden-system story ideas, factual research, 16:9 vs 9:16 format/length selection, tight visual-gag narration script, and 2.5D diorama shot plan.
---
# Writing for `story-diorama-studio`

## Topics (Stage 1)
Best topics reveal **a weird real-world loophole, hidden system, workplace absurdity, cultural quirk, historical irony, or psychological trap** with strong characters, locations, and visual metaphors:
- "The [Country/Company] Loophole Nobody Talks About"
- "Why [Ordinary System] Secretly Punishes You"
- "The Job Where You Get Paid To [Absurd Action]"
- "How [Clever Trick] Backfired On Everyone"
Check `02-videos/_ledger-diorama.md` to avoid repeats.

## Research (Stage 2)
Verify real facts, dates, laws, salaries/numbers, cultural context, and named examples. Identify concrete **props and places** (doors, offices, calendars, bills, devices, signs) so every line has an in-world visual realization.

## Format & Script (Stages 3-4)
- Pace: ~150-165 words/min (`~2.7 words/s`, punchy, third-person present-tense, dry and confident with 1-3 deadpan quoted character lines).
- **8-Beat Story Formula (PDF §9, `145–170` words for `52–62 s` Shorts)**:
  1. **Hook (0–4 s)**: Paradox or counter-intuitive statement; show the most visual moment within `1.5 s`.
  2. **The Rule / Setup (4–10 s)**: Establish world, authority, and stakes.
  3. **The Skeptic (10–15 s)**: Character dismisses the rule with a short quoted line.
  4. **The Action (15–20 s)**: Someone does the thing anyway.
  5. **Weird Consequence + Escalation (20–30 s)**: Strange visual result + authority arriving.
  6. **The Pivot (~30 s)**: Ask the viewer's question out loud or `"You see,…"`.
  7. **The Mechanism (30–50 s)**: Explain the real logic step by step — **each clause = one distinct visual** (exploded view, follow-the-prop, macro, cross-section, in-world screen).
  8. **The Button (50–60 s)**: Final consequence tying back to / answering the hook; end on a wide, moving shot.
- **16:9 Long-form (2-20 min)**: Chapter-driven 2.5D/3D diorama episodes (`## Chapter 2 - ...`) using multiple rooms/locations, time jumps, and visual metaphors without full subtitles.
- **Writing & Clause-to-Shot Rules**:
  - Every sentence must be **filmable** (`6–14` words, contractions, no abstract filler, most visual noun at the end of the sentence).
  - Split narration into clauses (`1.6–2.2 s` average, `<= 3.5 s` max); **every clause gets its own shot** mapped to a visible character reaction, prop action, lighting shift, or camera move.
  - Lock ONE character style (`2D` or `3D`) and fixed cast silhouettes/colors for the entire video.
  - `script_spoken.txt`: spell out every symbol/number/acronym cleanly as spoken (`"$4,850"` -> `"four thousand eight hundred fifty dollars"`).

## Shot & Asset Plan (Stage 5)
**100% Procedural by default**: Every room, character, light cone, clock, calendar, breaker panel, and phone/monitor UI is built from reusable presets (`presets.ts` + `kit.tsx` + color-variant props). Only the **voiceover** is required in Stage 6.
`Video.tsx` should ONLY declare *what happens* per shot (mood, locked character style, cast presets, color-variant props, pose/expression cues, camera move preset, transition in, timing) — never hand-coded boilerplate.
For each beat write a full shot-table row:
`tc | purpose | size/angle/lens | subject + pose/acting preset (no narrator lip-sync) | camera move preset + transitionIn | rack focus | room mood + props (w/ color variants) | key-word expressions | sound cue`.
