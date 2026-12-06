---
name: stickman3d-creative-toolkit
description: Catalogue of stickman-3d-studio Three.js + Remotion components (src/styles/stickman3d/kit.tsx) with cast, sets, props, lighting presets, FX, and camera recipes.
---
# Components in `src/styles/stickman3d/kit.tsx` (import from `../../styles/stickman3d/kit`)

## Stage, Gate & Captions
- `Stickman3DStage film={FilmSpec}`: deterministic Three.js WebGL stage with painted 3D sets, 2D ink stickmen, `EffectComposer` bloom/grade/vignette/grain, shot transitions, and end-frame ink-circle iris stamp (`endIrisAt`). Adapts automatically to `16:9` and `9:16`.
- `Stickman3DGate shakes={[sec,...]}`: subtle impact shake wrapper.
- `Stickman3DCaptions words={WordTiming[]} bottom?={520} emphasisWords?`: post-free Poppins ExtraBold 800 kinetic captions (9:16 Shorts/Reels only; 16:9 uses no subtitles).

## Cast & Acting (`FilmSpec.cast` + `ShotSpec.actors`)
- **Bodies**: `bean | capsule | tall | pear | stocky`. **Hair**: `quiff | executive-part | slick-pomp | messy-crop | wavy-bob | top-knot | buzz-fade | spiky-layered | curly-top | bald-shine` (plus legacy aliases `tuft | side-part | bun | buzz | slick | spiky | bob | bald`).
- **Hats**: `none | police-cap | captain-cap | beanie | hard-hat | crown | headset | headlamp`.
- **Poses**: `stand | hand-on-hip | arms-crossed | point | shrug | wave | facepalm | lean-on-object | sit | sit-on-edge | crawl | dig | carry-bag | hold-phone | drink | sleep-float | jump-out-of-hole | dive-into-hole | shout-with-fist-up | slam | peek-from-behind | sneak`.
- **Faces (`eyes` / `brows` / `mouth` / `extras`)**:
  - `eyes`: `dot | smug | wide | happy | squint | side | sleep`
  - `brows`: `flat | raised | angry | worried | one-up`
  - `mouth`: `line | smirk | o | open-shout | grin-teeth | grimace | talk-a | talk-e | talk-o | talk-closed`
  - `extras`: `sweat-drop | blush | stress-lines | sunglasses | sunglasses-sunset | mustache | beard | stubble | bandit-mask | pencil-in-mouth | glasses`
- **Acting flags**: `walkCycle`, `zeroG`, `talkRanges`, `punchHoldAt` (12-frame extreme pose freeze), `heldProp` (`{ hand?, type, label?, color?, scale?, slamAt? }` to carry briefcases, slam gavels, or hand over passes/letters).
- **Lighting & God Rays**: `ShotSpec.godRays?: boolean` (opt-in ONLY on sets with matching windows; never enable on windowless interiors like `airport-gate`, `courtroom`, `vault`, or `audit-hq`).

## Painted 3D Sets, Props & FX
- **Sets**: `prison-cell | vault | control-room | space-bathroom | space-galley | space-exterior | exterior-street | cross-section | screening-hall | office-room`.
- **Lighting Presets**: `day-interior-window | night-cell-moon | vault-gold | canteen-spotlight | fluorescent-institutional | space-sun | control-room-blue | night-sleep-blue | exterior-sunny` (+ in-shot `lightingCue`).
- **Props**: `toilet | hole | shovel | lunchbox | money-bag | money-stack | screen-tv | desk | table | bunk | crate | mug | donut | button-pedestal | sign-board | phone-pov | mattress-split` + `explodedToilet`.
- **FX**: `dust | sparkles | debris | cracks | money | ice | smoke | leaves | impact-lines | alarm-sweep`.
- **Camera Moves**: `pushIn | pullOut | arcLeft | arcRight | craneUp | craneDown | trackWith | followObject | revealPullback | whipPan | snapZoom | handheld`.
- **Transitions**: `cut | dissolve | flashCut | whipPan | wipeByForeground | screenReveal | throughWindow`.
