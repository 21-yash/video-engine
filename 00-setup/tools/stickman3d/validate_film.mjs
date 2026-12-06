#!/usr/bin/env node
/**
 * Fast pre-render static validator for stickman-3d-studio FilmSpec files.
 * Evaluates film.ts via esbuild in <0.5s so structural/staging mistakes are
 * caught BEFORE spending time rendering or looping on failed full renders.
 *
 * Usage:
 *   node 00-setup/tools/stickman3d/validate_film.mjs <slug> [--aspect 9:16|16:9]
 */
import fs from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";

const repoRoot = path.resolve(path.dirname(new URL(import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, "$1")), "../../..");
const engineDir = path.join(repoRoot, "00-setup/engine");
const require = createRequire(path.join(engineDir, "package.json"));
const esbuild = require("esbuild");

const args = process.argv.slice(2);
const slug = args[0];
const aspectIdx = args.indexOf("--aspect");
const aspect = aspectIdx >= 0 ? args[aspectIdx + 1] : "9:16";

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
  console.error(`No FilmSpec export found in ${filmPath}`);
  process.exit(2);
}

const errors = [];
const warnings = [];

const WINDOWLESS_SETS = new Set([
  "airport-gate",
  "courtroom",
  "vault",
  "audit-hq",
  "screening-hall",
  "skyline-exterior",
  "space-exterior",
]);

const INDOOR_SETS = new Set([
  "prison-cell",
  "vault",
  "control-room",
  "space-bathroom",
  "space-galley",
  "screening-hall",
  "office-room",
  "executive-boardroom",
  "airport-gate",
  "airplane-cabin",
  "audit-hq",
  "courtroom",
]);

const shots = film.shots;
for (let i = 0; i < shots.length; i++) {
  const s = shots[i];
  const dur = s.t1 - s.t0;
  if (dur <= 0) errors.push(`${s.id}: non-positive duration (${dur.toFixed(2)}s)`);
  if (dur > 3.55) errors.push(`${s.id}: duration ${dur.toFixed(2)}s exceeds 3.5s maxShotSec — split on clause boundary`);
  if (i > 0) {
    const gap = s.t0 - shots[i - 1].t1;
    if (Math.abs(gap) > 0.05) errors.push(`${s.id}: timeline gap/overlap of ${gap.toFixed(3)}s after ${shots[i - 1].id}`);
  }

  // Camera must move
  const distMove = Math.hypot(
    s.camera.to[0] - s.camera.from[0],
    s.camera.to[1] - s.camera.from[1],
    s.camera.to[2] - s.camera.from[2]
  );
  if (distMove < 0.05 && s.camera.move !== "handheld") {
    warnings.push(`${s.id}: very small camera delta (${distMove.toFixed(2)}m)`);
  }

  // God rays only on sets with windows
  if (s.godRays && WINDOWLESS_SETS.has(s.set)) {
    errors.push(`${s.id}: godRays=true on windowless set "${s.set}"`);
  }

  // Check indoor sunset glasses & actor/prop consistency
  const actors = s.actors ?? [];
  const props = s.props ?? [];
  const colors = new Set();
  for (const a of actors) {
    const castSpec = film.cast[a.id];
    if (!castSpec) {
      errors.push(`${s.id}: unknown actor "${a.id}"`);
      continue;
    }
    if (colors.has(castSpec.color)) {
      warnings.push(`${s.id}: duplicate outfit color ${castSpec.color} in same shot`);
    }
    colors.add(castSpec.color);

    const hasSunset =
      castSpec.defaultExtras?.includes("sunglasses-sunset") ||
      a.faces?.some((f) => f.extras?.includes("sunglasses-sunset"));
    if (hasSunset && INDOOR_SETS.has(s.set)) {
      errors.push(`${s.id}: "${a.id}" uses outdoor "sunglasses-sunset" inside "${s.set}"`);
    }

    if ((a.pose === "carry-bag" || a.walkCycle) && props.some((p) => p.type === "briefcase")) {
      errors.push(`${s.id}: "${a.id}" walks/carries bag while a static briefcase sits in shot.props — use actor.heldProp instead`);
    }
  }

  // Floating mid-air handoff props check
  for (const p of props) {
    if ((p.type === "boarding-pass" || p.type === "termination-letter") && p.pos[1] > 0.35 && actors.length > 0 && s.set !== "courtroom") {
      errors.push(`${s.id}: "${p.type}" floats in mid-air at y=${p.pos[1]} with actors present — attach via actor.heldProp`);
    }
  }

  // Courtroom gavel check
  if (s.set === "courtroom" && actors.length > 0) {
    const hasHeldGavel = actors.some((a) => a.heldProp?.type === "gavel");
    if (hasHeldGavel && !s.setOpts?.noStaticGavel) {
      errors.push(`${s.id}: courtroom actor holds gavel, set setOpts.noStaticGavel=true to avoid duplicate bench gavel`);
    }
  }

  // 9:16 tight screen zoom warning
  if (aspect === "9:16" && (s.set === "audit-hq" || s.set === "control-room")) {
    const camZ = Math.min(s.camera.from[2], s.camera.to[2]);
    if (camZ - s.camera.lookAt[2] < 3.55 && (s.camera.lens ?? 40) > 40) {
      warnings.push(`${s.id}: tight 9:16 zoom on wide wall monitor (${s.set}) may crop text at left/right edges`);
    }
  }
}

if (fs.existsSync(wordsPath)) {
  const words = JSON.parse(fs.readFileSync(wordsPath, "utf8"));
  if (words.length > 0 && shots.length > 0) {
    const lastWordEnd = words[words.length - 1].end;
    const filmEnd = shots[shots.length - 1].t1;
    if (filmEnd < lastWordEnd + 0.8) {
      errors.push(`Film ends at ${filmEnd.toFixed(2)}s before lastWordEnd+1.0s (${(lastWordEnd + 1).toFixed(2)}s)`);
    }
  }
}

console.log(`Validated ${slug} (${shots.length} shots, aspect ${aspect}): ${errors.length} errors, ${warnings.length} warnings`);
for (const w of warnings) console.warn(`  WARN: ${w}`);
for (const e of errors) console.error(`  ERR:  ${e}`);

process.exit(errors.length > 0 ? 1 : 0);
