# ToonWorld API Index (`styles/toonworld/`)
Import from `../../styles/toonworld/kit`.

## Core Types (`types.ts`)
- `V3 = [number, number, number]`; `Tod = "day"|"golden"|"workshop"|"indoor"|"night"|"space"`
- `Size = "ECU"|"CU"|"MCU"|"MS"|"FS"|"WS"|"EWS"`; `Move = "arc"|"pullpush"|"pan"|"dolly"|"whip"`
- `Setup = { at, sub:string[], size:Size, az, el, fov, push?, arc?, crane?, fov1?, roll?, roll1?, ease?:"io"|"lin"|"out"|"in", settle?:[number,number], sx?, sy?, pan?, ecu?, occOK?, dof?, track?, smooth?, why?, move?:Move, lead?, dur?, bump?, blur? }`
- `Take = { name, keys:Setup[], why? }`; `Kick = { t, a, z }`; `Whip = { t, s }`; `Flash = { t, a }`
- `Props = Record<string, [V3, number|V3]>`; `SolidBox = [number,number,number,number,number,number,string]`; `GateWaiver = { key, kind, reason }`
- `TimelineData = { FPS, OLD_TOTAL, WORDS, CAPS, SHOT_START, SHOT_REAL, WORDS_REAL, END_REAL, VOICE_END, WARP, warp(t) }`
- `ActorConfig = { id, height?=1.30, headColor?, shirtColor, pantsColor?, tieColor?, jacketColor?, apronColor?, hairStyle:CutoutHairStyle|"cap"|"hat", hairColor, hat?:CutoutHatKind, hatColor?, hatBandColor?, hatTilt?, outfit?:CutoutOutfit, secondColor?, accentColor?, shoeColor?, badge?, glasses?, sunglasses?, headset?, mustache?, bigArms?, headScale?, widthScale?, headJaw?, headSq?, headTilt? }`
- `ActName = "idle"|"walk"|"talk"|"push"|"point"|"cross"|"flex"|"shrug"|"slump"|"bounce"|"cheer"|"tired"|"tiredWalk"|"wink"|"lookSide"|"think"|"present"|"proud"|"eureka"|"pull"|"aim"|"wave"`
- `PersonP = { who, p:V3, act?:ActName, expr?:CutoutExpr, from?, k?, lf?, talk?, view?:CutoutView|"auto", dir?:1|-1, look?, turn?, pace?, seed?, basket?, sweat?, pointUp?, sit?, bg?, inCar?, hold?:{p:V3,ry,sc?,id?,k?}, gaze?:V3|"cam" }`
- `StageData = { people:PersonP[], carts?, cars?, meters?, extra?, clock?, scene? }`; `InteriorSpec = { shots, centre, pool, lamp, lampPt, cool, warm }`
- `ToonWorldStory = { id, cast, timeline, stage(f), takes, props, kicks?, whips?, flashes?, tod:[number,Tod][], interior?, mood?, solids, logicSolids?, waivers?, signs?, audio?:{voice?,bed?}, SetBefore, SetAfter?, Overlay2D? }`

## Clock, Staging & Camera (`core/`, `camera/`)
- `FPS=30`, `DEFAULT_ASPECT=9/16`, `CREEP=2.5`, `ARC_DRIFT=5`, `LEG_DROP=0.23`, `CART_K=0.65`, `SEAT_Y=0.16`
- `T(tl, shot, word, n=1)`, `totalFrames(tl)`, `shotAt(tl,f)`, `oldF(tl,rt)`, `realOf(tl,os)`, `spanOf(tl,n)`, `shotEndReal(tl,n)`
- `walkSeg(lf,f0,f1,a,b)`, `pathAt(keys,lf)`, `carOn(keys,lf,col,base=Math.PI,driver?)`, `seatOf(c,side=1)`, `autoGaze(P,Mt=[])`, `velocities(story,f,st)`
- `K(at, sub:string|string[], size:Size, az, el, fov, o?:Partial<Setup>={})` (alias `U`)
- `camAt(story,rt,aspect=DEFAULT_ASPECT)`, `applyCam(camera,c)`, `charPts(c,style,f,cam,vel?)`, `takeState(story,rt)`, `setupAt(story,rt)`, `cutsOf(story)`, `whipEditsOf(story)`, `clearCamCache(story)`

## Cutout Characters (`chars/`)
- `CutoutView = "front"|"side"|"back"`; `CutoutOutfit = "suit"|"vest"|"overalls"|"dress"|"kid"|"casual"|"apron"`
- `CutoutHairStyle = "part"|"bob"|"bun"|"slick"|"kid"|"wave"|"parted"|"spiky"|"curls"|"bald"`
- `CutoutHatKind = "none"|"fedora"|"cloche"|"cap"|"boater"|"police"|"chef"|"crown"`
- `CutoutExpr = "neutral"|"happy"|"fake"|"sad"|"smirk"|"worried"|"surprised"|"closed"|"wink"|"angry"|"smug"|"tired"|"proud"|"rage"|"grin"|"shock"|"excited"|"determined"|"think"|"talkA"|"talkO"`
- `SKEL` (`THIGH:0.18, SHIN:0.18, ANKLE:0.035, NECK_Y:0.49, HEAD_CY:0.205, HEAD_RX:0.258, HEAD_RY:0.252`)
- `seq(lf, list:[number,ActName,CutoutExpr?][], fade=6)`, `Character`, `configToStyle(cfg)`, `computePose(...)`, `setInkFlip(dir)`, `setCharTint(c)`, `CUTOUT_EXPRS`

## Worlds (`kits/worlds.tsx`)
- `ToonWorldId = "downtown-street"|"corner-store"|"executive-suite"|"courtroom"|"workshop-den"|"mars-space"|"aerospace-lab"|"mission-control"|"launchpad"|"wheat-paddock"`
- `ToonWorldCustomText = { signA?, signSub?, tvHeadline?, tvSub?, deskPlate?, bpTitle?, bpSub?, teleMode?:"nominal"|"warn"|"crash", alarmRed?, bookLeft?, bookRight?, hidePromoSoda? }`
- `getWorldColliders(id)`, `buildToonWorld(id,tod,customText?)`, `ToonWorldEnvironment`

## 3D Prop Builders (`kits/props.ts` -> `THREE.Group`)
- Street/Store: `createSodaCan3D`, `createSodaSixPack3D`, `createRetroCar3D`, `createStoreShelf3D`, `createStreetLamp3D`, `createParkingMeter3D`, `createParkTree3D`, `createShoppingCart3D`, `createCafeTable3D`, `createSewerManhole3D`, `createBountySign3D`, `createRat3D`, `createRatTailBundle3D`, `createCoinStack3D`, `createRatCrate3D`
- Interior/Tech: `createDetailedDesk3D`, `createCRTConsole3D`, `createOpenBook3D`, `createCheckSlip3D`, `createBriefcase3D`, `createGavel3D`, `createWallClock3D`, `createHarrierJet3D`, `createMarsProbe3D`, `createMarsPlanet3D`, `createMissionConsole3D`, `createBlueprintScroll3D`, `createLaunchRocket3D`, `createSirenBeacon3D`
- Outback: `createEmu3D`, `createLewisGun3D`, `createHuntingRifle3D`, `createArmyTruck3D`, `createWheatPatch3D`, `createTimberFence3D`, `createAmmoCrate3D`, `createMedalBox3D`, `createTallyBoard3D`

## Gates & Render (`check/gates.ts`, `render/Video.tsx`)
- `runToonWorldGates(story, aspect=DEFAULT_ASPECT): { passed, hard, waived, warnings, movingPct, lines }`
- `ToonWorldVideo`, `ToonWorldThumb`, `ToonWorldCaptions`
