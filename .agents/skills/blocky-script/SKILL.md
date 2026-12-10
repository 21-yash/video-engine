---
name: blocky-script
description: Stages 1-5 of blocky-story-studio - absurd "In this world/town..." premises, rival chant wars, real-fact-as-a-game stories, fast ~3.6 wps scripts, and 15-shot-code 3D plans.
---
# Writing for blocky-story-studio

## Topics (Stage 1)
Deliver 3 themed sections (or 10 numbered ideas total across them) matching `02-videos/_ledger-blocky.md` (no repeats):
- **A. Rival Factions / Chant War (`FEUD` format)**: Two colour-coded sides with shouted 1–4-word original catchphrases, a forbidden friendship, an escalation showdown, a `[SILENCE]` beat, and a twist where the authority figure accidentally says the *other* side's chant + `"Comment X or Y"` Part 2 CTA.
- **B. Real Fact Told as a Video-Game World (`FACT_GAME` format)**: Biology, school, jobs, history, or nature retold literally & innocently as a game race/challenge, with a `stat_card`, `"3… 1…"` countdown, roll-call hazards, victory, and a hard cut to a one-image twist reveal (`REVEAL_ROOM` + clipboard/sign) ending on a confused question.
- **C. Underdog POV with a Reveal (`POV` format)**: First-person narrator who hilariously misreads their own situation until the final 3–5 s recontextualises everything.

Every idea must state:
1. One-line premise starting `"In this world…"` or `"In this town…"`
2. One-line twist ending (recontextualising everything in one visual)
3. Original chant/catchphrase pair (if `FEUD`)

## Research (Stage 2)
For `FACT_GAME` or real-world premises, verify all facts, odds, and numbers cleanly. Keep comedy PG (adult subtext implied innocently, never explicit, no gore, no real brands/people).

## Format & Script (Stages 3–4)
- **9:16 Short / Reel (primary)**: `30–45 s` (or up to `60–90 s` if requested). Target **~3.6 words/second** (~215–225 wpm; fast, crisp, pauses <= 0.7 s except the single `[SILENCE]` beat).
- **16:9 Long-form**: `2–20 min` episodic/anthology or extended blocky story (~150 wpm).
- **Scripting Rules**:
  - Open with `"In this town…"` or `"In this world…"`.
  - Short punchy clauses (3–9 words per sentence). Present-tense 3rd person (`FEUD`) or 1st-person POV (`FACT_GAME`/`POV`).
  - Use **4+ joke devices** per reel: world-rule opener, rule of three with absurd 3rd item (`LOW_GAG`), environmental sign/paint gag, chant drops (4–6×), roll call (`"Racer 42? Gone. Racer 12? Cooked."`), `stat_card` HUD, skipped-2 countdown (`"3… 1…"`), `[SILENCE]` beat before twist, slow-open twist, question-ending twist (NEVER explain the twist!), channel chant callback, or comment-war CTA (`FEUD` only).
  - Write `script.md` (beat sheet + clean VO + shot list + voice direction) and `script_spoken.txt` (exact spoken words, numbers/acronyms spelled out, `[CHANT A]` / `[CHANT B]` / `[SILENCE]` noted in `script.md` only).

## Shot & Asset Plan (Stage 5)
**100% Procedural in Three.js + Remotion** (only voiceover needed in Stage 6).
Map every sentence/chant to a `BlockyShotCode` (`HOME_WIDE`, `CHANT_MCU`, `FACEOFF_2SHOT`, `LOW_GAG`, `NIGHT_SIGN`, `INTRO_CU`, `SECRET_SPOT`, `AUTHORITY_FULL`, `ARMIES_MARCH`, `CROWD_CHANT`, `HEROES_CENTRE`, `SIGN_CHANGE`, `TWIST_ECU`, `TUNNEL_FPV`, `REVEAL_ROOM`), set, lighting preset, face decals, and transitions (`glitch`, `impact_bw`, `flash_color`, `goal_swallow`). Ensure hook `<= 2.2 s` and twist starts by `<= 82%` of runtime.
