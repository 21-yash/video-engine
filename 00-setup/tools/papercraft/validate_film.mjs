#!/usr/bin/env node
// Static sanity check for papercraft-studio films before rendering.
// Usage: node 00-setup/tools/papercraft/validate_film.mjs <slug> [--aspect 9:16|16:9]
import fs from "node:fs";
import path from "node:path";

const slug = process.argv[2];
if (!slug) {
  console.error("Usage: node validate_film.mjs <slug> [--aspect 9:16|16:9]");
  process.exit(1);
}
const aspectIdx = process.argv.indexOf("--aspect");
const expectedAspect = aspectIdx !== -1 ? process.argv[aspectIdx + 1] : null;

const srcDir = path.join("00-setup", "engine", "src", "videos", slug);
const filmPath = path.join(srcDir, "film.ts");
const tlPath = path.join(srcDir, "timeline.json");
const wordsPath = path.join(srcDir, "words.json");

for (const p of [filmPath, tlPath, wordsPath]) {
  if (!fs.existsSync(p)) {
    console.error("Missing required file:", p);
    process.exit(1);
  }
}

const filmText = fs.readFileSync(filmPath, "utf8");
const tl = JSON.parse(fs.readFileSync(tlPath, "utf8"));
const words = JSON.parse(fs.readFileSync(wordsPath, "utf8"));

const errors = [];
if (expectedAspect && !filmText.includes(`"${expectedAspect}"`) && !filmText.includes(`'${expectedAspect}'`)) {
  errors.push(`film.ts does not declare expected aspect "${expectedAspect}"`);
}
if (!Array.isArray(words) || words.length === 0) {
  errors.push("words.json is empty");
}
if (typeof tl.duration !== "number" || tl.duration <= 0) {
  errors.push("timeline.json missing positive duration");
}

// Check flap spacing >= 0.55s
const flapTs = Object.values(tl.ev || {})
  .filter((e) => e.kind === "flap_up" || e.kind === "flap_down" || e.kind === "pop_rise" || e.kind === "fold_shut")
  .map((e) => Number(e.t))
  .sort((a, b) => a - b);

let tightFlaps = 0;
for (let i = 1; i < flapTs.length; i++) {
  if (flapTs[i] - flapTs[i - 1] < 0.55) tightFlaps++;
}
if (tightFlaps > 0) {
  console.warn(`WARN: ${tightFlaps} flap events < 0.55s apart (mix.py will thin them automatically)`);
}

if (errors.length > 0) {
  for (const e of errors) console.error("FAIL:", e);
  process.exit(1);
}
console.log(`PASS: ${slug} validated (${words.length} words, duration=${tl.duration}s, flaps=${flapTs.length})`);
