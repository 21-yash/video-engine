#!/usr/bin/env node
// Fast 0.5 fps keyframe contact-sheet renderer for ToonWorld (bundles once, reuses one browser instance)
// Usage: node 00-setup/tools/toonworld/qa_sheet.mjs <CompId> <out_qa_dir> [step_frames=60]
import path from "node:path";
import fs from "node:fs";
import { createRequire } from "node:module";
import { execFileSync } from "node:child_process";

const engineDir = path.resolve("C:/Users/HP/Desktop/videos/00-setup/engine");
const require = createRequire(path.join(engineDir, "package.json"));
const { bundle } = require("@remotion/bundler");
const { selectComposition, renderStill, openBrowser } = require("@remotion/renderer");

const compId = process.argv[2];
const outDir = path.resolve(process.argv[3]);
const step = Number(process.argv[4] || 60);
if (!compId || !outDir) {
  console.error("Usage: node qa_sheet.mjs <CompId> <out_qa_dir> [step_frames=60]");
  process.exit(1);
}

fs.mkdirSync(outDir, { recursive: true });
const framesDir = path.join(outDir, "_kf");
fs.mkdirSync(framesDir, { recursive: true });

console.log(`Bundling ${engineDir}/src/index.ts ...`);
const serveUrl = await bundle({
  entryPoint: path.join(engineDir, "src/index.ts"),
  publicDir: path.join(engineDir, "public"),
});

const browser = await openBrowser("chrome", {
  chromiumOptions: { gl: "angle" },
});

try {
  const comp = await selectComposition({ serveUrl, id: compId, puppeteerInstance: browser });
  const total = comp.durationInFrames;
  const frames = [];
  for (let f = 0; f < total; f += step) frames.push(f);

  console.log(`Rendering ${frames.length} keyframes for ${compId} (${total} frames @ ${comp.fps} fps)...`);
  for (let idx = 0; idx < frames.length; idx++) {
    const f = frames[idx];
    const out = path.join(framesDir, `kf_${String(idx).padStart(3, "0")}.jpg`);
    await renderStill({
      composition: comp,
      serveUrl,
      puppeteerInstance: browser,
      frame: f,
      output: out,
      imageFormat: "jpeg",
      jpegQuality: 90,
      timeoutInMilliseconds: 300000,
    });
    process.stdout.write(`  rendered ${idx + 1}/${frames.length} (f=${f}, ${(f / comp.fps).toFixed(1)}s)\n`);
  }

  // Tile 6x3 sheets with timestamps using ffmpeg
  const tileW = comp.width >= comp.height ? 480 : 360;
  const tileH = comp.width >= comp.height ? 270 : 640;
  execFileSync("ffmpeg", [
    "-y",
    "-v",
    "error",
    "-framerate",
    "1",
    "-i",
    path.join(framesDir, "kf_%03d.jpg"),
    "-vf",
    `scale=${tileW}:${tileH},drawtext=text='%{expr\\:n*${(step / comp.fps).toFixed(2)}}s':x=10:y=10:fontsize=24:fontcolor=yellow:box=1:boxcolor=black@0.7,tile=6x3`,
    "-start_number",
    "0",
    path.join(outDir, "sheet_%02d.jpg"),
  ]);
  console.log(`Sheets written to ${outDir}/sheet_*.jpg`);
} finally {
  await browser.close({ silent: false });
}
