#!/usr/bin/env node
// Runs ToonWorld pre-render gates (LOGIC, FLOOR, CAMIN, CAMFACE, CROP, OCCL, FGBLOCK + movingPct)
// Usage: node 00-setup/tools/toonworld/check_gates.mjs <story-file.ts[x]> <EXPORT_NAME> [aspect]
import fs from "node:fs";
import path from "node:path";
import os from "node:os";
import { createRequire } from "node:module";

const engineDir = path.resolve("C:/Users/HP/Desktop/videos/00-setup/engine");
const require = createRequire(path.join(engineDir, "package.json"));
const esbuild = require("esbuild");

const srcFile = path.resolve(process.argv[2]);
const exportName = process.argv[3] || "STORY";
const aspect = Number(process.argv[4] || 9 / 16);

const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), "toonworld-gate-"));
const entry = path.join(tmpDir, "run.ts");
fs.writeFileSync(
  entry,
  `
  import { runToonWorldGates } from ${JSON.stringify(path.join(engineDir, "src/styles/toonworld/check/gates.ts"))};
  import { ${exportName} as STORY } from ${JSON.stringify(srcFile)};
  const res = runToonWorldGates(STORY, ${aspect});
  for (const l of res.lines) console.log(l);
  console.log(\`\\nGATES: \${res.passed ? "PASS" : "FAIL"}  hard=\${res.hard}  waived=\${res.waived}  warnings=\${res.warnings}  movingPct=\${res.movingPct}%\`);
  if (!res.passed) process.exit(1);
  `,
  "utf8"
);

const outfile = path.join(tmpDir, "bundle.cjs");
await esbuild.build({
  entryPoints: [entry],
  bundle: true,
  platform: "node",
  format: "cjs",
  outfile,
  loader: { ".css": "empty", ".woff": "empty", ".woff2": "empty" },
  logLevel: "silent",
});

const { execFileSync } = await import("node:child_process");
try {
  const out = execFileSync(process.execPath, [outfile], { encoding: "utf8" });
  console.log(out);
} catch (err) {
  console.error(err.stdout || err.stderr || err.message);
  process.exit(1);
} finally {
  fs.rmSync(tmpDir, { recursive: true, force: true });
}
