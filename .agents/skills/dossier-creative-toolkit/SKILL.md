---
name: dossier-creative-toolkit
description: Catalogue of Dossier Remotion components (src/styles/dossier/kit.tsx) with props, plus 16:9 and 9:16 layout/camera recipes for documentary-videos-studio.
---
# Components in `src/styles/dossier/kit.tsx` (import from `../../styles/dossier/kit`)

## World & Camera
- `WorldCam keys={K[]}`: continuous camera over world px (`K={t,x,y,z,r}`); adapts automatically to `16:9` (`1920x1080`) and `9:16` (`1080x1920`); automatic velocity blur.
- `WorldDesk w h`: archival desk surface under everything (`public/dossier/desk.jpg`).
- `Gate shakes={[sec,...]}`: gate weave + impact shake (screen space).
- `FilmLayer vignette`: grain/flicker/dust/vignette (top layer; auto-sizes to 16:9 or 9:16).
- `BurnFlash t dur`: light-burn (chapter changes, gunfire). `Shutter t`: 2-frame black.
- `kf(keys,s,prop)`: sample any keyframe track. `useSec()` -> `{f,fps,width,height,s,fr}`; `useProg(t,dur)` -> `0..1`.

## Prints, Paper & Captions
- `WPrint src aspect w keys={K[] with s,r} t0 from=[dx,dy,drot]`: archival print in world space; children are local (labels, pen marks). Shrink-aside = add keys `{t:x-1, ...same}, {t:x-0.2, x:.., y:.., s:0.55, r:-6}`.
- `printBox(w,aspect)` -> `{b,W,H}`; `pinAt(w,aspect,keys,s)` -> world pin point (for strings).
- `TypeLabel text t cps size style bar`: typewriter (redaction-tape bar or bare). `Roll from to t t2`: rolling number.
- `NewspaperClip paper date headline subhead? columns? w? h? keys t0 from? children?`: aged newsprint clipping with masthead, bold headline, columns, pin, and `K[]` keyframes. Use whenever narration references newspapers or press reports.
- `PenPath d t dur width` + `wobblyEllipse(cx,cy,rx,ry,seed)`: red pen. `StringLine a b t dur sag`. `Stamp text t x y rot size`. `Pin x y`.
- `DossierShortCaptions words={WordTiming[]} bottom? chunkSize?`: 9:16 Shorts/Reels phrase-grouped redaction-tape kinetic captions (default `bottom=360`, `right: 130` clear).

## Maps
- `MapBase map x y s land svg children`: map sheet (data from `00-setup/tools/dossier/make_map.py`). `mapXY(map,lon,lat)` -> plate px.
- `CountryFocus d t rgb id` with `NATION.aggressor|defender|ally|neutral`: glow outline + wash.
- `Arrow a c b t dur width` · `RouteLine d t dur` · `PulseMarker x y t` · `MapText x y text`.
- Icons (plate px, pop-in): `TankIcon a c b t t2` · `PlaneIcon a b t t2` · `ShipIcon x y t` · `BurstIcon x y t size` · `MissileIcon a b t t2 arc` · `FireIcon x y t` · `TroopsIcon a b t t2`.

# Recipes
- **War origin**: date card -> hero print (labels name/role/date) -> red circle on detail -> shrink aside -> reaction print -> fly to era map: aggressor glow, arrows + tanks/planes, defender glow, bursts -> pull back: leaders pinned on map edge, strings to capital -> stamp.
- **Crime case**: typewriter case header -> suspect/scene prints with tape labels -> evidence board strings -> map with `RouteLine` + `PulseMarker` -> document print with red underline -> verdict `Stamp`.
- **Colonial / Raj**: 1880-1930 basemap of South Asia (`lon 60-100, lat-top 38`) -> `PulseMarker` cities -> telegram prints -> date cards.
- **9:16 Short / Reel**: keep world compact (`~2400x4200`), center main prints/maps around `x: 540, y: 760` (upper two-thirds), keep `bottom: 360` & `right: 130` clear for phrase-grouped `DossierShortCaptions`.
