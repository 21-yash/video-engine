---
name: dossier-style
description: The locked Dossier archival look, motion, camera, 16:9 vs 9:16 caption rules, and sound rules for documentary-videos-studio.
---
# Dossier Style Rules (visual system credited to Dossier)
Source of truth: `MASTER-PROMPT.md` §3A + `00-setup/engine/src/styles/dossier/tokens.ts`.

## Visual Identity
1. One continuous desk world per chapter: the camera glides (`WorldCam`); prints shrink aside before the next lands.
2. Archival tactility: prints with cream borders/pins/shadows, redaction-tape typewriter labels, red pen, strings, stamps, film grain.
3. Living maps: right-era borders (`fetch_basemap.sh`), glowing country highlights in nation colours, arrows and cartoon icons that act out events.
4. **Visual Pacing & Anti-Dead-Air Rule (CRITICAL)**:
   - **Never leave a > 2.5 s static window** where nothing changes on screen except captions/subtitles or minor camera drift.
   - Trigger a distinct visual beat every **1.5–2.5 s** (clause-level rhythm): a camera glide/reframe, `WPrint` drop/shrink-aside, `NewspaperClip`, `TypeLabel`, `PenPath` circle/underline/arrow/strike, `Roll`, `PulseMarker`, `RouteLine`, `StringLine`, or `Gate` shake.
5. **Document & Newspaper Fidelity Rule**:
   - Whenever narration cites a newspaper, headline, letter, memo, telegram, or logbook, render a physical paper artifact (`NewspaperClip`, `WPrint`, or dossier sheet) showing its masthead, date, and headline with red pen markups—never leave it solely as a map or bare background.
6. **Format Text Rule**:
   - **16:9 Long-form**: NO full subtitles/captions — text appears strictly as typewriter labels, date cards, and stamps.
   - **9:16 Vertical Shorts / Reels**: Render `DossierShortCaptions` (phrase-boundary archival redaction-tape captions at `bottom: 360`, keeping bottom `360px` and right `130px` clear of YouTube Shorts / Instagram Reels UI).

## Bans
- Hard-cut slideshows, flat full-screen photos without print treatment, modern UI/neon/gradients, emojis, stock "glitch" transitions, music beds, more than one accent colour outside maps, cartoon PEOPLE (icons are vehicles/objects/helmets only), gore.

## Motion Numbers
- Print drop spring: `{ damping: 15, stiffness: 140, mass: 0.9 }`
- Camera glide: `0.5-0.9 s` ease-in-out `(0.65, 0, 0.35, 1)` + slow `3-7 %` push per beat
- Pen ellipse `0.5 s`; strike `0.3 s`; string `0.4 s`; stamp spring `{ 14, 420, 0.5 }`; shake `0.45 s`; year roll `0.5-0.8 s`.
- Map colours (`NATION`): aggressor `168,44,40` · defender `58,108,168` · ally `64,138,84` · neutral `196,160,70`.
