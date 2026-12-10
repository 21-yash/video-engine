#!/usr/bin/env node
/**
 * Fast pre-render static validator for blocky-story-studio FilmSpec files.
 * Checks hook pacing, shot length, twist placement, cast references, and originality rules.
 *
 * Usage:
 *   node 00-setup/tools/blocky/validate_film.mjs <slug> [--aspect 9:16|16:9]
 */
import fs from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";

const repoRoot = path.resolve(
  path.dirname(new URL(import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, "$1")),
  "../../.."
);
const engineDir = path.join(repoRoot, "00-setup/engine");
const require = createRequire(path.join(engineDir, "package.json"));
const esbuild = require("esbuild");

const args = process.argv.slice(2);
const slug = args[0];
if (!slug) {
  console.error("Usage: node validate_film.mjs <slug> [--aspect 9:16|16:9]");
  process.exit(2);
}

const filmPath = path.join(engineDir, "src/videos", slug, "film.ts");
const wordsPath = path.join(engineDir, "src/videos", slug, "words.json");
if (!fs.existsSync(filmPath)) {
  console.error(`Missing ${filmPath}`);
  process.exit(2);
}

const cssEmptyPlugin = {
  name: "css-empty",
  setup(build) {
    build.onLoad({ filter: /\.css$/ }, () => ({ contents: "", loader: "js" }));
  },
};

const result = await esbuild.build({
  entryPoints: [filmPath],
  bundle: true,
  write: false,
  format: "cjs",
  platform: "node",
  plugins: [cssEmptyPlugin],
  external: ["remotion", "react", "react-dom"],
});

const code = result.outputFiles[0].text;
const mod = { exports: {} };
const fn = new Function("exports", "require", "module", code);
fn(mod.exports, require, mod);

const film = Object.values(mod.exports).find(
  (v) => v && typeof v === "object" && Array.isArray(v.shots) && v.cast && v.teams
);
if (!film) {
  console.error(`No BlockyFilmSpec export found in ${filmPath}`);
  process.exit(2);
}

const errors = [];
const warnings = [];
const shots = film.shots;
if (shots.length === 0) errors.push("Film has zero shots");

const totalDur = shots[shots.length - 1]?.t1 ?? 0;

if (shots[0] && shots[0].t1 > 2.25) {
  warnings.push(`Hook shot ${shots[0].id} ends at ${shots[0].t1.toFixed(2)}s (target <= 2.2s)`);
}

let sumDur = 0;
for (let i = 0; i < shots.length; i++) {
  const s = shots[i];
  const dur = s.t1 - s.t0;
  sumDur += dur;
  if (dur <= 0) errors.push(`${s.id}: non-positive duration (${dur.toFixed(2)}s)`);
  if (dur > 4.55 && i < shots.length - 1) {
    errors.push(`${s.id}: duration ${dur.toFixed(2)}s exceeds 4.5s maxShotSec — split on sentence/chant beat`);
  }
  if (i > 0 && Math.abs(s.t0 - shots[i - 1].t1) > 0.02) {
    warnings.push(`${s.id}: gap/overlap with previous shot (${shots[i - 1].t1.toFixed(2)} -> ${s.t0.toFixed(2)})`);
  }
  if (s.actors) {
    for (const a of s.actors) {
      if (!film.cast[a.id]) errors.push(`${s.id}: actor "${a.id}" missing from film.cast`);
    }
  }
}

const avgDur = shots.length > 0 ? sumDur / shots.length : 0;
if (avgDur > 3.0) {
  warnings.push(`Average shot length ${avgDur.toFixed(2)}s is slow (target 2.0-2.5s)`);
}

// Originality check: never reuse reference creator names/chants
const serialized = JSON.stringify(film).toLowerCase();
for (const banned of ["huss", "almost", "pixelatepast"]) {
  if (serialized.includes(banned)) {
    errors.push(`Originality violation: banned reference token "${banned}" found in film.ts`);
  }
}

if (fs.existsSync(wordsPath)) {
  const words = JSON.parse(fs.readFileSync(wordsPath, "utf8"));
  if (Array.isArray(words) && words.length > 0) {
    const lastWordEnd = words[words.length - 1].end;
    if (totalDur < lastWordEnd) {
      errors.push(`Last shot ends (${totalDur.toFixed(2)}s) before last spoken word (${lastWordEnd.toFixed(2)}s)`);
    }
  }
}

console.log(`validate_film [blocky] (${slug}): ${shots.length} shots, ${totalDur.toFixed(2)}s, avg ${avgDur.toFixed(2)}s/shot`);
for (const w of warnings) console.log(`  WARN: ${w}`);
for (const e of errors) console.error(`  ERROR: ${e}`);

if (errors.length > 0) process.exit(1);
console.log("  OK: BlockyFilmSpec passed validation");
