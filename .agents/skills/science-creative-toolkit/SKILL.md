---
name: science-creative-toolkit
description: Catalogue of science-explainer-studio Remotion components (src/styles/science/kit.tsx) with props and science visual recipes for Space, Physics, Biology, and Everyday Curiosity in both 16:9 and 9:16.
---
# Components in `src/styles/science/kit.tsx` (import from `../../styles/science/kit`)

## World, Camera, Depth & Hero Choreography
- `ScienceWorldCam keys={K[]}`: auto-adapts to 16:9 (`1920x1080`) or 9:16 (`1080x1920`), `K={t,x,y,z,r}`, automatic velocity blur + `useCam()` context.
- `CosmicBackdrop w h theme stars? grid? drift?`: rich layered gradient + deterministic twinkling starfield + drifting nebula glow orbs (`public/science/backdrop.jpg`).
- `ZoneAtmosphere x y r? primary secondary? opacity?`: localized radial color-temperature pool so each chapter/zone has its own visual mood.
- `ParallaxLayer depth? origin? children` / `ParallaxSvg depth? origin? opacity? children`: 2.5D depth layers (`depth < 1` background, `depth > 1` foreground).
- `HeroGroup x y t settleT? settleDur? enterScale? enterX? enterY? enterRot? floatAmp?` (SVG) & `HeroStage ...` (DOM): enters large/close in front of the camera lens, then glides into its resting canvas spot while secondary elements weave in around it.
- `FocusSpotlight restX restY focusFrom focusUntil focusX? focusY? focusScale? dimmedScale? dimmedOpacity? ramp?`: pulls a multi-panel SVG actor front-and-center in front of the camera during its narrated `[focusFrom, focusUntil]` window and steps it back cleanly when siblings take focus.
- `DepthMotes w h count? seed? color? secondary? soft?`: continuous drifting foreground bokeh & background sparks.
- `VignetteOverlay strength?`: screen-space radial vignette anchoring attention to the hero subject.
- `WarpFlash t dur? color?`: radial energy flash for chapter shifts or Big Bang / supernova reveals.
- `Gate pulses={[sec,...]} children`: subtle impact pulse when giant numbers or collisions land.

## Typography, Data & Captions
- `BadgeLabel text t sub? x y accent? size?`: rounded pill/card with glowing accent bar and spring pop (default `size=44`, sub `27+ px` for phone legibility).
- `NumberCounter from to t t2 unit? decimals? size? color?`: smooth rolling magnitude counter with optional unit suffix.
- `FormulaCard formula label t x y w? accent?`: crisp monospace/math card with glowing border & highlight pulse (default `w=760`, single-line formula).
- `MythVsFact myth fact tMyth tFact x y w?`: interactive split/flip card (strikes out Myth, illuminates Fact, default `w=840`).
- `BarCompare items={[{label,value,color,unit?}]} t x y w? max?`: animated rounded comparison bars with spring reveal.
- `ScaleRuler items={[{label,sizeText,color?}]} t x y w?`: logarithmic / powers-of-10 comparison bar.
- `ShortCaptions words={WordTiming[]} bottom? highlightColor? chunkSize?`: 9:16 Shorts/Reels phrase-boundary word-by-word kinetic captions (default `bottom=360`, `right: 130` clear of Shorts/Reels UI; groups cleanly on `breakAfter`, punctuation, and speech pauses).

## Flat Geometric Science Visuals (SVG / React)
- `PlanetOrb x y r color ringColor? haloColor? bands? t?`: flat-geometric shaded orb with crisp crescent shadow + soft halo + optional planetary ring.
- `OrbitRing cx cy rx ry rot? color? dashed? t?` + `OrbitingBody cx cy rx ry period speedOffset? r color rot?`: animated orbital paths & moons/electrons.
- `AtomModel x y size protons? electrons? t? accent?`: animated nucleus + tilted electron shells + glowing orbiting electrons.
- `WaveSim x y w h freq amp speed? color? t?`: animated sine/EM/sound wave with glowing trail.
- `ParticleCloud x y w h count seed color? t?`: deterministic floating atoms, photons, or microbes.
- `ProcessNode x y w h title sub? accent? t?` + `FlowArrow a c b t dur? color?`: rounded flowchart cards + animated curved arrows with traveling energy dot.
- `CutawayLayer x y r layers={[{frac,color,label?}]} t?`: concentric cross-section (Earth crust/mantle/core, Sun layers, Cell membrane/nucleus).
- `HeroCard src aspect w x y t? label? accent?`: frames an optional AI flat-vector illustration or NASA photo in a glowing rounded card.

# Science Recipes
- **Space / Cosmic Scale**: `PlanetOrb` (Earth) -> pull back camera `z: 0.5` -> reveal giant `PlanetOrb` (Sun/Jupiter) + `NumberCounter` (1.3M Earths) -> `ScaleRuler` -> `WarpFlash`.
- **Physics / Mechanism**: `FormulaCard` or `BadgeLabel` -> `AtomModel` + `WaveSim` -> `ProcessNode` chain with `FlowArrow` -> `NumberCounter` energy output.
- **Myth-Busting**: `HeroGroup` busts in with the intuitive myth visual -> `MythVsFact` flips -> camera dives into `CutawayLayer` or literal mechanism SVG proving why the myth fails -> single crisp takeaway.
- **9:16 Short / Reel Layout (Top-Callout / Full-Hero / Safe-Caption Stack)**: put the single primary callout (`BadgeLabel`/`FormulaCard`/`MythVsFact`) in the **TOP safe zone** (`camY - 680`, `y_screen ≈ 180–280`), fill the middle (`70%+` active frame, `900–980 px` wide heroes, zero repetitive small boxes) with literal SVG action + real-world anchors + side-by-side comparisons, and leave `bottom: 360px` & `right: 130px` clear for phrase-grouped `ShortCaptions`.
