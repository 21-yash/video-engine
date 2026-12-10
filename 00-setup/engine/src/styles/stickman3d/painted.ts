// Procedural Canvas2D painted textures, signs, screens, rounded geometry, and selective hero outlines.
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { hashStr, mulberry32, T } from "./tokens";

export type PaintedPattern =
  | "solid"
  | "cinder-block"
  | "tile"
  | "checker"
  | "wood"
  | "metal-panel"
  | "soil-strata"
  | "concrete"
  | "brick"
  | "asphalt"
  | "carpet"
  | "stars";

export type PaintedMaterialOpts = {
  color: string;
  secondaryColor?: string;
  pattern?: PaintedPattern;
  seed?: string;
  size?: number;
  brushCount?: number;
  inkLines?: boolean;
  grime?: number; // 0..1 bottom/edge AO grime
  roughness?: number;
  metalness?: number;
  repeat?: [number, number];
  bumpScale?: number;
};

const texCache = new Map<string, { map: THREE.CanvasTexture; bumpMap?: THREE.CanvasTexture }>();
const matCache = new Map<string, THREE.MeshStandardMaterial>();

function hexToRgb(hex: string): [number, number, number] {
  const clean = hex.replace("#", "");
  const full = clean.length === 3 ? clean.split("").map((c) => c + c).join("") : clean;
  const n = parseInt(full, 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

function shiftRgb([r, g, b]: [number, number, number], delta: number): string {
  const cl = (v: number) => Math.max(0, Math.min(255, Math.round(v)));
  return `rgb(${cl(r + delta)},${cl(g + delta)},${cl(b + delta)})`;
}

function makeCanvas(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d")!;
  return [canvas, ctx];
}

/** Generates a deterministic Canvas2D hand-painted albedo + optional bump texture. */
export function getPaintedTextures(opts: PaintedMaterialOpts): { map: THREE.CanvasTexture; bumpMap?: THREE.CanvasTexture } {
  const size = opts.size ?? 512;
  const pattern = opts.pattern ?? "solid";
  const key = JSON.stringify({
    c: opts.color,
    c2: opts.secondaryColor ?? "",
    p: pattern,
    s: opts.seed ?? "default",
    sz: size,
    bc: opts.brushCount ?? 420,
    il: !!opts.inkLines,
    gr: opts.grime ?? 0.25,
    rep: opts.repeat ?? [1, 1],
  });
  const hit = texCache.get(key);
  if (hit) return hit;

  const rng = mulberry32(hashStr(key));
  const [canvas, ctx] = makeCanvas(size, size);
  const baseRgb = hexToRgb(opts.color);
  const secRgb = hexToRgb(opts.secondaryColor ?? shiftRgb(baseRgb, -28));

  // 1. Base fill
  ctx.fillStyle = opts.color;
  ctx.fillRect(0, 0, size, size);

  // 2. Pattern layer
  if (pattern === "checker") {
    const cells = 4;
    const cell = size / cells;
    ctx.fillStyle = opts.secondaryColor ?? "#1d1f24";
    for (let y = 0; y < cells; y++) {
      for (let x = 0; x < cells; x++) {
        if ((x + y) % 2 === 1) ctx.fillRect(x * cell, y * cell, cell, cell);
      }
    }
  } else if (pattern === "cinder-block" || pattern === "brick") {
    const rows = pattern === "cinder-block" ? 6 : 10;
    const cols = pattern === "cinder-block" ? 3 : 5;
    const rh = size / rows;
    const cw = size / cols;
    for (let r = 0; r < rows; r++) {
      const off = (r % 2) * (cw * 0.5);
      for (let c = -1; c <= cols; c++) {
        const bx = c * cw + off;
        const by = r * rh;
        const shade = (rng() - 0.5) * 18;
        ctx.fillStyle = shiftRgb(baseRgb, shade);
        ctx.fillRect(bx + 2, by + 2, cw - 4, rh - 4);
        ctx.strokeStyle = "rgba(35,26,23,0.32)";
        ctx.lineWidth = pattern === "cinder-block" ? 3 : 2;
        ctx.strokeRect(bx + 1, by + 1, cw - 2, rh - 2);
      }
    }
  } else if (pattern === "tile" || pattern === "metal-panel") {
    const n = pattern === "tile" ? 4 : 3;
    const step = size / n;
    for (let y = 0; y < n; y++) {
      for (let x = 0; x < n; x++) {
        ctx.fillStyle = shiftRgb(baseRgb, (rng() - 0.5) * 12);
        ctx.fillRect(x * step + 2, y * step + 2, step - 4, step - 4);
        ctx.strokeStyle = pattern === "metal-panel" ? "rgba(20,22,28,0.55)" : "rgba(35,26,23,0.28)";
        ctx.lineWidth = pattern === "metal-panel" ? 3.5 : 2.2;
        ctx.strokeRect(x * step + 1, y * step + 1, step - 2, step - 2);
        if (pattern === "metal-panel") {
          ctx.fillStyle = "rgba(255,255,255,0.22)";
          for (const [rx, ry] of [
            [10, 10],
            [step - 10, 10],
            [10, step - 10],
            [step - 10, step - 10],
          ]) {
            ctx.beginPath();
            ctx.arc(x * step + rx, y * step + ry, 3, 0, Math.PI * 2);
            ctx.fill();
          }
        }
      }
    }
  } else if (pattern === "wood") {
    const planks = 6;
    const ph = size / planks;
    for (let p = 0; p < planks; p++) {
      ctx.fillStyle = shiftRgb(baseRgb, (rng() - 0.5) * 20);
      ctx.fillRect(0, p * ph, size, ph);
      ctx.strokeStyle = shiftRgb(secRgb, -15);
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(0, p * ph);
      ctx.lineTo(size, p * ph);
      ctx.stroke();
      for (let g = 0; g < 18; g++) {
        const gy = p * ph + rng() * ph;
        ctx.strokeStyle = `rgba(35,26,23,${0.06 + rng() * 0.08})`;
        ctx.lineWidth = 1 + rng() * 2;
        ctx.beginPath();
        ctx.moveTo(0, gy);
        ctx.bezierCurveTo(size * 0.33, gy + (rng() - 0.5) * 12, size * 0.66, gy + (rng() - 0.5) * 12, size, gy);
        ctx.stroke();
      }
    }
  } else if (pattern === "soil-strata") {
    const bands = [
      { y0: 0, y1: 0.14, col: "#8b8f94" },
      { y0: 0.14, y1: 0.44, col: "#c48436" },
      { y0: 0.44, y1: 0.66, col: "#d9b974" },
      { y0: 0.66, y1: 1.0, col: "#9c5627" },
    ];
    for (let i = 0; i < bands.length; i++) {
      const b = bands[i];
      ctx.fillStyle = b.col;
      ctx.beginPath();
      ctx.moveTo(0, b.y0 * size);
      for (let x = 0; x <= size; x += 32) {
        const wob = i === 0 ? 0 : Math.sin(x * 0.02 + i * 2.1) * 12;
        ctx.lineTo(x, b.y0 * size + wob);
      }
      ctx.lineTo(size, b.y1 * size);
      ctx.lineTo(0, b.y1 * size);
      ctx.closePath();
      ctx.fill();
      if (i > 0) {
        ctx.strokeStyle = T.color.ink;
        ctx.lineWidth = 3.5;
        ctx.beginPath();
        for (let x = 0; x <= size; x += 32) {
          const wob = Math.sin(x * 0.02 + i * 2.1) * 12;
          if (x === 0) ctx.moveTo(x, b.y0 * size + wob);
          else ctx.lineTo(x, b.y0 * size + wob);
        }
        ctx.stroke();
      }
    }
    // Pebbles
    for (let i = 0; i < 140; i++) {
      const px = rng() * size;
      const py = (0.06 + rng() * 0.9) * size;
      const rx = 3 + rng() * 9;
      const ry = 2 + rng() * 6;
      ctx.save();
      ctx.translate(px, py);
      ctx.rotate(rng() * Math.PI);
      ctx.fillStyle = rng() > 0.4 ? "#d7d0c4" : "#807567";
      ctx.beginPath();
      ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = "rgba(35,26,23,0.55)";
      ctx.lineWidth = 1.4;
      ctx.stroke();
      ctx.restore();
    }
  } else if (pattern === "carpet") {
    ctx.fillStyle = "rgba(255,255,255,0.12)";
    for (let y = 8; y < size; y += 22) {
      for (let x = 8; x < size; x += 22) {
        if (rng() > 0.35) ctx.fillRect(x, y, 5, 5);
      }
    }
  } else if (pattern === "asphalt" || pattern === "concrete") {
    for (let i = 0; i < 650; i++) {
      ctx.fillStyle = rng() > 0.5 ? "rgba(255,255,255,0.06)" : "rgba(0,0,0,0.07)";
      ctx.fillRect(rng() * size, rng() * size, 2 + rng() * 3, 2 + rng() * 3);
    }
  }

  // 3. Hand-painted brush dabs (mottled painterly surface)
  const brushCount = opts.brushCount ?? 420;
  for (let i = 0; i < brushCount; i++) {
    const bx = rng() * size;
    const by = rng() * size;
    const rx = (size * 0.025) + rng() * (size * 0.08);
    const ry = rx * (0.28 + rng() * 0.35);
    const rot = rng() * Math.PI;
    const delta = (rng() - 0.5) * 32;
    ctx.save();
    ctx.translate(bx, by);
    ctx.rotate(rot);
    ctx.globalAlpha = 0.025 + rng() * 0.055;
    ctx.fillStyle = shiftRgb(baseRgb, delta);
    ctx.beginPath();
    ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
  ctx.globalAlpha = 1;

  // 4. Grime / AO edge darkening
  const grime = opts.grime ?? 0.25;
  if (grime > 0) {
    const grad = ctx.createLinearGradient(0, 0, 0, size);
    grad.addColorStop(0, `rgba(25,18,16,${(grime * 0.25).toFixed(3)})`);
    grad.addColorStop(0.25, "rgba(0,0,0,0)");
    grad.addColorStop(0.75, "rgba(0,0,0,0)");
    grad.addColorStop(1, `rgba(25,18,16,${(grime * 0.55).toFixed(3)})`);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, size, size);
  }

  // 5. Optional hand-wobbly ink cracks / accents
  if (opts.inkLines) {
    const lines = 4 + Math.floor(rng() * 4);
    ctx.strokeStyle = "rgba(35,26,23,0.45)";
    ctx.lineWidth = 1.8;
    for (let l = 0; l < lines; l++) {
      let lx = rng() * size;
      let ly = rng() * size;
      ctx.beginPath();
      ctx.moveTo(lx, ly);
      const segs = 4 + Math.floor(rng() * 5);
      for (let s = 0; s < segs; s++) {
        lx += (rng() - 0.5) * (size * 0.16);
        ly += (rng() - 0.5) * (size * 0.16);
        ctx.lineTo(lx, ly);
      }
      ctx.stroke();
    }
  }

  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = THREE.RepeatWrapping;
  map.wrapT = THREE.RepeatWrapping;
  if (opts.repeat) map.repeat.set(opts.repeat[0], opts.repeat[1]);
  map.needsUpdate = true;

  let bumpMap: THREE.CanvasTexture | undefined;
  if (opts.bumpScale && opts.bumpScale > 0) {
    bumpMap = new THREE.CanvasTexture(canvas);
    bumpMap.wrapS = THREE.RepeatWrapping;
    bumpMap.wrapT = THREE.RepeatWrapping;
    if (opts.repeat) bumpMap.repeat.set(opts.repeat[0], opts.repeat[1]);
    bumpMap.needsUpdate = true;
  }

  const res = { map, bumpMap };
  texCache.set(key, res);
  return res;
}

/** Creates a cached painted MeshStandardMaterial. */
export function makePaintedMaterial(opts: PaintedMaterialOpts): THREE.MeshStandardMaterial {
  const key = JSON.stringify(opts);
  const hit = matCache.get(key);
  if (hit) return hit;

  const { map, bumpMap } = getPaintedTextures(opts);
  const mat = new THREE.MeshStandardMaterial({
    map,
    bumpMap,
    bumpScale: opts.bumpScale ?? 0,
    roughness: opts.roughness ?? 0.72,
    metalness: opts.metalness ?? 0.06,
  });
  matCache.set(key, mat);
  return mat;
}

/** Creates a crisp procedural signage texture for in-world signs, posters, and labels. */
export function makeSignTexture(
  title: string,
  sub = "",
  bg = "#1b2838",
  fg = "#f8fafc",
  accent = "#f5c518",
  w = 512,
  h = 256
): THREE.CanvasTexture {
  const key = `sign|${title}|${sub}|${bg}|${fg}|${accent}|${w}x${h}`;
  const existing = texCache.get(key);
  if (existing) return existing.map;

  const [canvas, ctx] = makeCanvas(w, h);
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);

  // Subtle painted dabs
  const rng = mulberry32(hashStr(key));
  for (let i = 0; i < 60; i++) {
    ctx.fillStyle = rng() > 0.5 ? "rgba(255,255,255,0.03)" : "rgba(0,0,0,0.05)";
    ctx.beginPath();
    ctx.ellipse(rng() * w, rng() * h, 24 + rng() * 45, 10 + rng() * 20, rng() * Math.PI, 0, Math.PI * 2);
    ctx.fill();
  }

  // Border & accent bar
  ctx.strokeStyle = accent;
  ctx.lineWidth = 8;
  ctx.strokeRect(8, 8, w - 16, h - 16);
  ctx.fillStyle = accent;
  ctx.fillRect(14, h - 22, w - 28, 8);

  // Title
  ctx.fillStyle = fg;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  const mainSize = title.length > 14 ? Math.round(h * 0.22) : Math.round(h * 0.3);
  ctx.font = `900 ${mainSize}px ${T.font.sign}`;
  ctx.fillText(title, w / 2, sub ? h * 0.42 : h * 0.5, w - 44);

  if (sub) {
    ctx.fillStyle = accent;
    ctx.font = `700 ${Math.round(h * 0.14)}px ${T.font.sign}`;
    ctx.fillText(sub, w / 2, h * 0.72, w - 48);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  texCache.set(key, { map: tex });
  return tex;
}

/** Creates a glossy sapphire-blue photovoltaic solar panel glass texture with silver cell grid & reflection streak. */
export function makeSolarPanelTexture(): THREE.CanvasTexture {
  const key = "solar-panel-glass-v1";
  const hit = texCache.get(key);
  if (hit) return hit.map;

  const w = 512;
  const h = 256;
  const [canvas, ctx] = makeCanvas(w, h);

  const grad = ctx.createLinearGradient(0, 0, w, h);
  grad.addColorStop(0, "#143d7a");
  grad.addColorStop(0.45, "#1f61b8");
  grad.addColorStop(0.55, "#2d7ee6");
  grad.addColorStop(1, "#16468c");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);

  // Diagonal glass specular sheen
  ctx.fillStyle = "rgba(186, 230, 253, 0.24)";
  ctx.beginPath();
  ctx.moveTo(w * 0.12, 0);
  ctx.lineTo(w * 0.34, 0);
  ctx.lineTo(w * 0.16, h);
  ctx.lineTo(0, h);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = "rgba(224, 242, 254, 0.16)";
  ctx.beginPath();
  ctx.moveTo(w * 0.56, 0);
  ctx.lineTo(w * 0.66, 0);
  ctx.lineTo(w * 0.48, h);
  ctx.lineTo(w * 0.38, h);
  ctx.closePath();
  ctx.fill();

  // Crisp silver/cyan solar cell grid
  ctx.strokeStyle = "rgba(147, 213, 255, 0.72)";
  ctx.lineWidth = 3;
  for (let x = 0; x <= w; x += 64) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, h);
    ctx.stroke();
  }
  for (let y = 0; y <= h; y += 64) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(w, y);
    ctx.stroke();
  }

  // Outer silver bezel
  ctx.strokeStyle = "#cbd5e1";
  ctx.lineWidth = 10;
  ctx.strokeRect(5, 5, w - 10, h - 10);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  texCache.set(key, { map: tex });
  return tex;
}

/** Creates a detailed metallic spacecraft high-gain antenna dish texture (concentric ribs & radial seams). */
export function makeDishTexture(): THREE.CanvasTexture {
  const key = "dish-plate-v1";
  const hit = texCache.get(key);
  if (hit) return hit.map;

  const s = 512;
  const [canvas, ctx] = makeCanvas(s, s);
  const cx = s / 2;
  const cy = s / 2;

  const rad = ctx.createRadialGradient(cx, cy, 12, cx, cy, s * 0.5);
  rad.addColorStop(0, "#475569");
  rad.addColorStop(0.16, "#cbd5e1");
  rad.addColorStop(0.62, "#f1f5f9");
  rad.addColorStop(0.92, "#94a3b8");
  rad.addColorStop(1, "#475569");
  ctx.fillStyle = rad;
  ctx.fillRect(0, 0, s, s);

  // Concentric structural ribs
  for (const r of [68, 122, 176, 224]) {
    ctx.strokeStyle = "rgba(51, 65, 85, 0.55)";
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.stroke();
  }

  // Radial panel seams
  ctx.strokeStyle = "rgba(71, 85, 105, 0.42)";
  ctx.lineWidth = 3;
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.lineTo(cx + Math.cos(a) * s * 0.5, cy + Math.sin(a) * s * 0.5);
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  texCache.set(key, { map: tex });
  return tex;
}

/** Creates a crisp high-contrast upright contract texture readable in 9:16. */
export function makeContractTexture(
  title: string,
  sub: string,
  detail = "NEWTON-SECONDS (N·s)",
  stamp = "NO IMPERIAL",
  footer = "SOFTWARE INTERFACE SPEC"
): THREE.CanvasTexture {
  const key = `contract-v3|${title}|${sub}|${detail}|${stamp}|${footer}`;
  const hit = texCache.get(key);
  if (hit) return hit.map;

  const w = 512;
  const h = 640;
  const [canvas, ctx] = makeCanvas(w, h);

  ctx.fillStyle = "#f4efe4";
  ctx.fillRect(0, 0, w, h);

  // Red contract header bar
  ctx.fillStyle = "#b8262b";
  ctx.fillRect(18, 18, w - 36, 92);
  ctx.fillStyle = "#ffffff";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.font = `900 32px ${T.font.sign}`;
  ctx.fillText(sub || "CONTRACT LAW", w / 2, 64, w - 60);

  // Crisp black outer border
  ctx.strokeStyle = "#231a17";
  ctx.lineWidth = 8;
  ctx.strokeRect(18, 18, w - 36, h - 36);

  // Big bold dark-navy central rule box (zero glare/washout, ultra high contrast)
  ctx.fillStyle = "#0f172a";
  ctx.fillRect(36, 142, w - 72, 236);
  ctx.strokeStyle = "#38d6ff";
  ctx.lineWidth = 6;
  ctx.strokeRect(36, 142, w - 72, 236);

  ctx.fillStyle = "#ffd84a";
  ctx.font = `900 50px ${T.font.sign}`;
  ctx.fillText(title || "METRIC ONLY", w / 2, 218, w - 100);

  ctx.fillStyle = "#ffffff";
  ctx.font = `900 28px ${T.font.mono}`;
  ctx.fillText(detail, w / 2, 305, w - 100);

  // Red warning stamp
  ctx.save();
  ctx.translate(w / 2, 465);
  ctx.rotate(-0.08);
  ctx.strokeStyle = "#d9342b";
  ctx.lineWidth = 8;
  ctx.strokeRect(-165, -42, 330, 84);
  ctx.fillStyle = "#d9342b";
  ctx.font = `900 32px ${T.font.sign}`;
  ctx.fillText(stamp, 0, 2, 310);
  ctx.restore();

  // Signature line
  ctx.strokeStyle = "#475569";
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(72, 575);
  ctx.lineTo(w - 72, 575);
  ctx.stroke();
  ctx.fillStyle = "#475569";
  ctx.font = `700 20px ${T.font.mono}`;
  ctx.fillText(footer, w / 2, 555, w - 100);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  texCache.set(key, { map: tex });
  return tex;
}

/** Creates an animated emissive monitor / CCTV / control-room / X-ray screen texture (live per frame). */
export function makeScreenTexture(
  mode:
    | "alert"
    | "cctv"
    | "telemetry"
    | "xray"
    | "countdown"
    | "airline-loss"
    | "booking-audit"
    | "unit-lbf"
    | "unit-ns"
    | "mars-drift"
    | "mars-arrival"
    | "mars-loss49"
    | "mars-crash"
    | "mars-loss"
    | "pepsi-ad"
    | "pepsi-ad-700m"
    | "legal-rule"
    | "vip-lounge-menu"
    | "checkin-pass"
    | "alarm-300"
    | "date-flip"
    | "rule-audit",
  label: string,
  t: number
): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(512, 320);
  const pulse = 0.5 + 0.5 * Math.sin(t * 7);

  if (mode === "alert") {
    ctx.fillStyle = "#14090d";
    ctx.fillRect(0, 0, 512, 320);
    ctx.fillStyle = `rgba(217, 52, 43, ${0.75 + 0.25 * pulse})`;
    ctx.fillRect(28, 34, 456, 175);
    ctx.strokeStyle = "#ffb703";
    ctx.lineWidth = 4;
    ctx.strokeRect(28, 34, 456, 175);
    ctx.fillStyle = "#ffffff";
    ctx.font = `900 44px ${T.font.sign}`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(label || "WARNING", 256, 122, 420);
    ctx.fillStyle = "#38d6ff";
    ctx.font = `700 22px ${T.font.mono}`;
    ctx.fillText(`SYS STATUS // ${Math.floor(t * 10) % 2 === 0 ? "ACTIVE" : "ALERT"}`, 256, 260);
  } else if (mode === "cctv") {
    ctx.fillStyle = "#161c28";
    ctx.fillRect(0, 0, 512, 320);
    // Scanlines
    ctx.fillStyle = "rgba(255,255,255,0.04)";
    for (let y = 0; y < 320; y += 6) ctx.fillRect(0, y, 512, 2);
    // Schematic room silhouette
    ctx.strokeStyle = "#6282a8";
    ctx.lineWidth = 3;
    ctx.strokeRect(86, 56, 340, 195);
    ctx.beginPath();
    ctx.moveTo(86, 210);
    ctx.lineTo(150, 170);
    ctx.lineTo(362, 170);
    ctx.lineTo(426, 210);
    ctx.stroke();
    // Moving blip
    const bx = 256 + Math.sin(t * 1.6) * 55;
    ctx.fillStyle = "#ffb347";
    ctx.beginPath();
    ctx.arc(bx, 180, 18, 0, Math.PI * 2);
    ctx.fill();
    // HUD overlay
    ctx.fillStyle = "#ffffff";
    ctx.textAlign = "left";
    ctx.font = `700 22px ${T.font.mono}`;
    ctx.fillText(label || "CAM 24", 20, 32);
    ctx.fillStyle = pulse > 0.4 ? "#e63946" : "#661b22";
    ctx.beginPath();
    ctx.arc(432, 24, 9, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#ffffff";
    ctx.fillText("REC", 448, 32);
    const sec = Math.floor(t);
    const ms = Math.floor((t % 1) * 100);
    ctx.fillText(`02:47:${String(sec).padStart(2, "0")}.${String(ms).padStart(2, "0")}`, 20, 300);
  } else if (mode === "xray") {
    ctx.fillStyle = "#f4f6f9";
    ctx.fillRect(0, 0, 512, 320);
    ctx.fillStyle = "#162030";
    ctx.fillRect(0, 0, 512, 42);
    ctx.fillStyle = "#ffffff";
    ctx.font = `800 20px ${T.font.sign}`;
    ctx.textAlign = "left";
    ctx.fillText(label || "SCANNER // LANE 2", 16, 28);
    // Bag outline
    ctx.strokeStyle = "#2f5fd0";
    ctx.lineWidth = 6;
    ctx.strokeRect(90, 74, 210, 180);
    // Highlighted items inside
    ctx.fillStyle = "#f28a2e";
    for (let r = 0; r < 2; r++) {
      for (let c = 0; c < 2; c++) {
        ctx.fillRect(112 + c * 86, 98 + r * 68, 72, 52);
      }
    }
    ctx.strokeStyle = "#e63946";
    ctx.lineWidth = 4;
    ctx.strokeRect(82, 66, 226, 196);
    ctx.fillStyle = "#e63946";
    ctx.fillRect(322, 74, 168, 42);
    ctx.fillStyle = "#fff";
    ctx.font = `900 20px ${T.font.sign}`;
    ctx.fillText("ALERT 98%", 336, 102);
    // Histogram bars
    for (let i = 0; i < 12; i++) {
      const bh = 22 + ((Math.sin(t * 2 + i) + 1) * 0.5) * 85;
      ctx.fillStyle = i > 8 ? "#e63946" : "#2fb5a6";
      ctx.fillRect(324 + i * 13, 250 - bh, 10, bh);
    }
  } else if (mode === "countdown") {
    ctx.fillStyle = "#0e1528";
    ctx.fillRect(0, 0, 512, 320);
    ctx.strokeStyle = "#ffb703";
    ctx.lineWidth = 8;
    ctx.beginPath();
    ctx.arc(256, 165, 86, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * (1 - ((t * 0.25) % 1)));
    ctx.stroke();
    ctx.fillStyle = "#ffffff";
    ctx.font = `900 84px ${T.font.sign}`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    const n = Math.max(1, 5 - (Math.floor(t) % 5));
    ctx.fillText(String(n), 256, 168);
    ctx.fillStyle = "#38d6ff";
    ctx.font = `800 22px ${T.font.sign}`;
    ctx.fillText(label || "WINDOW ACTIVE", 256, 34);
  } else if (mode === "airline-loss") {
    ctx.fillStyle = "#0e1726";
    ctx.fillRect(0, 0, 512, 320);
    ctx.fillStyle = "#19263d";
    ctx.fillRect(0, 0, 512, 48);
    ctx.fillStyle = "#f5c518";
    ctx.font = `900 20px ${T.font.sign}`;
    ctx.textAlign = "center";
    ctx.fillText(label || "SKYLINE AIR // AUDIT LEDGER", 256, 30, 460);

    // Big red headline pinned cleanly in upper banner zone (never overlaps graph)
    ctx.fillStyle = pulse > 0.35 ? "#ff4d6d" : "#d9342b";
    ctx.font = `900 38px ${T.font.sign}`;
    ctx.textAlign = "center";
    ctx.fillText("-$1,000,000 / YR", 256, 94, 440);

    // Chart area strictly below y=132 so headline and curve never collide
    ctx.strokeStyle = "#2b3b5c";
    ctx.lineWidth = 1.5;
    for (let y = 136; y <= 256; y += 30) {
      ctx.beginPath();
      ctx.moveTo(48, y);
      ctx.lineTo(464, y);
      ctx.stroke();
    }
    ctx.strokeStyle = "#e63946";
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(54, 146);
    ctx.lineTo(155, 166);
    ctx.lineTo(256, 196);
    ctx.lineTo(360, 226);
    ctx.lineTo(458, 252);
    ctx.stroke();

    ctx.fillStyle = "#ffffff";
    ctx.font = `800 20px ${T.font.mono}`;
    ctx.fillText("PASS #0042 · ROTHSTEIN, S.", 256, 294, 440);
  } else if (mode === "booking-audit") {
    ctx.fillStyle = "#0b111e";
    ctx.fillRect(0, 0, 512, 320);
    ctx.fillStyle = pulse > 0.45 ? "#d9342b" : "#801b1b";
    ctx.fillRect(0, 0, 512, 48);
    ctx.fillStyle = "#ffffff";
    ctx.font = `900 20px ${T.font.sign}`;
    ctx.textAlign = "center";
    ctx.fillText(label || "⚠ ALERT: PHANTOM COMPANION BOOKINGS", 256, 31, 450);
    const rows = [
      ["FLT 104  ORD→LHR", "BAG ROTHSTEIN", "FLAGGED"],
      ["FLT 219  ORD→LAX", "ROTHSTEIN, JR.", "FLAGGED"],
      ["FLT 088  JFK→CDG", "SEAT 1A + 1B", "NO-SHOW"],
      ["FLT 412  ORD→LHR", "BAG ROTHSTEIN", "VIOLATION"],
    ];
    ctx.textAlign = "left";
    for (let r = 0; r < rows.length; r++) {
      const y = 76 + r * 58;
      ctx.fillStyle = r % 2 === 0 ? "#162238" : "#121b2e";
      ctx.fillRect(28, y, 456, 46);
      ctx.fillStyle = "#cbd5e1";
      ctx.font = `700 17px ${T.font.mono}`;
      ctx.fillText(rows[r][0], 38, y + 29);
      ctx.fillStyle = "#ffd84a";
      ctx.fillText(rows[r][1], 216, y + 29);
      ctx.fillStyle = "#ff4d6d";
      ctx.font = `900 17px ${T.font.sign}`;
      ctx.fillText(rows[r][2], 376, y + 29);
    }
  } else if (mode === "unit-lbf" || mode === "unit-ns") {
    const isImp = mode === "unit-lbf";
    ctx.fillStyle = isImp ? "#1a140b" : "#0b1426";
    ctx.fillRect(0, 0, 512, 320);
    ctx.fillStyle = isImp ? "#f28a2e" : "#2f5fd0";
    ctx.fillRect(0, 0, 512, 52);
    ctx.fillStyle = "#ffffff";
    ctx.font = `900 22px ${T.font.sign}`;
    ctx.textAlign = "center";
    ctx.fillText(label || (isImp ? "DENVER // SM_FORCES" : "PASADENA // JPL NAV"), 256, 33, 450);

    ctx.strokeStyle = isImp ? "#f4b942" : "#38d6ff";
    ctx.lineWidth = 4;
    ctx.strokeRect(36, 74, 440, 142);
    ctx.fillStyle = isImp ? "#ffd84a" : "#38d6ff";
    ctx.font = `900 46px ${T.font.mono}`;
    ctx.fillText(isImp ? "4.45 lbf·s" : "4.45 N·s", 256, 152, 370);

    ctx.fillStyle = isImp ? "#ff9f43" : "#7dd3fc";
    ctx.font = `800 20px ${T.font.sign}`;
    ctx.fillText(isImp ? "IMPERIAL OUTPUT (UNLABELED)" : "ASSUMED METRIC INPUT", 256, 266, 380);
  } else if (mode === "mars-drift") {
    ctx.fillStyle = "#0a1122";
    ctx.fillRect(0, 0, 512, 320);
    ctx.fillStyle = "#162442";
    ctx.fillRect(0, 0, 512, 46);
    ctx.fillStyle = "#38d6ff";
    ctx.font = `900 21px ${T.font.sign}`;
    ctx.textAlign = "center";
    ctx.fillText(label || "TRAJECTORY DRIFT // MCO", 256, 30, 440);
    // Target horizontal green line
    ctx.strokeStyle = "#2ec4b6";
    ctx.lineWidth = 4;
    ctx.setLineDash([12, 8]);
    ctx.beginPath();
    ctx.moveTo(48, 122);
    ctx.lineTo(464, 122);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = "#2ec4b6";
    ctx.font = `800 18px ${T.font.mono}`;
    ctx.textAlign = "left";
    ctx.fillText("TARGET: 226 KM", 68, 108);
    // Drifting red curve downward
    ctx.strokeStyle = "#e63946";
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(64, 126);
    ctx.quadraticCurveTo(250, 145, 438, 248);
    ctx.stroke();
    ctx.fillStyle = pulse > 0.4 ? "#ff4d6d" : "#e63946";
    ctx.beginPath();
    ctx.arc(438, 248, 11, 0, Math.PI * 2);
    ctx.fill();
    ctx.font = `900 22px ${T.font.sign}`;
    ctx.textAlign = "center";
    ctx.fillText("ALTITUDE DROPPING!", 256, 292, 360);
  } else if (mode === "mars-arrival") {
    ctx.fillStyle = "#0b1326";
    ctx.fillRect(0, 0, 512, 320);
    ctx.fillStyle = "#1b2b4d";
    ctx.fillRect(0, 0, 512, 48);
    ctx.fillStyle = "#ffd84a";
    ctx.font = `900 21px ${T.font.sign}`;
    ctx.textAlign = "center";
    ctx.fillText(label || "SEP 23, 1999 · MOI BURN", 256, 31, 450);
    // Mars globe w/ terrain detail + green aim arc
    ctx.fillStyle = "#c9522c";
    ctx.beginPath();
    ctx.arc(256, 210, 74, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "rgba(110,32,18,0.45)";
    ctx.beginPath();
    ctx.ellipse(238, 195, 26, 14, -0.3, 0, Math.PI * 2);
    ctx.ellipse(278, 224, 22, 12, 0.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#f5ede8";
    ctx.beginPath();
    ctx.ellipse(256, 143, 28, 7, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = "#2ec4b6";
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.arc(256, 210, 112, Math.PI * 1.15, Math.PI * 1.85);
    ctx.stroke();
    ctx.fillStyle = "#ffffff";
    ctx.font = `900 26px ${T.font.mono}`;
    ctx.fillText("AIM: 226 KM", 256, 80);
  } else if (mode === "mars-loss49") {
    const redOn = pulse > 0.35;
    ctx.fillStyle = "#14090e";
    ctx.fillRect(0, 0, 512, 320);
    ctx.fillStyle = redOn ? "#d9342b" : "#7f1d1d";
    ctx.fillRect(0, 0, 512, 54);
    ctx.fillStyle = "#ffffff";
    ctx.font = `900 22px ${T.font.sign}`;
    ctx.textAlign = "center";
    ctx.fillText(label || "CARRIER SIGNAL LOST", 256, 35, 440);
    ctx.fillStyle = "#ff4d6d";
    ctx.font = `900 48px ${T.font.mono}`;
    ctx.fillText("-49s EARLY", 256, 152, 370);
    ctx.fillStyle = "#ffd84a";
    ctx.font = `800 20px ${T.font.sign}`;
    ctx.fillText("OCCULTATION AHEAD OF SCHEDULE", 256, 245, 380);
  } else if (mode === "mars-crash") {
    ctx.fillStyle = "#120608";
    ctx.fillRect(0, 0, 512, 320);
    ctx.fillStyle = pulse > 0.4 ? "#e63946" : "#991b1b";
    ctx.fillRect(48, 30, 416, 108);
    ctx.fillStyle = "#ffffff";
    ctx.font = `900 42px ${T.font.sign}`;
    ctx.textAlign = "center";
    ctx.fillText(label || "ZERO SIGNAL", 256, 94, 370);
    // Red flatline
    ctx.strokeStyle = "#ff4d6d";
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(56, 215);
    ctx.lineTo(140, 215);
    ctx.lineTo(165, 165);
    ctx.lineTo(190, 260);
    ctx.lineTo(215, 215);
    ctx.lineTo(456, 215);
    ctx.stroke();
    // Shattered glass crack overlay lines
    ctx.strokeStyle = "rgba(255,255,255,0.65)";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(390, 40);
    ctx.lineTo(310, 145);
    ctx.lineTo(355, 210);
    ctx.lineTo(260, 300);
    ctx.moveTo(310, 145);
    ctx.lineTo(220, 115);
    ctx.stroke();
    ctx.fillStyle = "#ffd84a";
    ctx.font = `800 20px ${T.font.mono}`;
    ctx.fillText("MCO TELEMETRY: DEAD (57 KM)", 256, 286, 380);
  } else if (mode === "mars-loss") {
    ctx.fillStyle = "#0b1120";
    ctx.fillRect(0, 0, 512, 320);
    ctx.fillStyle = "#17233b";
    ctx.fillRect(0, 0, 512, 48);
    ctx.fillStyle = "#ffd84a";
    ctx.font = `900 20px ${T.font.sign}`;
    ctx.textAlign = "center";
    ctx.fillText(label || "MISSION LOSS REPORT", 256, 30, 420);
    ctx.fillStyle = pulse > 0.35 ? "#ff4d6d" : "#d9342b";
    ctx.font = `900 42px ${T.font.sign}`;
    ctx.fillText("-$125,000,000", 256, 102, 400);
    ctx.strokeStyle = "#e63946";
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(64, 152);
    ctx.lineTo(165, 174);
    ctx.lineTo(265, 206);
    ctx.lineTo(365, 232);
    ctx.lineTo(448, 252);
    ctx.stroke();
    ctx.fillStyle = "#ffffff";
    ctx.font = `800 19px ${T.font.mono}`;
    ctx.fillText("MARS CLIMATE ORBITER · LOST", 256, 290, 400);
  } else if (mode === "pepsi-ad" || mode === "pepsi-ad-700m") {
    const is700m = mode === "pepsi-ad-700m";
    ctx.fillStyle = "#0b245b";
    ctx.fillRect(0, 0, 512, 320);
    // Retro diagonal red/white/blue 1996 TV commercial stripes
    ctx.fillStyle = "#d9232e";
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(290, 0);
    ctx.lineTo(185, 320);
    ctx.lineTo(0, 320);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = "#f8fafc";
    ctx.fillRect(0, 0, 512, 46);
    ctx.fillStyle = "#0b245b";
    ctx.font = `900 22px ${T.font.sign}`;
    ctx.textAlign = "center";
    ctx.fillText("PEPSI STUFF · 1996 TV SPOT", 256, 30, 460);
    // Stylized jet silhouette
    ctx.fillStyle = "#cbd5e1";
    ctx.beginPath();
    ctx.moveTo(148, 128);
    ctx.lineTo(270, 108);
    ctx.lineTo(364, 128);
    ctx.lineTo(270, 148);
    ctx.closePath();
    ctx.fill();
    ctx.fillRect(236, 78, 28, 100);
    ctx.fillStyle = "#111827";
    ctx.fillRect(28, 186, 456, 104);
    ctx.strokeStyle = is700m ? "#ffd84a" : "#38d6ff";
    ctx.lineWidth = 4;
    ctx.strokeRect(28, 186, 456, 104);
    ctx.fillStyle = is700m ? "#ffd84a" : "#ffffff";
    ctx.font = `900 32px ${T.font.sign}`;
    ctx.fillText(label || (is700m ? "700,000,000 POINTS" : "7,000,000 PEPSI POINTS"), 256, 224, 430);
    ctx.fillStyle = is700m ? "#ff4d6d" : "#ffd84a";
    ctx.font = `900 22px ${T.font.mono}`;
    ctx.fillText(is700m ? "★ JUST KIDDING! ★" : "HARRIER FIGHTER JET", 256, 266, 420);
  } else if (mode === "legal-rule") {
    ctx.fillStyle = "#0f172a";
    ctx.fillRect(0, 0, 512, 320);
    ctx.fillStyle = "#7d4fc9";
    ctx.fillRect(0, 0, 512, 50);
    ctx.fillStyle = "#ffffff";
    ctx.font = `900 21px ${T.font.sign}`;
    ctx.textAlign = "center";
    ctx.fillText("FEDERAL COURT · 88 F. SUPP. 2d 116", 256, 32, 460);
    ctx.strokeStyle = "#f4b942";
    ctx.lineWidth = 4;
    ctx.strokeRect(30, 74, 452, 148);
    ctx.fillStyle = "#ffd84a";
    ctx.font = `900 34px ${T.font.sign}`;
    ctx.fillText(label || "TV ADS ≠ OFFERS", 256, 134, 420);
    ctx.fillStyle = "#cbd5e1";
    ctx.font = `700 22px ${T.font.mono}`;
    ctx.fillText("MERELY INVITATIONS TO DEAL", 256, 186, 420);
    ctx.fillStyle = "#e63946";
    ctx.font = `900 24px ${T.font.sign}`;
    ctx.fillText("CLAIM DISMISSED", 256, 274, 420);
  } else if (mode === "vip-lounge-menu") {
    ctx.fillStyle = "#1a120e";
    ctx.fillRect(0, 0, 512, 320);
    ctx.fillStyle = "#b8862d";
    ctx.fillRect(0, 0, 512, 54);
    ctx.fillStyle = "#1a120e";
    ctx.font = `900 22px ${T.font.sign}`;
    ctx.textAlign = "center";
    ctx.fillText(label || "VIP LOUNGE · FIRST CLASS", 256, 34, 460);
    ctx.strokeStyle = "#f4b942";
    ctx.lineWidth = 4;
    ctx.strokeRect(26, 72, 460, 224);
    ctx.fillStyle = "#ffd84a";
    ctx.font = `900 32px ${T.font.sign}`;
    ctx.fillText("COMPLIMENTARY BUFFET", 256, 122, 420);
    ctx.fillStyle = "#f8fafc";
    ctx.font = `700 22px ${T.font.mono}`;
    ctx.fillText("HOT NOODLES · ROAST · FRUIT", 256, 178, 420);
    ctx.fillStyle = "#38d6ff";
    ctx.font = `900 24px ${T.font.sign}`;
    ctx.fillText("UNLIMITED CHANGES · ¥0 FEE", 256, 240, 420);
  } else if (mode === "checkin-pass") {
    ctx.fillStyle = "#0d1a2e";
    ctx.fillRect(0, 0, 512, 320);
    ctx.fillStyle = "#1d4ed8";
    ctx.fillRect(0, 0, 512, 50);
    ctx.fillStyle = "#ffffff";
    ctx.font = `900 22px ${T.font.sign}`;
    ctx.textAlign = "center";
    ctx.fillText(label || "XI'AN TERMINAL · MU-2101", 256, 32, 460);
    ctx.fillStyle = "#172742";
    ctx.fillRect(32, 72, 448, 138);
    ctx.strokeStyle = "#38d6ff";
    ctx.lineWidth = 4;
    ctx.strokeRect(32, 72, 448, 138);
    ctx.fillStyle = "#2ec4b6";
    ctx.font = `900 36px ${T.font.sign}`;
    ctx.fillText("CHECKED IN · 1A", 256, 126, 410);
    ctx.fillStyle = "#ffd84a";
    ctx.font = `800 22px ${T.font.mono}`;
    ctx.fillText("LOUNGE ACCESS: GRANTED", 256, 178, 410);
    ctx.fillStyle = "#cbd5e1";
    ctx.font = `700 20px ${T.font.mono}`;
    ctx.fillText("FULLY REFUNDABLE FIRST CLASS", 256, 268, 420);
  } else if (mode === "alarm-300") {
    const redOn = pulse > 0.35;
    ctx.fillStyle = "#16070b";
    ctx.fillRect(0, 0, 512, 320);
    ctx.fillStyle = redOn ? "#e63946" : "#8c1d24";
    ctx.fillRect(0, 0, 512, 54);
    ctx.fillStyle = "#ffffff";
    ctx.font = `900 23px ${T.font.sign}`;
    ctx.textAlign = "center";
    ctx.fillText(label || "TICKET ANOMALY ALERT", 256, 35, 450);
    ctx.fillStyle = "#ffd84a";
    ctx.font = `900 52px ${T.font.mono}`;
    ctx.fillText("300+ CHANGES", 256, 136, 420);
    ctx.fillStyle = "#ff4d6d";
    ctx.font = `900 30px ${T.font.sign}`;
    ctx.fillText("FLIGHTS BOARDED: 0", 256, 206, 420);
    ctx.fillStyle = "#ffffff";
    ctx.font = `700 20px ${T.font.mono}`;
    ctx.fillText("SAME TICKET · DAILY LOUNGE SCAN", 256, 272, 430);
  } else if (mode === "date-flip") {
    ctx.fillStyle = "#0b1526";
    ctx.fillRect(0, 0, 512, 320);
    ctx.fillStyle = "#162a4a";
    ctx.fillRect(0, 0, 512, 48);
    ctx.fillStyle = "#38d6ff";
    ctx.font = `900 21px ${T.font.sign}`;
    ctx.textAlign = "center";
    ctx.fillText(label || "REBOOKING COUNTER · MU-2101", 256, 31, 450);
    ctx.fillStyle = "#1e293b";
    ctx.fillRect(36, 80, 186, 128);
    ctx.fillRect(290, 80, 186, 128);
    ctx.strokeStyle = "#ffd84a";
    ctx.lineWidth = 4;
    ctx.strokeRect(290, 80, 186, 128);
    ctx.fillStyle = "#94a3b8";
    ctx.font = `900 30px ${T.font.sign}`;
    ctx.fillText("TODAY", 129, 154, 160);
    ctx.fillStyle = "#ffd84a";
    ctx.font = `900 34px ${T.font.sign}`;
    ctx.fillText("➜", 256, 152);
    ctx.fillText("NEXT DAY", 383, 154, 160);
    ctx.fillStyle = "#2ec4b6";
    ctx.font = `900 26px ${T.font.mono}`;
    ctx.fillText("CHANGE FEE: ¥0 (FREE)", 256, 268, 420);
  } else if (mode === "rule-audit") {
    ctx.fillStyle = "#0d1626";
    ctx.fillRect(0, 0, 512, 320);
    ctx.fillStyle = "#2ec4b6";
    ctx.fillRect(0, 0, 512, 50);
    ctx.fillStyle = "#0a111f";
    ctx.font = `900 22px ${T.font.sign}`;
    ctx.textAlign = "center";
    ctx.fillText(label || "CONTRACT AUDIT // FARE RULES", 256, 32, 450);
    ctx.strokeStyle = "#2ec4b6";
    ctx.lineWidth = 4;
    ctx.strokeRect(32, 74, 448, 146);
    ctx.fillStyle = "#ffffff";
    ctx.font = `900 30px ${T.font.sign}`;
    ctx.fillText("CHANGES: UNLIMITED", 256, 126, 410);
    ctx.fillStyle = "#ffd84a";
    ctx.font = `900 28px ${T.font.sign}`;
    ctx.fillText("REFUND: 100% FULL", 256, 182, 410);
    ctx.fillStyle = "#2ec4b6";
    ctx.font = `900 26px ${T.font.mono}`;
    ctx.fillText("RULES BROKEN: ZERO", 256, 272, 420);
  } else {
    // telemetry
    ctx.fillStyle = "#0b1326";
    ctx.fillRect(0, 0, 512, 320);
    ctx.strokeStyle = "#22406f";
    ctx.lineWidth = 1.5;
    for (let x = 32; x < 512; x += 48) {
      ctx.beginPath();
      ctx.moveTo(x, 40);
      ctx.lineTo(x, 280);
      ctx.stroke();
    }
    ctx.strokeStyle = "#38d6ff";
    ctx.lineWidth = 4;
    ctx.beginPath();
    for (let x = 24; x <= 488; x += 12) {
      const y = 160 + Math.sin(x * 0.03 + t * 3.5) * 44 + Math.cos(x * 0.07 - t * 2) * 18;
      if (x === 24) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();
    ctx.fillStyle = "#ffd84a";
    ctx.font = `800 24px ${T.font.mono}`;
    ctx.fillText(label || "TELEMETRY // NOMINAL", 24, 34);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

/** Creates a painted Earth sphere texture (oceans, painterly continents, soft clouds). */
export function makeEarthTexture(): THREE.CanvasTexture {
  const key = "earth-painted-v1";
  const hit = texCache.get(key);
  if (hit) return hit.map;

  const w = 1024;
  const h = 512;
  const [canvas, ctx] = makeCanvas(w, h);
  const rng = mulberry32(4219);

  // Ocean gradient
  const grad = ctx.createLinearGradient(0, 0, 0, h);
  grad.addColorStop(0, "#d8f0ff");
  grad.addColorStop(0.14, "#1e75c9");
  grad.addColorStop(0.5, "#1589e0");
  grad.addColorStop(0.86, "#1e75c9");
  grad.addColorStop(1, "#e8f6ff");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);

  // Painterly green/tan continents
  for (let i = 0; i < 24; i++) {
    const cx = rng() * w;
    const cy = 95 + rng() * (h - 190);
    const rx = 28 + rng() * 95;
    const ry = 20 + rng() * 62;
    ctx.fillStyle = rng() > 0.3 ? "#62b55b" : "#9dc763";
    ctx.beginPath();
    ctx.ellipse(cx, cy, rx, ry, rng() * Math.PI, 0, Math.PI * 2);
    ctx.fill();
  }

  // Soft white clouds
  for (let i = 0; i < 95; i++) {
    ctx.fillStyle = `rgba(255,255,255,${(0.25 + rng() * 0.45).toFixed(2)})`;
    ctx.beginPath();
    ctx.ellipse(rng() * w, rng() * h, 18 + rng() * 68, 6 + rng() * 18, (rng() - 0.5) * 0.4, 0, Math.PI * 2);
    ctx.fill();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  texCache.set(key, { map: tex });
  return tex;
}

/** Creates a richly painted Mars sphere texture (canyons, volcanoes, craters, dark plains, polar ice caps). */
export function makeMarsTexture(): THREE.CanvasTexture {
  const key = "mars-painted-v2";
  const hit = texCache.get(key);
  if (hit) return hit.map;

  const w = 1024;
  const h = 512;
  const [canvas, ctx] = makeCanvas(w, h);
  const rng = mulberry32(8471);

  const grad = ctx.createLinearGradient(0, 0, 0, h);
  grad.addColorStop(0, "#f5ede8");
  grad.addColorStop(0.08, "#d97a46");
  grad.addColorStop(0.32, "#e07b42");
  grad.addColorStop(0.6, "#c8562b");
  grad.addColorStop(0.92, "#9c371c");
  grad.addColorStop(1, "#f2e7e2");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);

  // Broad basaltic maria (Syrtis Major / Acidalia) + bright ochre dust highlands
  for (let i = 0; i < 64; i++) {
    const cx = rng() * w;
    const cy = 42 + rng() * (h - 84);
    const rx = 20 + rng() * 96;
    const ry = 12 + rng() * 48;
    ctx.fillStyle = rng() > 0.45 ? "rgba(96,28,14,0.46)" : "rgba(245,164,102,0.38)";
    ctx.beginPath();
    ctx.ellipse(cx, cy, rx, ry, rng() * Math.PI, 0, Math.PI * 2);
    ctx.fill();
  }

  // Prominent Valles Marineris canyon scar across upper-mid latitudes (clearly visible above horizon!)
  ctx.strokeStyle = "rgba(68,18,10,0.72)";
  ctx.lineWidth = 10;
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(w * 0.24, h * 0.26);
  ctx.bezierCurveTo(w * 0.36, h * 0.31, w * 0.5, h * 0.23, w * 0.64, h * 0.29);
  ctx.stroke();
  ctx.strokeStyle = "rgba(255,180,122,0.45)";
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(w * 0.24, h * 0.25);
  ctx.bezierCurveTo(w * 0.36, h * 0.30, w * 0.5, h * 0.22, w * 0.64, h * 0.28);
  ctx.stroke();

  // Shield volcano calderas (Olympus Mons & Tharsis)
  for (const [vx, vy, vr] of [
    [w * 0.18, h * 0.21, 24],
    [w * 0.72, h * 0.24, 18],
    [w * 0.82, h * 0.32, 16],
  ]) {
    ctx.fillStyle = "rgba(242,154,96,0.55)";
    ctx.beginPath();
    ctx.arc(vx, vy, vr, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "rgba(74,20,10,0.75)";
    ctx.beginPath();
    ctx.arc(vx, vy, vr * 0.36, 0, Math.PI * 2);
    ctx.fill();
  }

  // Multi-scale craters with sunlit rims & dark inner floor shadows
  for (let i = 0; i < 95; i++) {
    const cx = rng() * w;
    const cy = 44 + rng() * (h - 88);
    const r = 5 + rng() * 20;
    ctx.fillStyle = "rgba(85,24,12,0.34)";
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = "rgba(250,175,118,0.52)";
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(cx, cy, r, Math.PI * 0.9, Math.PI * 1.9);
    ctx.stroke();
    ctx.strokeStyle = "rgba(62,16,8,0.6)";
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(cx, cy, r, -Math.PI * 0.1, Math.PI * 0.9);
    ctx.stroke();
  }

  // Subtle smooth polar frost cap (never pinches into petals at pole)
  ctx.fillStyle = "rgba(248,240,235,0.72)";
  ctx.fillRect(0, 0, w, 10);
  ctx.fillRect(0, h - 10, w, 10);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  texCache.set(key, { map: tex });
  return tex;
}

/** Chunky beveled box helper (RoundedBoxGeometry). */
export function roundedBox(w: number, h: number, d: number, radius?: number, segments = 3): RoundedBoxGeometry {
  const r = radius ?? Math.min(w, h, d) * 0.08;
  return new RoundedBoxGeometry(w, h, d, segments, r);
}

/** Selective inverted-hull ink outline for hero props ONLY (never background architecture). */
export function addHeroOutline(mesh: THREE.Mesh, scale = 1.035, opacity = 0.85, frameIndex = 0): THREE.Mesh {
  const outlineMat = new THREE.MeshBasicMaterial({
    color: T.color.ink,
    side: THREE.BackSide,
    transparent: opacity < 1,
    opacity,
  });
  const hull = new THREE.Mesh(mesh.geometry, outlineMat);
  // 1-of-1 signature touch: subtle 1-frame ink "boil" jitter every 3 frames
  const boilStep = Math.floor(frameIndex / 3);
  const boilRng = mulberry32(boilStep * 9173 + hashStr(mesh.name || "hero"));
  const jx = (boilRng() - 0.5) * 0.005;
  const jy = (boilRng() - 0.5) * 0.005;
  hull.scale.setScalar(scale + jx * 0.4);
  hull.position.set(jx, jy, 0);
  hull.castShadow = false;
  hull.receiveShadow = false;
  mesh.add(hull);
  return hull;
}
