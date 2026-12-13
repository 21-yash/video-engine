# Voice Pipeline & Cloud TTS (Colab T4)

Because this studio workstation uses a dual-core CPU (`i5-6300U`, ~8 GB RAM, integrated graphics), heavy expressive TTS models run on **Google Colab (free T4 GPU)** while lightweight trimming and word alignment run locally.

## Files

- `colab_persona_designer_qwen3.ipynb` — **Step 1 (Recommended first):** Design 100% original channel personas (`science_tutor`, `stickman_upbeat`, `blocky_storyteller`) via **Qwen3-TTS VoiceDesign**, listen in Colab, and generate beat-by-beat narration via **Qwen3-TTS Base**.
- `colab_chatterbox_director.ipynb` — **Alternative / Expressive Shorts Director:** Upload any 10–20s Golden Anchor `.wav` (for example from the Qwen3 Persona Designer or your own voice) and direct lines with `[hook]`, `[calm]`, and `[twist]` emotion tags via **Chatterbox TTS**.
- `trim.py` — Local CPU pause trimmer (`voiceover-trimmed.wav` + `voiceover-trimmed.mp3` + `cuts.json`).
- `align.py` — Local CPU `pocketsphinx` forced aligner (`words.json`).

## Workflow

1. Upload `colab_persona_designer_qwen3.ipynb` (or `colab_chatterbox_director.ipynb`) to [Google Colab](https://colab.research.google.com/).
2. Select **Runtime -> Change runtime type -> T4 GPU**.
3. Run the Persona Designer to create and save your Golden Anchor `.wav` clips (keep them in Google Drive or download them so your channel voice stays consistent across videos).
4. Paste `script_spoken.txt`, generate beat-by-beat, re-roll any weak lines, and download `voiceover.wav`.
5. Drop `voiceover.wav` into `02-videos/<style>/<slug>/` and continue Stage 6/7 locally with `trim.py` and `align.py`.

## ElevenLabs Voice IDs (Generate Once Per Video)

- **`science-explainer-studio` (`science`):** `Brady J - Engaging E-Learning Tutor` -> `eVbXsk380msCd98VvvmQ`
- **`toon-world-studio` (`toonworld`):** `Alex - Upbeat, Energetic and Clear` -> `yl2ZDV1MzN4HbQJbMihG`
- Use `eleven_turbo_v2_5` (`0.5x` credits/char), double-check `script_spoken.txt` beforehand, and generate **once** per video.
