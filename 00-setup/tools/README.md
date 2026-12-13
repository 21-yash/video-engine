Tools (all CPU, procedural textures & synth SFX, zero API keys required):

## Shared Identical Tools (`00-setup/tools/`)
- `studio.py`: optional unified CLI wrapper (`new`, `vo`, `mix`, `check`, `stills`, `render`, `qa`, `archive`) around the scripts below
- `env_report.sh`, `bench_render.sh`: environment capabilities / render speed
- `voice/trim.py`, `voice/align.py`: pause trimming, forced word alignment (`pocketsphinx`)
- `contact_sheets.py`: QA frame sheets
- `qa.py`: automated visual + staging + audio QA checks (`qa_report.json` + 2 fps contact sheet)
- `render_long.sh`: chunked, resumable final render (run from `00-setup/engine/`)
- `colab_render.py` & `colab_remotion_render.ipynb`: pack composition/assets (`studio.py colab-pack`), render on Google Colab GPU (via `colab-mcp` or browser), and unpack export (`studio.py colab-unpack`)

## Style-Specific Tools (kept separate per style)
### `00-setup/tools/dossier/` (`documentary-videos-studio`)
- `prep_prints.py`: archival print treatment (+ aspect ratio)
- `fetch_basemap.sh`, `make_map.py`: historical borders (1700-2010) -> map json for `MapBase`
- `make_textures.py`: desk/paper/map plate/grain (new `--seed` per video -> `public/dossier`)
- `make_sfx_dossier.py`: synthesized archival SFX library (`public/dossier/sfx`)
- `mix.py`: voice + dossier SFX from `timeline.json`

### `00-setup/tools/science/` (`science-explainer-studio`)
- `prep_illustrations.py`: optional AI flat-vector illustrations or NASA/Wikimedia images (+ aspect ratio)
- `make_textures.py`: cosmic/bio/quantum/earth backdrop & nebula plate (`--seed` & `--theme` -> `public/science`)
- `make_sfx_science.py`: synthesized science SFX library (`public/science/sfx`)
- `mix.py`: voice + science SFX from `timeline.json`

### `00-setup/tools/stickman3d/` (`stickman-3d-studio`)
- `make_textures.py`: initializes `public/stickman3d` manifest (painted textures render deterministically via Canvas2D in `painted.ts`)
- `make_sfx_stickman3d.py`: synthesized comedic/cinematic 3D stickman SFX (`public/stickman3d/sfx`)
- `mix.py`: voice + stickman3d SFX from `timeline.json`

### `00-setup/tools/blocky/` (`blocky-story-studio`)
- `make_textures.py`: initializes `public/blocky` manifest (knit normal maps, face decals, clothing, signs, and surfaces render via Canvas2D in `textures.ts`)
- `make_sfx_blocky.py`: synthesized toy-world comedic story SFX (`public/blocky/sfx`)
- `mix.py`: voice + blocky SFX from `timeline.json`
- `validate_film.mjs`: fast pre-render static validator for `BlockyFilmSpec`

### `00-setup/tools/papercraft/` (`papercraft-studio`)
- `extract_cutouts.py`: reference/cutout sheet slicer (`public/<slug>/cutouts`)
- `make_textures.py`: cardstock textures (`public/papercraft`)
- `make_sfx_papercraft.py`: synthesized warm paper foley SFX (`public/papercraft/sfx`)
- `mix.py`: voice + papercraft SFX from `timeline.json`
- `validate_film.mjs`: fast pre-render static validator for `PapercraftFilmSpec`

### `00-setup/tools/toonworld/` (`toon-world-studio`)
- `timeline.py`: identity timeline + `CAPS` generator (`script_marked.txt` + `words.json` -> `timeline.ts`)
- `check_gates.mjs`: pre-render logic, framing, and camera telemetry gate runner
- `make_sfx_toonworld.py`: synthesized comedic/cinematic SFX (`public/toonworld/sfx`)
- `mix.py`: stereo voiceover + panned SFX master (`-14 LUFS`, `-1 dBTP`)
- `qa_sheet.mjs` / `qa.py`: keyframe contact sheets and automated QA checks

### `00-setup/tools/explainer/` (`explainer-shorts-studio`)
- `make_textures.py`: initializes `public/explainer` manifest (pegboard, hatch, tiles, brick, banknotes, grain render via Canvas2D in `materials.ts`)
- `make_sfx_explainer.py`: synthesized crisp explainer SFX (`public/explainer/sfx`)
- `mix.py`: voiceover + explainer SFX master (`-16 LUFS`, `-1.5 dBTP`, no music bed)
- `validate_film.mjs`: static gate runner (hard cuts <=3 after 85%, scale ladder, label gaps, loop parity, originality)
- `check_video.py`: post-render video cut, dead-second, and loop SSIM checker
