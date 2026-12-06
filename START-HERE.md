# START HERE — Unified Video Production Studio

One workspace supporting multiple animation styles with shared dependencies and isolated style kits, SFX, textures, and ledgers.

## Available Styles
1. **Documentary (`documentary-videos-studio`)** *(visual system credited to Dossier)*
   - Dark archival desk, physical prints with pins & redaction-tape typewriter labels, red pen circles & strings, living historical maps with glowing countries and animated icons, continuous camera glides.
   - Supports **16:9 YouTube Long-form (2-20 min)** and **9:16 Vertical Shorts / Reels (30-90 sec)**.
2. **Science Explainer (`science-explainer-studio`)**
   - Vibrant Kurzgesagt-inspired flat geometric worlds (`cosmos`, `bio`, `quantum`, `earth`), animated atoms, orbits, waves, cutaways, comparison charts, myth-vs-fact cards, and continuous scale zooms.
   - **100% procedural** (zero image downloads required).
   - Supports **16:9 YouTube Long-form (2-20 min)** and **9:16 Vertical Shorts / Reels (30-90 sec)**.

## How to Use in Antigravity
1. Open this folder (`videos`) in a new chat.
2. Write: **"MASTER-PROMPT.md padho aur kaam shuru karo."** (or **"Read MASTER-PROMPT.md and start."**) — or specify your style right away (e.g., *"Use documentary style"* / *"Use science style"*).
3. Gemini checks setup, says **Ready**, confirms the style, and walks step-by-step (waiting for your approval at each stage):
   1. **Topics**: 10 ideas (or give your own topic)
   2. **Research**: verified facts, timeline/mechanism, sources, disputed points
   3. **Format & Length**: **16:9 Long-form** (2-20 min) OR **9:16 Short/Reel** (30-90 sec)
   4. **Script**: full narration + voiceover recording guide (`script_spoken.txt`)
   5. **Shot & Asset List**: what Gemini builds vs what you provide (Science = 0 images; Documentary = archive photos/AI stills for 16:9, minimal 2-5 images for 9:16 Shorts)
   6. **Collect Material**: send voiceover (+ image zip if Documentary)
   7. Write **`start`**: Gemini builds, mixes SFX, checks QA stills, renders final MP4, and delivers everything neatly inside `99-exports/<slug>/`:
      - Final MP4 (`99-exports/<slug>/<slug>.mp4`)
      - Trimmed voiceover (`99-exports/<slug>/<slug>-voiceover-trimmed.mp3`) for adding music
      - Credits (`99-exports/<slug>/<slug>-credits.txt`)
      - **YouTube & Reel Publishing Kit** (`99-exports/<slug>/<slug>-publish.md` — titles, description, timestamps, hashtags, tags, pinned comment, thumbnail/cover hook)
   8. **Revisions**: tell the timestamp (`mm:ss`) and what to change.
