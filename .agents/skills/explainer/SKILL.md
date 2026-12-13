---
name: explainer
description: Consolidated skill for explainer-shorts-studio covering One-Continuous-Take Cel-Inked 3D Explainers (Normal+ID InkPass, diagonal-hatch cutaways, scale ladder L0-L3, pop-up category labels, animated gauges/counters, and loop endings) plus Stages 1-5 Script & Planning. Read references/toolkit.md in Stage 5 and references/pipeline.md in Stage 7 after "start".
---
# Explainer Shorts Studio (`explainer-shorts-studio`)
Source of truth: `00-setup/engine/src/styles/explainer/tokens.ts` and `kit.tsx` (distilled from `00-setup/references/new style/explainer-shorts-kit` + `coded-3d-shorts-with-claude.pdf`).

> **Lazy-loaded references:**
> - **Stage 5 (Shot & Asset Plan):** Read [`references/toolkit.md`](references/toolkit.md) for the `src/styles/explainer/kit.tsx` sets, props, cast, particles, labels, counters, gauges, icons, and camera recipes.
> - **Stage 7 (Build after `"start"`):** Read [`references/pipeline.md`](references/pipeline.md) for voice prep, alignment, `ExplainerStage`, `timeline.json` SFX mix, `validate_film.mjs`, `check_video.py`, 0.5 fps QA, Judge rubric, and delivery.

---

## Visual Identity & Ten Non-Negotiable Rules
1. **One Continuous Camera Take**: **Zero hard cuts** until the last 10–15% of runtime (`>= 85%` mark), max **3 hard cuts total**. Scene changes are camera moves (`push-in`, `pull-back`, `travel`, `dive-through`, `tilt`, `follow`).
2. **One Idea Per Beat**: Every beat shows the exact noun + verb + surprise the voice names. Hero object is highest contrast; background is quiet (`diagram_wall`, `teal_street`, or `room_enclosure`).
3. **Continuous Voiceover (`~2.9 w/s`)**: No pauses `> 0.25 s`. Target `215–260` words (`75–90 s` for 9:16 shorts; proportional chapters for 16:9). Short sentences (4–12 words) with `"So ... / But ... / Now ..."` connective grammar.
4. **Calm Low-Centre Captions (`9:16` only)**: 1–2 words at a time (up to 3 short function words), white `#ffffff` `Poppins` SemiBold/Bold, subtle dark edge + soft drop shadow, centred at `~70%` height. **Zero bounce**, zero box. Auto-hidden in `16:9`.
5. **Loud Pop-Up Term Labels**: Heavy rounded display font (`Fredoka` / `Lilita One`), `#2a1a1a` outline + drop shadow, colour-coded by 6 categories (`object` `#f6c744`, `process` `#f58a1f`, `danger` `#e03a2f`, `safety` `#7ed957`, `tech` `#3aa0e8`, `special` `#ff7aa8`). `~12–16` per short (one every `~5.3 s`), **never two at once**, `>= 2.5 s` apart, 8-frame (`60 fps` eq.) back-out pop-in.
6. **Physical Mechanisms & Nine Visual Verbs**: Show cutaways with 45° diagonal hatch (`makeHatchMat`), moving gauges with overshoot needles, 3-step discrete counters with unit below, force/motion arrows, red `X`, red `?`, stopwatch (`<1 ms`), rewind `<<`, starburst, blinking cartoon eyes, thought-bubble pictograms, green checkmarks, and in-frame analogies (cork bottle, football).
7. **Scale Ladder (`L0–L3`)**: Move one rung at a time (`L0` street/room → `L1` hero object → `L2` sub-assembly → `L3` macro/interior), except `dive-through` through removable glass/panels. Change scale about every 6 s; **zero dead static seconds**.
8. **Flat 3-Tone Cel + Normal/ID/Depth Ink Pass**: Upper-left key light, soft offset ground blob shadows, subtle 3–5% painted grain, crisp `#1c1a24` ink lines separating every object ID, surface normal crease, and depth jump. No DOF blur, no vignette, no bloom.
9. **Stand-In Cast (Structure B)**: `6.5–7` heads tall 3D cel-inked people, **unique top colour per recurring role**, `<= 3` on screen, tiny dot+line faces (`< 8%` height), posture acting (no lip-sync). Structure A uses no people (only cartoon eyes if needed).
10. **Intentional Loop**: Last frame matches first frame (`camera.toPos / toLook == shot[0].fromPos / fromLook`), and last spoken line flows grammatically into the first line (`"... again."` → `"This is not a ..."`).

## Bans
- Never copy reference scripts, characters, layouts, or the `@codebruh` watermark (use your own channel handle printed discreetly inside the world at 20–35% opacity).
- No greeting, no `"in this video"`, no `"did you know"`, no year opener, no end-card/CTA.
- No hard cut before 85% runtime; no two simultaneous labels; no label `< 2.5 s` after the previous; no camera teleport without `hardCut`; no music bed in mix.

---

## Story & Planning Workflow (Stages 1–5)

### Pick One Structure
- **Structure A — Mechanism Explainer (`"This is NOT a X"`)**: Misnomer hook + red `X` → separate parts + measuring tools → right term → cutaway + counter-intuitive reframe → escalation gauge/counter → hidden problem (`?`) + analogy → aftermath sequence → cycle loop (`"... again."`). Set: `diagram_wall`.
- **Structure B — Problem-Patch Chain (`"Why your X ..."`)**: Vulnerable scenario hook (`"If you leave..."`) → `want → naive solution → HOLE → PATCH (1 label) → new HOLE → PATCH...` alternating `But <hole>. So <patch>.` 6–8 times, escalating villains from passer-by to night crew → spectacle climax (last 10–15%, up to 3 hard cuts) → empty pedestal loop. Set: `teal_street` / `machine_street`.
- **Structure C — Room/Enclosure Build (`"Build the perfect home for X"`)**: Room corner + cabinet/enclosure (`room_enclosure`) that starts empty and fills item-by-item behind white puff bursts, with thought-bubble pictograms, green checkmarks, floating dimensions, twist + rewind, and loop back to empty setup.

### Script & Shot Plan Rules (Stages 4–5)
- `script_spoken.txt`: `215–260` words (for 75–90s 9:16), expand all numbers/units cleanly (`"thirty-four thousand P S I"`).
- Stage 5 `assets.md`: List every shot (`id | t0..t1 | rung | move | subject | label/counter/icon | actors/props | tod`), checking against `02-videos/_ledger-explainer.md` to vary topics, worlds, and mechanics.
- Once the user replies `"start"`, read [`references/pipeline.md`](references/pipeline.md) and build in `00-setup/engine/src/videos/<slug>/`.
