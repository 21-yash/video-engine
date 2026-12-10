---
name: toonworld-script
description: Stages 1-5 of toon-world-studio — animated-shorts-kit story formula (contradiction hook, quoted lines, grow-in-threes, clause rhythm) + Director word-keyed camera take plan (K(T(...))).
---
# Stages 1–5 — Story Formula & Director Shot Plan (`toon-world-studio`)

Follow the `animated-shorts-kit` 4-step story & director workflow using our original `src/styles/toonworld/` characters, sets, and props:

## 1. Story Formula (`02_STORY_FORMULA.md`)
- **Hook (`0–4 s`)**: ONE sharp sentence, zero preamble, no year/"once upon a time" opener. Built on a contradiction or absurd action:
  - Strange action: *"He paid strangers to push empty carts around his store."*
  - Paradox fact: *"Hanoi paid citizens for dead rats, and ended up with thousands more rats."*
- **Story Arc**:
  1. Someone does something that looks stupid or creates a flawed rule.
  2. Others push back with short quoted character lines (`"Just bring the tails."`, `"No way."`). **Only quoted lines lip-sync (`talk: true`)**.
  3. Escalation gets visibly worse (`Grow in threes`: *"One dropped. Then another. Then all eight."*).
  4. **Pivot & Mechanism**: Show the result FIRST, then explain the logic cleanly in 1–3 sentences with small exact numbers.
  5. **Button**: Twist, karma, or callback ending `0.1–0.5 s` after the last spoken word. Zero goodbye or "subscribe".
- **Pace & Length**:
  - `9:16` Shorts: `45–65 s` (`145–250 words`, `3.3–3.8 wps`, longest pause `<= 0.4 s`).
  - `16:9` Long-form: `2–20 min` (`~150 wpm`), modular multi-beat chapters.
  - Author `script_marked.txt` with `[shotname]` markers before the first word of each beat so `timeline.py` maps exact voice timestamps (`SHOT_REAL`, `T(tl, shot, word)`).

## 2. Director Shot Plan (`plan.md`, `03_CAMERA_GRAMMAR.md`)
Before editing `takes.ts`, write a crisp **Director Shot Plan**:
- **Travel Between Subjects Instead of Cutting**: Average shot length `3.4–5.0 s`; camera moving `> 77%` of the time; zero dead static holds.
- **Word-Synced Keys**: Every beat (`Take`) opens on key 0 (`at: SHOT_REAL.<beat>`) and uses `K(T(TIMELINE, '<shot>', '<word>'), sub, size, az, el, fov, {move, dur, push, ...})` to push in on reactions (`53%` push-ins), pull back to reveal (`22%` pull-backs), and `arc` / `pullpush` between characters and hero props (`'prop:<name>'`, `'arms:<who>'`, `['a', 'b']`) on the exact spoken word!
- **3/4 Eye-Level Camera Angles**: Keep street/interior azimuths angled `15°–55°` (`az`) with `el` `4°–10°` so architectural relief, awnings, depth layers, and cast shadows read clearly — never flat `az: 0` wall shots!
- **Document per beat**: `shot | t0..t1 | world + tod | cast paths & poses (walkSeg / carOn / seq / autoGaze) | props (PROPS) | camera keys K(T(...)) + move + size | sfx`.
