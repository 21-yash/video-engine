// ToonWorld check/check_logic: physical footprint & collision checks across all frames
import { shotAt, totalFrames } from "../core/clock";
import { CART_K } from "../core/staging";
import { buildCastMap } from "../camera/camera";
import type { CarP, ToonWorldStory } from "../types";

type OB = { x: number; z: number; ax: [number, number]; az: [number, number]; hl: number; hw: number };
const cartB = (c: { p: [number, number, number]; ry?: number; sc?: number }): OB => {
  const r = c.ry ?? 0;
  const k = (c.sc ?? 1) * CART_K;
  return { x: c.p[0], z: c.p[2], ax: [Math.cos(r), -Math.sin(r)], az: [Math.sin(r), Math.cos(r)], hl: 0.33 * k, hw: 0.24 * k };
};
const carB = (c: CarP): OB => {
  const r = c.ry ?? 0;
  return { x: c.p[0], z: c.p[2], ax: [Math.cos(r), -Math.sin(r)], az: [Math.sin(r), Math.cos(r)], hl: 2.12, hw: 0.88 };
};
const circB = (x: number, z: number, r: number, b: OB) => {
  const dx = x - b.x;
  const dz = z - b.z;
  const u = dx * b.ax[0] + dz * b.ax[1];
  const v = dx * b.az[0] + dz * b.az[1];
  return Math.hypot(u - Math.max(-b.hl, Math.min(b.hl, u)), v - Math.max(-b.hw, Math.min(b.hw, v))) < r;
};
const bb = (a: OB, b: OB) => {
  for (const d of [a.ax, a.az, b.ax, b.az]) {
    const pr = (o: OB) => Math.abs(d[0] * o.ax[0] + d[1] * o.ax[1]) * o.hl + Math.abs(d[0] * o.az[0] + d[1] * o.az[1]) * o.hw;
    if (Math.abs((b.x - a.x) * d[0] + (b.z - a.z) * d[1]) > pr(a) + pr(b)) return false;
  }
  return true;
};

export type LogicIssue = { kind: string; f: number; shot: string; msg: string };

export function checkLogic(story: ToonWorldStory): LogicIssue[] {
  const res: LogicIssue[] = [];
  const tot = totalFrames(story.timeline);
  const castMap = buildCastMap(story);
  const SOL = story.logicSolids ?? story.solids;
  const note = (k: string, f: number, d: string) => res.push({ kind: k, f, shot: shotAt(story.timeline, f).name, msg: `${k} ${d}` });

  for (let f = 0; f < tot; f++) {
    const st = story.stage(f);
    const P = st.people;
    const K = (st.cars ?? []).map(carB);
    const R = (w: string) => 0.2 * (castMap.get(w)?.scale ?? 1);

    P.forEach((a, j) => {
      for (let k = j + 1; k < P.length; k++) {
        if (!a.inCar && !P[k].inCar && Math.hypot(a.p[0] - P[k].p[0], a.p[2] - P[k].p[2]) < R(a.who) + R(P[k].who)) {
          note("PP", f, `${a.who}/${P[k].who}${a.bg || P[k].bg ? " (bg)" : ""}`);
        }
      }
      if (!a.inCar) {
        K.forEach((b, k) => {
          if (circB(a.p[0], a.p[2], R(a.who), b)) note("PCAR", f, `${a.who}${a.bg ? "(bg)" : ""}/car${k}`);
        });
      }
      for (const b of SOL) {
        if (a.p[1] > b[3] + 0.05 || a.p[1] + 1.2 < b[2]) continue;
        if (a.p[0] > b[0] - R(a.who) * 0.8 && a.p[0] < b[1] + R(a.who) * 0.8 && a.p[2] > b[4] - R(a.who) * 0.8 && a.p[2] < b[5] + R(a.who) * 0.8) {
          note("PS", f, `${a.who}${a.bg ? "(bg)" : ""} in ${b[6]}`);
          break;
        }
      }
      (st.meters ?? []).forEach((m, k) => {
        if (Math.hypot(a.p[0] - m.p[0], a.p[2] - m.p[2]) < R(a.who) + 0.1) note("PM", f, `${a.who}/meter${k}`);
      });
    });

    const CT = (st.carts ?? []).map(cartB);
    P.forEach((a) => {
      if (a.inCar) return;
      CT.forEach((b, k) => {
        if (a.hold?.id === k) return;
        if (circB(a.p[0], a.p[2], R(a.who) * 0.8, b)) note("PC", f, `${a.who}${a.bg ? "(bg)" : ""}/cart${k}`);
      });
    });
    for (let j = 0; j < CT.length; j++) for (let k = j + 1; k < CT.length; k++) if (bb(CT[j], CT[k])) note("CK", f, `cart${j}/cart${k}`);
    for (let j = 0; j < K.length; j++) for (let k = j + 1; k < K.length; k++) if (bb(K[j], K[k])) note("CC", f, `car${j}/car${k}`);
  }
  return res;
}
