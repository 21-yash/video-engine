// ToonWorld check/check_framing: projects subject keypoints & checks CROP, OCCL, CAMIN, FGBLOCK, EDGE, OFFC, SIZE, CAPT
import * as THREE from "three";
import { applyCam, buildCastMap, camAt, charPts, DEFAULT_ASPECT, findPerson, inWhip, propBox, setupAt } from "../camera/camera";
import { oldF, totalFrames } from "../core/clock";
import { CART_K, velocities } from "../core/staging";
import type { SolidBox, ToonWorldStory, V3 } from "../types";

const cartBoxOf = (c: { p: V3; ry?: number; sc?: number }): SolidBox => {
  const r = c.ry ?? 0;
  const k = (c.sc ?? 1) * CART_K;
  const hx = k * (Math.abs(0.33 * Math.cos(r)) + Math.abs(0.24 * Math.sin(r)));
  const hz = k * (Math.abs(0.33 * Math.sin(r)) + Math.abs(0.24 * Math.cos(r)));
  return [c.p[0] - hx, c.p[0] + hx, c.p[1], c.p[1] + 1.05 * k, c.p[2] - hz, c.p[2] + hz, "cart"];
};

const V3v = (p: V3) => new THREE.Vector3(p[0], p[1] + 1.0, p[2]);
const inside = (p: THREE.Vector3, b: SolidBox, m = 0.04) =>
  p.x > b[0] - m && p.x < b[1] + m && p.y > b[2] - m && p.y < b[3] + m && p.z > b[4] - m && p.z < b[5] + m;

function segHits(a: THREE.Vector3, b: THREE.Vector3, bx: SolidBox, tail = 0.05) {
  const d = b.clone().sub(a);
  const L = d.length();
  let t0 = 0;
  let t1 = 1 - tail / Math.max(L, 1e-6);
  const A = [a.x, a.y, a.z];
  const D = [d.x, d.y, d.z];
  const lo = [bx[0], bx[2], bx[4]];
  const hi = [bx[1], bx[3], bx[5]];
  for (let i = 0; i < 3; i++) {
    if (Math.abs(D[i]) < 1e-9) {
      if (A[i] < lo[i] || A[i] > hi[i]) return false;
      continue;
    }
    let u = (lo[i] - A[i]) / D[i];
    let v = (hi[i] - A[i]) / D[i];
    if (u > v) [u, v] = [v, u];
    t0 = Math.max(t0, u);
    t1 = Math.min(t1, v);
    if (t0 > t1) return false;
  }
  return true;
}

const SINGLE_HW: Record<string, number> = { ECU: 1.0, CU: 0.8, MCU: 0.6, MS: 0.46 };

export type Issue = { f: number; t: number; key: string; kind: string; msg: string };

export function checkFraming(story: ToonWorldStory, step = 2, aspect = DEFAULT_ASPECT): Issue[] {
  const tot = totalFrames(story.timeline);
  const castMap = buildCastMap(story);
  const SET = story.solids;
  const cam = new THREE.PerspectiveCamera(40, aspect, 0.05, 80);
  const out: Issue[] = [];

  for (let fr = 0; fr < tot; fr += step) {
    const rt = fr / 30;
    if (inWhip(story, rt)) continue;
    const c = camAt(story, rt, aspect);
    applyCam(cam, c);
    const { s, t0, moving } = setupAt(story, rt);
    const lt = rt - t0;
    const settling = lt < (s.settle?.[1] ?? 0.45) && (s.settle?.[0] ?? 0) > 0.15;
    const f = oldF(story.timeline, rt);
    const st = story.stage(f);
    const vel = velocities(story, f, st);
    const add = (kind: string, msg: string) => out.push({ f: fr, t: +rt.toFixed(2), key: c.key, kind, msg });
    const P = (v: THREE.Vector3) => v.clone().project(cam);
    const isIn = (n: THREE.Vector3, m = 0) => n.z < 1 && Math.abs(n.x) <= 1 - m && Math.abs(n.y) <= 1 - m;

    if (c.p.y < 0.05) add("CAMIN", `camera under floor y=${c.p.y.toFixed(2)}`);
    for (const b of SET) if (inside(c.p, b)) add("CAMIN", `camera inside ${b[6]}`);
    (st.carts ?? []).forEach((ct) => {
      if (inside(c.p, cartBoxOf(ct), 0.02)) add("CAMIN", "camera inside a cart");
    });
    const CARS: SolidBox[] = (st.cars ?? []).map((k, j) => {
      const r = k.ry ?? 0;
      const hx = Math.abs(2.16 * Math.cos(r)) + Math.abs(0.95 * Math.sin(r));
      const hz = Math.abs(2.16 * Math.sin(r)) + Math.abs(0.95 * Math.cos(r));
      return [k.p[0] - hx, k.p[0] + hx, k.p[1], k.p[1] + 1.6, k.p[2] - hz, k.p[2] + hz, "car " + j] as SolidBox;
    });
    for (const b of CARS) if (inside(c.p, b, 0.05)) add("CAMIN", `camera inside ${b[6]}`);
    if (moving) continue;

    const MET: SolidBox[] = (st.meters ?? []).map((m, j) => [m.p[0] - 0.12, m.p[0] + 0.12, m.p[1], m.p[1] + 1.45, m.p[2] - 0.1, m.p[2] + 0.1, "meter " + j]);
    const subjChars = new Set<number>();
    const single = s.sub.length === 1 && !s.sub[0].includes(":");

    for (const sub of s.sub) {
      const [k, arg] = sub.includes(":") ? sub.split(":") : ["char", sub];
      if (k === "char" || k === "arms" || k === "hand") {
        const i = findPerson(st.people, arg);
        if (i < 0) {
          add("MISS", `subject ${arg} not in staging`);
          continue;
        }
        const style = castMap.get(st.people[i].who);
        if (!style) continue;
        subjChars.add(i);
        const q = charPts(st.people[i], style, f, c.p, vel[i]);
        if (k === "hand") {
          const pts = [q.handR, ...(q.basket ? [q.basket] : [])];
          pts.map(P).forEach((n, j) => {
            if (!isIn(n)) add("CROP", `${arg} ${j ? "basket" : "hand"} out (${n.x.toFixed(2)},${n.y.toFixed(2)})`);
          });
          continue;
        }
        const face: [string, THREE.Vector3][] = [
          ["top", q.top],
          ["chin", q.chin],
          ["cheekL", q.cheekL],
          ["cheekR", q.cheekR],
          ["eyes", q.eyes],
          ["mouth", q.mouth],
        ];
        for (const [n, v] of face) {
          const pn = P(v);
          if (!s.ecu && !isIn(pn, n === "top" ? 0 : 0.01)) add("CROP", `${arg} ${n} out (${pn.x.toFixed(2)},${pn.y.toFixed(2)})`);
          else if (!s.ecu && n === "top" && pn.y > 0.95 && pn.z < 1) add("HEADROOM", `${arg} head top touches frame top (y=${pn.y.toFixed(2)})`);
        }
        if (k === "arms") {
          for (const [n, v] of [
            ["handL", q.handL],
            ["handR", q.handR],
          ] as [string, THREE.Vector3][]) {
            const pn = P(v);
            if (v.y < q.hips.y + 0.15) continue;
            if (!(pn.z < 1 && Math.abs(pn.x) < 1.15 && Math.abs(pn.y) < 1.05)) add("HANDS", `${arg} ${n} out (${pn.x.toFixed(2)},${pn.y.toFixed(2)})`);
          }
        }
        if (s.size === "FS" || s.size === "WS" || s.size === "EWS") {
          const pn = P(q.feet);
          if (!isIn(pn)) add("FEET", `${arg} feet out (${pn.x.toFixed(2)},${pn.y.toFixed(2)})`);
        }
        if (single && SINGLE_HW[s.size] && aspect < 0.8) {
          const w = Math.abs(P(q.cheekR).x - P(q.cheekL).x) / 2;
          const tgt = SINGLE_HW[s.size];
          if (w < tgt * 0.72 && !settling) add("SIZE", `${arg} head ${(w * 100).toFixed(0)}% < target ${(tgt * 100).toFixed(0)}%`);
          if (w > tgt * 1.5 && !s.ecu) add("SIZE", `${arg} head ${(w * 100).toFixed(0)}% > target ${(tgt * 100).toFixed(0)}%`);
          const cx = (P(q.cheekR).x + P(q.cheekL).x) / 2;
          if (Math.abs(cx - (s.sx ?? 0)) > 0.3) add("OFFC", `${arg} head centre x=${cx.toFixed(2)}`);
        }
        if ((s.size === "CU" || s.size === "MCU") && aspect < 0.8) {
          for (const [n, v] of [
            ["eyes", q.eyes],
            ["mouth", q.mouth],
          ] as [string, THREE.Vector3][]) {
            const y = P(v).y;
            if (y > -0.47 && y < -0.34) add("CAPT", `${arg} ${n} under caption (y=${y.toFixed(2)})`);
          }
        }
        for (const v of [q.eyes, q.head, q.cheekL.clone().lerp(q.head, 0.35), q.cheekR.clone().lerp(q.head, 0.35)]) {
          for (const b of [...SET, ...CARS, ...MET]) {
            if (!inside(V3v(st.people[i].p), b, 0.02) && segHits(c.p, v, b)) {
              add("OCCL", `${arg} face behind ${b[6]}`);
              break;
            }
          }
          (st.carts ?? []).forEach((ct, j) => {
            if (segHits(c.p, v, cartBoxOf(ct), 0.25)) add("OCCL", `${arg} face behind cart ${j}`);
          });
        }
        const ep = P(q.eyes);
        const dEye = q.eyes.distanceTo(c.p);
        st.people.forEach((o, j) => {
          if (j === i) return;
          const ost = castMap.get(o.who);
          if (!ost) return;
          const r = charPts(o, ost, f, c.p, vel[j]);
          if (r.head.distanceTo(c.p) > dEye - 0.15) return;
          const fw = new THREE.Vector3();
          cam.getWorldDirection(fw);
          if (r.head.clone().sub(c.p).dot(fw) < 0.2) return;
          const hc = P(r.head);
          const hl = P(r.cheekL);
          const hr = P(r.cheekR);
          const t = P(r.top);
          const ch = P(r.chin);
          const rxs = Math.abs(hr.x - hl.x) / 2;
          const rys = Math.max(1e-4, (t.y - ch.y) / 2);
          const inHead = hc.z < 1 && ((ep.x - hc.x) / Math.max(rxs, 1e-4)) ** 2 + ((ep.y - (t.y + ch.y) / 2) / rys) ** 2 < 1;
          const sh = P(r.shoulders);
          const hp = P(r.hips);
          const bw = rxs * 0.75;
          const inBody = sh.z < 1 && Math.abs(ep.x - (sh.x + hp.x) / 2) < bw && ep.y < sh.y && ep.y > hp.y - 0.05;
          const sp = (v: THREE.Vector3 | null | undefined) => (v ? Math.hypot(v.x, v.z) : 0);
          const movingP = sp(vel[j]) > 0.01 || sp(vel[i]) > 0.01;
          if (inHead || inBody) add(movingP ? "OCCLP" : "OCCL", `${arg} face behind ${o.who}${movingP ? " (passing)" : ""}`);
        });
      } else if (k === "car" || k === "meter") {
        const o = k === "car" ? (st.cars ?? [])[+arg] : (st.meters ?? [])[+arg];
        if (!o) {
          add("MISS", `${sub} missing`);
          continue;
        }
        const ctr = new THREE.Vector3(o.p[0], o.p[1] + (k === "car" ? 0.9 : 1.1), o.p[2]);
        const pn = P(ctr);
        if (!isIn(pn, 0.05)) add("CROP", `${sub} centre out`);
        if (!s.occOK) {
          for (const sb of [...SET, ...CARS.filter((b) => !inside(ctr, b, 0.3))]) {
            if (segHits(c.p, ctr, sb, 0.3)) {
              add("OCCL", `${sub} behind ${sb[6]}`);
              break;
            }
          }
        }
      } else if (k === "cart") {
        const j = +arg;
        const ct = (st.carts ?? [])[j];
        if (!ct) {
          add("MISS", `cart ${j} missing`);
          continue;
        }
        const ctr = new THREE.Vector3(ct.p[0], ct.p[1] + 0.6, ct.p[2]);
        if (!isIn(P(ctr))) add("CROP", `cart ${j} centre out`);
        for (const sb of SET) {
          if (segHits(c.p, ctr, sb, 0.3)) {
            add("OCCL", `cart ${j} behind ${sb[6]}`);
            break;
          }
        }
      } else {
        const [pp] = propBox(story.props, k, arg);
        const ctr = new THREE.Vector3(...pp);
        if (!isIn(P(ctr), 0.05)) add("CROP", `${sub} centre out`);
        for (const sb of [...SET, ...CARS.filter((b) => !inside(ctr, b, 0.3))]) {
          if (segHits(c.p, ctr, sb, 0.3)) {
            add("OCCL", `${sub} behind ${sb[6]}`);
            break;
          }
        }
      }
    }

    // Foreground non-subject person blocking subject
    st.people.forEach((o, j) => {
      if (subjChars.has(j) || o.bg) return;
      const ost = castMap.get(o.who);
      if (!ost) return;
      const r = charPts(o, ost, f, c.p, vel[j]);
      if (r.head.distanceTo(c.p) < 1.2) {
        const pn = P(r.head);
        if (pn.z < 1 && Math.abs(pn.x) < 0.7 && Math.abs(pn.y) < 0.8) add("FGBLOCK", `${o.who} right in front of lens`);
      }
    });
  }
  return out;
}
