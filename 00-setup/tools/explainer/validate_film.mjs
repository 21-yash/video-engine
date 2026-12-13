#!/usr/bin/env node
/**
 * Fast pre-render static validator for explainer-shorts-studio FilmSpec files.
 * Enforces 09_CHECKS.md gates: hard cuts <=3 & after 85%, continuous camera paths,
 * scale ladder rung jumps, label cadence (>=2.5s gap, max 1 simultaneous), actor limits, loop parity, originality.
 *
 * Usage:
 *   node 00-setup/tools/explainer/validate_film.mjs <slug> [--aspect 9:16|16:9]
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
  (v) => v && typeof v === "object" && Array.isArray(v.shots) && v.cast
);
if (!film) {
  console.error(`No ExplainerFilmSpec export found in ${filmPath}`);
  process.exit(2);
}

const RUNG = { L0: 0, L1: 1, L2: 2, L3: 3 };
const errors = [];
const warnings = [];
const shots = film.shots;
if (shots.length === 0) errors.push("Film has zero shots");

const totalDur = shots[shots.length - 1]?.t1 ?? 0;
if (film.aspect === "9:16" && (totalDur < 70 || totalDur > 95)) {
  warnings.push(`Runtime ${totalDur.toFixed(1)}s outside 75-90s sweet spot for explainer-shorts`);
}

// 1. Hard cuts gate (0 before 85% runtime, max 3 total)
const hardCuts = shots.filter((s) => s.hardCut);
if (hardCuts.length > 3) {
  errors.push(`${hardCuts.length} hard cuts exceed max 3`);
}
for (const hc of hardCuts) {
  if (hc.t0 < 0.85 * totalDur) {
    errors.push(`${hc.id}: hardCut at ${hc.t0.toFixed(1)}s is before 85% runtime (${(0.85 * totalDur).toFixed(1)}s)`);
  }
}

// 2. Shot continuity, camera path continuity, scale ladder, actor caps
const dist3 = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
let lastRungChange = 0;
let lastRung = shots[0]?.rung;

for (let i = 0; i < shots.length; i++) {
  const s = shots[i];
  const dur = s.t1 - s.t0;
  if (dur <= 0) errors.push(`${s.id}: non-positive duration (${dur.toFixed(2)}s)`);
  if (dur > 4.55 && !s.beatNote && s.move === "hold") {
    warnings.push(`${s.id}: static hold ${dur.toFixed(2)}s (>4.5s) without move or beatNote`);
  }
  if (s.actors) {
    if (s.actors.length > 3) {
      errors.push(`${s.id}: ${s.actors.length} actors on screen (max 3 allowed)`);
    }
    for (const a of s.actors) {
      if (!film.cast[a.id]) errors.push(`${s.id}: actor "${a.id}" missing from film.cast`);
    }
  }
  if (i > 0) {
    const prev = shots[i - 1];
    if (Math.abs(s.t0 - prev.t1) > 0.05) {
      errors.push(`${s.id}: time gap/overlap after ${prev.id} (${prev.t1.toFixed(2)} -> ${s.t0.toFixed(2)})`);
    }
    if (!s.hardCut && s.set === prev.set) {
      const pGap = dist3(prev.camera.toPos, s.camera.fromPos);
      const lGap = dist3(prev.camera.toLook, s.camera.fromLook);
      if (pGap > 0.35 || lGap > 0.35) {
        warnings.push(`${s.id}: camera teleports without hardCut (posGap=${pGap.toFixed(2)}, lookGap=${lGap.toFixed(2)})`);
      }
    }
    const ra = RUNG[prev.rung];
    const rb = RUNG[s.rung];
    if (ra === undefined || rb === undefined) {
      errors.push(`${s.id}: invalid scale rung "${s.rung}"`);
    } else if (Math.abs(ra - rb) >= 2 && s.move !== "dive-through" && !s.hardCut) {
      errors.push(`${prev.id}->${s.id}: scale rung jump ${prev.rung}->${s.rung} without dive-through or hardCut`);
    }
    if (s.rung !== lastRung) {
      if (s.t0 - lastRungChange > 8.0) {
        warnings.push(`No scale rung change between ${lastRungChange.toFixed(1)}s and ${s.t0.toFixed(1)}s`);
      }
      lastRungChange = s.t0;
      lastRung = s.rung;
    }
  }
}

// 3. Unique top colours across cast
const topColors = new Map();
for (const [id, c] of Object.entries(film.cast)) {
  const col = (c.top || "").toLowerCase();
  if (topColors.has(col)) {
    warnings.push(`Cast "${id}" and "${topColors.get(col)}" share top color ${col} (prefer unique top per recurring role)`);
  }
  topColors.set(col, id);
}

// 4. Label cadence & overlap gates
const labels = (film.labels || []).slice().sort((a, b) => a.t0 - b.t0);
if (totalDur >= 60 && (labels.length < 10 || labels.length > 18)) {
  warnings.push(`${labels.length} pop-up labels (target 12-16 for 75-90s shorts)`);
}
for (let i = 1; i < labels.length; i++) {
  const prev = labels[i - 1];
  const cur = labels[i];
  if (cur.t0 < prev.t1 - 0.02) {
    errors.push(`Simultaneous labels: "${prev.text}" (${prev.t0}-${prev.t1}s) overlaps "${cur.text}" (${cur.t0}-${cur.t1}s)`);
  }
  if (cur.t0 - prev.t0 < 2.5) {
    errors.push(`Labels "${prev.text}"@${prev.t0.toFixed(1)}s and "${cur.text}"@${cur.t0.toFixed(1)}s are < 2.5s apart`);
  }
}

// 5. Loop composition check
if (film.loop !== false && shots.length >= 2) {
  const first = shots[0];
  const last = shots[shots.length - 1];
  const pLoop = dist3(first.camera.fromPos, last.camera.toPos);
  const lLoop = dist3(first.camera.fromLook, last.camera.toLook);
  if (pLoop > 0.35 || lLoop > 0.35) {
    warnings.push(`Loop camera mismatch: first.fromPos vs last.toPos delta=${pLoop.toFixed(2)}`);
  }
}

// 6. Originality check (never copy reference watermark or literal sample copy)
const serialized = JSON.stringify({ ...film, customWorldBuilder: undefined }).toLowerCase();
for (const banned of ["@codebruh", "codebruh"]) {
  if (serialized.includes(banned)) {
    errors.push(`Originality violation: banned reference watermark "${banned}" found in film.ts`);
  }
}

// 7. Word timing check
if (fs.existsSync(wordsPath)) {
  const words = JSON.parse(fs.readFileSync(wordsPath, "utf8"));
  if (Array.isArray(words) && words.length > 0) {
    const wps = words.length / Math.max(1, totalDur);
    if (film.aspect === "9:16" && totalDur >= 60) {
      if (words.length < 215 || words.length > 260) {
        warnings.push(`Word count ${words.length} outside 215-260 target`);
      }
      if (wps < 2.6 || wps > 3.2) {
        warnings.push(`Speech rate ${wps.toFixed(2)} w/s outside 2.6-3.2 target`);
      }
    }
    const lastWordEnd = words[words.length - 1].end;
    if (totalDur < lastWordEnd) {
      errors.push(`Last shot ends (${totalDur.toFixed(2)}s) before last spoken word (${lastWordEnd.toFixed(2)}s)`);
    }
  }
}

console.log(`validate_film [explainer] (${slug}): ${shots.length} shots, ${totalDur.toFixed(1)}s, ${hardCuts.length} hard cuts, ${labels.length} labels`);
for (const w of warnings) console.log(`  WARN: ${w}`);
for (const e of errors) console.error(`  ERROR: ${e}`);

if (errors.length > 0) process.exit(1);
console.log("  OK: ExplainerFilmSpec passed validation");
