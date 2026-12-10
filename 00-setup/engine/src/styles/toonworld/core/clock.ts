// ToonWorld core/clock: parameterized timing helpers (voice seconds <-> staging frames)
import * as THREE from "three";
import type { TimelineData, V3 } from "../types";

export const FPS = 30;

export const cl = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const ease = (t: number) => {
  t = cl(t);
  return t * t * (3 - 2 * t);
};
export const sm01 = ease;
export const pop = (t: number) => {
  t = cl(t);
  return t < 1 ? 1 + 2.2 * Math.pow(t - 1, 3) + 1.2 * Math.pow(t - 1, 2) : 1;
};
export const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
export const lerp3 = (a: V3, b: V3, t: number) => V(a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t);
const norm = (s: string) => s.toLowerCase().replace(/[^a-z0-9']/g, "");

export const totalFrames = (tl: TimelineData) => Math.ceil(tl.VOICE_END * 30);

export function shotList(tl: TimelineData) {
  return Object.entries(tl.SHOT_START).sort((a, b) => a[1] - b[1]);
}

export function shotAt(tl: TimelineData, f: number) {
  const SH = shotList(tl);
  let i = 0;
  while (i + 1 < SH.length && SH[i + 1][1] <= f) i++;
  const a = SH[i][1];
  const b = i + 1 < SH.length ? SH[i + 1][1] : tl.OLD_TOTAL;
  return { name: SH[i][0], lf: f - a, len: b - a, t: (f - a) / Math.max(1, b - a) };
}

export const oldF = (tl: TimelineData, rt: number) => tl.warp(rt) * 30;

export function realOf(tl: TimelineData, os: number) {
  const A = tl.WARP;
  if (os <= 0) return 0;
  for (let i = 1; i < A.length; i++) {
    if (os <= A[i][1]) {
      const [a0, b0] = A[i - 1];
      const [a1, b1] = A[i];
      return a0 + ((a1 - a0) * (os - b0)) / Math.max(1e-6, b1 - b0);
    }
  }
  return A[A.length - 1][0] + (os - A[A.length - 1][1]);
}

const spanCache = new WeakMap<TimelineData, Record<string, [number, number]>>();
export function spanOf(tl: TimelineData, n: string): [number, number] {
  let map = spanCache.get(tl);
  if (!map) {
    map = {};
    const tot = totalFrames(tl);
    for (let i = 0; i < tot; i++) {
      const k = shotAt(tl, oldF(tl, i / 30)).name;
      if (!map[k]) map[k] = [i / 30, i / 30];
      map[k][1] = i / 30;
    }
    spanCache.set(tl, map);
  }
  return map[n] ?? [0, tl.END_REAL];
}

export function shotEndReal(tl: TimelineData, n: string): number {
  const SHOTS = Object.entries(tl.SHOT_REAL).sort((a, b) => a[1] - b[1]);
  const i = SHOTS.findIndex((s) => s[0] === n);
  return i >= 0 && i + 1 < SHOTS.length ? SHOTS[i + 1][1] : tl.END_REAL;
}

/** Real start time of the n-th occurrence of `word` inside shot `shot` */
export function T(tl: TimelineData, shot: string, word: string, n = 1): number {
  const a = tl.SHOT_REAL[shot];
  const b = shotEndReal(tl, shot);
  if (a === undefined) throw new Error(`shot ${shot} not in SHOT_REAL`);
  let k = 0;
  const target = norm(word);
  for (const w of tl.WORDS_REAL) {
    if (w[1] >= a - 0.01 && w[1] < b - 0.01 && norm(w[0]) === target && ++k === n) {
      return w[1];
    }
  }
  throw new Error(`word ${word}#${n} not in shot ${shot}`);
}
