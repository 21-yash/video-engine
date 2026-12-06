---
name: diorama-pipeline
description: Stage 7 build for story-diorama-studio (after user says "start") - voice prep, word alignment, 2.5D room/lighting/camera/rack-focus planning, Remotion build, diorama SFX mix, QA, render, credits, and YouTube/Reel publishing kit.
---
# Diorama Build Pipeline (Stage 7). Run steps in order. Paths relative to workspace root.
Let `V=02-videos/diorama/<slug>`, `EXP=99-exports/diorama/<slug>`, `E=00-setup/engine`, `PUB=$E/public/<slug>`, `SRC=$E/src/videos/<slug>`, `TD=00-setup/tools/diorama`.

## 1 Voice prep
- Concat multiple VO files if needed -> `$V/in/vo.wav`.
- `python3 00-setup/tools/voice/trim.py $V/in/vo.* $V/vo` -> `voiceover-trimmed.wav/.mp3`.
- Silence map: `ffmpeg -i $V/vo/voiceover-trimmed.wav -af silencedetect=noise=-38dB:d=0.12 -f null - 2> $V/vo/silence.txt`.

## 2 Alignment (word timestamps)
- `$V/vo/script.txt` = contents of `script_spoken.txt`. Optional `spoken.json` overrides beside it.
- `python3 00-setup/tools/voice/align.py $V/vo/voiceover-trimmed.wav $V/vo/script.txt $V/vo/words.json`.
- For **9:16 Shorts / Reels**: copy `words.json` to `$SRC/words.json`.

## 3 Plan (write `$V/plan.md` before coding)
1. Format & resolution: `16:9` (`1920x1080`) or `9:16` (`1080x1920`) from `STATUS.md`.
2. **Single-Video Character Consistency**: Pick ONE character rig (`2D` or `3D`) for the whole video and never mix/switch rigs or alter a character's silhouette/outfit/props mid-video.
3. **Shot Table (`shot-director` discipline)**: For every clause beat (`1.6–2.2 s` avg, `<= 3.5 s` max), specify: `tc | purpose | size/angle/lens | subject + pose/acting preset (no narrator lip-sync) | camera move + transitionIn | rack focus | room mood + props | key-word expressions | sound cue`.
4. Keep screen direction consistent, camera moving in every shot (`pushIn`, `pullOut`, `arcLeft/Right`, `craneUp/Down`, `trackWith`, `followObject`, `revealPullback`, `whipPan`, `snapZoom`, `handheld`), transitions mostly `cut` (~70%) with `dissolve`/`screenReveal`/`throughWindow`/`flashCut`/`wipeByForeground` where motivated, ensure every open door backs onto a lit 3D room, and hold-and-hit `10–15` frames on punchlines.
5. Build scenes from engine presets (`createRoomSet3D`, `createCharacterPreset` / `createCharacterPreset2D`, `applyCameraPreset`, `applyCameraMove`, `rackFocusPreset`, `playActingBeat`, `enforceForegroundPropRule`) — `Video.tsx` only states what happens.
6. Safe zone & text rule:
   - `16:9`: NO full subtitles; use in-world signage (`texDoorSign`, `texSignPlaque`, `createStudyDeskClutter3D`).
   - `9:16`: wire `captionContainerRef` + `protectedTargets` so `DioramaShortCaptions` auto-avoids faces, signs, and key props (`<= 20%` foreground prop coverage, never hiding torso/hands).
7. **1-of-1 Touches**: Use original cast/sets/signage, hand highlight spark, hero-prop ink boil where appropriate, and `EndStampIris` on the final shot.

## 4 Assets
- Textures: `python3 $TD/make_textures.py $E/public/diorama --seed <new number>` (record seed in `_ledger-diorama.md`).
- Diorama SFX library is in `$E/public/diorama/sfx` (`slam`, `launch`, `crash`, `door_open`, `door_shut`, `tick`, `ding`, `switch0..1`, `whoosh`, `pop0..1`, `siren`, `room_tone`).

## 5 Build
- Create `$SRC/timeline.json` from `words.json`, `$SRC/Video.tsx` (per-video `Video.tsx` architecture stays) playing `staticFile("<slug>/mix.wav")` once at top level, wrapping `DioramaGate` + `DioramaCam` + `SceneBeat`s + `AtmosphereOverlay` + (`DioramaShortCaptions` if 9:16). Both `16:9` and `9:16` formats stay supported.
- Register in `$E/src/Root.tsx` (`1920x1080` or `1080x1920`, 30 fps).
- `cd $E && npx tsc -p .` must pass.

### timeline.json schema (seconds; `tools/diorama/mix.py` reads it)
```json
{ "fps": 30, "duration": 60.5,
  "ev": {
    "btn": {"kind":"slam","t":0.8},
    "fly": {"kind":"launch","t":1.1},
    "door": {"kind":"door_open","t":7.2},
    "clk": {"kind":"tick","t":9.4,"count":4,"step":0.5},
    "pay": {"kind":"ding","t":18.4},
    "sw1": {"kind":"switch","t":55.2}
  },
  "sfx": [ {"t":0,"name":"room_tone","gain":-32,"loop":true}, {"t":36.4,"name":"whoosh","gain":-15} ] }
```

## 6 Mix
`python3 $TD/mix.py $SRC/timeline.json $V/vo/voiceover-trimmed.wav $E/public/diorama/sfx $PUB/mix.wav`
A quiet ducked music bed is allowed in the full mix. Verify loudness (`-14 LUFS`, `TP <= -1.0 dBTP`): `ffmpeg -i $PUB/mix.wav -af loudnorm=print_format=summary -f null -`.

## 7 QA (before and after final render — Mandatory Gate)
1. Capture and inspect a still frame per shot first (`node 00-setup/tools/render_stills.mjs <Comp> $V/qa <f1,f2,...>`) to approve look, framing, and caption placement.
2. Run automated QA on rendered output:
   `python3 $TD/qa.py $EXP/<slug>.mp4 --words $SRC/words.json --mood <mood> --out-dir $V/qa --strict`
   - Thresholds: `mean_luma >= 115` (`>= 105` for `"study"`), `dark < 40` under `12%` (`< 15%` `"study"`, `< 20%` night), `mean_sat <= 125`, `max_static_span <= 2.5 s`, `0` caption-sign collisions, stereo audio (`2ch`), and generates `contact_sheet_2fps.jpg`.
   - Check contact sheet against PDF §14 checklist: new shot every `1.2–3.5 s`, camera moving in every frame, faces readable at 25% zoom & clear of captions, expression swaps on key words, real character cast shadows + scene tint, hook visual in first `1.5 s`, distinct visual per mechanism clause, button ties back to hook, zero popping/z-fighting/black frames.
   - Fix any P0 failures before delivering.

## 8 Final Render, QA Gate, Credits & YouTube/Reel Publishing Kit
1. Render: `cd $E && bash ../tools/render_long.sh <Comp> ../../$EXP/<slug>.mp4 public/<slug>/mix.wav 30` (retains `.chunks/` until final green flag).
2. Run `contact_sheets.py` and `qa.py`, inspect all sheets, **list all QA/visual flaws in chat, and ask the user** if they want to patch (`patch_video.sh`) or re-render before cleaning `.chunks/`. Verify `ffprobe` duration.
3. Copy `$V/vo/voiceover-trimmed.mp3` -> `$EXP/<slug>-voiceover-trimmed.mp3`.
4. Write `$EXP/<slug>-credits.txt` (factual/story sources).
5. Write `$EXP/<slug>-publish.md` (3 Titles, Description, Chapters/Beats, Hashtags, Tags, Pinned Comment, Thumbnail/Cover concept) and display in final reply.
6. Update `$V/STATUS.md`, `02-videos/STATUS.md`, and `02-videos/_ledger-diorama.md`.
