// ToonWorld core/staging: paths, vehicles, autoGaze, and frame-to-frame velocities
import * as THREE from "three";
import { shotAt, sm01, totalFrames } from "./clock";
import type { CarP, MeterP, PersonP, StageData, ToonWorldStory, V3 } from "../types";

export const LEG_DROP = 0.23;
export const CART_K = 0.65;
export const SEAT_Y = -0.07 + LEG_DROP;

export type Key = [number, number, number]; // [frame, x, z]

export const lerpV = (a: V3, b: V3, t: number): V3 => [
  a[0] + (b[0] - a[0]) * t,
  a[1] + (b[1] - a[1]) * t,
  a[2] + (b[2] - a[2]) * t,
];

export const walkSeg = (lf: number, f0: number, f1: number, a: V3, b: V3): V3 =>
  lerpV(a, b, sm01((lf - f0) / Math.max(1, f1 - f0)));

export function pathAt(keys: Key[], lf: number): [number, number] {
  if (lf <= keys[0][0]) return [keys[0][1], keys[0][2]];
  for (let i = 1; i < keys.length; i++) {
    if (lf <= keys[i][0]) {
      const [a, x0, z0] = keys[i - 1];
      const [b, x1, z1] = keys[i];
      const u = (lf - a) / Math.max(1e-4, b - a);
      const ux = i === keys.length - 1 ? 1 - (1 - u) * (1 - u) : i === 1 && keys.length > 2 ? u * u : u;
      return [x0 + (x1 - x0) * ux, z0 + (z1 - z0) * sm01(u)];
    }
  }
  const k = keys[keys.length - 1];
  return [k[1], k[2]];
}

export function carOn(keys: Key[], lf: number, col: string, base = Math.PI, driver?: string): CarP {
  const [x, z] = pathAt(keys, lf);
  const [x2, z2] = pathAt(keys, lf + 1);
  const [xb, zb] = pathAt(keys, lf - 1);
  const dx = x2 - xb;
  const dz = z2 - zb;
  const mv = Math.hypot(dx, dz) > 1e-4;
  let ry = mv ? Math.atan2(-dz, dx) : base;
  if (mv && Math.cos(ry - base) < 0) ry += Math.PI;
  let d = 0;
  let px = keys[0][1];
  let pz = keys[0][2];
  for (let f = keys[0][0] + 1; f <= Math.min(lf, keys[keys.length - 1][0]); f++) {
    const q = pathAt(keys, f);
    d += Math.hypot(q[0] - px, q[1] - pz);
    px = q[0];
    pz = q[1];
  }
  return { p: [x, 0, z], ry, col, spin: d / 0.36, driver };
}

export const seatOf = (c: CarP, side = 1): V3 => {
  const r = c.ry ?? 0;
  const lx = -0.25;
  const lz = -0.3 * side;
  return [c.p[0] + lx * Math.cos(r) + lz * Math.sin(r), SEAT_Y, c.p[2] - lx * Math.sin(r) + lz * Math.cos(r)];
};

export function autoGaze(P: PersonP[], Mt: MeterP[] = []) {
  P.forEach((a) => {
    if (a.gaze || a.bg || a.inCar || a.look !== undefined) return;
    let best: V3 | undefined;
    let bd = 4;
    for (const b of P) {
      if (b === a || b.bg) continue;
      const d = Math.hypot(b.p[0] - a.p[0], b.p[2] - a.p[2]);
      if (d < bd) {
        bd = d;
        best = [b.p[0], 1, b.p[2]];
      }
    }
    if (!best) {
      for (const m of Mt) {
        const d = Math.hypot(m.p[0] - a.p[0], m.p[2] - a.p[2]);
        if (d < Math.min(bd, 2.5)) {
          bd = d;
          best = [m.p[0], 1, m.p[2]];
        }
      }
    }
    if (best) a.gaze = best;
  });
}

export function velocities(story: ToonWorldStory, f: number, st: StageData): (THREE.Vector3 | null)[] {
  const name = shotAt(story.timeline, f).name;
  const tot = totalFrames(story.timeline);
  const nf = shotAt(story.timeline, f + 1).name === name && f + 1 < tot ? f + 1 : f - 1;
  const o = story.stage(nf);
  const sgn = nf > f ? 1 : -1;
  return st.people.map((p, i) => {
    const q = o.people[i];
    if (!q || q.who !== p.who) return null;
    const v = new THREE.Vector3((q.p[0] - p.p[0]) * sgn, 0, (q.p[2] - p.p[2]) * sgn);
    return v.length() > 1 ? new THREE.Vector3() : v;
  });
}
