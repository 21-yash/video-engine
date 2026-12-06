---
name: diorama-creative-toolkit
description: Catalogue of story-diorama-studio Remotion components (src/styles/diorama/kit.tsx) with props, plus 16:9 and 9:16 2.5D diorama recipes.
---
# Components in `src/styles/diorama/kit.tsx` (import from `../../styles/diorama/kit`)

## 2D Ink Character Engine (`character2D.ts` + `presets.ts` — PRIMARY)
- `createCharacter2D(cfg?)` / `createCharacterPreset2D(role, overrides?)`: cylindrical Y-billboard `ShapeGeometry` (`1.0 W × 0.92 H` head `#fbfbf9`, `bean | egg | capsule` body, `5–9 px` screen-space `#231a17` ink outlines, `6 px` quadratic Bézier rubber-hose limbs, dot hands w/ highlight spark, nub feet, `hat?: "none" | "police" | "captain" | "beanie" | "hardhat" | "crown"`, `hairStyle?: "cowlick" | "tuft" | "side-part" | "bun" | "buzz"`, light-direction shading crescent, scene-light tint, rim highlight, depth occlusion, invisible `shadowProxyGroup`).
- **Modular Face & Expression Set (`EXPRESSIONS_2D`)**: `eyes` (`dot | smug | wide | happy | squint | side | sleep`), `brows` (`flat | raised | angry | worried | one-up`), `mouth` (`line | smirk | o | open-shout | grin-teeth | grimace | talk-a/e/o/closed`), `extras` (`sweat-drop | blush | stress-lines | sunglasses | sunglasses-sunset | glasses | mustache | stubble | pencil-in-mouth | headlamp | bandit-mask`). Default `sunglasses` are sleek dark indoor/neutral shades; use `sunglasses-sunset` (or `sunglassesStyle: "sunset"`) ONLY for outdoor/beach shots; use `glasses` for clear eyeglasses. Use `dialogueMouthFromWord` ONLY on quoted character speech; keep `talk-closed`/expression swaps during narration.
- **Movement, Pose & Hand-Grip Set (`animateCharacter2D` + `attachPropToHand2D` + `attachTwoHandTool2D`)**: `stand`, `walk`, `walk-carry`, `float`, `sit`, `sit-on-edge`, `hand-on-hip`, `arms-crossed`, `point`, `shrug`, `wave`, `facepalm`, `lean-on-object`, `crawl`, `dig`, `sweep`, `carry-bag`, `hold-phone`, `drink`, `sleep-float`, `jump-out-of-hole`, `dive-into-hole`, `shout-with-fist-up`, `peek-from-behind`, `sneak`, plus `snapPoseProgress`, `impactSquash`, `holdAndHitTime`, `playActingBeat2D`, `getHandWorldPosition2D`, `attachPropToHand2D(char, hand, prop)` (snaps carried bags/briefcases/lunchboxes directly to the dot-hand), and `attachTwoHandTool2D(char, tool)` (aligns brooms/shovels directly through both dot-hands).

## True 3D Diorama Sets, Camera & Transitions (`Diorama3DCanvas` + `presets.ts` + `threeObjects`)
- `Diorama3DCanvas setupScene={Diorama3DSceneSetup} fov? captionContainerRef? exposure? toneMapping?`: deterministic Three.js WebGL renderer (`NeutralToneMapping`, `PCFSoftShadowMap`, `BokehPass` rack focus, `screenReveal` `WebGLRenderTarget` pass, and automatic `computeSafeCaptionBottom` from `protectedTargets`).
- **Camera Moves & Transitions (`presets.ts` + `kit.tsx`)**: `lensToFov`, `applyCameraMove` (`pushIn | pullOut | arcLeft | arcRight | craneUp | craneDown | trackWith | followObject | revealPullback | whipPan | snapZoom | handheld`), `applyCameraPreset`, `rackFocusPreset`, `computeTransitionState` (`cut | dissolve | screenReveal | throughWindow | followObject | whipPan | flashCut | wipeByForeground`), `TransitionFlashOverlay`, `WipeForegroundOverlay`, `EndStampIris`.
- **Engine Presets, Spatial Anchors & Rule Enforcers (`presets.ts`, re-exported via `kit.tsx`)**:
  - `DIORAMA_ROOM_GRADES`: per-mood `{ fov, vignette, exposure, roomDims, captionDefaultBottom, captionChunkSize }`.
  - `createRoomLighting3D(mood)` & `createRoomSet3D(mood, opts?)`: calibrated dual-tone lighting + grounded props (`"study"`, `"isolation"`).
  - `getDeskSeatAnchor(desk)` / `getDeskStandAnchor(desk, side, clearance)` / `placeOnSurface(prop, surfaceObj, lx, lz)` / `ensureCharacterClearance(charRoot, obstacles)` / `resolveWallPropOverlap(wallProps, minGap)` / `assertNoPropOverlap(props)`: collision-free character, surface-grounded prop, and non-overlapping wall-prop placement (monitors, clocks, signs, vents, framed art must never overlap).
  - `createCharacterPreset(role)` (`3D` legacy fallback — never mix 2D and 3D in the same video).
  - `playActingBeat(char, spec)` (`3D`) and `enforceForegroundPropRule` / `placeForegroundPropOnce`.
- **3D Rooms, Welded Outlines & Color-Variant Props (`threeObjects.ts` + `threeShaders.ts`)**: `addBoxInkOutline`, `addInkOutline`, `buildWeldedOutlineGeometry`, `applyHeroInkBoil`, `createRoom3D`, `createDoorway3D(lines, opts?)`, `createDesk3D(variant, opts?)`, `createStudyDeskClutter3D`, `createOfficeChair3D`, `createAirplaneSeat3D`, `createWallClock3D(opts?)`, `createBreakerPanel3D`, `createWallSconce3D`, `createLightShaft3D`, `createAlarmButton3D`, `createMalletArm3D`, `createBookshelf3D(opts?)`, `createPrinterStand3D(opts?)`, `createCardboardBox3D(w,h,d,opts?)`, `createDisplayPedestal3D(w,h,d,opts?)`, `createWallFrame3D` (`painting | poster | blueprint | portrait`), `texWallArt`, `createVentGrille3D(opts?)`, `createWallPipe3D(len?,opts?)`, `createPottedPlant3D(variant?,opts?)`, `createSecurityCamProp3D(opts?)`, `createLuckyCat3D`, `createCalligraphyScroll3D`, `createSkyscraper3D`, `createGlint3D`, `createKeyFob3D`, `createPhone3D`, `createMonitorTV3D(opts?)`, `createLunchbox3D(opts?)`, `createBriefcase3D(opts?)`, `createBroom3D(opts?)`, `createShovel3D(opts?)`, `createLocker3D(opts?)`, `createMoneyStack3D(opts?)` (`PropColorOpts`: `{ color?, accentColor?, secondaryColor?, label? }`).

## 2.5D Fallback Camera, Transitions & Captions
- `DioramaCam keys={K[]}`: `K = { t, x, y, z?, r?, focus? }` where `focus` (`0..1`) drives rack focus across `DepthPlane` layers; includes automatic motion blur.
- `DepthPlane depth? parallax? maxFocusBlur? origin?`: wraps fg (`depth=1`), mid (`depth=0.5`), or bg (`depth=0`) layers so out-of-focus planes blur smoothly when `cam.focus` shifts.
- `SceneBeat a b fadeIn? fadeOut?`: clean `0.25–0.35 s` atmospheric cross-dissolve / match-cut container for switching room sets.
- `DioramaGate shakes? handheld?`: adds natural micro-handheld breathing plus slam-shake impulses (button hits, crashes, door slams).

## 2.5D Rooms & Cinematic Lighting
- `PerspectiveRoom w h mood wallPattern? cornerX? ceilingH? floorY? texture?`: 2.5D angled room set (`mood`: `"officeDay" | "isolationRoom" | "noirHallway" | "twilightCity" | "warmStudy"`, `wallPattern`: `"brick" | "wood" | "clean"`).
- `LightShaft x y angle? width? length? color? opacity? t?`: diagonal sunbeam / window light cone cutting across characters and props.
- `PracticalGlow x y r? color? intensity? pulseSpeed? t?`: radial practical light pool (wall sconce, red alarm, screen glow).
- `WindowSkyline x y w h timeOfDay?`: office window with day, twilight, or night city skyline.
- `AtmosphereOverlay vignette?`: screen-space vignette framing the focal subject.

## Expressive Stick Characters & Props
- `DioramaCharacter x y scale? flip? t? skinColor? shirtColor? tieColor? suit? hairStyle? hairColor? badge? glasses? sunglasses? mood? pose? armPose? armProgress? propInHand? lookX? lookY? sweat? blush? sirenHat? headTilt? squashY? shadow? chair?` (SVG `<g>`):
  - `mood`: `"neutral" | "fakeSmile" | "smug" | "shocked" | "stressed" | "chill" | "deadpan" | "evilGrin" | "sad"`
  - `pose`: `"stand" | "sit" | "feetUp" | "lean" | "peek" | "walk"`
  - `armPose`: `"idle" | "bothUp" | "raiseR" | "raiseL" | "reachR" | "holdPhone" | "pointR"` (`armProgress` 0..1 animates smoothly!)
  - `propInHand`: `"none" | "key" | "phone" | "mug"`
- Architectural & Foreground Props:
  - `MalletArm x y slamAt scale?` (animated foreground arm + mallet slam)
  - `BreakingCeilingTile x y w? breakAt` (ceiling tile that flips open on launch)
  - `StudyDesk x y w? h?` (mahogany desk with green felt blotter & binders)
  - `CalligraphyScroll x y char? w? h?` (framed wall scroll behind boss)
  - `BookshelfProp x y w? h?`, `CardboardBox x y w? h?`, `PrinterStand x y label?`, `NoticeBoard x y w? h?`, `LuckyCat x y scale?`, `PottedPlant x y variant?`
- `Doorway x y w? h? open? doorColor? signText? signSub? windowContent?`: swinging 2.5D doorway with window, taped paper sign, brass mail slot.
- `DeskProp x y w? h? topColor? bodyColor? emptyTaped? trayLabel? cobweb? mugName? coffeeRings?`: 2.5D desk with yellow masking-tape outlines, cobwebbed tray, mug, or coffee stains.
- `WallClock x y r? speed? t?`: ticking red-rimmed office clock.
- `WallCalendar x y month dayName dayNum scale?`: pin-hung wall calendar for time-jump match cuts.
- `WallSconce x y scale?`: warm hallway lamp with glowing cone.
- `BreakerPanel x y title? switches={[{label, offAt?}]} scale?`: electrical panel whose labeled switches flip OFF with red/green LEDs.
- `AlarmButton x y label sub? pressAt? scale?`: giant foreground 2.5D red dome button with hazard ring.
- `PhoneScreen x y title value sub? variant? scale? t?`: crisp in-world smartphone close-up (`money | inbox | alert`).
- `GlintSpark x y t size? color?`, `DustPuff x y t scale?`, `Cobweb x y r?`, `StoryLabel text x y t? rot?`.
- `DioramaShortCaptions words bottom? highlightColor? chunkSize?`: bold white outlined 9:16 captions (`bottom=520`, `chunkSize=2`).

# Diorama Storytelling Recipes
1. **Hook Visual Gag + Rack Focus**: Foreground `AlarmButton` (`depth={1}`) + background `DioramaCharacter` (`depth={0.35}`). Start `focus: 1.0`, trigger `pressAt` + `DioramaGate` shake + launch character upward while tilting `y` up and racking `focus -> 0.35`!
2. **Passage-of-Time Match Cut**: End Beat A looking at `DeskProp` or `Doorway`; cross-fade (`SceneBeat`) into close-up of `WallCalendar` (`APR MON 7` -> `NOV FRI 18`), then pan right onto `Doorway` cracking open (`open: 0.45`) with Boss `pose="peek"`.
3. **Metaphor Hardware Reveal**: Pull back into `noirHallway` with `WallSconce` warm pools vs deep blue darkness -> push into `BreakerPanel` (`HOPE / A/C / LUNCH / WI-FI / WORK / FRIENDS`) flipping switches OFF one by one on the spoken words!
4. **Dramatic Exterior Pull-Back**: Start tight on a single glowing warm office window (`PracticalGlow` + `LightShaft`) inside a dark twilight facade -> pull camera `z: 1.8 -> 0.55` to reveal dozens of dark blue skyscraper floors and the sunset skyline (`twilight_sky.jpg`).
