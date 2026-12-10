// ToonWorld check/gates: hard pre-render gates (LOGIC, FLOOR, CAMIN, CAMFACE, CROP, OCCL, FGBLOCK) + camera telemetry
import * as THREE from "three";
import { applyCam, buildCastMap, camAt, charPts, DEFAULT_ASPECT } from "../camera/camera";
import { oldF, totalFrames } from "../core/clock";
import { velocities } from "../core/staging";
import type { ToonWorldStory } from "../types";
import { checkFraming } from "./check_framing";
import { checkLogic } from "./check_logic";

const HARD = ["LOGIC", "FLOOR", "CAMIN", "CAMFACE", "CROP", "OCCL", "FGBLOCK"];
type G = { kind: string; key: string; f: number; msg: string };

export type ToonWorldGateResult = {
  passed: boolean;
  hard: number;
  waived: number;
  warnings: number;
  movingPct: number;
  lines: string[];
};

export function runToonWorldGates(story: ToonWorldStory, aspect = DEFAULT_ASPECT): ToonWorldGateResult {
  const out: G[] = [];
  const tot = totalFrames(story.timeline);
  const castMap = buildCastMap(story);

  for (const i of checkLogic(story)) out.push({ kind: "LOGIC", key: i.shot, f: i.f, msg: i.msg });

  const cam = new THREE.PerspectiveCamera(40, aspect, 0.05, 80);
  let prevPos: THREE.Vector3 | null = null;
  let movingFrames = 0;

  for (let fr = 0; fr < tot; fr++) {
    const rt = fr / 30;
    const f = oldF(story.timeline, rt);
    const st = story.stage(f);
    const vel = velocities(story, f, st);
    const c = camAt(story, rt, aspect);
    applyCam(cam, c);

    if (prevPos && c.p.distanceTo(prevPos) > 0.0008) movingFrames++;
    prevPos = c.p.clone();

    st.people.forEach((p, i) => {
      if (!p.inCar && !p.sit && p.p[1] < -0.02) {
        out.push({ kind: "FLOOR", key: c.key, f: fr, msg: `${p.who} sunk y=${p.p[1].toFixed(2)}` });
      }
      if (p.bg && Math.abs(p.p[0] - c.p.x) > 32) return;
      const style = castMap.get(p.who);
      if (!style) return;
      const q = charPts(p, style, f, c.p, vel[i]);
      if (q.basket && q.basket.y < -0.04) {
        out.push({ kind: "FLOOR", key: c.key, f: fr, msg: `${p.who} basket sinks into floor (y=${q.basket.y.toFixed(2)})` });
      }
      const d = q.head.distanceTo(c.p);
      const n = q.head.clone().project(cam);
      if (d < 0.45 && n.z < 1 && Math.abs(n.x) < 1.3 && Math.abs(n.y) < 1.3) {
        out.push({ kind: "CAMFACE", key: c.key, f: fr, msg: `camera ${d.toFixed(2)} m from ${p.who}'s head` });
      }
    });
    (st.carts ?? []).forEach((k, j) => {
      if (k.p[1] < -0.02) out.push({ kind: "FLOOR", key: c.key, f: fr, msg: `cart ${j} y=${k.p[1].toFixed(2)}` });
    });
    (st.cars ?? []).forEach((k, j) => {
      if (k.p[1] < -0.02) out.push({ kind: "FLOOR", key: c.key, f: fr, msg: `car ${j} y=${k.p[1].toFixed(2)}` });
    });
  }

  for (const i of checkFraming(story, 2, aspect)) out.push({ kind: i.kind, key: i.key, f: i.f, msg: i.msg });

  const waivers = story.waivers ?? [];
  const waived = (g: G) => waivers.some((w) => w.key === g.key && w.kind === g.kind);
  const groups = new Map<string, G[]>();
  for (const g of out) {
    const k = `${g.kind} ${g.key}`;
    if (!groups.has(k)) groups.set(k, []);
    groups.get(k)!.push(g);
  }
  let hard = 0;
  let wv = 0;
  let soft = 0;
  const lines: string[] = [];
  for (const [k, l] of groups) {
    const g = l[0];
    const isHard = HARD.includes(g.kind);
    const w = isHard && waived(g);
    if (isHard && !w) hard += l.length;
    else if (w) wv += l.length;
    else soft += l.length;
    lines.push(`${isHard ? (w ? "WAIVED" : "FAIL  ") : "warn  "} ${k.padEnd(22)} x${String(l.length).padStart(3)}  f${l[0].f}-${l[l.length - 1].f}  ${g.msg}`);
  }
  lines.sort();
  const movingPct = tot > 1 ? Number(((movingFrames / (tot - 1)) * 100).toFixed(1)) : 100;
  return { passed: hard === 0, hard, waived: wv, warnings: soft, movingPct, lines };
}
