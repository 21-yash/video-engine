// ToonWorld chars/rig: R3F 2D cutout puppet rig with animated-shorts-kit FK/IK poses, sun-following faceLight, and brush ink
import React from "react";
import * as THREE from "three";
import { faceMaterial, type FaceDims } from "./faceLight";
import { NOINK } from "../look/ink";
import { CART_K } from "../core/staging";
import type { ActName, PersonP, V3 } from "../types";
import {
  CUTOUT_EXPRS,
  CUTOUT_FACE_WHITE,
  cutoutAccTex,
  cutoutBasketTex,
  cutoutBodyTex,
  cutoutBrowsTex,
  cutoutEyesTex,
  cutoutFootTex,
  cutoutHandTex,
  cutoutHatTex,
  cutoutHeadTex,
  cutoutLimbTex,
  cutoutMouthTex,
  cutoutSweatTex,
  type CutoutCharacterStyle,
  type CutoutExpr,
  type CutoutHandKind,
  type CutoutPartTex,
  type CutoutView,
  type CutoutViseme,
  type InkFillPair,
  setInkFlip,
  SKEL,
} from "./charparts";

export function seq(
  lf: number,
  list: [number, ActName, CutoutExpr?][],
  fade = 6
): Pick<PersonP, "act" | "expr" | "from" | "k" | "lf"> {
  let i = 0;
  while (i + 1 < list.length && list[i + 1][0] <= lf) i++;
  const [a, act, expr] = list[i];
  const prev = i > 0 ? list[i - 1] : null;
  return {
    act,
    expr,
    lf: lf - a,
    from: prev ? { act: prev[1], expr: prev[2] } : undefined,
    k: prev ? cl((lf - a) / fade) : 1,
  };
}

const TAU = Math.PI * 2;
const cl = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const sm = (t: number) => {
  t = cl(t);
  return t * t * (3 - 2 * t);
};
const backOut = (t: number) => {
  t = cl(t);
  const c = 1.9;
  return 1 + (c + 1) * Math.pow(t - 1, 3) + c * Math.pow(t - 1, 2);
};
const hash = (n: number) => {
  const x = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
};
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const pos = (x: number) => Math.max(0, x);

function ik(tx: number, ty: number, sx: number, sy: number, L1: number, L2: number, bend: 1 | -1): [number, number] {
  const dx = tx - sx;
  const dy = ty - sy;
  const d = cl(Math.hypot(dx, dy), Math.abs(L1 - L2) + 1e-3, L1 + L2 - 1e-3);
  const base = Math.atan2(dx, -dy);
  const A = Math.acos(cl((L1 * L1 + d * d - L2 * L2) / (2 * L1 * d), -1, 1));
  const B = Math.acos(cl((L1 * L1 + L2 * L2 - d * d) / (2 * L1 * L2), -1, 1));
  return [base + bend * A, -bend * (Math.PI - B)];
}

export type Arm = [number, number, number];
export type Leg = [number, number, number, number];
export type Pose = {
  x: number;
  y: number;
  sq: number;
  lean: number;
  tilt: number;
  tsy: number;
  sh: number;
  hd: number;
  hy: number;
  turn: number;
  look: number;
  lookY: number;
  brow: number;
  hat: number;
  aL: Arm;
  aR: Arm;
  lL: Leg;
  lR: Leg;
  stL: number;
  stR: number;
  hL: CutoutHandKind;
  hR: CutoutHandKind;
  expr: CutoutExpr;
  vis: CutoutViseme;
  blink: boolean;
  sweat: number;
  swing: number;
};

const NUM: (keyof Pose)[] = ["x", "y", "sq", "lean", "tilt", "tsy", "sh", "hd", "hy", "turn", "look", "lookY", "brow", "hat", "stL", "stR", "sweat", "swing"];
const base = (): Pose => ({
  x: 0,
  y: 0,
  sq: 1,
  lean: 0,
  tilt: 0,
  tsy: 1,
  sh: 0,
  hd: 0,
  hy: 0,
  turn: 0,
  look: 0,
  lookY: 0,
  brow: 0,
  hat: 0,
  aL: [0.08, 0.06, 0],
  aR: [0.08, 0.06, 0],
  lL: [0.03, 0, 0, 0],
  lR: [0.03, 0, 0, 0],
  stL: 1,
  stR: 1,
  hL: "fist",
  hR: "fist",
  expr: "neutral",
  vis: "M",
  blink: false,
  sweat: 0,
  swing: 0,
});

function blend(a: Pose, b: Pose, k: number): Pose {
  const o = { ...(k < 0.5 ? a : b) } as Pose;
  for (const n of NUM) (o as Record<string, unknown>)[n] = lerp(a[n] as number, b[n] as number, k);
  const la = <T extends number[]>(x: T, y: T) => x.map((v, i) => lerp(v, y[i], k)) as T;
  o.aL = la(a.aL, b.aL);
  o.aR = la(a.aR, b.aR);
  o.lL = la(a.lL, b.lL);
  o.lR = la(a.lR, b.lR);
  return o;
}

function blendArm(a: Arm, b: Arm, k: number): Arm {
  return [lerp(a[0], b[0], k), lerp(a[1], b[1], k), lerp(a[2], b[2], k)];
}

type Ctx = { f: number; t: number; lf: number; s: number; view: CutoutView; pace: number; dir: number; pointUp: boolean; scale: number };

const blinkAt = (f: number, s: number) => {
  const per = 78 + Math.floor(hash(s * 3.1) * 64);
  const ph = (f + Math.floor(hash(s + 9) * per)) % per;
  const cyc = Math.floor((f + Math.floor(hash(s + 9) * per)) / per);
  return ph < 3 || (hash(cyc * 1.7 + s) > 0.65 && ph >= 6 && ph < 8);
};

const armIK = (tx: number, ty: number, bend: 1 | -1, side: CutoutView = "front"): Arm => {
  const sx = side === "side" ? 0.02 : SKEL.SH_X;
  const [a, b] = ik(tx, ty, sx, SKEL.SH_Y, SKEL.UPPER_ARM, SKEL.FOREARM, bend);
  return [a, b, 0];
};
const HIP_HAND: Arm = armIK(0.2, 0.03, 1);

function legSide(ph: number, amp: number, knee = 0.9): Leg {
  const th = amp * Math.sin(ph);
  const sw = pos(Math.cos(ph));
  return [th, -(0.05 + knee * sw * sw), -0.45 * pos(-Math.sin(ph)) * pos(Math.cos(ph) + 0.2), 0];
}
const legFront = (ph: number, lift = 0.3): Leg => [0.035, 0, 0, lift * Math.pow(pos(Math.cos(ph)), 2)];

function idle(c: Ctx): Pose {
  const p = base();
  const t = c.t;
  const s = c.s;
  const br = Math.sin((TAU * t) / 3.3 + s);
  const ws = Math.sin((TAU * t) / 6.4 + s * 2.3);
  p.tsy = 1 + 0.014 * br;
  p.sh = 0.005 * br;
  p.hy = 0.004 * br;
  p.x = 0.01 * ws;
  p.tilt = -0.02 * ws;
  p.hd = 0.03 * Math.sin((TAU * t) / 4.7 + s * 1.7) + 0.02 * ws;
  const la = Math.sin((TAU * t) / 3.3 + s - 0.7);
  p.aL = [0.09 + 0.02 * la, 0.08 + 0.02 * la, 0];
  p.aR = [0.09 + 0.02 * la, 0.08 + 0.02 * la, 0];
  p.lL = [0.035, 0, 0, 0.035 * pos(ws)];
  p.lR = [0.035, 0, 0, 0.035 * pos(-ws)];
  if (c.view === "side") {
    p.lL = [0.06, -0.06, 0, 0];
    p.lR = [-0.05 + 0.02 * ws, -0.04, 0, 0];
    p.aL = [-0.08, 0.15, 0];
    p.aR = [0.06 + 0.02 * la, 0.18, 0];
  }
  const g = Math.floor((c.f + s * 40) / 70);
  p.look = (hash(g + s) - 0.5) * 0.8 * (hash(g * 3 + s) > 0.5 ? 1 : 0);
  p.blink = blinkAt(c.f, s);
  return p;
}

function walk(c: Ctx, amp = 1, pace = c.pace): Pose {
  const p = idle(c);
  const ph = TAU * pace * c.t + c.s * 2;
  p.look = 0;
  if (c.view === "side") {
    p.lR = legSide(ph, 0.44 * amp);
    p.lL = legSide(ph + Math.PI, 0.44 * amp);
    p.aR = [-0.55 * amp * Math.sin(ph - 0.3), 0.18 + 0.45 * pos(-Math.sin(ph - 0.7)), 0];
    p.aL = [0.55 * amp * Math.sin(ph - 0.3), 0.18 + 0.45 * pos(Math.sin(ph - 0.7)), 0];
    p.lean = 0.06 * amp;
    p.hd = -0.035 * Math.sin(2 * ph - 0.9);
  } else {
    p.lR = legFront(ph, 0.3 * amp);
    p.lL = legFront(ph + Math.PI, 0.3 * amp);
    p.x = 0.018 * Math.sin(ph);
    p.tilt = -0.035 * Math.sin(ph);
    p.aR = [0.12 + 0.07 * Math.sin(ph - 0.3), 0.22 + 0.18 * Math.sin(ph + 0.2), 0];
    p.aL = [0.12 - 0.07 * Math.sin(ph - 0.3), 0.22 - 0.18 * Math.sin(ph + 0.2), 0];
    p.hd = 0.045 * Math.sin(ph - 0.6);
  }
  p.y = 0.014 * amp * pos(Math.cos(2 * ph));
  p.hat = 0.012 * Math.sin(2 * ph - 1.5);
  p.hy = -0.006 * Math.cos(2 * ph - 0.8);
  p.tsy = 1 + 0.018 * Math.cos(2 * ph + 0.4);
  return p;
}

const ACTS: Record<ActName, (c: Ctx) => Pose> = {
  idle,
  walk: (c) => walk(c),
  pull: (c) => {
    const p = walk(c);
    if (c.view !== "side") {
      p.aR = [0.42, -0.08, 0];
      p.hR = "fist";
    } else p.aL = [-0.7, 0.1, 0];
    return p;
  },
  talk: (c) => {
    const p = idle(c);
    const B = 16;
    const q = c.f + c.s * 7;
    const bi = Math.floor(q / B);
    const bt = (q % B) / B;
    const G: [number, number][] = [
      [0.35, 1.3],
      [0.65, 1.75],
      [0.25, 0.8],
      [0.5, 1.05],
      [0.8, 2.0],
      [0.4, 1.55],
    ];
    const g0 = G[Math.floor(hash(bi - 1 + c.s) * G.length)];
    const g1 = G[Math.floor(hash(bi + c.s) * G.length)];
    const e = backOut(bt * 2.4);
    p.aR = [lerp(g0[0], g1[0], e), lerp(g0[1], g1[1], e), 0.25];
    p.hR = "open";
    const h2 = Math.sin(q * 0.11);
    p.aL = h2 > 0.3 ? HIP_HAND : [0.2 + 0.15 * pos(Math.sin(q * 0.17)), 0.6 + 0.6 * pos(Math.sin(q * 0.17)), 0];
    p.hL = h2 > 0.3 ? "fist" : "open";
    p.lean = 0;
    p.tilt += 0.02 * Math.sin(q * 0.09);
    return p;
  },
  push: (c) => {
    const p = walk(c, 0.9);
    const hy = 1.05 / c.scale - (SKEL.THIGH + SKEL.SHIN + SKEL.ANKLE);
    if (c.view === "side") {
      p.aR = armIK(0.36, hy, -1, "side");
      p.aL = armIK(0.34, hy + 0.01, -1, "side");
      p.lean = 0.13;
    } else if (c.view === "front") {
      p.aR = armIK(0.13, 0.27, 1);
      p.aL = armIK(0.13, 0.27, 1);
      p.tilt *= 0.5;
    } else {
      p.aR = armIK(0.16, 0.3, 1);
      p.aL = armIK(0.16, 0.3, 1);
    }
    p.hd *= 0.6;
    p.hR = p.hL = "fist";
    return p;
  },
  aim: (c) => {
    const p = idle(c);
    const hy = 1.05 / c.scale - (SKEL.THIGH + SKEL.SHIN + SKEL.ANKLE);
    if (c.view === "side") {
      p.aR = armIK(0.36, hy, -1, "side");
      p.aL = armIK(0.34, hy + 0.01, -1, "side");
      p.lean = 0.06;
    } else if (c.view === "front") {
      p.aR = armIK(0.13, 0.27, 1);
      p.aL = armIK(0.13, 0.27, 1);
      p.tilt *= 0.4;
    } else {
      p.aR = armIK(0.16, 0.3, 1);
      p.aL = armIK(0.16, 0.3, 1);
    }
    p.hR = p.hL = "fist";
    return p;
  },
  point: (c) => {
    const p = idle(c);
    const e = backOut(c.lf / 9);
    const jab = 0.07 * Math.pow(pos(Math.sin(c.f * 0.26 + c.s)), 6);
    p.aR = c.pointUp ? [2.75 * e + jab, 0.05, 0] : [1.52 * e + jab, 0.04 + 0.1 * (1 - e), 0];
    p.hR = "point";
    p.aL = HIP_HAND;
    p.turn = 0.25 * e;
    p.look = 0.8 * e;
    p.tilt -= 0.03 * e;
    p.brow = 0.008;
    return p;
  },
  cross: (c) => {
    const p = idle(c);
    const e = sm(c.lf / 8);
    p.aR = blendArm(p.aR, armIK(-0.11, 0.24, 1), e);
    p.aL = blendArm(p.aL, armIK(-0.08, 0.21, 1), e);
    p.hd = 0.07 + 0.02 * Math.sin(c.t * 2);
    p.tilt = 0.025;
    p.lR = [0.06, 0, 0, 0.07 * Math.pow(pos(Math.sin(c.f * 0.55)), 2)];
    return p;
  },
  flex: (c) => {
    const p = idle(c);
    const e = backOut(c.lf / 8);
    const pumpL = Math.pow(pos(Math.sin(c.f * 0.2)), 2);
    const pumpR = Math.pow(pos(Math.sin(c.f * 0.2 + Math.PI)), 2);
    p.aL = blendArm(p.aL, [1.4 + 0.08 * pumpL, 1.9 - 0.25 * pumpL, 0], e);
    p.aR = blendArm(p.aR, [1.4 + 0.08 * pumpR, 1.9 - 0.25 * pumpR, 0], e);
    p.tilt = 0.04 * (pumpL - pumpR);
    p.tsy = 1.03 + 0.015 * (pumpL + pumpR);
    p.hd = -0.05 * (pumpL - pumpR);
    p.lL = [0.12, 0, 0, 0];
    p.lR = [0.12, 0, 0, 0];
    p.y = 0.008 * (pumpL + pumpR);
    return p;
  },
  shrug: (c) => {
    const p = idle(c);
    const u = (c.lf % 40) / 40;
    const k = sm(u / 0.2) * (1 - sm((u - 0.7) / 0.25));
    p.sh = 0.045 * k;
    p.hy = -0.03 * k;
    p.hd = 0.13 * k;
    p.brow = 0.02 * k;
    p.aL = [0.35 + 0.3 * k, 0.4 + 1.0 * k, 0.3];
    p.aR = [0.35 + 0.3 * k, 0.4 + 1.0 * k, 0.3];
    p.hL = p.hR = "open";
    return p;
  },
  slump: (c) => {
    const p = idle(c);
    const sigh = Math.pow(pos(Math.sin((TAU * c.t) / 2.8 + c.s)), 4);
    p.tsy = 0.96 + 0.025 * sigh;
    p.sh = -0.025 + 0.02 * sigh;
    p.hy = -0.03;
    p.lookY = -0.025;
    p.hd = 0.05;
    p.aL = [0.02, 0.03, 0];
    p.aR = [0.02, 0.03, 0];
    p.stL = p.stR = 1.05;
    p.lL = [0.04, 0, 0, 0.05];
    p.lR = [0.04, 0, 0, 0.05];
    p.tilt = 0.02 * Math.sin(c.t);
    return p;
  },
  bounce: (c) => {
    const p = idle(c);
    const P = 17;
    const u = ((c.f + c.s * 5) % P) / P;
    const air = u < 0.72 ? Math.sin((Math.PI * u) / 0.72) : 0;
    const land = u >= 0.72 ? Math.sin((Math.PI * (u - 0.72)) / 0.28) : 0;
    p.y = 0.13 * air;
    p.sq = 1 + 0.07 * air - 0.12 * land;
    const arm = 2.35 + 0.25 * Math.sin(TAU * u - 0.8);
    p.aL = [arm, 0.25 + 0.2 * land, 0];
    p.aR = [arm, 0.25 + 0.2 * land, 0];
    p.hL = p.hR = "open";
    p.lL = [0.06, 0, 0, 0.18 * air];
    p.lR = [0.06, 0, 0, 0.18 * air];
    p.hat = 0.025 * land;
    p.brow = 0.012;
    return p;
  },
  cheer: (c) => {
    const p = idle(c);
    const w = Math.sin(c.f * 0.4 + c.s);
    const e = backOut(c.lf / 8);
    p.aL = blendArm(p.aL, [2.5 + 0.12 * w, 0.3, 0], e);
    p.aR = blendArm(p.aR, [2.5 - 0.12 * w, 0.3, 0], e);
    p.hL = p.hR = "open";
    p.y = 0.02 * pos(Math.sin(c.f * 0.4));
    p.hd = 0.05 * w;
    return p;
  },
  tired: (c) => {
    const p = idle(c);
    const pant = Math.sin((TAU * c.t) / 1.05 + c.s);
    p.tsy = 0.98 + 0.026 * pant;
    p.sh = 0.012 * pant - 0.02;
    p.hy = -0.02 + 0.008 * pant;
    p.aR = [0.0, 0.0, 0];
    p.stR = 1.16;
    p.aL = [0.05, 0.04, 0];
    p.stL = 1.04;
    p.tilt = -0.1 + 0.01 * Math.sin(c.t * 1.7);
    p.hd = 0.13;
    p.lookY = -0.012;
    p.x = -0.02 + 0.008 * Math.sin((TAU * c.t) / 1.6);
    p.lL = [0.06, 0, 0, 0.06];
    p.lR = [0.02, 0, 0, 0.02];
    p.sweat = 1;
    p.swing = 0.04 * Math.sin((TAU * c.t) / 1.6 + 1);
    if (c.view === "side") {
      p.lean = 0.12;
      p.tilt = 0;
      p.hd = -0.1;
      p.aR = [-0.04, 0, 0];
      p.lL = [0.05, -0.12, 0, 0];
      p.lR = [-0.05, -0.12, 0, 0];
    }
    return p;
  },
  tiredWalk: (c) => {
    const pace = c.pace * 0.62;
    const p = walk(c, 0.72, pace);
    const ph = TAU * pace * c.t + c.s * 2;
    p.tsy = 0.98 + 0.02 * Math.cos(2 * ph);
    p.sweat = 1;
    p.stR = 1.16;
    p.lookY = -0.015;
    if (c.view === "side") {
      p.lean = 0.17;
      p.hd = -0.12 - 0.03 * Math.sin(2 * ph);
      p.aR = [-0.12 + 0.05 * Math.sin(ph), 0.02, 0];
      p.aL = [0.3 * Math.sin(ph - 0.3), 0.15, 0];
    } else {
      p.tilt = -0.09 + 0.03 * Math.sin(ph);
      p.hd = 0.12;
      p.aR = [0.0, 0.0, 0];
    }
    p.swing = 0.12 * Math.sin(ph - 0.8);
    p.y *= 0.4;
    return p;
  },
  wink: (c) => {
    const p = idle(c);
    const e = backOut(c.lf / 7);
    p.aR = blendArm(p.aR, [0.8, 1.55, 0], e);
    p.hR = e > 0.4 ? "thumb" : "fist";
    p.aL = HIP_HAND;
    p.hd = 0.11 * sm(c.lf / 6) + 0.02 * Math.sin(c.t * 2);
    p.turn = 0.12;
    p.look = 0.25;
    p.tilt = 0.03;
    p.y = 0.03 * Math.sin(Math.PI * cl(c.lf / 7)) * (c.lf < 7 ? 1 : 0);
    return p;
  },
  lookSide: (c) => {
    const p = idle(c);
    const d = c.dir;
    p.turn = 0.4 * d;
    p.look = 0.9 * d;
    p.hd = -0.05 * d + 0.02 * Math.sin(c.t * 1.3);
    return p;
  },
  think: (c) => {
    const p = idle(c);
    const e = sm(c.lf / 8);
    p.aR = blendArm(p.aR, armIK(0.04, SKEL.NECK_Y + SKEL.HEAD_CY - SKEL.HEAD_RY * 0.92, 1), e);
    p.aL = blendArm(p.aL, armIK(-0.13, 0.17, 1), e);
    p.hd = 0.09 + 0.025 * Math.sin(c.f * 0.15);
    p.look = 0.7;
    p.lookY = 0.012;
    p.turn = 0.12;
    return p;
  },
  present: (c) => {
    const p = idle(c);
    const e = backOut(c.lf / 9);
    const w = Math.sin(c.f * 0.18 + c.s);
    p.aL = blendArm(p.aL, [1.05 + 0.08 * w, 0.5, 0.2], e);
    p.aR = blendArm(p.aR, [1.05 - 0.08 * w, 0.5, 0.2], e);
    p.hL = p.hR = "open";
    p.tsy = 1.02;
    p.hd = 0.06 * w;
    p.y = 0.04 * Math.sin(Math.PI * cl(c.lf / 9)) * (c.lf < 9 ? 1 : 0);
    return p;
  },
  proud: (c) => {
    const p = idle(c);
    const b = pos(Math.sin((TAU * c.t) / 1.3 + c.s));
    p.aL = HIP_HAND;
    p.aR = HIP_HAND;
    p.tsy = 1.03 + 0.01 * b;
    p.y = 0.012 * b;
    p.hd = 0.06;
    p.lL = [0.09, 0, 0, 0];
    p.lR = [0.09, 0, 0, 0];
    return p;
  },
  eureka: (c) => {
    const p = idle(c);
    const e = backOut(c.lf / 7);
    p.aR = blendArm(p.aR, [2.95, 0.05, 0], e);
    p.hR = "point";
    p.aL = HIP_HAND;
    p.y = 0.09 * Math.sin(Math.PI * cl(c.lf / 9)) * (c.lf < 9 ? 1 : 0);
    p.sq = 1 + 0.06 * Math.sin(Math.PI * cl(c.lf / 9));
    p.lookY = 0.015;
    p.look = 0.4;
    p.brow = 0.015;
    p.hat = 0.03 * Math.sin(Math.PI * cl((c.lf - 4) / 8));
    return p;
  },
  wave: (c) => {
    const p = idle(c);
    const e = backOut(c.lf / 8);
    p.aR = blendArm(p.aR, [2.3, 0.35 + 0.4 * Math.sin(c.f * 0.55), 0], e);
    p.hR = "open";
    p.hd = 0.05;
    return p;
  },
};

function applyGrip(p: Pose, c: PersonP, view: CutoutView, dir: number, cam: THREE.Vector3, S: number) {
  const yaw = Math.atan2(cam.x - c.p[0], cam.z - c.p[2]);
  const h = c.hold!;
  const sc = (h.sc ?? 1) * CART_K;
  const k = h.k ?? 1;
  if (k <= 0) return;
  const side = view === "side";
  const sq = Math.sqrt(p.sq);
  const sx = (dir * S) / sq;
  const sy = S * p.sq;
  const drop = (l: Leg) => SKEL.THIGH * (1 - l[3]) * Math.cos(l[0]) + SKEL.SHIN * Math.cos(l[0] + l[1]) + SKEL.ANKLE;
  const hipY = Math.max(drop(p.lL), drop(p.lR)) + p.y;
  const tr = -p.lean + p.tilt;
  const right = [Math.cos(yaw), -Math.sin(yaw)];
  const r = h.ry;
  const hx = h.p[0] - 0.3 * sc * Math.cos(r);
  const hz = h.p[2] + 0.3 * sc * Math.sin(r);
  const bz = [Math.sin(r), Math.cos(r)];
  const local = (t: number): [number, number] => {
    let wx = hx + bz[0] * t * sc;
    let wz = hz + bz[1] * t * sc;
    let wy = 1.0 * sc;
    const nx = Math.sin(yaw);
    const nz = Math.cos(yaw);
    const den = (wx - cam.x) * nx + (wz - cam.z) * nz;
    if (Math.abs(den) > 1e-4) {
      const k2 = Math.min(3, Math.max(0.3, ((c.p[0] - cam.x) * nx + (c.p[2] - cam.z) * nz) / den));
      wx = cam.x + (wx - cam.x) * k2;
      wz = cam.z + (wz - cam.z) * k2;
      wy = cam.y + (wy - cam.y) * k2;
    }
    wx -= c.p[0];
    wz -= c.p[2];
    const x = (wx * right[0] + wz * right[1]) / sx - p.x;
    const y = (wy + 0.03) / sy - hipY;
    return [x * Math.cos(-tr) - y * Math.sin(-tr), x * Math.sin(-tr) + y * Math.cos(-tr)];
  };
  let a = local(-0.12);
  let b = local(0.12);
  if (a[0] > b[0]) [a, b] = [b, a];
  if (side) a = b = local(0);
  const solve = (t: [number, number], s: number, shx: number, st: number): Arm => {
    const [u, e] = ik(s * t[0], t[1], s * shx, SKEL.SH_Y * p.tsy + p.sh, SKEL.UPPER_ARM * st, SKEL.FOREARM * st, side ? -1 : 1);
    return [u, e, 0];
  };
  const hL = solve(a, side ? 1 : -1, side ? -0.025 : -SKEL.SH_X, p.stL);
  const hR = solve(b, 1, side ? 0.02 : SKEL.SH_X, p.stR);
  p.aL = blendArm(p.aL, hL, k);
  p.aR = blendArm(p.aR, hR, k);
  p.hL = p.hR = "fist";
}

function applyCarry(p: Pose, c: PersonP, view: CutoutView, S: number) {
  const side = view === "side";
  const sy = S * p.sq;
  const tr = -p.lean + p.tilt;
  const drop = (l: Leg) => SKEL.THIGH * (1 - l[3]) * Math.cos(l[0]) + SKEL.SHIN * Math.cos(l[0] + l[1]) + SKEL.ANKLE;
  const hipY = Math.max(drop(p.lL), drop(p.lR)) + p.y;
  const rot = (x: number, y: number, a: number): [number, number] => [x * Math.cos(a) - y * Math.sin(a), x * Math.sin(a) + y * Math.cos(a)];
  const shx = side ? 0.02 : SKEL.SH_X;
  const shY = SKEL.SH_Y * p.tsy + p.sh;
  const a = p.aR;
  const st = p.stR;
  const sh = rot(shx, shY, tr);
  let ang = tr + a[0];
  const el = rot(0, -SKEL.UPPER_ARM * st, ang);
  ang += a[1];
  const wr = rot(0, -SKEL.FOREARM * st, ang);
  ang += a[2];
  const hd = rot(0, -0.035, ang);
  const hx = sh[0] + el[0] + wr[0] + hd[0];
  const hy = hipY + sh[1] + el[1] + wr[1] + hd[1];
  const need = 0.34 + (0.02 - c.p[1]) / sy;
  if (hy >= need) return;
  const ty = need + 0.035 - hipY;
  const t = rot(hx, ty, -tr);
  const [u, e] = ik(t[0], t[1], shx, shY, SKEL.UPPER_ARM * st, SKEL.FOREARM * st, side ? -1 : 1);
  p.aR = [u, e, 0];
}

function viseme(f: number, s: number): CutoutViseme {
  const k = Math.floor((f + s * 5) / 3);
  const h = hash(k * 7.13 + s);
  if (Math.floor((f + s * 11) / 3) % 6 === 5) return "M";
  return h < 0.12 ? "M" : h < 0.55 ? "A" : h < 0.8 ? "E" : "O";
}

const SEAT_HIP = 0.5;

export function computePose(
  c: PersonP,
  style: CutoutCharacterStyle,
  f: number,
  view: CutoutView,
  dir: number,
  cam?: THREE.Vector3
): Pose {
  const s = c.seed ?? c.who.length * 1.37 + c.p[0] * 3.1 + c.p[2] * 1.7;
  const scale = style.scale ?? 1;
  const ctx: Ctx = { f, t: f / 30, lf: c.lf ?? f, s, view, pace: c.pace ?? 1.45, dir, pointUp: !!c.pointUp, scale };
  let p = ACTS[c.act ?? "idle"](ctx);
  p.expr = c.expr ?? "neutral";
  if (c.from && (c.k ?? 1) < 1) {
    const q = ACTS[c.from.act]({ ...ctx, lf: 999 });
    q.expr = c.from.expr ?? p.expr;
    p = blend(q, p, sm(c.k ?? 1));
  }
  if (c.talk) {
    p.vis = viseme(f, s);
    p.hd += 0.03 * Math.sin(f * 0.37 + s);
    p.hy += 0.005 * Math.abs(Math.sin(f * 0.5 + s));
    p.brow += 0.012 * Math.pow(pos(Math.sin(f * 0.21 + s)), 3);
  }
  if (c.hold && cam) applyGrip(p, c, view, dir, cam, scale);
  if (c.basket && !c.hold) applyCarry(p, c, view, scale);
  if (c.sit) {
    if (view === "side") {
      p.lL = [-1.45, 1.4, 0, 0];
      p.lR = [-1.4, 1.35, 0, 0];
    } else {
      p.lL = [0.16, 0, 0, 0.82];
      p.lR = [0.16, 0, 0, 0.82];
    }
    const dr = (l: Leg) => SKEL.THIGH * (1 - l[3]) * Math.cos(l[0]) + SKEL.SHIN * Math.cos(l[0] + l[1]) + SKEL.ANKLE;
    p.y += SEAT_HIP - Math.max(dr(p.lL), dr(p.lR));
  }
  if (view !== "side") {
    let g: number | null = null;
    if (c.gaze === "cam") g = 0;
    else if (c.gaze && cam) {
      const yaw = Math.atan2(cam.x - c.p[0], cam.z - c.p[2]);
      const dx = (c.gaze[0] - c.p[0]) * Math.cos(yaw) - (c.gaze[2] - c.p[2]) * Math.sin(yaw);
      g = cl(dx / 0.9, -1, 1) * dir * (view === "back" ? -1 : 1);
    }
    const a = c.from && (c.k ?? 1) < 1 ? sm(c.k ?? 1) : 1;
    if (g !== null) {
      p.look = lerp(p.look, g, a);
      p.turn = lerp(p.turn, 0.55 * g, a);
      p.hd += -0.13 * g + (c.gaze === "cam" ? 0.05 * (hash(s) - 0.5) : 0);
    } else {
      const d0 = hash(s * 1.9) > 0.5 ? 1 : -1;
      p.turn += 0.22 * d0;
      p.look += 0.35 * d0;
      p.hd += -0.05 * d0;
    }
  }
  if (c.look !== undefined) p.look = c.look;
  if (c.turn !== undefined) p.turn = c.turn;
  if (c.sweat) p.sweat = 1;
  return p;
}

// ---------- rendering ----------
const unit = new THREE.PlaneGeometry(1, 1);
const blobGeo = new THREE.CircleGeometry(1, 28);
const blobMat = new THREE.MeshBasicMaterial({ color: "#000", transparent: true, opacity: 0.26, depthWrite: false });
const mats = new Map<string, THREE.MeshBasicMaterial>();
const TINT = new THREE.Color("#ffffff");
const FAR = 0.74;
const FACE_LIT = 0.2;
const WHITE = new THREE.Color("#ffffff");
const isFace = (k: string) => /^(cuthead|cuteyes|cutbrows|cutmouth|cutacc)/.test(k);
const tintOf = (m: THREE.MeshBasicMaterial, k: string) => {
  const far = k.endsWith("#far");
  if (isFace(k)) m.color.copy(WHITE).lerp(TINT, FACE_LIT).multiplyScalar(far ? 0.93 : 1);
  else m.color.copy(TINT).multiplyScalar(far ? FAR : 1);
};
export function setCharTint(c: THREE.Color) {
  TINT.copy(c);
  mats.forEach((m, k) => tintOf(m, k));
}

const BRIM: Record<string, { y: number; R: number }> = {
  fedora: { y: 0.58, R: 1.42 },
  boater: { y: 0.58, R: 1.34 },
  cap: { y: 0.36, R: 1.28 },
  police: { y: 0.36, R: 1.28 },
  cloche: { y: 0.32, R: 1.15 },
};

function faceDims(p: CutoutPartTex, style: CutoutCharacterStyle): FaceDims | null {
  const m = /^(cuthead|cuthat):/.exec(p.key);
  if (!m) return null;
  const k = style.headScale ?? 1;
  const isBack = p.key.includes(":back");
  const brim = m[1] === "cuthead" && style.hat && style.hat !== "none" && !isBack ? BRIM[style.hat] : undefined;
  return {
    w: p.w,
    h: p.h,
    ax: p.ax,
    ay: p.ay,
    rx: SKEL.HEAD_RX * k,
    ry: SKEL.HEAD_RY * k,
    kind: m[1] === "cuthat" ? "hat" : "head",
    brim,
  };
}

function mat(p: CutoutPartTex, style: CutoutCharacterStyle, far = false) {
  const k = p.key + (far ? "#far" : "");
  let m = mats.get(k);
  if (!m) {
    const fd = faceDims(p, style);
    m = fd
      ? (faceMaterial(p.tex, fd, !isFace(k)) as unknown as THREE.MeshBasicMaterial)
      : new THREE.MeshBasicMaterial({ map: p.tex, alphaTest: 0.45, alphaToCoverage: true, side: THREE.DoubleSide, toneMapped: !isFace(k) });
    tintOf(m, k);
    mats.set(k, m);
  }
  return m;
}

const Part: React.FC<{
  p: CutoutPartTex;
  style: CutoutCharacterStyle;
  x?: number;
  y?: number;
  z?: number;
  sx?: number;
  sy?: number;
  far?: boolean;
}> = ({ p, style, x = 0, y = 0, z = 0, sx = 1, sy = 1, far }) => (
  <mesh
    geometry={unit}
    material={mat(p, style, far)}
    position={[(p.w / 2 - p.ax) * sx + x, (p.ay - p.h / 2) * sy + y, z]}
    scale={[p.w * sx, p.h * sy, 1]}
    layers={NOINK}
    castShadow
  />
);

const IF: React.FC<{ t: InkFillPair; style: CutoutCharacterStyle; sy?: number; far?: boolean; z?: number }> = ({ t, style, sy = 1, far, z = 0 }) => (
  <>
    <Part p={t.ink} style={style} sy={sy} far={far} z={z} />
    <Part p={t.fill} style={style} sy={sy} far={far} z={z + 0.0015} />
  </>
);

const ZT: Record<CutoutView, { lL: number; lR: number; body: number; aL: number; aR: number; head: number }> = {
  front: { lL: 0, lR: 0.0004, body: 0.012, aL: 0.02, aR: 0.026, head: 0.036 },
  side: { lL: -0.009, lR: 0.004, body: 0.012, aL: -0.004, aR: 0.026, head: 0.036 },
  back: { lL: 0, lR: 0.0004, body: 0.012, aL: 0.003, aR: 0.006, head: 0.036 },
};

export const Character: React.FC<{
  c: PersonP;
  style: CutoutCharacterStyle;
  f: number;
  cam: THREE.Vector3;
  vel?: THREE.Vector3 | null;
}> = ({ c, style, f, cam, vel }) => {
  const S = style.scale ?? 1;
  const hk = style.headScale ?? 1;
  const big = !!style.bigArms;
  const yaw = Math.atan2(cam.x - c.p[0], cam.z - c.p[2]);

  let view: CutoutView = c.view && c.view !== "auto" ? c.view : "front";
  let dir = c.dir ?? 1;
  const sp = vel ? Math.hypot(vel.x, vel.z) : 0;
  if (vel && sp > 0.0015) {
    const vx = (vel.x * Math.cos(yaw) - vel.z * Math.sin(yaw)) / sp;
    const vz = (vel.x * Math.sin(yaw) + vel.z * Math.cos(yaw)) / sp;
    if (!c.view || c.view === "auto") view = Math.abs(vx) > 0.6 ? "side" : vz >= 0 ? "front" : "back";
    if (c.dir === undefined) dir = vx >= 0 ? 1 : -1;
  }
  if (view !== "side" && c.dir === undefined) dir = 1;

  const p = computePose(c, style, f, view, dir, cam);
  const side = view === "side";
  const back = view === "back";
  const sg = side ? 1 : -1;
  const Z = ZT[view];

  setInkFlip(dir);

  const thigh = cutoutLimbTex("leg", SKEL.THIGH);
  const shin = cutoutLimbTex("shin", SKEL.SHIN);
  const foot = cutoutFootTex(side ? "side" : "front", style.shoeColor ?? "#2a1d1a", style.outfit === "dress");
  const ua = cutoutLimbTex(big ? "bigU" : "arm", SKEL.UPPER_ARM, style.skinColor ?? CUTOUT_FACE_WHITE);
  const fa = cutoutLimbTex(big ? "bigF" : "fore", SKEL.FOREARM, style.skinColor ?? CUTOUT_FACE_WHITE);
  const ex = CUTOUT_EXPRS[p.expr] ?? CUTOUT_EXPRS.neutral;
  const eyeK = p.blink && ex.e !== "closed" && ex.e !== "happy" ? (ex.e === "wink" ? "wink" : "blink") : ex.e;

  const drop = (l: Leg) => SKEL.THIGH * (1 - l[3]) * Math.cos(l[0]) + SKEL.SHIN * Math.cos(l[0] + l[1]) + SKEL.ANKLE;
  const hipY = Math.max(drop(p.lL), drop(p.lR)) + p.y;
  const torsoRot = -p.lean + p.tilt;

  const leg = (l: Leg, s: number, x: number, z: number, far: boolean) => (
    <group position={[x, 0, z]} rotation={[0, 0, s * l[0]]}>
      <IF t={thigh} style={style} sy={1 - l[3]} far={far} />
      <group position={[0, -SKEL.THIGH * (1 - l[3]), 0]} rotation={[0, 0, s * l[1]]}>
        <IF t={shin} style={style} far={far} />
        <group position={[0, -SKEL.SHIN, 0]} rotation={[0, 0, -s * (l[0] + l[1]) + s * l[2]]}>
          <IF t={foot} style={style} far={far} z={0.0002} />
        </group>
      </group>
    </group>
  );

  const arm = (a: Arm, s: number, x: number, z: number, far: boolean, st: number, hand: CutoutHandKind, basket: boolean) => {
    const ht = cutoutHandTex(hand, big, style.skinColor ?? CUTOUT_FACE_WHITE);
    const comp = -(torsoRot + s * (a[0] + a[1] + a[2]));
    return (
      <group position={[x, SKEL.SH_Y * p.tsy + p.sh, z]} rotation={[0, 0, s * a[0]]}>
        <IF t={ua} style={style} sy={st} far={far} />
        <group position={[0, -SKEL.UPPER_ARM * st, 0]} rotation={[0, 0, s * a[1]]}>
          <IF t={fa} style={style} sy={st} far={far} />
          <group position={[0, -SKEL.FOREARM * st, 0]} rotation={[0, 0, s * a[2]]}>
            <IF t={ht} style={style} far={far} z={0.0004} />
            {basket && (
              <group rotation={[0, 0, comp + p.swing]}>
                <Part p={cutoutBasketTex()} style={style} z={-0.0012} far={far} />
              </group>
            )}
          </group>
        </group>
      </group>
    );
  };

  const shx = side ? [-0.025, 0.02] : [-SKEL.SH_X, SKEL.SH_X];
  const hipx = side ? [-0.012, 0.012] : [-SKEL.HIP_X, SKEL.HIP_X];
  const turn = side ? 1.15 : p.turn;
  const rx = SKEL.HEAD_RX * hk;
  const ry = SKEL.HEAD_RY * hk;
  const hat = cutoutHatTex(style, view);
  const drip = (f * 0.004) % 0.09;

  const el = (
    <group position={c.p} rotation={[0, yaw, 0]}>
      <mesh geometry={blobGeo} material={blobMat} rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.006, 0]} scale={[0.27 * S, 0.15 * S, 1]} />
      <group scale={[(dir * S) / Math.sqrt(p.sq), S * p.sq, S]}>
        <group position={[0, hipY, 0]}>
          {leg(p.lL, sg, hipx[0], Z.lL, side)}
          {leg(p.lR, 1, hipx[1], Z.lR, false)}
          <group position={[p.x, 0, 0]} rotation={[0, 0, torsoRot]}>
            <Part p={cutoutBodyTex(style, view)} style={style} z={Z.body} sy={p.tsy} />
            {arm(p.aL, sg, shx[0], Z.aL, side, p.stL, p.hL, false)}
            {arm(p.aR, 1, shx[1], Z.aR, false, p.stR, p.hR, !!c.basket)}
            <group position={[0, SKEL.NECK_Y * p.tsy + p.sh * 0.6 + p.hy, Z.head]} rotation={[0, 0, p.hd]}>
              <group position={[0, SKEL.HEAD_CY * hk, 0]}>
                <Part p={cutoutHeadTex(style, view)} style={style} />
                {!back && (
                  <group position={[(side ? 0.12 : 0.16) * turn * hk, p.lookY * hk, 0.002]} scale={[hk * (1 - 0.22 * Math.min(1, Math.abs(turn))), hk, 1]}>
                    <Part p={cutoutEyesTex(eyeK, p.look * 2.2)} style={style} x={p.look * 0.024} y={-0.004} z={0.001} />
                    <Part p={cutoutBrowsTex(ex.b)} style={style} x={p.look * 0.014} y={0.066 + p.brow} z={0.0015} />
                    <Part p={cutoutMouthTex(ex.m, p.vis)} style={style} x={p.look * 0.016 + (side ? 0.012 : 0)} y={-0.112} z={0.001} />
                    <Part p={cutoutAccTex(style)} style={style} z={0.002} />
                  </group>
                )}
                {hat && <Part p={hat} style={style} y={p.hat} x={side ? 0.01 : 0} z={0.006} />}
                {p.sweat > 0.5 && !back && <Part p={cutoutSweatTex()} style={style} x={rx * 0.92} y={ry * 0.45 - drip} z={0.008} />}
              </group>
            </group>
          </group>
        </group>
      </group>
    </group>
  );
  setInkFlip(1);
  return el;
};
