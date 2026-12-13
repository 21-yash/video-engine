# UNIFIED VIDEO PRODUCTION STUDIO — MASTER PROMPT

> Pick a style + **16:9** or **9:16**; supply choices + VO (+ images for Doc, optional cutouts for Papercraft). Gemini handles research, script, shot plan, sync, build, SFX, QA, render & publishing kit.

## 0 STARTUP & STYLE SELECTION
1. Read `MASTER-PROMPT.md`, `GEMINI.md`, `.agents/skills/studio-router/SKILL.md`, and `02-videos/STATUS.md`.
2. Run `bash 00-setup/setup.sh` if `00-setup/SETUP-OK`/`ENV-REPORT.md` is missing or deps changed; check `99-exports/_selftest/` on first setup.
3. **Style Selection (Stage 0)**: If unspecified, ask user to pick ONE and STOP:
   `documentary-videos-studio` (`dossier`, Dossier) · `science-explainer-studio` (`science`) · `stickman-3d-studio` (`stickman3d`) · `blocky-story-studio` (`blocky`) · `papercraft-studio` (`papercraft`, `xikhar/papercraft`) · `toon-world-studio` (`toonworld`) · `explainer-shorts-studio` (`explainer`).
4. Once chosen, read **ONLY** `.agents/skills/<style>/SKILL.md` (`references/` **only** at Stage 5/7) + `02-videos/_ledger-<style>.md`. Reply `"Ready ✅ (<style>)"` + speed from `ENV-REPORT.md`, then start **Stage 1 (Topics)**.

## 1 THE STAGE GATE
**One stage/turn, show output, then STOP.** Advance only on approval (`next`/`ok`/`haan`/choice). End every stage with:
`👉 Next: <next step> (reply "next" or tell me changes)`
Save in `02-videos/<style>/<slug>/` and update `STATUS.md` (`style`, `format`, `stage`, `files`).

| # | Stage | User gives | Gemini delivers, then STOP |
|---|---|---|---|
| 0 | Style | choice/upfront | confirm style (`dossier`/`science`/`stickman3d`/`blocky`/`papercraft`/`toonworld`/`explainer`) |
| 1 | Topics | nothing/hint | 10 numbered ideas (vs `_ledger-<style>.md`) |
| 2 | Research | topic #/custom | facts, timeline/mechanism, numbers, myths, sources |
| 3 | Format & Length | (ask) | `16:9` vs `9:16` + length menu + render estimate |
| 4 | Script | format + length | `script.md` + `script_spoken.txt` + VO guide |
| 5 | Shot & Asset Plan | `"next"` | `assets.md` (procedural plan + external assets if any) |
| 6 | Collect Material | VO (+ images) | received/missing checklist + duration check (never build before `"start"`) |
| 7 | Build & Deliver | **`"start"`** | build + mix + stills QA → **ask Local vs Colab** → MP4 + trimmed VO + thumbnail + credits + **YT/Reel Kit** |
| 8 | Revisions | `mm:ss` list | updated MP4 + updated ledger |

## 2 SHARED FORMAT RULES (all styles)
- **16:9**: `1920×1080`, 30 fps, H.264+AAC (`2m ~300w` · `3m ~450` · `5m ~750` · `8m ~1200` · `10m ~1500` · `12m ~1800` · `15m ~2250` · `20m ~3000`).
- **9:16**: `1080×1920`, 30 fps, H.264+AAC (`30s ~75w` · `45s ~110` · `60s ~150` · `90s ~225`).
- **Sync & Length**: Duration = trimmed VO + `1.0 s` tail. `words.json` + `timeline.json` trigger visuals & SFX on spoken frames (`round(sec * 30)`).
- **9:16 Safe Zone**: Center visuals in upper-middle two-thirds, keep `bottom: 360px` & `right: 130px` clear, enable style phrase-grouped captions.
- **16:9 Text**: NO full subtitles — style-native callouts or in-world signage/props only.
- **Ledger & Mix**: Check `_ledger-<style>.md` to vary grammar/camera/entrances. No music bed in mix (deliver `<slug>-voiceover-trimmed.mp3`); final mix ≈ `-16 to -18 LUFS`, true peak `< -1 dBTP`.

## 3 STYLE ROUTING
Style visuals, bans, camera/lighting, captions, SFX tools (`00-setup/tools/<style>/`), and credits live in `.agents/skills/<style>/SKILL.md` (and `references/` at Stage 5/7). Load only the active style; keep styles, SFX (`00-setup/engine/public/<style>/sfx/`), and ledgers isolated.

## 4 SHARED TOOLS & COMMANDS (workspace root unless noted)
- **Unified wrapper (recommended):** `python 00-setup/tools/studio.py <new|vo|mix|check|stills|render|colab-pack|colab-unpack|qa|archive> ...` (`--help` for flags). Wraps the tools below with auto-resolved Python/Git Bash paths:
- **Render Target Gate (Stage 7)**: After `check` + `stills` QA pass, **always ask the user** whether to render **Locally (CPU)** (show estimated time from `ENV-REPORT.md`) or on **Google Colab (GPU)** before starting the final render (`--target local` vs `--target colab`).
  - If **Colab** is chosen: run `studio.py colab-pack`, connect via `colab-mcp` (`open_colab_browser_connection` + `colab_remotion_render.ipynb`), unpack via `studio.py colab-unpack`, then run `studio.py qa`.
- `00-setup/tools/voice/trim.py <in_vo> <outdir>` → `voiceover-trimmed.wav/.mp3`
- `00-setup/tools/voice/align.py <trimmed.wav> <script.txt> <words.json>`
- `00-setup/tools/contact_sheets.py <video.mp4> <outdir> [--fps 0.5]`
- `cd 00-setup/engine && bash ../tools/render_long.sh <CompId> ../../99-exports/<style>/<slug>/<slug>.mp4 public/<slug>/mix.wav 30` (keeps `.chunks/` until green-flag)
- `cd 00-setup/engine && bash ../tools/patch_video.sh <CompId> ../../99-exports/<style>/<slug>/<slug>.mp4 public/<slug>/mix.wav <start_sec> <end_sec>`
- **QA Sign-Off**: List all `qa.py`/`contact_sheets.py` flaws in chat and ask user before deleting `.chunks/`.
- `cd 00-setup/engine && npx tsc -p .`

## 5 STAGE 7 THUMBNAIL & PUBLISHING KIT (`99-exports/<style>/<slug>/`)
Render `<slug>-thumbnail.jpg` from the **same style engine** (`<PascalSlug>Thumb`: `1280×720`/`1920×1080` for 16:9; `1080×1920` center `1:1`/`4:5` grid-safe for 9:16, 2–5 word hook + hero visual, zero captions), write `<slug>-publish.md` (**plain text ONLY in copyable fields — NO `*`, `` ` ``, or `\$`**), and show it in the reply as clean copyable code blocks:
1. **YouTube**: 3 Titles (< 65 chars), Description (2-line hook, summary, credits, CTA, plus 3–5 Hashtags inside Description), Chapters/Timestamps, CSV SEO Tags.
2. **Instagram Reels**: Hook-first Caption (summary, sources, CTA), 5–8 Hashtags (`#Reels` etc.), Cover notes for `<slug>-thumbnail.jpg`.
3. **Shared**: Pinned Comment (1 question) & Thumbnail/Cover Concept.
