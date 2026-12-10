---
name: blocky-style
description: Locked Blocky-Avatar Toy World 3D look, rounded-box proportions, knit normal maps, instant face decal swaps, 5 lighting presets, 0.82 3D-only grade, and karaoke/chant caption rules for blocky-story-studio.
---
# Blocky Story Studio Style Rules
Source of truth: `00-setup/engine/src/styles/blocky/tokens.ts` and `kit.tsx`.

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
