# Explainer Shorts Creative Toolkit (`src/styles/explainer/kit.tsx`)

## 1. Palette & Categories (`EXPLAINER_T`)
- **Ink**: `#1c1a24`, `#241726` (dark tinted neutral, never pure `#000` black point).
- **Diagram World (`diagram_wall`)**: warm beige pegboard `#cab89a`, dots `#9f8e70`, brass `#c7a874`, copper `#e0662c`, steel `#a7b8c8` w/ `#6b7d92` hatch, pistol olive `#7c9a62`, gas `#d43d2a` / `#f08a24` / `#f7c52b`.
- **Street World (`teal_street` / `machine_street`)**: teal `#3c8189` / `#275f7b`, navy `#1f374f`, sidewalk `#ccbba0`, brick `#b78b62`, hero blue `#2a6fe0` + yellow `#f2b82a`, night sky `#293b4b` + window glow `#f6b94e`.
- **Room Enclosure (`room_enclosure`)**: mint wall `#c8dfd3`, cream `#efe8d4`, cabinet blue `#3b73b8`, wood counter `#c9965b`, tray red `#d8574b`.
- **6 Label Categories** (keep 1 category = 1 colour per video):
  - `object` `#f6c744` (physical parts: `CARTRIDGE`, `CASING`, `ATM`, `SLIDE`)
  - `process` `#f58a1f` (physics/actions: `DEFLAGRATION`, `EXTRACTOR`)
  - `danger` `#e03a2f` (errors/limits: `Lockout`, `Bill validator`)
  - `safety` `#7ed957` (working fixes: `Backup battery`)
  - `tech` `#3aa0e8` (technical mechanisms: `EJECTOR`, `Dye pack`)
  - `special` `#ff7aa8` (one accent per video: `Card reader`)

## 2. Sets & Props (`sets.ts`)
- **Sets**: `"diagram_wall"`, `"teal_street"`, `"machine_street"`, `"room_enclosure"`, `"custom"` (`customWorldBuilder`).
- **Props (`ExplainerPropKind`)**:
  - Street / Machine: `"pedestal"`, `"cash_box"`, `"steel_safe"`, `"atm_housing"` (`cutaway`, `screenText`, `screenSub`, `screenColor`), `"machine_innards"`, `"forklift"`, `"hotdog_cart"`, `"lamp_post"`, `"hydrant"`, `"trash_can"`, `"rooftop_alien"`.
  - Mechanism / Diagram: `"cartridge"`, `"cartridge_cutaway"` (`splitAmt`, `glow`), `"pistol_cutaway"` (`slideBack`), `"pressure_gauge_3d"` (`gaugeNorm`), `"calipers"`, `"ruler"`, `"cork_bottle"`, `"football"`.
  - Room / Enclosure: `"glass_tank"`, `"flight_cage"`, `"heat_mat"`, `"water_bowl"`, `"hide_dome"`, `"branch_perch"`.
- **Particles (`ExplainerParticleSpec`)**: `"gas_orbs"`, `"cash_flood"`, `"ink_splat"`, `"puff_burst"`, `"powder_pour"`, `"sparks"`.

## 3. Stand-In Characters (`characters.ts`)
- `ExplainerCastSpec`: `{ role, top, bottom, hair, skin, shoes, hat?: "none"|"cap"|"hardhat"|"hood"|"balaclava"|"vendor_cap", plaid?: boolean, scale }`.
- Poses (`ExplainerPoseName`): `"idle"`, `"walk"`, `"carry_box"`, `"point"`, `"arms_up"`, `"squat_pickup"`, `"type_keypad"`, `"hold_cash"`, `"pry_open"`, `"slump"`, `"wave_cash"`.
- Carry props: `"cash_box" | "cash_fan" | "stained_cash" | "card" | "crowbar"`.
- **Rules**: unique `top` colour per role, `<= 3` actors per shot, tiny faces (`< 8%` height).

## 4. Camera Grammar & 2D Overlays (`camera.ts`, `overlays.tsx`)
- **Scale Ladder (`rung`)**: `"L0"` (street/room) · `"L1"` (hero full-frame) · `"L2"` (sub-assembly) · `"L3"` (macro/inside cutaway).
- **Moves (`move`)**: `"hold"`, `"push-in"`, `"pull-back"`, `"travel"`, `"dive-through"`, `"tilt"`, `"follow"`, `"hard-cut"` (last 10–15% only, max 3).
- **Overlays**:
  - `labels`: `ExplainerLabelSpec` (`text`, `category`, `t0`, `t1`, `posPct`, `arrow`, `crossOutAt`, `typewriter`, `subText`, `sparkles`).
  - `counters`: `ExplainerCounterSpec` (`steps: [{t, value, color}]`, `t1`, `unit`, `posPct`, `pinTiles`).
  - `gauges`: `ExplainerGaugeSpec` (`t0`, `t1`, `needleKeys`, `handleText`).
  - `icons`: `ExplainerIconSpec` (`"red_x" | "question" | "arrow" | "stopwatch" | "rewind" | "starburst" | "sparkles" | "eyes" | "thought_bubble" | "check" | "time_badge"`).
