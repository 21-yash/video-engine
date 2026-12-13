---
name: blocky
description: Consolidated skill for blocky-story-studio covering RoundedBoxGeometry Toy-World 3D Visual Identity, instant face decals, 5 lighting presets, originality rules, and Stages 1-5 Script & Planning. Read references/toolkit.md in Stage 5 and references/pipeline.md in Stage 7 after "start".
---
# Blocky Story Studio Style & Production Guide (`blocky-story-studio`)
Source of truth: `00-setup/engine/src/styles/blocky/tokens.ts` and `kit.tsx`.

> **Lazy-loaded references:**
> - **Stage 5 (Shot & Asset Plan):** Read [`references/toolkit.md`](references/toolkit.md) for the full `src/styles/blocky/kit.tsx` cast, sets, 15 shot codes, 5 lighting presets, transitions, and overlays.
> - **Stage 7 (Build after `"start"`):** Read [`references/pipeline.md`](references/pipeline.md) for voice prep, word alignment, word-synced face decal snaps, `BlockyCaptions` karaoke/chant timing, `timeline.json` schema, SFX mix, static validation, QA, render, credits, and publishing kit.

---

## Visual Identity
1. **Blocky Toy-Avatar Characters (`characters.ts`)**:
   - **Unit `u` = head width (`1.0`)**, total height `5 u`: Head (`1.04 × 1.0 × 1.0`), short neck stub (`0.5 × 0.18 × 0.5`), Torso (`2.0 × 2.0 × 1.0`), Arms (`0.94 × 2.0 × 0.94`, rigid shoulder pivot, 2 stacked blocks for subtle mid-arm crease, 72% sleeve / 28% skin), Legs (`0.96 × 2.0 × 0.98`, rigid hip pivot, 85% pants / 15% 2-tone shoe with white sole & 3 lace stripes).
   - **Always `RoundedBoxGeometry`** (bevel radius ~8%, 3–4 segments) — NEVER hard-edged `BoxGeometry` or flat `MeshBasicMaterial`. Bevel edge highlights are the signature look.
   - **Original Craft Toy Silhouette (`characters.ts`)**: Keep appealing beveled blocky proportions (`RoundedBoxGeometry` ~8% bevel radius, `5 u` total height) with rich 3D garment layers (`hoodie` draped hood + pocket, `jacket` lapels, `uniform` epaulettes & belt buckle, `coat` skirt, `suit` tie, `sweater`, `vest`, `overalls`, `apron`), sculpted cuff rings, hand thumbs, side ears, and 3D accessories (`glasses`, connected `headphones` headband, `backpack`, `scarf`, `satchel`, `mustache`, `freckles`, `blush`, `build`).
   - **Natural Purposeful Motion**: Animate characters smoothly when speaking, arguing, walking, reacting, or idle (weight shifts, eye glances, head nods, `moveTo` smoothstep walk-and-arrive gait, `talk_gesture`, `argue_lean`, `point_jab`, `chant_pump`, `shrug`, `gasp_recoil`, `think_chin`, `paint_brush`, `nod_agree`). Never leave background crowds frozen like static mannequins.
2. **Instant-Swap Printed Face Decals (`textures.ts`)**:
   - 13 expressions (`neutral | smile | grin | wink | angry_shout | stern | worried | shocked | o_mouth | sweat_shock | smug | blink | baby_happy`) on a decal plane `0.003 u` in front of the head. Expressions **snap** on the exact motivating word with zero in-between morphs.
3. **Filled Multi-Layered Sets & 5 Lighting Presets (`sets.ts`, `lighting.ts`)**:
   - 6 sets: `town_road`, `grass_field`, `secret_spot`, `suburban_house`, `ribbed_tunnel`, `hospital_room` with sidewalks/curbs, multi-story shops, illuminated windows, streetlamps, planters, benches, trees, animated hospital ECG monitor, and distant horizon skylines/hills strictly at `z <= -36` (never intersecting playable ground at `z >= -28`).
   - 5 presets: `DAY` (45° warm key + blue hemi + sky gradient + clouds), `GOLDEN` (low 15° orange rim + peach/teal hemi), `NIGHT` (cool `#9FB8FF` key + near-black navy sky), `TUNNEL` (crimson points + white headlight + maroon fog), `CLINIC` (high-key top soft area + cool grey hemi).
   - **Postprocessing (`post.ts`)**: `RenderPass -> SSAOPass -> BokehPass (close-ups only, shot.dof=true) -> UnrealBloomPass -> GradeGlitchPass -> OutputPass`.
   - **3D-Only Brightness Grade**: Apply `0.82` multiply to the 3D WebGL layer (`0.95` in high-key `CLINIC`) so post-free white captions pop at full `255` brightness.
4. **Slow Continuous Camera + Fast Cuts**:
   - Slow drift/push-in (`0.1–0.3 u/s`) with handheld shake (`0.025 u` @ ~6 Hz) on `CHANT_MCU` / `CROWD_CHANT`. Cuts land on sentence starts or chant onsets (`~2.0–2.5 s` average shot length; hook `<= 2.2 s`; twist by `<= 82%` runtime).
   - 4 transitions: `glitch` (3-frame RGB split + 2px jitter), `impact_bw` (2-frame B/W threshold + radial speed lines + white flash), `flash_color` / `flash_white`, and `goal_swallow` overlay.
5. **Format Text Rules**:
   - **9:16 Vertical Shorts / Reels**: Render `BlockyCaptions` centered horizontally at `69%` frame height (`y ≈ 1325 px`), `#141619` at 92% box, 12px radius, bold ~52px text, **1–3 words**, instant swap (NO pop/bounce animation), current spoken word `#F8F30C` yellow (`#E1335D` danger/shock, `#4CD964` success), or ALL-CAPS team colour on `chantCaption`.
   - **16:9 Long-form**: NO full subtitles (`BlockyCaptions` auto-hides in landscape); communicate through in-world signs, shop fronts, clipboards, and overlays.
6. **Originality Rules**:
   - Never use real game/platform trademarks, logos, or UI. Never reuse reference names/chants (`Leo`, `Nora`, `Theo`, `HUSS`, `ALMOST`, `@pixelatepast`). Always invent an original team pair, chants, and colour contrast.

---

## Writing & Planning (Stages 1–5)

### Topics (Stage 1)
Deliver 3 themed sections (or 10 numbered ideas total across them) matching `02-videos/_ledger-blocky.md` (no repeats):
- **A. Rival Factions / Chant War (`FEUD` format)**: Two colour-coded sides with shouted 1–4-word original catchphrases, a forbidden friendship, an escalation showdown, a `[SILENCE]` beat, and a twist where the authority figure accidentally says the *other* side's chant + `"Comment X or Y"` Part 2 CTA.
- **B. Real Fact Told as a Video-Game World (`FACT_GAME` format)**: Biology, school, jobs, history, or nature retold literally & innocently as a game race/challenge, with a `stat_card`, `"3… 1…"` countdown, roll-call hazards, victory, and a hard cut to a one-image twist reveal (`REVEAL_ROOM` + clipboard/sign) ending on a confused question.
- **C. Underdog POV with a Reveal (`POV` format)**: First-person narrator who hilariously misreads their own situation until the final 3–5 s recontextualises everything.

Every idea must state:
1. One-line premise starting `"In this world…"` or `"In this town…"`
2. One-line twist ending (recontextualising everything in one visual)
3. Original chant/catchphrase pair (if `FEUD`)

### Research (Stage 2)
For `FACT_GAME` or real-world premises, verify all facts, odds, and numbers cleanly. Keep comedy PG (adult subtext implied innocently, never explicit, no gore, no real brands/people).

### Format & Script (Stages 3–4)
- **9:16 Short / Reel (primary)**: `30–45 s` (or up to `60–90 s` if requested). Target **~3.6 words/second** (~215–225 wpm; fast, crisp, pauses <= 0.7 s except the single `[SILENCE]` beat).
- **16:9 Long-form**: `2–20 min` episodic/anthology or extended blocky story (~150 wpm).
- **Scripting Rules**:
  - Open with `"In this town…"` or `"In this world…"`.
  - Short punchy clauses (3–9 words per sentence). Present-tense 3rd person (`FEUD`) or 1st-person POV (`FACT_GAME`/`POV`).
  - Use **4+ joke devices** per reel: world-rule opener, rule of three with absurd 3rd item (`LOW_GAG`), environmental sign/paint gag, chant drops (4–6×), roll call (`"Racer 42? Gone. Racer 12? Cooked."`), `stat_card` HUD, skipped-2 countdown (`"3… 1…"`), `[SILENCE]` beat before twist, slow-open twist, question-ending twist (NEVER explain the twist!), channel chant callback, or comment-war CTA (`FEUD` only).
  - Write `script.md` (beat sheet + clean VO + shot list + voice direction) and `script_spoken.txt` (exact spoken words, numbers/acronyms spelled out, `[CHANT A]` / `[CHANT B]` / `[SILENCE]` noted in `script.md` only).

### Shot & Asset Plan (Stage 5)
Read [`references/toolkit.md`](references/toolkit.md) for the exact cast, set, shot code, lighting, prop, transition, and overlay options.
**100% Procedural in Three.js + Remotion** (only voiceover needed in Stage 6).
Map every sentence/chant to a `BlockyShotCode` (`HOME_WIDE`, `CHANT_MCU`, `FACEOFF_2SHOT`, `LOW_GAG`, `NIGHT_SIGN`, `INTRO_CU`, `SECRET_SPOT`, `AUTHORITY_FULL`, `ARMIES_MARCH`, `CROWD_CHANT`, `HEROES_CENTRE`, `SIGN_CHANGE`, `TWIST_ECU`, `TUNNEL_FPV`, `REVEAL_ROOM`), set, lighting preset, face decals, and transitions (`glitch`, `impact_bw`, `flash_color`, `goal_swallow`). Ensure hook `<= 2.2 s` and twist starts by `<= 82%` of runtime.

> **Stage 7 Build:** Once the user says `"start"`, read [`references/pipeline.md`](references/pipeline.md) and execute steps in order.
