# Science API Index (`tokens.ts` & `kit.tsx`)
Import from `../../styles/science/tokens` and `../../styles/science/kit`.

## `tokens.ts`
- `ScienceThemeId = "cosmos" | "bio" | "quantum" | "earth"`
- `ScienceTheme = { bgDeep, bgMid, glow, primary, secondary, accent, danger, success, card, cardBorder, text, muted }`
- `THEMES: Record<ScienceThemeId, ScienceTheme>`
- `T`: `{ theme: THEMES.cosmos, font: { sans, mono, serif }, radius: { sm:12, md:20, lg:28, pill:999 }, shadow: { card, glow(hex) }, motion: { pop:{damping:14,stiffness:220,mass:0.7}, snappy:{damping:18,stiffness:300,mass:0.5}, glide:{damping:20,stiffness:140,mass:0.9} } }`

## `kit.tsx` — Hooks & Helpers
- `clamp`, `easeOut`, `easeInOut`, `type WordTiming`
- `useSec(): { f, fps, width, height, s, fr(t) }`
- `useProg(t: number, dur: number, e = easeOut): number`
- `usePop(t: number, cfg = T.motion.pop): number`

## `kit.tsx` — World, Camera & Choreography
- `K = { t: number; x: number; y: number; z?: number; r?: number }`
- `CamState = { x, y, z, r, width, height }`; `useCam(): CamState`
- `kf(keys: K[], s: number, p: "x"|"y"|"z"|"r", def = 0): number`
- `ScienceWorldCam`: `{ keys: K[]; children; maxBlur?: number=3.5 }`
- `ParallaxLayer`: `{ depth?: number=0.6; origin?: [number,number]=[0,0]; children; style? }`
- `ParallaxSvg`: `{ depth?: number=0.6; origin?: [number,number]=[0,0]; opacity?: number=1; children }`
- `ZoneAtmosphere`: `{ x: number; y: number; r?: number=950; primary: string; secondary?: string; opacity?: number=0.34 }`
- `HeroGroup` (SVG): `{ x, y, t, settleT?=t+0.55, settleDur?=0.72, enterScale?=1.68, enterX?=0, enterY?=85, enterRot?=-4, floatAmp?=5, floatSpeed?=1.8, children }`
- `FocusSpotlight` (SVG): `{ restX, restY, focusFrom, focusUntil, focusX?=0, focusY?=-30, focusScale?=1.55, dimmedScale?=0.65, dimmedOpacity?=0.25, ramp?=0.36, children }`
- `HeroStage` (DOM): `{ x, y, t, settleT?=t+0.55, settleDur?=0.7, enterScale?=1.45, enterX?=0, enterY?=70, enterRot?=-3, children }`
- `DepthMotes` (SVG): `{ w, h, count?=42, seed?=3, color?=T.theme.primary, secondary?=T.theme.secondary, soft?=false }`
- `CosmicBackdrop`: `{ w, h, theme?: ScienceThemeId="cosmos", stars?=95, grid?=false, drift?=true }`
- `WarpFlash`: `{ t: number; dur?: number=0.45; color?: string="#38e8ff" }`
- `Gate`: `{ pulses?: number[]=[]; children }`
- `VignetteOverlay`: `{ strength?: number=0.48 }`

## `kit.tsx` — Typography, Data & Captions
- `BadgeLabel`: `{ text, sub?, t, x, y, accent?=T.theme.primary, size?=44, center?=true }`
- `NumberCounter`: `{ from, to, t, t2, unit?="", decimals?=0, size?=124, color?=T.theme.secondary, x?, y? }`
- `FormulaCard`: `{ formula, label, t, x, y, w?=760, accent?=T.theme.primary }`
- `MythVsFact`: `{ myth, fact, tMyth, tFact, x, y, w?=840 }`
- `BarCompare`: `{ title?, items: {label,value,color,unit?}[], t, x, y, w?=680, max? }`
- `ScaleRuler`: `{ items: {label,sizeText,color?}[], t, x, y, w?=860 }`
- `ShortCaptions`: `{ words: WordTiming[], bottom?=360, highlightColor?=T.theme.secondary, chunkSize?=4 }`

## `kit.tsx` — Flat Geometric Science Visuals
- `PlanetOrb` (SVG): `{ x, y, r, color, shadowColor?="rgba(5,8,22,0.36)", haloColor?, ringColor?, t?=0, bands?=false }`
- `OrbitRing` (SVG): `{ cx, cy, rx, ry?, rot?=0, color?="rgba(56,232,255,0.35)", dashed?=true, t?=0 }`
- `OrbitingBody` (SVG): `{ cx, cy, rx, ry?, period?=6, phase?=0, r?=14, color?=T.theme.secondary, rot?=0 }`
- `AtomModel` (SVG): `{ x, y, size?=260, t?=0, accent?=T.theme.primary, coreColor?=T.theme.danger }`
- `WaveSim` (SVG): `{ x, y, w, h, freq?=3, amp?=45, speed?=4, color?=T.theme.primary, t?=0 }`
- `ParticleCloud` (SVG): `{ x, y, w, h, count?=24, seed?=1, color?=T.theme.primary, t?=0 }`
- `ProcessNode` (DOM): `{ x, y, w?=260, h?=110, title, sub?, accent?=T.theme.primary, t }`
- `FlowArrow` (SVG): `{ a: [number,number], c: [number,number], b: [number,number], t, dur?=0.55, color?=T.theme.secondary, width?=8 }`
- `CutawayLayer` (SVG): `{ x, y, r, layers: {frac,color,label?}[], t?=0 }`
- `HeroCard` (DOM): `{ src, aspect, w, x, y, t?=0, label?, accent?=T.theme.primary }`
