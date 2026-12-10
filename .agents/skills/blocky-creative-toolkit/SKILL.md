---
name: blocky-creative-toolkit
description: Catalogue of blocky-story-studio Three.js + Remotion components (src/styles/blocky/kit.tsx) with cast, sets, 15 shot codes, 5 lighting presets, transitions, and overlays.
---
# Components in `src/styles/blocky/kit.tsx` (import from `../../styles/blocky/kit`)

## Stage, Gate & Captions
- `BlockyStage film={BlockyFilmSpec}`: deterministic Three.js WebGL stage with `RoundedBoxGeometry` cast, knit micro-normals, `SSAOPass + BokehPass + UnrealBloomPass + GradeGlitchPass`, and 2D post-free overlays (`cta_card`, `stat_card`, `countdown`, `goal_swallow`).
- `BlockyGate shakes={[sec,...]}`: impact shake wrapper.
- `BlockyCaptions words={WordTiming[]} film={BlockyFilmSpec}`: 9:16 boxed 1–3 word karaoke captions at 69% frame height (`#141619` @ 92%, `#F8F30C` current word, emotion & team chant colors). Auto-hides in 16:9.

## Cast & Acting (`BlockyFilmSpec.cast` + `BlockyShotSpec.actors`)
- **Hair**: `spiky | flat | flattop | quiff | curls | ponytail | bun | cap | beanie | fedora | bob | parted | baby_curl | none`.
- **Tops**: `hoodie | jacket | uniform | coat | tee | suit | sweater | vest | overalls | apron` (`build`: `standard | stocky | slim | kid`; accessories: `glasses`, connected `headphones`, `backpack`, `scarf`, `satchel`, `mustache`, `freckles`, `blush`).
- **Poses**: `idle | walk | run | chant_pump | wave | point | point_jab | talk_gesture | argue_lean | shrug | nod_agree | gasp_recoil | think_chin | paint_brush | hold_hands | drag_victim | drag_puller | arms_up | clipboard_hold | baby_hold` (plus `moveTo`, `speaking`, `lookDir`).
- **Faces (instant decal swap)**: `neutral | smile | grin | wink | angry_shout | stern | worried | shocked | o_mouth | sweat_shock | smug | blink | baby_happy`.

## Sets, Lighting, Shot Codes & FX
- **Sets (`BlockySetName`)**: `town_road | grass_field | secret_spot | suburban_house | ribbed_tunnel | hospital_room` (with curbs, 2-story shops, benches, lamps, flower planters, trees & distant skyline).
- **Lighting (`BlockyLightPreset`)**: `DAY | GOLDEN | NIGHT | TUNNEL | CLINIC`.
- **15 Shot Codes (`BlockyShotCode`)**: `HOME_WIDE | CHANT_MCU | FACEOFF_2SHOT | LOW_GAG | NIGHT_SIGN | INTRO_CU | SECRET_SPOT | AUTHORITY_FULL | ARMIES_MARCH | CROWD_CHANT | HEROES_CENTRE | SIGN_CHANGE | TWIST_ECU | TUNNEL_FPV | REVEAL_ROOM`.
- **Transitions (`transitionIn`)**: `cut | glitch | impact_bw | flash_color | flash_white`.
- **Props (`BlockyPropSpec`)**: `dog | picket_fence | spiky_hazard | green_bubble | glow_goal | racer_blob | paint_bucket | bench | crate_stack | clipboard`.
- **Crowds (`shot.crowd`)**: `{ A, B, pose?, face?, centerGap?, marchIn?, varied? }` spawns varied animated team villagers.
- **Overlays (`film.overlays`)**: `cta_card | stat_card | countdown | goal_swallow`.
