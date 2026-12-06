---
name: science-script
description: Stages 1-5 of science-explainer-studio - curiosity topic ideas, scientific research, 16:9 vs 9:16 format/length selection, analogy-rich narration script, and 100% procedural SVG/Remotion visual shot plan (no real photos required).
---
# Writing for science-explainer-studio

## Topics (Stage 1)
Strong topics spark instant curiosity ("Wait — why DOES that happen?"), have a clear visual mechanism you can animate (atoms, orbits, waves, cells, scale), and contain at least one surprising number or busted myth.
Formulas that work well:
- "Why [Everyday Thing] Shouldn't Work (But Does)"
- "What Happens If [Extreme Scenario]?"
- "The Hidden Physics / Biology Inside [Common Object]"
- "Why You Can't [Intuitive Myth] — The Real Science"
- "How [Tiny Mechanism] Powers [Massive Effect]"
Check `02-videos/_ledger-science.md` to avoid repeats.

## Research (Stage 2)
Search pattern: `<topic> mechanism`, `<topic> NASA OR NIH OR Nature`, `<topic> common misconceptions`, `<topic> scale numbers units`.
Verify:
- Cause-and-effect steps (Step 1 -> Step 2 -> Step 3) so animations show *how* it works, not just trivia.
- Exact units & orders of magnitude (nanometers, light-years, Kelvin, joules, milliseconds).
- Misconceptions: identify 1-3 popular myths to bust with `MythVsFact`.
- Uncertainty: if scientists still debate something (e.g. quantum interpretation, dark energy), state it honestly.

## Format & Script (Stages 3-4)
- Pace: ~150 words/min.
- **16:9 Long-form (2-20 min)**:
  - Cold open (0-10 s): provocative question or sensory shock ("Right now, billions of neutrinos are passing straight through your thumb.").
  - Analogy bridge: introduce a relatable everyday picture before naming the jargon.
  - Chapter headers (`## Chapter 2 - Inside the Cell`) every 45-90 s (do not read headers aloud).
- **9:16 Vertical Shorts / Reels (30-90 s)**:
  - Zero throat-clearing: frame 1 is a bold hook in < 3 s ("If the Sun vanished right now, you wouldn't notice for 8 minutes.").
  - Tight 3-beat structure: Hook (0-5s) -> Mechanism/Visual twist (5-45s) -> Payoff/Scale reveal (last 10s).
- Every 10-20 s include a concrete visual trigger word: a scale/size (`ScaleRuler`), a number (`NumberCounter`), a comparison (`BarCompare`), a myth (`MythVsFact`), an orbit/atom (`OrbitRing`/`AtomModel`), or a formula (`FormulaCard`).
- `script_spoken.txt`: expand EVERY symbol, unit, acronym, and formula into exact spoken words (`"H2O"` -> `"H two O"`, `"300,000 km/s"` -> `"three hundred thousand kilometers per second"`, `"E=mc^2"` -> `"E equals M C squared"`).

## Shot & Visual Plan (Stage 5)
**100% Procedural by default**: Gemini builds every visual directly in Remotion (`kit.tsx` + custom flat-vector SVG shapes).
Do NOT request real web photos or image downloads from the viewer. Only the **voiceover** is needed in Stage 6.
For each beat write: `mm:ss (est) | spoken words | procedural visual + kit component | camera move`.
