// Pure 2D Cutout Character Assets & Variable-Width Brush Ink Generator for Diorama v2
// All character limbs, bodies, heads, faces, hats, and handheld 2D props render to cached
// alpha-tested Canvas2D textures mounted on layered 2D planes in 3D space (zero 3D capsules).
import * as THREE from "three";
import type { ActorConfig } from "../types";

export const CUTOUT_INK = "#2b2920";
export const CUTOUT_FACE_WHITE = "#fdf9f6";
export const CUTOUT_LIMB_COLOR = "#3a2a2c";
export const CUTOUT_SHADE_BAND = "#cfc3d6";

/** Short-legged appealing cutout skeleton metrics (meters, base adult ~1.30m) */
export const SKEL = {
  THIGH: 0.18,
  SHIN: 0.18,
  ANKLE: 0.035,
  HIP_X: 0.06,
  NECK_Y: 0.49,
  HEAD_CY: 0.205,
  SH_X: 0.135,
  SH_Y: 0.375,
  UPPER_ARM: 0.215,
  FOREARM: 0.20,
  HEAD_RX: 0.258,
  HEAD_RY: 0.252,
  BODY_TOP: 0.56,
  BODY_BOT: 0.075,
} as const;

const OUT_W = 0.0135;
const LIMB_INK_W = 0.0105;
const INK_DX = 0.005;
const INK_DY = 0.007;

export type CutoutView = "front" | "side" | "back";
export type CutoutHairStyle = "part" | "bob" | "bun" | "slick" | "kid" | "wave" | "parted" | "spiky" | "curls" | "bald";
export type CutoutHatKind = "none" | "fedora" | "cloche" | "cap" | "boater" | "police" | "chef" | "crown";
export type CutoutOutfit = "suit" | "vest" | "overalls" | "dress" | "kid" | "casual" | "apron";

export type CutoutHandKind = "fist" | "open" | "point" | "thumb";
export type CutoutEyeKind = "dot" | "happy" | "wide" | "half" | "closed" | "wink" | "tired" | "blink" | "lid";
export type CutoutBrowKind = "flat" | "up" | "high" | "worried" | "angry" | "smirk";
export type CutoutMouthKind = "line" | "smile" | "grin" | "teeth" | "frown" | "smirk" | "o" | "wavy" | "pant" | "grit";
export type CutoutViseme = "M" | "A" | "E" | "O";

export type CutoutExpr =
  | "neutral"
  | "happy"
  | "fake"
  | "sad"
  | "smirk"
  | "worried"
  | "surprised"
  | "closed"
  | "wink"
  | "angry"
  | "smug"
  | "tired"
  | "proud"
  | "rage"
  | "grin"
  | "shock"
  // v2 aliases mapped smoothly
  | "excited"
  | "determined"
  | "think"
  | "talkA"
  | "talkO";

export const CUTOUT_EXPRS: Record<CutoutExpr, { e: CutoutEyeKind; b: CutoutBrowKind; m: CutoutMouthKind }> = {
  neutral: { e: "lid", b: "flat", m: "line" },
  happy: { e: "happy", b: "up", m: "smile" },
  fake: { e: "wide", b: "high", m: "teeth" },
  sad: { e: "dot", b: "worried", m: "frown" },
  smirk: { e: "half", b: "smirk", m: "smirk" },
  worried: { e: "wide", b: "worried", m: "wavy" },
  surprised: { e: "wide", b: "high", m: "o" },
  closed: { e: "closed", b: "flat", m: "smile" },
  wink: { e: "wink", b: "smirk", m: "smirk" },
  angry: { e: "lid", b: "angry", m: "frown" },
  smug: { e: "half", b: "smirk", m: "smile" },
  tired: { e: "tired", b: "worried", m: "pant" },
  proud: { e: "lid", b: "up", m: "smirk" },
  rage: { e: "dot", b: "angry", m: "grit" },
  grin: { e: "wide", b: "up", m: "grin" },
  shock: { e: "wide", b: "high", m: "teeth" },
  excited: { e: "wide", b: "high", m: "grin" },
  determined: { e: "lid", b: "angry", m: "line" },
  think: { e: "half", b: "worried", m: "wavy" },
  talkA: { e: "wide", b: "up", m: "smile" },
  talkO: { e: "wide", b: "high", m: "o" },
};

export type CutoutCharacterStyle = {
  id: string;
  scale?: number;
  headScale?: number;
  widthScale?: number;
  skinColor?: string;
  hairColor: string;
  hairStyle: CutoutHairStyle;
  hat?: CutoutHatKind;
  hatColor?: string;
  hatBandColor?: string;
  hatTilt?: number;
  outfit: CutoutOutfit;
  mainColor: string; // jacket / shirt / dress / vest main color
  secondColor?: string; // collar shirt / overalls bottom / pants
  accentColor?: string; // tie / bowtie / suspenders / belt
  pantsColor?: string;
  shoeColor?: string;
  apron?: boolean;
  apronColor?: string;
  badge?: boolean;
  glasses?: boolean;
  sunglasses?: boolean;
  headset?: boolean;
  mustache?: boolean;
  bigArms?: boolean;
  headJaw?: number; // -0.06..0.14
  headSq?: number; // 2.0..2.45
  headTilt?: number;
};

export type CutoutPartTex = {
  key: string;
  tex: THREE.Texture;
  w: number;
  h: number;
  ax: number;
  ay: number;
};

export type InkFillPair = {
  ink: CutoutPartTex;
  fill: CutoutPartTex;
};

type G = CanvasRenderingContext2D;
type Pt = [number, number];

let _rawInkDepth = 0;
let _inkFlip = 1;
const _texCache = new Map<string, CutoutPartTex>();
const LIGHT_VEC: Pt = [0.5, -0.866];

export function setInkFlip(dir: number) {
  _inkFlip = dir < 0 ? -1 : 1;
  LIGHT_VEC[0] = 0.5 * _inkFlip;
}

export function configToStyle(cfg: ActorConfig): CutoutCharacterStyle {
  let hairStyle: CutoutHairStyle = "part";
  let hat: CutoutHatKind = cfg.hat ?? "none";
  if (cfg.hairStyle === "cap") hat = "cap";
  else if (cfg.hairStyle === "hat") hat = "fedora";
  else hairStyle = cfg.hairStyle === "parted" ? "part" : cfg.hairStyle;

  let outfit: CutoutOutfit = cfg.outfit ?? "casual";
  if (!cfg.outfit) {
    if (cfg.jacketColor) outfit = "suit";
    else if (cfg.apronColor) outfit = "apron";
  }

  return {
    id: cfg.id,
    scale: (cfg.height ?? 1.30) / 1.30,
    hairStyle,
    hairColor: cfg.hairColor,
    hat,
    hatColor: cfg.hatColor ?? "#2b4d91",
    hatBandColor: cfg.hatBandColor ?? "#e0312d",
    hatTilt: cfg.hatTilt,
    outfit,
    mainColor: cfg.jacketColor || cfg.shirtColor,
    secondColor: cfg.secondColor ?? (cfg.jacketColor ? cfg.shirtColor : "#f6f2e8"),
    accentColor: cfg.accentColor ?? cfg.tieColor,
    pantsColor: cfg.pantsColor ?? "#2d3b59",
    shoeColor: cfg.shoeColor ?? "#261d24",
    apron: !!cfg.apronColor && outfit !== "apron",
    apronColor: cfg.apronColor,
    badge: cfg.badge,
    glasses: cfg.glasses,
    sunglasses: cfg.sunglasses,
    headset: cfg.headset,
    mustache: cfg.mustache,
    bigArms: cfg.bigArms,
    headScale: cfg.headScale,
    widthScale: cfg.widthScale,
    headJaw: cfg.headJaw,
    headSq: cfg.headSq,
    headTilt: cfg.headTilt,
  };
}

const hash2 = (x: number, y: number) => {
  const v = Math.sin(x * 127.1 + y * 311.7) * 43758.5453;
  return v - Math.floor(v);
};

function createSafeCanvas(pxW: number, pxH: number): [HTMLCanvasElement | null, G | null] {
  if (typeof document === "undefined") return [null, null];
  const c = document.createElement("canvas");
  c.width = Math.max(2, Math.ceil(pxW));
  c.height = Math.max(2, Math.ceil(pxH));
  return [c, c.getContext("2d")!];
}

function makeDummyTex(key: string, w: number, h: number, ax: number, ay: number): CutoutPartTex {
  const hit = _texCache.get(key);
  if (hit) return hit;
  const dt = new THREE.DataTexture(new Uint8Array([255, 255, 255, 255]), 1, 1);
  dt.needsUpdate = true;
  const p = { key, tex: dt, w, h, ax, ay };
  _texCache.set(key, p);
  return p;
}

function resamplePts(pts: Pt[], closed: boolean, step: number): Pt[] {
  const out: Pt[] = [];
  const n = pts.length;
  const m = closed ? n : n - 1;
  for (let i = 0; i < m; i++) {
    const a = pts[i];
    const b = pts[(i + 1) % n];
    const dist = Math.hypot(b[0] - a[0], b[1] - a[1]);
    const k = Math.max(1, Math.round(dist / step));
    for (let j = 0; j < k; j++) {
      out.push([a[0] + ((b[0] - a[0]) * j) / k, a[1] + ((b[1] - a[1]) * j) / k]);
    }
  }
  if (!closed && n > 0) out.push(pts[n - 1]);
  return out;
}

type SubPath = { pts: Pt[]; closed: boolean };

function drawInkRibbon(g: G, sp: SubPath, lw: number) {
  let pts = sp.pts.filter((p, i, arr) => i === 0 || Math.hypot(p[0] - arr[i - 1][0], p[1] - arr[i - 1][1]) > 1e-6);
  const closed = sp.closed && pts.length > 2;
  if (pts.length < 2) return;
  pts = resamplePts(pts, closed, 0.0024);
  const n = pts.length;
  if (n < 3) return;

  const arcS: number[] = [0];
  for (let i = 1; i < n; i++) {
    arcS.push(arcS[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
  }
  const tot = arcS[n - 1] + (closed ? Math.hypot(pts[0][0] - pts[n - 1][0], pts[0][1] - pts[n - 1][1]) : 0);
  const at = (i: number) => (closed ? (i + n * 4) % n : Math.min(n - 1, Math.max(0, i)));

  let area = 0;
  if (closed) {
    for (let i = 0; i < n; i++) {
      const a = pts[i];
      const b = pts[(i + 1) % n];
      area += a[0] * b[1] - b[0] * a[1];
    }
  }
  const sgn = closed ? (area > 0 ? 1 : -1) : 1;
  const ph = hash2(pts[0][0], pts[0][1]) * 6.283;
  const str = Math.min(1, Math.max(0.3, (lw - 0.003) / 0.009));

  const leftSide: Pt[] = [];
  const rightSide: Pt[] = [];
  for (let i = 0; i < n; i++) {
    const a = pts[at(i - 2)];
    const b = pts[at(i + 2)];
    let tx = b[0] - a[0];
    let ty = b[1] - a[1];
    const tl = Math.hypot(tx, ty) || 1;
    tx /= tl;
    ty /= tl;
    const nx = ty * sgn;
    const ny = -tx * sgn;

    let w: number;
    let off = 0;
    if (closed) {
      const facing = nx * LIGHT_VEC[0] + ny * LIGHT_VEC[1];
      let f = 1 - 0.45 * facing + (ny > 0.75 ? 0.12 : 0);
      f = 1 + (f - 1) * str;
      const u = arcS[i];
      f *= 1 + 0.08 * Math.sin((6.283 * u) / 0.31 + ph) + 0.045 * Math.sin((6.283 * u) / 0.117 + 2 * ph);
      w = lw * 1.06 * Math.max(0.52, f);
      off = 0.14 * w;
    } else {
      const u = arcS[i] / (tot || 1);
      const up = u < 0.4 ? (u / 0.4) * 0.5 : 0.5 + ((u - 0.4) / 0.6) * 0.5;
      w = lw * (0.24 + Math.pow(Math.sin(Math.PI * up), 0.75));
    }
    leftSide.push([pts[i][0] + nx * (off + w * 0.5), pts[i][1] + ny * (off + w * 0.5)]);
    rightSide.push([pts[i][0] + nx * (off - w * 0.5), pts[i][1] + ny * (off - w * 0.5)]);
  }

  g.beginPath();
  if (closed) {
    g.moveTo(...leftSide[0]);
    for (const p of leftSide) g.lineTo(...p);
    g.closePath();
    g.moveTo(...rightSide[n - 1]);
    for (let i = n - 1; i >= 0; i--) g.lineTo(...rightSide[i]);
    g.closePath();
  } else {
    g.moveTo(...leftSide[0]);
    for (const p of leftSide) g.lineTo(...p);
    for (let i = n - 1; i >= 0; i--) g.lineTo(...rightSide[i]);
    g.closePath();
  }
  g.fillStyle = g.strokeStyle as string;
  g.fill("nonzero");
}

function installVariableWeightInk(g: G) {
  let subs: SubPath[] = [];
  let cur: SubPath | null = null;
  const ctxAny = g as any;
  const wrap = (name: string, fn: (...args: any[]) => void) => {
    const orig = ctxAny[name].bind(g);
    ctxAny[name] = (...args: any[]) => {
      if (_rawInkDepth === 0) fn(...args);
      return orig(...args);
    };
  };
  const lastPt = (): Pt => (cur && cur.pts.length ? cur.pts[cur.pts.length - 1] : [0, 0]);
  const addPt = (x: number, y: number) => {
    if (!cur) {
      cur = { pts: [], closed: false };
      subs.push(cur);
    }
    cur.pts.push([x, y]);
  };

  wrap("beginPath", () => {
    subs = [];
    cur = null;
  });
  wrap("moveTo", (x: number, y: number) => {
    cur = { pts: [[x, y]], closed: false };
    subs.push(cur);
  });
  wrap("lineTo", (x: number, y: number) => addPt(x, y));
  wrap("quadraticCurveTo", (cx: number, cy: number, x: number, y: number) => {
    const p = lastPt();
    for (let i = 1; i <= 14; i++) {
      const t = i / 14;
      const a = (1 - t) * (1 - t);
      const b = 2 * t * (1 - t);
      const d = t * t;
      addPt(a * p[0] + b * cx + d * x, a * p[1] + b * cy + d * y);
    }
  });
  wrap("bezierCurveTo", (c1x: number, c1y: number, c2x: number, c2y: number, x: number, y: number) => {
    const p = lastPt();
    for (let i = 1; i <= 18; i++) {
      const t = i / 18;
      const u = 1 - t;
      addPt(
        u * u * u * p[0] + 3 * u * u * t * c1x + 3 * u * t * t * c2x + t * t * t * x,
        u * u * u * p[1] + 3 * u * u * t * c1y + 3 * u * t * t * c2y + t * t * t * y
      );
    }
  });
  const handleArc = (x: number, y: number, rx: number, ry: number, rot: number, a0: number, a1: number, ccw: boolean) => {
    let d = a1 - a0;
    if (!ccw && d < 0) d = (d % (2 * Math.PI)) + 2 * Math.PI;
    if (ccw && d > 0) d = (d % (2 * Math.PI)) - 2 * Math.PI;
    if (Math.abs(d) > 2 * Math.PI) d = Math.sign(d) * 2 * Math.PI;
    const N = Math.max(8, Math.ceil(Math.abs(d) * 14));
    const cr = Math.cos(rot);
    const sr = Math.sin(rot);
    const full = Math.abs(Math.abs(d) - 2 * Math.PI) < 1e-3;
    for (let i = 0; i <= N - (full ? 1 : 0); i++) {
      const a = a0 + (d * i) / N;
      const px = Math.cos(a) * rx;
      const py = Math.sin(a) * ry;
      addPt(x + px * cr - py * sr, y + px * sr + py * cr);
    }
    if (full && cur) cur.closed = true;
  };
  wrap("arc", (x: number, y: number, r: number, a0: number, a1: number, ccw?: boolean) =>
    handleArc(x, y, r, r, 0, a0, a1, !!ccw)
  );
  wrap("ellipse", (x: number, y: number, rx: number, ry: number, rot: number, a0: number, a1: number, ccw?: boolean) =>
    handleArc(x, y, rx, ry, rot, a0, a1, !!ccw)
  );
  wrap("rect", (x: number, y: number, w: number, h: number) => {
    cur = {
      pts: [
        [x, y],
        [x + w, y],
        [x + w, y + h],
        [x, y + h],
      ],
      closed: true,
    };
    subs.push(cur);
    cur = null;
  });
  wrap("closePath", () => {
    if (cur) {
      cur.closed = true;
      cur = null;
    }
  });

  const origStroke = g.stroke.bind(g);
  g.stroke = () => {
    if (_rawInkDepth > 0 || !subs.length || g.getLineDash().length) return origStroke();
    const lw = g.lineWidth;
    const keepFill = g.fillStyle;
    const open = subs.filter((q) => !q.closed && q.pts.length > 1);
    const thick = lw > 0.0095;
    if (open.length && thick && open.length === subs.length) return origStroke();

    const snap = subs.slice();
    _rawInkDepth++;
    for (const q of snap) {
      if (q.pts.length < 2) continue;
      if (!q.closed && thick) {
        g.beginPath();
        g.moveTo(...q.pts[0]);
        for (const p of q.pts.slice(1)) g.lineTo(...p);
        g.lineWidth = lw;
        origStroke();
      } else {
        drawInkRibbon(g, q, lw);
      }
    }
    _rawInkDepth--;
    g.fillStyle = keepFill;
    g.lineWidth = lw;
    subs = snap;
  };
}

function mkPartTex(key: string, w: number, h: number, ax: number, ay: number, ppm: number, draw: (g: G) => void): CutoutPartTex {
  const fullKey = _inkFlip < 0 ? `${key}|inkM` : key;
  const hit = _texCache.get(fullKey);
  if (hit) return hit;
  const [canvas, g] = createSafeCanvas(w * ppm, h * ppm);
  if (!canvas || !g) return makeDummyTex(fullKey, w, h, ax, ay);

  g.lineJoin = "round";
  g.lineCap = "round";
  installVariableWeightInk(g);
  g.translate(ax * ppm, ay * ppm);
  g.scale(ppm, ppm);
  draw(g);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  tex.needsUpdate = true;
  const part = { key: fullKey, tex, w, h, ax, ay };
  _texCache.set(fullKey, part);
  return part;
}

const polyPath = (g: G, pts: Pt[]) => {
  if (!pts.length) return;
  g.moveTo(...pts[0]);
  for (const p of pts.slice(1)) g.lineTo(...p);
  g.closePath();
};
const ell = (g: G, x: number, y: number, rx: number, ry: number, rot = 0) =>
  g.ellipse(x, y, Math.max(rx, 1e-4), Math.max(ry, 1e-4), rot, 0, Math.PI * 2);
const inkStroke = (g: G, w = OUT_W, col = CUTOUT_INK) => {
  g.lineWidth = w;
  g.strokeStyle = col;
  g.stroke();
};
const fillInk = (g: G, col: string, w = OUT_W) => {
  g.fillStyle = col;
  g.fill();
  inkStroke(g, w);
};

function inkUnder(g: G, pathFn: () => void, k = 1) {
  g.save();
  g.translate(INK_DX * k * 0.5, INK_DY * k * 0.5);
  _rawInkDepth++;
  g.beginPath();
  pathFn();
  g.lineWidth = OUT_W * 0.6;
  g.strokeStyle = CUTOUT_INK;
  g.stroke();
  _rawInkDepth--;
  g.fillStyle = CUTOUT_INK;
  g.fill();
  g.restore();
}

function celBand(g: G, pathFn: () => void, dx: number, dy: number, col = CUTOUT_SHADE_BAND) {
  g.save();
  g.beginPath();
  pathFn();
  g.clip();
  g.globalCompositeOperation = "multiply";
  g.beginPath();
  pathFn();
  g.translate(dx, dy);
  pathFn();
  g.translate(-dx, -dy);
  g.fillStyle = col;
  g.fill("evenodd");
  g.restore();
}

function brushStroke(g: G, p0: Pt, c: Pt, p1: Pt, w0: number, wm: number, w1: number, col = CUTOUT_INK) {
  const N = 16;
  const L: Pt[] = [];
  const R: Pt[] = [];
  for (let i = 0; i <= N; i++) {
    const t = i / N;
    const a = (1 - t) * (1 - t);
    const b = 2 * t * (1 - t);
    const d = t * t;
    const x = a * p0[0] + b * c[0] + d * p1[0];
    const y = a * p0[1] + b * c[1] + d * p1[1];
    const tx = 2 * (1 - t) * (c[0] - p0[0]) + 2 * t * (p1[0] - c[0]);
    const ty = 2 * (1 - t) * (c[1] - p0[1]) + 2 * t * (p1[1] - c[1]);
    const n = Math.hypot(tx, ty) || 1;
    const tp = t < 0.42 ? (t / 0.42) * 0.5 : 0.5 + ((t - 0.42) / 0.58) * 0.5;
    const w = (tp < 0.5 ? w0 + (wm - w0) * Math.sin(Math.PI * tp) : w1 + (wm - w1) * Math.sin(Math.PI * tp)) * 0.5;
    L.push([x - (ty / n) * w, y + (tx / n) * w]);
    R.push([x + (ty / n) * w, y - (tx / n) * w]);
  }
  g.beginPath();
  g.moveTo(...L[0]);
  for (const p of L.slice(1)) g.lineTo(...p);
  for (const p of R.reverse()) g.lineTo(...p);
  g.closePath();
  g.fillStyle = col;
  g.fill();
  if (w0 > 0.004) {
    g.beginPath();
    g.arc(p0[0], p0[1], w0 * 0.5, 0, Math.PI * 2);
    g.fill();
  }
  if (w1 > 0.004) {
    g.beginPath();
    g.arc(p1[0], p1[1], w1 * 0.5, 0, Math.PI * 2);
    g.fill();
  }
}

// -----------------------------------------------------------------------------
// Limbs, Hands, Feet (Ink + Fill layered textures so joints read seamlessly)
// -----------------------------------------------------------------------------
type Prim = {
  c?: [number, number, number];
  k?: [number, number, number, number, number];
  e?: [number, number, number, number, number];
  t?: [number, number, number, number, number, number];
  p?: Pt[];
};

function drawPrims(g: G, ps: Prim[], col: string, grow: number) {
  _rawInkDepth++;
  try {
    g.fillStyle = col;
    g.strokeStyle = col;
    for (const p of ps) {
      g.beginPath();
      if (p.c) {
        g.arc(p.c[0], p.c[1], p.c[2] + grow, 0, Math.PI * 2);
        g.fill();
      }
      if (p.k) {
        g.moveTo(p.k[0], p.k[1]);
        g.lineTo(p.k[2], p.k[3]);
        g.lineWidth = p.k[4] + 2 * grow;
        g.stroke();
      }
      if (p.e) {
        ell(g, p.e[0], p.e[1], p.e[2] + grow, p.e[3] + grow, p.e[4]);
        g.fill();
      }
      if (p.t) {
        const [x0, y0, x1, y1, w0, w1] = p.t;
        const d = Math.hypot(x1 - x0, y1 - y0) || 1;
        const nx = -(y1 - y0) / d;
        const ny = (x1 - x0) / d;
        const a = w0 * 0.5 + grow;
        const b = w1 * 0.5 + grow;
        g.moveTo(x0 + nx * a, y0 + ny * a);
        g.lineTo(x1 + nx * b, y1 + ny * b);
        g.lineTo(x1 - nx * b, y1 - ny * b);
        g.lineTo(x0 - nx * a, y0 - ny * a);
        g.closePath();
        g.fill();
        g.beginPath();
        g.arc(x0, y0, a, 0, Math.PI * 2);
        g.fill();
        g.beginPath();
        g.arc(x1, y1, b, 0, Math.PI * 2);
        g.fill();
      }
      if (p.p) {
        polyPath(g, p.p);
        g.fill();
        if (grow > 0) {
          g.lineWidth = 2 * grow;
          g.lineJoin = "round";
          g.stroke();
        }
      }
    }
  } finally {
    _rawInkDepth--;
  }
}

function makeInkFill(key: string, ps: Prim[], col: string, inkW: number, box: [number, number, number, number], ppm = 900): InkFillPair {
  const [x0, y0, x1, y1] = box;
  const pad = inkW * 1.7 + 0.012;
  return {
    ink: mkPartTex(`${key}:ink`, x1 - x0 + 2 * pad, y1 - y0 + 2 * pad, -x0 + pad, -y0 + pad, ppm, (g) => {
      drawPrims(g, ps, CUTOUT_INK, inkW * 0.58);
      g.save();
      g.translate(-inkW * 0.38, inkW * 0.6);
      drawPrims(g, ps, CUTOUT_INK, inkW * 0.6);
      g.restore();
    }),
    fill: mkPartTex(`${key}:fill`, x1 - x0 + 2 * pad, y1 - y0 + 2 * pad, -x0 + pad, -y0 + pad, ppm, (g) => {
      drawPrims(g, ps, col, 0);
    }),
  };
}

const LIMB_WIDTHS: Record<string, [number, number]> = {
  leg: [0.032, 0.028],
  shin: [0.028, 0.023],
  arm: [0.027, 0.023],
  fore: [0.023, 0.019],
  bigU: [0.092, 0.078],
  bigF: [0.080, 0.060],
};

export function cutoutLimbTex(kind: "arm" | "fore" | "leg" | "shin" | "bigU" | "bigF", len: number, skin = "#f2d6bd"): InkFillPair {
  const [w0, w1] = LIMB_WIDTHS[kind];
  const col = kind === "bigU" || kind === "bigF" ? skin : CUTOUT_LIMB_COLOR;
  const ps: Prim[] = [{ t: [0, 0, 0, len, w0, w1] }];
  if (kind === "bigU") ps.push({ e: [0.012, len * 0.45, 0.056, 0.078, 0] });
  return makeInkFill(`cutlimb:${kind}:${len.toFixed(3)}:${col}`, ps, col, LIMB_INK_W, [-w0, -w0 * 0.5, w0 + 0.06, len + w0 * 0.5]);
}

export function cutoutHandTex(kind: CutoutHandKind, big = false, skin = CUTOUT_FACE_WHITE): InkFillPair {
  const r = big ? 0.048 : 0.031;
  const col = big ? skin : CUTOUT_LIMB_COLOR;
  const ps: Prim[] = [];
  if (kind === "fist") ps.push({ c: [0, 0.008, r] });
  if (kind === "open") ps.push({ e: [0, 0.018, r * 1.05, r * 1.3, 0] }, { e: [r * 0.95, 0.0, r * 0.38, r * 0.62, -0.7] });
  if (kind === "point") ps.push({ c: [0, 0.006, r] }, { k: [0, 0.01, 0, r + 0.05, r * 0.5] });
  if (kind === "thumb") ps.push({ c: [0, 0.008, r * 1.05] }, { k: [0, 0, 0, r + 0.035, r * 0.75] });
  return makeInkFill(`cuthand:${kind}:${big}:${col}`, ps, col, big ? 0.011 : LIMB_INK_W, [-r * 1.6, -r * 1.4, r * 1.6, r * 1.6 + 0.06]);
}

export function cutoutFootTex(view: CutoutView, col = "#261d24", small = false): InkFillPair {
  const k = small ? 0.84 : 1;
  const ps: Prim[] =
    view === "side"
      ? [
          {
            p: [
              [-0.03 * k, -0.002],
              [0.025 * k, -0.006],
              [0.07 * k, 0.004],
              [0.098 * k, 0.012 * k],
              [0.09 * k, 0.03 * k],
              [-0.026 * k, 0.03 * k],
              [-0.034 * k, 0.02 * k],
            ],
          },
          { t: [0, -0.01, 0, 0.006, 0.025, 0.025] },
        ]
      : [
          {
            p: [
              [-0.024 * k, -0.002],
              [0.024 * k, -0.002],
              [0.044 * k, 0.026 * k],
              [0.03 * k, 0.034 * k],
              [-0.03 * k, 0.034 * k],
              [-0.044 * k, 0.026 * k],
            ],
          },
          { t: [0, -0.01, 0, 0.006, 0.025, 0.025] },
        ];
  return makeInkFill(`cutfoot:${view}:${col}:${k}`, ps, col, LIMB_INK_W, [-0.08, -0.03, 0.11, 0.05]);
}

// -----------------------------------------------------------------------------
// Body Cutout Textures (suit, vest, overalls, dress, casual, apron, kid)
// -----------------------------------------------------------------------------
type SackSpec = { t: number; m: number; my: number; b: number; us: number; ub: number; hem: number; lean: number; fr: number; bk: number };

function sackPolygonPts(top: number, bot: number, S: SackSpec): Pt[] {
  const N = 40;
  const h = bot - top;
  const buildSide = (sgn: number): Pt[] => {
    const pts: Pt[] = [];
    for (let i = 0; i <= N; i++) {
      const u = i / N;
      let w: number;
      if (u < S.my) {
        const k = u / S.my;
        w = S.t + (S.m - S.t) * Math.sin((k * Math.PI) / 2);
      } else {
        const k = (u - S.my) / (1 - S.my);
        w = S.m + (S.b - S.m) * (1 - Math.cos((k * Math.PI) / 2));
      }
      const rs = Math.min(S.us * h, w);
      const rb = Math.min(S.ub * h, w);
      if (u < S.us) w -= rs * (1 - Math.sqrt(Math.max(0, 1 - Math.pow(1 - u / S.us, 2))));
      if (u > 1 - S.ub) w -= rb * (1 - Math.sqrt(Math.max(0, 1 - Math.pow((u - 1 + S.ub) / S.ub, 2))));
      w = Math.max(0, w);
      const bump = Math.pow(Math.sin(Math.PI * Math.min(1, u / 0.95)), 1.5);
      w *= sgn > 0 ? 1 + S.fr * bump : 1 - S.bk * bump;
      pts.push([sgn * w + S.lean * (1 - u), top + u * h]);
    }
    return pts;
  };
  const R = buildSide(1);
  const L = buildSide(-1).reverse();
  const hem: Pt[] = [];
  for (let i = 1; i < 8; i++) {
    const x = R[N][0] + ((L[0][0] - R[N][0]) * i) / 8;
    hem.push([x, bot + S.hem * Math.sin((Math.PI * i) / 8)]);
  }
  return [...R, ...hem, ...L];
}

export function cutoutBodyTex(style: CutoutCharacterStyle, view: CutoutView): CutoutPartTex {
  const wd = (style.widthScale ?? 1) * 0.86;
  const dress = style.outfit === "dress";
  const side = view === "side";
  const back = view === "back";
  const wt = (side ? 0.27 : 0.36) * wd;
  const wb = (side ? (dress ? 0.42 : 0.31) : dress ? 0.52 : 0.41) * wd;
  const ln = side ? 0.012 : back ? -0.014 : 0.014;
  const fr = side ? 0.1 : 0;
  const bk = side ? 0.07 : 0;

  let S: SackSpec;
  if (style.outfit === "suit") {
    S = { t: wt / 2, m: (wb / 2) * 1.04, my: 0.6, b: (wb / 2) * 0.95, us: 0.2, ub: 0.07, hem: 0.006, lean: ln, fr, bk };
  } else if (style.outfit === "dress") {
    S = { t: (wt / 2) * 0.88, m: (wb / 2) * 0.98, my: 0.97, b: wb / 2, us: 0.24, ub: 0.03, hem: 0.016, lean: ln, fr: side ? 0.06 : 0, bk: side ? 0.05 : 0 };
  } else if (style.outfit === "overalls") {
    S = { t: (wt / 2) * 1.04, m: (wb / 2) * 1.05, my: 0.45, b: (wb / 2) * 0.9, us: 0.17, ub: 0.14, hem: 0.004, lean: ln, fr: side ? 0.12 : 0, bk };
  } else {
    S = { t: wt / 2, m: (wb / 2) * 1.04, my: 0.55, b: (wb / 2) * 0.9, us: 0.28, ub: 0.16, hem: 0.004, lean: ln, fr, bk };
  }

  const top = -SKEL.BODY_TOP;
  const bot = SKEL.BODY_BOT;
  const W = Math.max(wt, wb) * 1.3 + 0.1;
  const pts = sackPolygonPts(top, bot, S);

  const key = `cutbody:${style.id}:${style.outfit}:${style.mainColor}:${style.secondColor ?? ""}:${style.accentColor ?? ""}:${style.pantsColor ?? ""}:${!!style.apron}:${style.apronColor ?? ""}:${!!style.badge}:${wd.toFixed(2)}:${view}`;
  return mkPartTex(key, W, SKEL.BODY_TOP + SKEL.BODY_BOT + 0.1, W / 2, SKEL.BODY_TOP + 0.04, 900, (g) => {
    const P = () => polyPath(g, pts);
    inkUnder(g, P);
    g.beginPath();
    P();
    g.fillStyle = style.mainColor;
    g.fill();
    g.save();
    g.beginPath();
    P();
    g.clip();

    const thin = 0.0075;
    const fx = side ? 1 : 0;
    const second = style.secondColor ?? "#f4ead6";
    const accent = style.accentColor ?? "#d0532f";
    const pants = style.pantsColor ?? "#2c3449";
    const lineP = (lpts: Pt[], w = thin, col = CUTOUT_INK) => {
      g.beginPath();
      g.moveTo(...lpts[0]);
      for (const p of lpts.slice(1)) g.lineTo(...p);
      g.lineWidth = w;
      g.strokeStyle = col;
      g.stroke();
    };
    const band = (y0: number, y1: number, col: string) => {
      g.fillStyle = col;
      g.fillRect(-0.5, y0, 1, y1 - y0);
      lineP([[-0.5, y0], [0.5, y0]]);
    };

    if (style.outfit === "suit" || style.outfit === "casual") {
      band(bot - 0.095, bot + 0.1, pants);
      if (!side && !back) lineP([[0, bot - 0.09], [0, bot]], 0.005, "rgba(36,23,38,.45)");
      if (!back) {
        const cx = fx * 0.085;
        const vw = side ? 0.04 : 0.078;
        if (style.outfit === "suit") {
          g.beginPath();
          g.moveTo(cx - vw, top + 0.015);
          g.lineTo(cx + (side ? 0.01 : 0), top + 0.2);
          g.lineTo(cx + vw + (side ? 0.06 : 0), top + 0.015);
          g.closePath();
          fillInk(g, second, thin);
          const tx = cx + (side ? 0.035 : 0);
          g.beginPath();
          g.moveTo(tx - 0.02, top + 0.035);
          g.lineTo(tx + 0.02, top + 0.035);
          g.lineTo(tx + 0.013, top + 0.062);
          g.lineTo(tx - 0.013, top + 0.062);
          g.closePath();
          fillInk(g, accent, 0.006);
          g.beginPath();
          g.moveTo(tx - 0.013, top + 0.062);
          g.lineTo(tx - 0.027, top + 0.19);
          g.lineTo(tx, top + 0.225);
          g.lineTo(tx + 0.027, top + 0.19);
          g.lineTo(tx + 0.013, top + 0.062);
          g.closePath();
          fillInk(g, accent, 0.006);
          lineP([[cx - vw, top + 0.015], [cx - 0.02, top + 0.22]], thin);
          if (!side) {
            lineP([[cx + vw, top + 0.015], [cx + 0.02, top + 0.22]], thin);
            lineP([[0, top + 0.21], [0, style.apron ? -0.22 : bot - 0.095]], 0.005, "rgba(36,23,38,.55)");
            for (const y of [top + 0.27, top + 0.36]) {
              g.beginPath();
              g.arc(0.012, y, 0.011, 0, Math.PI * 2);
              fillInk(g, "#d9c9a8", 0.004);
            }
          }
        } else {
          // Casual crisp shirt collar + placket + optional tie/pocket
          g.beginPath();
          g.moveTo(cx - 0.07, top + 0.012);
          g.lineTo(cx, top + 0.072);
          g.lineTo(cx - 0.045, top + 0.095);
          g.closePath();
          fillInk(g, second, 0.006);
          if (!side) {
            g.beginPath();
            g.moveTo(cx + 0.07, top + 0.012);
            g.lineTo(cx, top + 0.072);
            g.lineTo(cx + 0.045, top + 0.095);
            g.closePath();
            fillInk(g, second, 0.006);
          }
          if (style.accentColor) {
            const tx = cx + (side ? 0.03 : 0);
            g.beginPath();
            g.moveTo(tx - 0.015, top + 0.055);
            g.lineTo(tx - 0.022, top + 0.19);
            g.lineTo(tx, top + 0.22);
            g.lineTo(tx + 0.022, top + 0.19);
            g.lineTo(tx + 0.015, top + 0.055);
            g.closePath();
            fillInk(g, style.accentColor, 0.0055);
          }
          for (const y of [top + 0.15, top + 0.24, top + 0.33]) {
            g.beginPath();
            g.arc(cx + (side ? 0.06 : 0), y, 0.0085, 0, Math.PI * 2);
            fillInk(g, "#f4ead6", 0.004);
          }
        }
      }
      if (style.apron) {
        const ac = style.apronColor ?? "#efe4cc";
        g.beginPath();
        if (side) {
          g.moveTo(-0.02, -0.22);
          g.lineTo(0.3, -0.22);
          g.lineTo(0.3, bot + 0.02);
          g.lineTo(0.0, bot + 0.02);
        } else {
          g.moveTo(-0.145, -0.22);
          g.lineTo(0.145, -0.22);
          g.lineTo(0.165, bot - 0.005);
          g.quadraticCurveTo(0, bot + 0.01, -0.165, bot - 0.005);
        }
        g.closePath();
        fillInk(g, ac, thin);
        lineP([[-0.3, -0.225], [0.3, -0.225]], 0.012, CUTOUT_INK);
        if (!side) {
          g.beginPath();
          g.rect(-0.065, -0.145, 0.13, 0.065);
          g.lineWidth = 0.005;
          g.strokeStyle = "rgba(36,23,38,.55)";
          g.stroke();
        }
      }
    } else if (style.outfit === "apron") {
      // Clerk / Baker full front apron over shirt
      band(bot - 0.09, bot + 0.1, pants);
      const ac = style.apronColor ?? "#1f7a56";
      if (!back) {
        const cx = side ? 0.04 : 0;
        g.beginPath();
        g.rect(cx - (side ? 0.04 : 0.12), top + 0.12, side ? 0.22 : 0.24, bot - top - 0.12);
        fillInk(g, ac, thin);
        // Neck & waist apron straps
        lineP([[cx - 0.08, top + 0.02], [cx - 0.08, top + 0.12]], 0.016, ac);
        if (!side) lineP([[cx + 0.08, top + 0.02], [cx + 0.08, top + 0.12]], 0.016, ac);
        lineP([[-0.3, -0.21], [0.3, -0.21]], 0.014, ac);
      }
    } else if (style.outfit === "vest") {
      g.fillStyle = second;
      g.fillRect(-0.5, top - 0.1, 1, 0.8);
      band(-0.075, bot + 0.1, pants);
      g.beginPath();
      if (back) g.rect(-0.5, top + 0.06, 1, -0.075 - top - 0.06);
      else if (side) {
        g.moveTo(-0.5, top + 0.06);
        g.lineTo(0.06, top + 0.05);
        g.lineTo(0.13, top + 0.2);
        g.lineTo(0.5, top + 0.2);
        g.lineTo(0.5, -0.075);
        g.lineTo(-0.5, -0.075);
      } else {
        g.moveTo(-0.5, top + 0.06);
        g.lineTo(-0.07, top + 0.04);
        g.lineTo(0, top + 0.21);
        g.lineTo(0.07, top + 0.04);
        g.lineTo(0.5, top + 0.06);
        g.lineTo(0.5, -0.07);
        g.lineTo(-0.5, -0.07);
      }
      g.closePath();
      fillInk(g, style.mainColor, thin);
      if (!back) {
        const bx = side ? 0.11 : 0;
        g.beginPath();
        g.moveTo(bx, top + 0.045);
        g.lineTo(bx - 0.05, top + 0.02);
        g.lineTo(bx - 0.05, top + 0.075);
        g.closePath();
        fillInk(g, accent, 0.006);
        g.beginPath();
        g.moveTo(bx, top + 0.045);
        g.lineTo(bx + 0.05, top + 0.02);
        g.lineTo(bx + 0.05, top + 0.075);
        g.closePath();
        fillInk(g, accent, 0.006);
      }
    } else if (style.outfit === "overalls") {
      band(-0.17, bot + 0.1, second);
      const bx = side ? 0.06 : 0;
      const bw = side ? 0.1 : 0.135;
      if (!back) {
        g.beginPath();
        g.rect(bx - bw, top + 0.16, bw * 2 + (side ? 0.2 : 0), -0.16 - top - 0.16);
        fillInk(g, second, thin);
        lineP([[bx - bw + 0.02, top + 0.18], [side ? -0.06 : -0.14, top]], 0.032, second);
        if (!side) lineP([[bx + bw - 0.02, top + 0.18], [0.14, top]], 0.032, second);
        // Brass overall strap buttons + front bib pocket
        g.fillStyle = "#e8b931";
        for (const [bpx, bpy] of side ? [[bx - bw + 0.03, top + 0.19]] : [[bx - bw + 0.025, top + 0.185], [bx + bw - 0.025, top + 0.185]]) {
          g.beginPath();
          g.arc(bpx, bpy, 0.017, 0, Math.PI * 2);
          g.fill();
          g.strokeStyle = CUTOUT_INK;
          g.lineWidth = 0.005;
          g.stroke();
        }
        g.strokeStyle = CUTOUT_INK;
        g.lineWidth = 0.006;
        g.strokeRect(bx - bw * 0.55, top + 0.24, bw * 1.1, 0.08);
      }
    } else if (style.outfit === "dress") {
      g.fillStyle = accent;
      g.fillRect(-0.5, -0.215, 1, 0.032);
      lineP([[-0.5, -0.215], [0.5, -0.215]], 0.006);
      lineP([[-0.5, -0.183], [0.5, -0.183]], 0.006);
      for (const x of [-0.12, -0.04, 0.04, 0.12]) lineP([[x * 0.8, -0.16], [x * 1.25, bot - 0.02]], 0.004, "rgba(36,23,38,.28)");
      if (!back) {
        const cx = side ? 0.08 : 0;
        g.beginPath();
        g.ellipse(cx, top + 0.045, 0.095, 0.045, 0, 0, Math.PI * 2);
        fillInk(g, second, 0.0065);
      }
    } else if (style.outfit === "kid") {
      for (let y = top + 0.04; y < -0.1; y += 0.07) {
        g.fillStyle = "rgba(255,255,255,.35)";
        g.fillRect(-0.5, y, 1, 0.025);
      }
      band(-0.12, bot + 0.1, second);
      lineP([[-0.1, top], [-0.085, -0.12]], 0.022, accent);
      if (!side) lineP([[0.1, top], [0.085, -0.12]], 0.022, accent);
    }

    if (style.badge && !back) {
      const bx = side ? 0.06 : -0.07;
      g.beginPath();
      g.rect(bx - 0.035, top + 0.12, 0.07, 0.042);
      fillInk(g, "#f6c445", 0.005);
    }

    g.restore();
    celBand(g, P, 0.035, -0.02);
    g.beginPath();
    P();
    inkStroke(g);
  });
}

// -----------------------------------------------------------------------------
// Head & Hair Cutout Textures (ball head #fdf9f6 + dynamic front/side/back)
// -----------------------------------------------------------------------------
function superHeadPts(style: CutoutCharacterStyle, view: CutoutView, rx: number, ry: number): Pt[] {
  const sq = style.headSq ?? 2.2;
  const jaw = style.headJaw ?? 0.04;
  const sk = view === "back" ? -(style.headTilt ?? 0.02) : (style.headTilt ?? 0.02);
  const out: Pt[] = [];
  const N = 64;
  for (let i = 0; i < N; i++) {
    const a = (i / N) * Math.PI * 2;
    const c = Math.cos(a);
    const s = Math.sin(a);
    let x = Math.sign(c) * Math.pow(Math.abs(c), 2 / sq) * rx * (1 + jaw * Math.sin(a));
    const y = Math.sign(s) * Math.pow(Math.abs(s), 2 / sq) * ry;
    x += sk * rx * (y / ry);
    if (view === "side") x += 0.065 * rx * Math.max(0, y / ry) * Math.max(0, c) - 0.03 * rx * Math.max(0, -y / ry);
    out.push([x, y]);
  }
  return out;
}

function drawFrontHair(g: G, style: CutoutCharacterStyle, rx: number, ry: number) {
  const st = style.hairStyle;
  if (st === "bald") return;
  const col = style.hairColor;
  const hasHat = style.hat && style.hat !== "none";
  const pathFn = () => {
    if (st === "bob" || st === "wave" || st === "curls") {
      g.moveTo(-rx * 1.14, ry * 0.5);
      g.quadraticCurveTo(-rx * 1.24, -ry * 0.2, -rx * 1.06, -ry * 0.25);
      g.ellipse(0, -ry * 0.1, rx * 1.08, ry * 1.02, 0, Math.PI * 1.03, Math.PI * 1.97);
      g.quadraticCurveTo(rx * 1.24, -ry * 0.2, rx * 1.14, ry * 0.5);
      g.lineTo(rx * 1.22, ry * 0.64);
      g.quadraticCurveTo(rx * 0.96, ry * 0.58, rx * 0.8, ry * 0.44);
      g.quadraticCurveTo(rx * 0.84, -ry * 0.05, rx * 0.6, -ry * 0.48);
      g.lineTo(rx * 0.28, -ry * 0.72);
      g.quadraticCurveTo(-rx * 0.1, -ry * 0.36, -rx * 0.68, -ry * 0.28);
      g.quadraticCurveTo(-rx * 0.86, -ry * 0.05, -rx * 0.8, ry * 0.44);
      g.quadraticCurveTo(-rx * 0.96, ry * 0.58, -rx * 1.22, ry * 0.64);
    } else if (st === "bun") {
      g.moveTo(-rx * 1.0, -ry * 0.02);
      g.ellipse(0, -ry * 0.06, rx * 1.04, ry * 1.0, 0, Math.PI, Math.PI * 2);
      g.quadraticCurveTo(rx * 0.95, -ry * 0.5, rx * 0.45, -ry * 0.55);
      g.quadraticCurveTo(0, -ry * 0.76, -rx * 0.45, -ry * 0.55);
      g.quadraticCurveTo(-rx * 0.95, -ry * 0.5, -rx * 1.0, -ry * 0.02);
    } else if (st === "spiky" || st === "kid") {
      if (hasHat) {
        // Tuck spiky bangs neatly under the hat brim so spikes never poke through the crown
        g.moveTo(-rx * 0.98, -ry * 0.06);
        g.lineTo(-rx * 0.96, -ry * 0.55);
        g.lineTo(rx * 0.96, -ry * 0.55);
        g.lineTo(rx * 0.98, 0);
        g.quadraticCurveTo(rx * 0.5, -ry * 0.36, 0, -ry * 0.44);
        g.quadraticCurveTo(-rx * 0.5, -ry * 0.36, -rx * 0.98, -ry * 0.06);
      } else {
        g.moveTo(-rx * 1.0, -ry * 0.08);
        g.lineTo(-rx * 1.05, -ry * 0.45);
        g.lineTo(-rx * 0.65, -ry * 1.12);
        g.lineTo(-rx * 0.28, -ry * 0.85);
        g.lineTo(0, -ry * 1.24);
        g.lineTo(rx * 0.32, -ry * 0.86);
        g.lineTo(rx * 0.72, -ry * 1.08);
        g.lineTo(rx * 1.02, -ry * 0.38);
        g.lineTo(rx * 0.98, 0);
        g.quadraticCurveTo(rx * 0.5, -ry * 0.42, 0, -ry * 0.52);
        g.quadraticCurveTo(-rx * 0.52, -ry * 0.42, -rx * 1.0, -ry * 0.08);
      }
    } else {
      // Classic off-center parting / slick wave
      const hi = st === "slick" ? 0.08 : hasHat ? 0.24 : 0;
      const k = 1.03;
      g.moveTo(-rx * 1.0, ry * (0.06 - hi));
      g.lineTo(-rx * k, -ry * 0.08);
      g.ellipse(0, -ry * 0.08, rx * k, ry * k, 0, Math.PI, Math.PI * 2);
      g.lineTo(rx * 0.99, ry * (0.04 - hi));
      g.quadraticCurveTo(rx * 0.9, -ry * (0.2 + hi), rx * 0.8, -ry * (0.36 + hi));
      g.quadraticCurveTo(rx * 0.35, -ry * (0.34 + hi), -rx * 0.14, -ry * (0.6 + hi));
      g.lineTo(-rx * 0.3, -ry * (0.76 + hi));
      g.quadraticCurveTo(-rx * 0.4, -ry * (0.6 + hi), -rx * 0.52, -ry * (0.47 + hi));
      g.quadraticCurveTo(-rx * 0.66, -ry * (0.62 + hi), -rx * 0.84, -ry * (0.5 + hi));
      g.quadraticCurveTo(-rx * 0.92, -ry * (0.25 + hi), -rx * 1.0, ry * (0.06 - hi));
    }
    g.closePath();
  };

  g.beginPath();
  pathFn();
  g.fillStyle = col;
  g.fill();
  celBand(g, pathFn, 0.03, 0.02, "#c9bccc");
  g.beginPath();
  pathFn();
  inkStroke(g);
  if (st === "slick") {
    brushStroke(g, [-rx * 0.48, -ry * 0.84], [0, -ry * 1.03], [rx * 0.48, -ry * 0.86], 0.004, 0.011, 0.003, "rgba(255,255,255,0.34)");
  }
}

function drawSideBackHair(g: G, style: CutoutCharacterStyle, rx: number, ry: number, view: CutoutView) {
  if (style.hairStyle === "bald") return;
  const isLong = style.hairStyle === "bob" || style.hairStyle === "wave" || style.hairStyle === "curls";
  const pathFn = () => {
    if (view === "back") {
      if (isLong) {
        g.moveTo(-rx * 1.14, ry * 0.5);
        g.ellipse(0, -ry * 0.08, rx * 1.12, ry * 1.04, 0, Math.PI * 0.85, Math.PI * 2.15);
        g.lineTo(rx * 0.5, ry * 0.42);
        g.lineTo(0, ry * 0.56);
        g.lineTo(-rx * 0.5, ry * 0.42);
      } else {
        const lo = style.hat && style.hat !== "none" ? 0.36 : 0.4;
        g.moveTo(-rx * 1.0, ry * lo);
        g.ellipse(0, -ry * 0.04, rx * 1.04, ry * 1.0, 0, Math.PI * 0.97, Math.PI * 2.03);
        g.quadraticCurveTo(rx * 0.6, ry * (lo + 0.24), rx * 0.12, ry * (lo + 0.3));
        g.lineTo(0, ry * (lo + 0.38));
        g.lineTo(-rx * 0.12, ry * (lo + 0.3));
        g.quadraticCurveTo(-rx * 0.6, ry * (lo + 0.24), -rx * 1.0, ry * lo);
      }
    } else {
      g.moveTo(rx * 0.55, -ry * 0.82);
      g.quadraticCurveTo(rx * 0.1, -ry * 0.45, -rx * 0.12, -ry * 0.2);
      g.quadraticCurveTo(-rx * 0.3, isLong ? ry * 0.3 : ry * 0.05, isLong ? -rx * 0.3 : -rx * 0.45, isLong ? ry * 0.7 : ry * 0.6);
      if (isLong) g.quadraticCurveTo(-rx * 1.1, ry * 0.75, -rx * 1.07, 0);
      else {
        g.lineTo(-rx * 0.86, ry * 0.56);
        g.quadraticCurveTo(-rx * 1.02, ry * 0.3, -rx * 1.07, 0);
      }
      g.ellipse(0, -ry * 0.04, rx * 1.07, ry * 1.04, 0, Math.PI, Math.PI * 1.72);
      g.lineTo(rx * 0.9, -ry * 0.6);
      g.quadraticCurveTo(rx * 0.7, -ry * 0.72, rx * 0.55, -ry * 0.82);
    }
    g.closePath();
  };
  g.beginPath();
  pathFn();
  g.fillStyle = style.hairColor;
  g.fill();
  celBand(g, pathFn, 0.03, 0.02, "#c9bccc");
  g.beginPath();
  pathFn();
  inkStroke(g);
}

export function cutoutHeadTex(style: CutoutCharacterStyle, view: CutoutView): CutoutPartTex {
  const k = style.headScale ?? 1;
  const rx = SKEL.HEAD_RX * k;
  const ry = SKEL.HEAD_RY * k;
  const key = `cuthead:${style.id}:${style.hairStyle}:${style.hairColor}:${style.hat ?? "none"}:${k.toFixed(2)}:${view}`;
  return mkPartTex(key, rx * 2.8, ry * 3.0, rx * 1.4, ry * 1.6, 1150, (g) => {
    if (style.hairStyle === "bun") {
      const bx = view === "side" ? -rx * 0.75 : 0;
      const by = view === "side" ? -ry * 0.75 : -ry * 1.02;
      g.beginPath();
      g.arc(bx, by, 0.075 * k, 0, Math.PI * 2);
      fillInk(g, style.hairColor);
    }
    const pts = superHeadPts(style, view, rx, ry);
    const P = () => polyPath(g, pts);
    inkUnder(g, P);
    g.beginPath();
    P();
    g.fillStyle = CUTOUT_FACE_WHITE;
    g.fill();
    // Ball-head shading is rendered dynamically per frame by faceLight.ts
    g.beginPath();
    P();
    inkStroke(g);
    if (view === "front") drawFrontHair(g, style, rx, ry);
    else drawSideBackHair(g, style, rx, ry, view);

    if (view === "side") {
      g.beginPath();
      ell(g, -rx * 0.18, ry * 0.12, 0.03 * k, 0.042 * k);
      fillInk(g, CUTOUT_FACE_WHITE, 0.009);
      g.beginPath();
      g.arc(-rx * 0.18, ry * 0.12, 0.016 * k, -1.2, 1.2);
      g.lineWidth = 0.005;
      g.stroke();
    }
    if (view === "back") {
      for (const sx of [-1, 1]) {
        g.beginPath();
        ell(g, sx * rx * 1.0, ry * 0.12, 0.028 * k, 0.04 * k);
        fillInk(g, CUTOUT_FACE_WHITE, 0.009);
      }
    }
  });
}

export function cutoutHatTex(style: CutoutCharacterStyle, view: CutoutView): CutoutPartTex | null {
  if (!style.hat || style.hat === "none") return null;
  const k = style.headScale ?? 1;
  const rx = SKEL.HEAD_RX * k;
  const ry = SKEL.HEAD_RY * k;
  const col = style.hatColor ?? "#24478f";
  const band = style.hatBandColor ?? "#e0312d";
  const by0 = -ry * 0.58;
  const sd = view === "side" ? 1 : 0;
  const tilt = view === "side" ? 0.06 : view === "back" ? -(style.hatTilt ?? 0.08) : (style.hatTilt ?? 0.08);
  const key = `cuthat:${style.hat}:${col}:${band}:${k.toFixed(2)}:${tilt.toFixed(2)}:${view}`;

  return mkPartTex(key, rx * 3.2, ry * 2.6, rx * 1.6, ry * 1.85, 1100, (g) => {
    const by = style.hat === "cloche" ? by0 - 0.025 : style.hat === "cap" ? by0 + 0.01 : by0;
    g.translate(0, by);
    g.rotate(tilt);
    g.translate(0, -by);

    const drawLens = (cx: number, hw: number, th: number, up: number, half: boolean) => {
      g.beginPath();
      g.moveTo(cx - hw, by - up);
      if (!half) g.quadraticCurveTo(cx, by - th * 1.9, cx + hw, by - up);
      else g.quadraticCurveTo(cx, by + th * 0.1, cx + hw, by - up);
      g.quadraticCurveTo(cx, by + th * 2.1, cx - hw, by - up);
      g.closePath();
      fillInk(g, col);
    };

    if (style.hat === "fedora") {
      drawLens(sd * 0.03, rx * 1.42, 0.036, 0.03, false);
      const C = () => {
        g.moveTo(-rx * 0.78, by);
        g.lineTo(-rx * 0.68, by - 0.15);
        g.quadraticCurveTo(-rx * 0.56, by - 0.205, -rx * 0.22, by - 0.19);
        g.lineTo(-rx * 0.02, by - 0.155);
        g.lineTo(rx * 0.2, by - 0.195);
        g.quadraticCurveTo(rx * 0.58, by - 0.205, rx * 0.7, by - 0.15);
        g.lineTo(rx * 0.8, by);
        g.closePath();
      };
      inkUnder(g, C, 0.6);
      g.beginPath();
      C();
      g.fillStyle = col;
      g.fill();
      celBand(g, C, 0.04, 0, "#c8bccf");
      g.save();
      g.beginPath();
      C();
      g.clip();
      g.fillStyle = band;
      g.fillRect(-rx, by - 0.055, rx * 2, 0.045);
      g.restore();
      g.beginPath();
      C();
      inkStroke(g);
      drawLens(sd * 0.03, rx * 1.42, 0.036, 0.03, true);
    } else if (style.hat === "boater") {
      drawLens(sd * 0.02, rx * 1.34, 0.032, 0.012, false);
      const C = () => {
        g.moveTo(-rx * 0.74, by);
        g.lineTo(-rx * 0.66, by - 0.125);
        g.lineTo(rx * 0.66, by - 0.125);
        g.lineTo(rx * 0.74, by);
        g.closePath();
      };
      inkUnder(g, C, 0.6);
      g.beginPath();
      C();
      fillInk(g, col);
      g.fillStyle = band;
      g.fillRect(-rx * 0.68, by - 0.058, rx * 1.36, 0.038);
      drawLens(sd * 0.02, rx * 1.34, 0.032, 0.012, true);
    } else if (style.hat === "crown") {
      g.beginPath();
      g.moveTo(-rx * 0.62, by);
      g.lineTo(-rx * 0.7, by - 0.19);
      g.lineTo(-rx * 0.3, by - 0.08);
      g.lineTo(0, by - 0.23);
      g.lineTo(rx * 0.3, by - 0.08);
      g.lineTo(rx * 0.7, by - 0.19);
      g.lineTo(rx * 0.62, by);
      g.closePath();
      fillInk(g, "#f4c440");
    } else if (style.hat === "chef") {
      g.beginPath();
      g.rect(-rx * 0.7, by - 0.09, rx * 1.4, 0.09);
      fillInk(g, "#faf7f0");
      for (const ox of [-0.45, 0, 0.45]) {
        g.beginPath();
        g.arc(rx * ox, by - 0.14, 0.095, 0, Math.PI * 2);
        fillInk(g, "#faf7f0");
      }
    } else {
      // Cap or Police cap
      const C = () => {
        g.moveTo(-rx * 1.06, by + 0.02);
        g.bezierCurveTo(-rx * 1.2, by - 0.2, rx * 1.04, by - 0.22, rx * 1.16, by);
        g.quadraticCurveTo(0, by + 0.05, -rx * 1.06, by + 0.02);
        g.closePath();
      };
      inkUnder(g, C, 0.6);
      g.beginPath();
      C();
      g.fillStyle = col;
      g.fill();
      celBand(g, C, 0.04, 0.02, "#c8bccf");
      g.beginPath();
      C();
      inkStroke(g);
      if (style.hat === "police") {
        g.beginPath();
        g.arc(sd * rx * 0.2, by - 0.08, 0.028, 0, Math.PI * 2);
        fillInk(g, "#f4c440", 0.005);
      }
      g.beginPath();
      if (sd) {
        g.moveTo(rx * 0.2, by + 0.015);
        g.lineTo(rx * 1.48, by + 0.068);
        g.quadraticCurveTo(rx * 1.0, by + 0.075, rx * 0.25, by + 0.05);
      } else {
        g.moveTo(-rx * 0.8, by + 0.02);
        g.quadraticCurveTo(0, by - 0.005, rx * 0.8, by + 0.02);
        g.lineTo(rx * 0.66, by + 0.06);
        g.quadraticCurveTo(0, by + 0.09, -rx * 0.66, by + 0.06);
      }
      g.closePath();
      fillInk(g, style.hat === "police" ? "#181d29" : col);
    }
  });
}

// -----------------------------------------------------------------------------
// Facial Feature Cutout Layers (eyes, brows, mouth, glasses/mustache/blush)
// -----------------------------------------------------------------------------
const EX = 0.075;

export function cutoutEyesTex(k: CutoutEyeKind, lookStep = 0): CutoutPartTex {
  const q = Math.max(-2, Math.min(2, Math.round(lookStep)));
  const px = q * 0.0085;
  return mkPartTex(`cuteyes:${k}:${q}`, 0.32, 0.16, 0.16, 0.08, 1300, (g) => {
    for (const s of [-1, 1]) {
      const x = s * EX;
      let kk = k;
      if (k === "wink") kk = s > 0 ? "happy" : "dot";
      g.beginPath();
      if (kk === "dot") {
        ell(g, x, 0, 0.019, 0.027);
        g.fillStyle = CUTOUT_INK;
        g.fill();
        g.beginPath();
        g.arc(x - 0.006, -0.01, 0.0055, 0, Math.PI * 2);
        g.fillStyle = "#fff";
        g.fill();
      } else if (kk === "wide") {
        ell(g, x, 0, 0.034, 0.038);
        fillInk(g, "#fff", 0.008);
        g.beginPath();
        g.arc(x + px, 0.004, 0.014, 0, Math.PI * 2);
        g.fillStyle = CUTOUT_INK;
        g.fill();
        g.beginPath();
        g.arc(x + px - 0.004, -0.001, 0.004, 0, Math.PI * 2);
        g.fillStyle = "#fff";
        g.fill();
      } else if (kk === "lid") {
        g.save();
        g.beginPath();
        g.moveTo(x - 0.05, -0.006 + s * 0.002);
        g.lineTo(x + 0.05, -0.006 - s * 0.002);
        g.lineTo(x + 0.05, 0.06);
        g.lineTo(x - 0.05, 0.06);
        g.closePath();
        g.clip();
        g.beginPath();
        ell(g, x, 0.004, 0.0205, 0.03);
        g.fillStyle = CUTOUT_INK;
        g.fill();
        g.restore();
        brushStroke(g, [x - s * 0.031, -0.008], [x, -0.0075], [x + s * 0.031, -0.0055], 0.009, 0.0095, 0.004);
      } else if (kk === "happy") {
        brushStroke(g, [x - 0.026, 0.0075], [x, -0.0315], [x + 0.026, 0.0075], 0.004, 0.013, 0.004);
      } else if (kk === "closed") {
        brushStroke(g, [x - 0.0224, -0.003], [x, 0.027], [x + 0.0224, -0.003], 0.004, 0.012, 0.004);
      } else if (kk === "blink") {
        g.moveTo(x - 0.022, 0.004);
        g.quadraticCurveTo(x, 0.01, x + 0.022, 0.004);
        g.lineWidth = 0.01;
        g.strokeStyle = CUTOUT_INK;
        g.stroke();
      } else if (kk === "half" || kk === "tired") {
        g.ellipse(x, 0, 0.02, 0.026, 0, 0, Math.PI);
        g.closePath();
        g.fillStyle = CUTOUT_INK;
        g.fill();
        g.beginPath();
        g.moveTo(x - 0.03, -0.001);
        g.lineTo(x + 0.03, -0.001);
        g.lineWidth = 0.009;
        g.strokeStyle = CUTOUT_INK;
        g.stroke();
        if (kk === "tired") {
          g.beginPath();
          g.arc(x, 0.012, 0.026, Math.PI * 0.2, Math.PI * 0.8);
          g.lineWidth = 0.004;
          g.strokeStyle = "rgba(36,23,38,.6)";
          g.stroke();
        }
      }
    }
  });
}

export function cutoutBrowsTex(k: CutoutBrowKind): CutoutPartTex {
  return mkPartTex(`cutbrows:${k}`, 0.36, 0.15, 0.18, 0.075, 1300, (g) => {
    for (const s of [-1, 1]) {
      const i = s * 0.022;
      const o = s * 0.134;
      const W0 = 0.029;
      const WM = 0.026;
      const W1 = 0.011;
      const b = (y0: number, cy: number, y1: number, w0 = W0) => brushStroke(g, [i, y0], [(i + o) * 0.5, cy], [o, y1], w0, WM, W1);
      if (k === "flat") b(0.01, -0.004, -0.004);
      else if (k === "up") b(0.002, -0.026, -0.002);
      else if (k === "high") b(-0.016, -0.044, -0.018);
      else if (k === "worried") b(-0.024, -0.008, 0.012);
      else if (k === "angry") b(0.022, 0.002, -0.014, 0.028);
      else if (k === "smirk") {
        if (s > 0) b(-0.012, -0.042, -0.014);
        else b(0.012, 0.008, 0.004);
      }
    }
  });
}

export function cutoutMouthTex(m: CutoutMouthKind, v: CutoutViseme): CutoutPartTex {
  return mkPartTex(`cutmouth:${m}:${v}`, 0.28, 0.2, 0.14, 0.08, 1300, (g) => {
    const L = 0.0095;
    g.strokeStyle = CUTOUT_INK;
    g.lineWidth = L;
    const openD = (w: number, h: number, teeth = true) => {
      const P = () => {
        g.moveTo(-w, -0.012);
        g.quadraticCurveTo(0, -0.022, w, -0.012);
        g.quadraticCurveTo(w * 0.95, h, 0, h);
        g.quadraticCurveTo(-w * 0.95, h, -w, -0.012);
        g.closePath();
      };
      g.beginPath();
      P();
      g.fillStyle = "#6a1e2a";
      g.fill();
      g.save();
      g.beginPath();
      P();
      g.clip();
      g.beginPath();
      ell(g, 0, h, w * 0.65, h * 0.5);
      g.fillStyle = "#e8737a";
      g.fill();
      if (teeth) {
        g.fillStyle = "#fff";
        g.fillRect(-w, -0.03, w * 2, 0.026);
      }
      g.restore();
      g.beginPath();
      P();
      inkStroke(g, L);
    };
    const teethBox = (w: number, h: number, gap: number) => {
      const P = () => {
        const r = Math.min(h / 2, 0.02);
        g.moveTo(-w + r, -h / 2);
        g.lineTo(w - r, -h / 2);
        g.quadraticCurveTo(w, -h / 2, w, -h / 2 + r);
        g.lineTo(w, h / 2 - r);
        g.quadraticCurveTo(w, h / 2, w - r, h / 2);
        g.lineTo(-w + r, h / 2);
        g.quadraticCurveTo(-w, h / 2, -w, h / 2 - r);
        g.lineTo(-w, -h / 2 + r);
        g.quadraticCurveTo(-w, -h / 2, -w + r, -h / 2);
        g.closePath();
      };
      g.beginPath();
      P();
      g.fillStyle = gap > 0 ? "#6a1e2a" : "#fff";
      g.fill();
      g.save();
      g.beginPath();
      P();
      g.clip();
      g.fillStyle = "#fff";
      if (gap > 0) {
        g.fillRect(-w, -h / 2, w * 2, (h - gap) / 2);
        g.fillRect(-w, gap / 2, w * 2, (h - gap) / 2);
      }
      g.lineWidth = 0.005;
      g.strokeStyle = CUTOUT_INK;
      const n = Math.round(w / 0.019);
      for (let i = -n + 1; i < n; i++) {
        g.beginPath();
        g.moveTo(i * (w / n), -h / 2);
        g.lineTo(i * (w / n), h / 2);
        g.stroke();
      }
      g.beginPath();
      g.moveTo(-w, gap > 0 ? -gap / 2 : 0);
      g.lineTo(w, gap > 0 ? -gap / 2 : 0);
      if (gap > 0) {
        g.moveTo(-w, gap / 2);
        g.lineTo(w, gap / 2);
      }
      g.stroke();
      g.restore();
      g.beginPath();
      P();
      inkStroke(g, L);
    };

    const talkOpen = v !== "M";
    if (m === "teeth" || m === "grit") {
      const w = m === "teeth" ? 0.06 : 0.048;
      teethBox(w, v === "A" ? 0.06 : v === "O" ? 0.055 : 0.042, v === "A" ? 0.022 : v === "O" ? 0.016 : v === "E" ? 0.008 : 0);
      return;
    }
    if (talkOpen) {
      if (v === "A") openD(m === "grin" ? 0.058 : 0.036, m === "grin" ? 0.065 : 0.045, m === "grin");
      else if (v === "E") openD(m === "grin" ? 0.06 : 0.038, 0.026, m === "grin");
      else {
        g.beginPath();
        ell(g, 0.003, 0.01, 0.019, 0.025);
        g.fillStyle = "#6a1e2a";
        g.fill();
        inkStroke(g, L);
      }
      return;
    }
    g.beginPath();
    if (m === "line") brushStroke(g, [-0.024, 0.005], [0.004, 0.008], [0.03, -0.005], 0.004, 0.0105, 0.005);
    else if (m === "smile") brushStroke(g, [-0.03, -0.002], [0.0, 0.024], [0.036, -0.016], 0.004, 0.0115, 0.005);
    else if (m === "grin") openD(0.058, 0.065);
    else if (m === "frown") brushStroke(g, [-0.03, 0.01], [-0.004, -0.012], [0.028, 0.018], 0.005, 0.011, 0.004);
    else if (m === "smirk") brushStroke(g, [-0.026, 0.008], [0.008, 0.014], [0.036, -0.012], 0.004, 0.0105, 0.006);
    else if (m === "o") {
      ell(g, 0.004, 0.008, 0.016, 0.021);
      g.fillStyle = "#6a1e2a";
      g.fill();
      inkStroke(g, L);
    } else if (m === "wavy") {
      g.moveTo(-0.03, 0.006);
      for (let i = 1; i <= 5; i++) g.lineTo(-0.03 + i * 0.0125, (i % 2 ? -0.005 : 0.005) - i * 0.0015);
      g.lineWidth = 0.0075;
      g.stroke();
    } else if (m === "pant") {
      ell(g, 0, 0.012, 0.03, 0.026);
      g.fillStyle = "#6a1e2a";
      g.fill();
      g.beginPath();
      ell(g, 0, 0.012, 0.03, 0.026);
      inkStroke(g, L);
    }
  });
}

export function cutoutAccTex(style: CutoutCharacterStyle): CutoutPartTex {
  const key = `cutacc:${style.id}:${!!style.glasses}:${!!style.sunglasses}:${!!style.headset}:${!!style.mustache}:${style.hairColor}`;
  return mkPartTex(key, 0.52, 0.38, 0.26, 0.19, 1200, (g) => {
    g.fillStyle = "rgba(232,110,100,.14)";
    for (const s of [-1, 1]) {
      g.beginPath();
      ell(g, s * 0.128, 0.058, 0.03, 0.018);
      g.fill();
    }
    if (style.mustache) {
      const P = () => {
        g.moveTo(0, 0.045);
        g.bezierCurveTo(-0.02, 0.03, -0.065, 0.03, -0.07, 0.065);
        g.quadraticCurveTo(-0.035, 0.062, 0, 0.07);
        g.quadraticCurveTo(0.035, 0.062, 0.07, 0.065);
        g.bezierCurveTo(0.065, 0.03, 0.02, 0.03, 0, 0.045);
        g.closePath();
      };
      g.beginPath();
      P();
      fillInk(g, style.hairColor, 0.007);
    }
    if (style.headset) {
      // Over-ear communications muffs + thin boom mic
      for (const s of [-1, 1]) {
        g.beginPath();
        ell(g, s * 0.23, -0.015, 0.032, 0.055);
        fillInk(g, "#313b52", 0.008);
      }
      g.beginPath();
      g.moveTo(0.22, 0.02);
      g.quadraticCurveTo(0.16, 0.08, 0.04, 0.075);
      g.lineWidth = 0.009;
      g.strokeStyle = CUTOUT_INK;
      g.stroke();
      g.beginPath();
      ell(g, 0.035, 0.075, 0.016, 0.011);
      fillInk(g, "#f4b740", 0.005);
    }
    if (style.glasses || style.sunglasses) {
      for (const s of [-1, 1]) {
        g.beginPath();
        g.arc(s * EX, 0.006, 0.043, 0, Math.PI * 2);
        g.lineWidth = 0.0075;
        g.strokeStyle = CUTOUT_INK;
        g.stroke();
        g.fillStyle = style.sunglasses ? "rgba(24,22,34,0.88)" : "rgba(255,255,255,.14)";
        g.fill();
      }
      g.beginPath();
      g.moveTo(-EX + 0.043, 0.001);
      g.quadraticCurveTo(0, -0.011, EX - 0.043, 0.001);
      g.lineWidth = 0.0065;
      g.stroke();
    }
  });
}

export function cutoutBasketTex(): CutoutPartTex {
  return mkPartTex("cutbasket:v1", 0.4, 0.36, 0.2, 0.03, 900, (g) => {
    g.beginPath();
    g.arc(0, 0.13, 0.12, Math.PI * 1.05, Math.PI * 1.95);
    g.lineWidth = 0.026;
    g.strokeStyle = CUTOUT_INK;
    g.stroke();
    g.lineWidth = 0.012;
    g.strokeStyle = "#a8703a";
    g.stroke();
    const P = () => {
      g.moveTo(-0.16, 0.13);
      g.lineTo(0.16, 0.13);
      g.lineTo(0.13, 0.3);
      g.quadraticCurveTo(0, 0.315, -0.13, 0.3);
      g.closePath();
    };
    g.beginPath();
    P();
    g.fillStyle = "#c8914a";
    g.fill();
    celBand(g, P, 0.03, -0.01);
    g.beginPath();
    P();
    inkStroke(g, 0.01);
    g.beginPath();
    g.rect(-0.17, 0.12, 0.34, 0.03);
    fillInk(g, "#a8703a", 0.008);
  });
}

export function cutoutSweatTex(): CutoutPartTex {
  return mkPartTex("cutsweat:v1", 0.07, 0.1, 0.035, 0.02, 900, (g) => {
    g.beginPath();
    g.moveTo(0, -0.008);
    g.quadraticCurveTo(0.03, 0.035, 0.018, 0.055);
    g.quadraticCurveTo(0, 0.07, -0.018, 0.055);
    g.quadraticCurveTo(-0.03, 0.035, 0, -0.008);
    g.closePath();
    fillInk(g, "#9fd8f0", 0.007);
    g.beginPath();
    ell(g, -0.007, 0.042, 0.005, 0.009);
    g.fillStyle = "#fff";
    g.fill();
  });
}
