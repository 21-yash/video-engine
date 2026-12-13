# GEMINI.md
Read `MASTER-PROMPT.md` first; it is the contract.

- **Styles (Stage 0)**: `documentary-videos-studio` (`dossier`: archival, Dossier), `science-explainer-studio` (`science`: flat geometric), `stickman-3d-studio` (`stickman3d`: stickmen in 3D), `blocky-story-studio` (`blocky`: cube twists), `papercraft-studio` (`papercraft`: cardstock), `toon-world-studio` (`toonworld`: cutouts in 3D), `explainer-shorts-studio` (`explainer`: continuous cel-inked 3D explainers).
- **Formats**: `16:9` (`1920x1080`) & `9:16` (`1080x1920`).
- **Stage Gate**: 1 stage/turn, then STOP (`next`); build only after `"start"`.
- **Language**: English/Roman Urdu, short & direct; code/comments English.
- **Setup & Toolchain** (no WindowsApps stubs): Run `bash 00-setup/setup.sh` if `00-setup/SETUP-OK`/`ENV-REPORT.md` missing/changed. Python: `"$env:LOCALAPPDATA\Programs\Python\Python313\python.exe"` (PS) / `"${LOCALAPPDATA:-}/Programs/Python/Python313/python.exe"` (Bash; else `Python312`/`python3`). Git Bash: `C:\Program Files\Git\bin\bash.exe` (prepend `$(cygpath -u "$LOCALAPPDATA")/Programs/Python/Python313` to `PATH`).
- **Tracking**: `02-videos/<style>/<slug>/STATUS.md` & `02-videos/STATUS.md`.
- **Skills (`.agents/skills/`)**: `studio-router`, `dossier`, `science`, `stickman3d`, `blocky`, `papercraft`, `toonworld`, `explainer`.
- **Delivery (`99-exports/<style>/<slug>/`)**: `<slug>.mp4`, `<slug>-voiceover-trimmed.mp3`, `<slug>-thumbnail.jpg` (`<PascalSlug>Thumb`), `<slug>-credits.txt`, `<slug>-publish.md` (YT/Reels plain copy-paste ONLY: NO `*`, `` ` ``, `\$`). Keep `.chunks/` until QA flaws listed & user approves.
- Never claim to hear audio; never ship third-party footage/music.
