---
name: dossier
description: Consolidated skill for documentary-videos-studio (Dossier archival style) covering Visual Identity, Bans, Motion rules, and Stages 1-5 Script & Planning. Read references/toolkit.md in Stage 5 and references/pipeline.md in Stage 7 after "start".
---
# Dossier Style & Production Guide (`documentary-videos-studio`)
Source of truth: `MASTER-PROMPT.md` §3A + `00-setup/engine/src/styles/dossier/tokens.ts`.
Visual system credited to **Dossier**.

> **Lazy-loaded references:**
> - **Stage 5 (Shot & Asset Plan):** Read [`references/toolkit.md`](references/toolkit.md) for the full `src/styles/dossier/kit.tsx` component catalogue, map/print props, and 16:9 / 9:16 recipes.
> - **Stage 7 (Build after `"start"`):** Read [`references/pipeline.md`](references/pipeline.md) for voice prep, alignment, `DossierShortCaptions` sync, `timeline.json` schema, SFX mix, QA, render, credits, and publishing kit.

---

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

---

## Writing & Planning (Stages 1–5)

### Topics (Stage 1)
Strong topics have: a date, a place you can show on a map, named people (photos exist), a turning point, and a question the viewer wants answered. Title formulas: "The [Day/Hour] That [Consequence]", "How [Small Event] Started [Big War]", "The [Crime] Nobody Solved", "Why [Empire] Really [Fell/Left]". South-Asia angles (British Raj, Partition, 1971, Karachi/Lahore/Bombay incidents, 80s-90s cases) and classic mysteries/heists perform well. Check `02-videos/_ledger-dossier.md` to avoid repeats.

### Research (Stage 2)
Search pattern: `<topic> timeline`, `<topic> causes`, `<key person> biography`, `<topic> casualties`, `<topic> map`, `<topic> controversy`. Prefer britannica.com, history.com, bbc.co.uk, ushmm.org, nationalarchives.gov.uk, loc.gov, dawn.com, thehindu.com, university sites, Wikipedia (cross-check). Record lon/lat for places. Flag disagreements.

### Format & Script (Stages 3–4)
- Pace: ~150 words/min.
- **16:9 Long-form (2-20 min)**:
  - Cold open (<= 10 s): drop into the most dramatic moment, then "But to understand why, we have to go back...".
  - Chapter headers (`## Chapter 2 - The Spark`) every 60-120 s. Do not read headers aloud.
- **9:16 Vertical Short / Reel (30-90 s)**:
  - Zero throat-clearing: hook in the first 3 s ("In 2003, a thief left behind half a salami—and lost $100 million.").
  - Tight 3-beat micro-arc: Hook (0-5s) -> Case/Map Twist (5-45s) -> Verdict Stamp payoff (last 10s).
- Sentences of 6-16 words. One idea per sentence. Concrete nouns: dates, places, names, numbers.
- Every 15-30 s give the eye a visual hook word: date (`Roll`), place (`MapBase`), person/object (`WPrint`), number (`Roll`), document (telegram print), verdict (`Stamp`).
- Neutral, factual tone; show both sides on disputed facts; no graphic gore; respectful with victims.
- Ending: answer the opening question + one memorable line. No "like and subscribe" unless asked.
- `script_spoken.txt`: same words, numbers/symbols spelled out, abbreviations expanded as spoken.

### Shot & Asset List (Stage 5)
Read [`references/toolkit.md`](references/toolkit.md) for the exact component props and layout recipes before finalizing the shot list.
For each beat: `mm:ss (est) | words | visual | source A/B/C`.
- **16:9 Long-form**: typically ~1 image per 15-25 s (25-40 images for 10 min).
- **9:16 Shorts / Reels**: keep viewer load tiny — **2-5 key images** max (or 0-2 if driven by maps, date cards, and typewriter labels).
- B-items (web): specific search query in a code block + where to search + filename.
- C-items (AI) prompt template (atmosphere only, never fake identifiable real people/events):
```
Authentic 1930s black-and-white press photograph of [scene], grainy film stock, soft focus, light scratches and dust, documentary realism, natural light, muted contrast, no text, no watermark, no modern objects, 3:2 aspect ratio
```
Era variants: 1940s war-time newsreel still / 1970s faded colour Kodachrome / 1980s 35mm colour press photo / 1990s VHS-era news photo.

> **Stage 7 Build:** Once the user says `"start"`, read [`references/pipeline.md`](references/pipeline.md) and execute steps in order.
