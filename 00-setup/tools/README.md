Tools (all CPU, procedural textures & synth SFX, zero API keys required):

## Shared Identical Tools (`00-setup/tools/`)
- `env_report.sh`, `bench_render.sh`: environment capabilities / render speed
- `voice/trim.py`, `voice/align.py`: pause trimming, forced word alignment (`pocketsphinx`)
- `contact_sheets.py`: QA frame sheets
- `render_long.sh`: chunked, resumable final render (run from `00-setup/engine/`)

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

### `00-setup/tools/diorama/` (`story-diorama-studio`)
- `make_textures.py`: plaster wall grain & twilight sky backdrop (`--seed` -> `public/diorama`)
- `make_sfx_diorama.py`: synthesized comedic/cinematic diorama SFX (`public/diorama/sfx`)
- `mix.py`: voice + diorama SFX from `timeline.json`

### `00-setup/tools/stickman3d/` (`stickman-3d-studio`)
- `make_textures.py`: initializes `public/stickman3d` manifest (painted textures render deterministically via Canvas2D in `painted.ts`)
- `make_sfx_stickman3d.py`: synthesized comedic/cinematic 3D stickman SFX (`public/stickman3d/sfx`)
- `mix.py`: voice + stickman3d SFX from `timeline.json`
