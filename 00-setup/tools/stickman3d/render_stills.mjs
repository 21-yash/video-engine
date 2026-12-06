#!/usr/bin/env node
/**
 * Renders a list of key stills for a Remotion composition using a single bundle
 * and single headless browser instance (fast pre-render visual QA).
 *
 * Usage:
 *   node 00-setup/tools/stickman3d/render_stills.mjs <CompId> <outDir> <f1,f2,...>
 */
import path from "node:path";
import fs from "node:fs";
import { createRequire } from "node:module";

const repoRoot = path.resolve(path.dirname(new URL(import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, "$1")), "../../..");
const engineDir = path.join(repoRoot, "00-setup/engine");
const require = createRequire(path.join(engineDir, "package.json"));

const { bundle } = require("@remotion/bundler");
const { openBrowser, renderStill, selectComposition } = require("@remotion/renderer");

const [compId, rawOutDir, framesArg] = process.argv.slice(2);
if (!compId || !rawOutDir || !framesArg) {
  console.error("Usage: node render_stills.mjs <CompId> <outDir> <f1,f2,...>");
  process.exit(2);
}

const outDir = path.resolve(process.cwd(), rawOutDir);
process.chdir(engineDir);

const frames = framesArg.split(",").map((n) => parseInt(n.trim(), 10)).filter((n) => !Number.isNaN(n));
fs.mkdirSync(outDir, { recursive: true });

const serveUrl = await bundle({ entryPoint: path.join(engineDir, "src/index.ts") });
const browser = await openBrowser("chrome");
try {
  const composition = await selectComposition({ serveUrl, id: compId, puppeteerInstance: browser });
  for (const frame of frames) {
    const outPath = path.join(outDir, `f_${frame}.jpg`);
    await renderStill({
      composition,
      serveUrl,
      output: outPath,
      frame,
      scale: 0.5,
      imageFormat: "jpeg",
      jpegQuality: 85,
      puppeteerInstance: browser,
    });
    console.log(`rendered ${outPath}`);
  }
} finally {
  await browser.close({ silent: false });
}
