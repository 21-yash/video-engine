# ToonWorld Creative Toolkit (`src/styles/toonworld/kit.tsx`)

## 1. Original Characters (`ActorConfig` + `PersonP`)
Define each video's cast cleanly with `ActorConfig[]` (100% original characters):
- `outfits`: `"suit" | "vest" | "overalls" | "dress" | "kid" | "casual" | "apron"`
- `hairStyle`: `"part" | "bob" | "bun" | "slick" | "kid" | "wave" | "parted" | "spiky" | "curls" | "bald" | "cap" | "hat"`
- `hat`: `"none" | "fedora" | "cloche" | "cap" | "boater" | "police" | "chef" | "crown"`
- `accessories`: `glasses`, `sunglasses`, `headset`, `mustache`, `badge`, `bigArms`, `apronColor`
- `poses (ActName)`: `idle`, `walk`, `pull`, `talk`, `push`, `point`, `cross`, `flex`, `shrug`, `slump`, `bounce`, `cheer`, `tired`, `tiredWalk`, `wink`, `lookSide`, `think`, `present`, `proud`, `eureka`, `aim`, `wave`
- `expressions (CutoutExpr)`: `neutral`, `happy`, `fake`, `sad`, `smirk`, `worried`, `surprised`, `closed`, `wink`, `angry`, `smug`, `tired`, `proud`, `rage`, `grin`, `shock`, `excited`, `determined`, `think`, `talkA`, `talkO`
- Helpers: `seq(lf, [[f0, act, expr], ...])`, `walkSeg(lf, f0, f1, a, b)`, `carOn(keys, lf, col)`, `seatOf(car)`, `autoGaze(people, meters)`.

## 2. Original Living Worlds (`ToonWorldEnvironment` + `getWorldColliders`)
- `downtown-street`: 7 North + 5 South multi-story storefronts with recessed display bays, scalloped striped awnings, blade signs, distant skyline towers, sky dome, lamps, hydrants, benches, parking meters, trees, parked retro cars.
- `corner-store`: Checkered store interior, stocked shelves, cashier counter, shopping cart, front glass out to street.
- `executive-suite`: Mahogany wainscoting, crown molding, panoramic skyline window, executive desk, CRT console, bookshelf, clock.
- `courtroom`: Raised judge dais/bench, gavel, plaque, wood wainscoting, dual counsel tables.
- `workshop-den`: Brick + wood wainscoting workshop with twilight skyline window, workbench, CRT TV, catalog, shelf.
- `mars-space`, `aerospace-lab`, `mission-control`, `launchpad`: Full aerospace/space world suite.
- `wheat-paddock`: Western Australian Wheatbelt Outback paddock with red-ochre dirt, hills, corrugated farm shed, rainwater tank, windmill, gum trees, timber fence, and wheat patches.

## 3. Original Detailed Procedural 3D Props (`kits/props.ts`)
- **Street / Story**: `createRetroCar3D`, `createParkingMeter3D`, `createStreetLamp3D`, `createParkTree3D`, `createShoppingCart3D`, `createCafeTable3D`, `createSewerManhole3D`, `createBountySign3D`, `createRat3D` (tailed/tailless), `createRatTailBundle3D`, `createCoinStack3D`, `createRatCrate3D`.
- **Interior / Docs**: `createDetailedDesk3D`, `createCRTConsole3D`, `createOpenBook3D`, `createCheckSlip3D`, `createBriefcase3D`, `createGavel3D`, `createStoreShelf3D`, `createWallClock3D`, `createSodaCan3D`, `createSodaSixPack3D`.
- **Space / Tech**: `createMarsPlanet3D`, `createMarsProbe3D`, `createMissionConsole3D`, `createBlueprintScroll3D`, `createLaunchRocket3D`, `createSirenBeacon3D`.
- **Outback / Historical**: `createEmu3D`, `createLewisGun3D`, `createHuntingRifle3D`, `createArmyTruck3D`, `createWheatPatch3D`, `createTimberFence3D`, `createAmmoCrate3D`, `createMedalBox3D`, `createTallyBoard3D`, `createHarrierJet3D`.

## 4. Subject-Fitted Camera (`K(at, sub, size, az, el, fov, opts)`)
- `sub`: `'actorId'`, `['actorA', 'actorB']`, `'arms:actorId'`, `'hand:actorId'`, `'prop:propName'`, `'car:0'`, `'meter:0'`, `'cart:0'`, `'pos:x,y,z,r'`.
- `size`: `'ECU' | 'CU' | 'MCU' | 'MS' | 'FS' | 'WS' | 'EWS'`.
- `move`: `'arc' | 'pullpush' | 'pan' | 'dolly' | 'whip'`, `dur` (`0.55–1.1 s`), `push` (`1.04–1.10`), `bump`, `arc`, `crane`, `track`, `smooth`.
