---
name: diorama-style
description: Locked 2.5D Cinematic Stick-Character Diorama look, dual-tone lighting, rack-focus camera, character acting, in-world signage, and sound rules for story-diorama-studio.
---
# Diorama Style Rules (`story-diorama-studio`)
Source of truth: `MASTER-PROMPT.md` §3C + `00-setup/engine/src/styles/diorama/tokens.ts`.

## Visual Identity
1. **2D Ink Characters in Lit 3D Dioramas (`Diorama3DCanvas` + `character2D.ts` + `presets.ts` + `threeObjects.ts`)**: Use **2D flat ink characters** (`createCharacter2D` / `createCharacterPreset2D` — cylindrical Y-billboard vector shapes, rubber-hose Bézier limbs, modular `512²` faces, scene-light tint, key-light crescent, real cast shadows) as our primary character system inside 3D rooms (`createRoomSet3D`, `createRoomLighting3D`, `THREE.NeutralToneMapping` `1.06`, lifted 4-band toon shading, `addBoxInkOutline`). Keep `createCharacter3D` only as legacy fallback — never mix 2D and 3D character rigs inside one video. Keep every room dressed with 5+ grounded props (aiming for rich 25+ detail items on hero sets).
2. **High-Key Dual-Tone Lighting & Controlled Saturation**: Contrast cool-tinted ambient/fill shadows against directional warm practical keys & rim lights (`createRoomLighting3D`). Target `mean_luma 115–145` (`>= 105` in `"study"`), `dark < 40` under `12%` (`< 15%` in `"study"`), and `mean_sat 95–125` keeping red as the story accent. Light vignette only (`0.14–0.24`).
3. **Engine Rules (Mandatory & Enforced)**:
   - **Foreground Prop Rule**: Foreground props cover `<= 20%` of the frame and never hide the subject's torso or hands (`enforceForegroundPropRule(camera, fgObj, subject)`).
   - **Caption Auto-Avoidance**: Captions auto-avoid faces, signs, and key props (`protectedTargets` + `computeSafeCaptionBottom` wired via `captionContainerRef`).
   - **Rack Focus Clarity**: After a rack focus, the old subject is clearly blurred (`rackFocusPreset` enforces `aperture >= 0.0074`, `maxBlur >= 0.018`).
   - **Hand Grip & Collision Rule**: All held props (`keyProp`, `phoneProp`, `lunchbox`, `briefcase`, `broom`, `shovel`) MUST attach directly to character hand sockets (`attachPropToHand2D` / `attachTwoHandTool2D` with `carry-bag`, `walk-carry`, `sweep`, `dig`), props on furniture MUST use `placeOnSurface`, standing/walking characters MUST use `getDeskStandAnchor` / `getDeskSeatAnchor` / `ensureCharacterClearance`, and wall props (`monitor`, `clock`, `sign`, `panel`, `frame`, `vent`) MUST pass `resolveWallPropOverlap` / `assertNoPropOverlap` so they never overlap each other.
   - **Dense & Intentional Set Dressing (Zero Clutter or Wall Overlap):** Dress sets with grounded props, never flood tight shots with redundant wall clutter. Pass ALL wall-mounted objects (`door.group`, `monitor.group`, `clock.group`, `sconce.group`, `frame`, `breaker.group`, `vent`, `cam`) together into `resolveWallPropOverlap(props, 0.25)` AFTER creation so zero wall props touch or overlap. Within the same room set, every wall prop and stationary furniture piece keeps ONE fixed world position across all shots in that room (never teleport or swap overlapping props between shots), and keep wall monitors high enough (`y >= 2.85`) that seated character heads never cover monitor text.
   - **Room-Appropriate Architecture (No Pipe Placeholders):** Never place industrial pipes (`createWallPipe3D`) or utility vents in executive studies, lounges, or courtrooms—reserve pipes/vents strictly for bunkers or industrial utility hallways, and span them wall-to-wall with flanges.
   - **Context-Matched Sets & Furniture:** Match architecture and furniture to the story location (e.g. airplane interiors must use curved cabin walls, oval sky windows, and `createAirplaneSeat3D`—never brick office walls or swivel office chairs).
   - **Strict Factual Signage (No Unconfirmed Dates/Details):** Never invent unconfirmed months, days, or numbers on calendars/clocks/signs—show only verified or script-stated facts (e.g. `"1981"` only, never `"JAN 12, 1981"` unless confirmed).
   - **Seated Legs, Desk Clearance & Prop Scale:** Always pass `seatedY` for seated characters (`sit`, `hold-phone`, `drink`) with `char.root.position.y = 0` so legs never clip through seats; always use `getDeskStandAnchor` / `getDeskSeatAnchor` + `ensureCharacterClearance` around tables; keep animated props (`MalletArm`, hands) above `desk.userData.surfaceY`; keep real-world relative scale accurate (a briefcase is visibly larger than a card).
   - **Indoor/Context Sunglasses Rule**: Default `sunglasses` are dark tinted shades; use `sunglasses-sunset` only in outdoor/sunset/beach contexts.
4. **Rack-Focus & Shot-Director Camera Craft (`applyCameraPreset` + `rackFocusPreset`)**:
   - Use **one main camera move per shot** (`bossMediumPush`, `doorEntryToClock`, `slowPush`, `snapPushIn`, `pullReveal`, `followWalk`, `staticHold`).
   - Keep **screen direction consistent**, back every open door with a lit 3D room, and use hard cuts for punchlines (avoid muddy cross-dissolves at cuts).
5. **Expressive Acting Characters (`playActingBeat` + `animateCharacter3D`)**:
   - **Never lip-sync character mouths to the narrator!** Leave `talkOpen: 0` unless the character is speaking dialogue.
   - Always include continuous breathing and natural blinks (`blink`), anticipation, overshoot/settle, squash-and-stretch (`squash`), lean (`leanX/leanZ`), and eyebrow raises (`browLift`). Use `smugGrin` (`^ ^` closed-eye toothy grin) for smug reactions.
6. **In-World 3D Props & 9:16 Captions**:
   - **16:9 Long-form**: NO full subtitles — rely on in-world signage (`texDoorSign`, `texSignPlaque`, `createStudyDeskClutter3D`, `createDesk3D("emptyRoom")` with cobwebbed `TO DO` tray & unplugged cable).
   - **9:16 Vertical Shorts / Reels**: `DioramaShortCaptions` (`72px` heavy grotesque, white default, `12px` black outline + shadow, 3-frame pop, centered near 70% height via `DIORAMA_ROOM_GRADES[mood].captionDefaultBottom`, auto-avoiding `protectedTargets`).

## Bans & Common Mistakes (PDF §13)
- No archival sepia paper, no scratchy 35mm film grain (`dossier` only), no glowing sci-fi HUD grids (`science` only).
- No floating slide-deck cards, flat 2D explainer overlays, or static holds `> 2.5 s` (all charts/monitors/X-rays live in-world as 3D objects; max shot length `<= 3.5 s`).
- No unlit flat 2D rectangles without perspective, trim, or shadows; no empty undecorated rooms.
- No linear mushy 1s gesture tweens; snap key poses in `3–5` frames (`easeOutBack`) and swap faces on key words (`<= 1.5 s` hold).
- No `Math.random()` or wall-clock time (`random(seed)` / deterministic math only); no downloaded external assets.

## Architecture, Consistency & 1-of-1 Rules
- **Single-Video Character Consistency**: Within any single video, lock ONE character system (`2D` `createCharacter2D` or `3D` `createCharacter3D` — never mix or switch character types mid-video) and keep each character's silhouette (body shape, hair/hat, outfit colors, signature prop) consistent across all shots.
- **Dual Format & Composition Architecture**: Both `16:9` (`1920x1080`) and `9:16` (`1080x1920`) stay supported inside Remotion with per-video `Video.tsx` calling `presets.ts` / `kit.tsx`.
- **Audio Mix**: A quiet ducked procedural music bed is allowed in the final stereo mix mastered to `-14 LUFS` (`< -1.0 dBTP`); still export `<slug>-voiceover-trimmed.mp3` alongside the final MP4.
- **1-of-1 Signature Touches (PDF §12)**: Original cast/sets/signage only (no real brands or copied stories); `2 px` white highlight spark on 2D dot-hands; optional 1-frame ink "boil" (`±1 px` every 3 frames) on hero props; end-frame 6-frame hold + ink-circle iris "stamp" (`EndStampIris`) around the hero object on the final word.

## Motion & Timing Numbers
- Beat / cut cadence: `1.8 – 3.0 s` per visual beat (`SceneBeat` cross-fade `0.25–0.35 s` or direct match-cut).
- Camera move: `0.45 – 0.9 s` ease-in-out `(0.65, 0, 0.35, 1)` + continuous `5–14%` push/pull or subtle handheld drift (`handheld: 1.4`).
- Rack focus transition: `0.35 – 0.65 s` shifting `focus` between `1.0` (fg) and `0.5` (mid) or `0.0` (bg).
- Pop spring: `{ damping: 13, stiffness: 260, mass: 0.65 }`; Slam spring: `{ damping: 11, stiffness: 380, mass: 0.7 }`.
