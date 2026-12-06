// Flat 2D ink stickmen living in 3D space: cylindrical billboard, vector ShapeGeometry,
// rubber-hose quadratic Bezier limbs, screen-space outline clamping, Canvas2D expression swaps,
// light-direction crescent shading, and hidden shadow-caster cutout mesh.
import * as THREE from "three";
import { buildProp } from "./sets";
import {
  ActorInShot,
  BodyShape,
  BrowStyle,
  CastMemberSpec,
  EyeStyle,
  FaceExtra,
  HairStyle,
  hashStr,
  HatStyle,
  MouthStyle,
  mulberry32,
  PoseId,
  T,
} from "./tokens";

const faceTexCache = new Map<string, THREE.CanvasTexture>();

export type FaceState = {
  eyes: EyeStyle;
  brows: BrowStyle;
  mouth: MouthStyle;
  extras: FaceExtra[];
};

export type PoseRig = {
  bodyOffset: [number, number];
  bodyTilt: number;
  squash: number;
  headOffset: [number, number];
  headTilt: number;
  leftArm: { ctrl: [number, number]; end: [number, number] };
  rightArm: { ctrl: [number, number]; end: [number, number] };
  leftLeg: { ctrl: [number, number]; end: [number, number] };
  rightLeg: { ctrl: [number, number]; end: [number, number] };
};

const easeOutBack = (x: number) => {
  const c1 = 1.70158;
  const c3 = c1 + 1;
  return 1 + c3 * Math.pow(x - 1, 3) + c1 * Math.pow(x - 1, 2);
};

const lerp = (a: number, b: number, u: number) => a + (b - a) * u;
const lerp2 = (a: [number, number], b: [number, number], u: number): [number, number] => [lerp(a[0], b[0], u), lerp(a[1], b[1], u)];

/** Returns pose rig in H-units (head diameter H = 1.0; feet ground at y = 0, body center ~ 1.48 H, head center ~ 2.4 H). */
export function getPoseRig(pose: PoseId, bodyW = 0.9, bodyH = 1.0): PoseRig {
  const hw = bodyW * 0.46;
  const shY = bodyH * 0.34;
  const hipY = -bodyH * 0.46;

  const base: PoseRig = {
    bodyOffset: [0, 0],
    bodyTilt: 0,
    squash: 1,
    headOffset: [0, 0],
    headTilt: 0,
    leftArm: { ctrl: [-hw - 0.25, shY - 0.32], end: [-hw - 0.14, shY - 0.72] },
    rightArm: { ctrl: [hw + 0.25, shY - 0.32], end: [hw + 0.14, shY - 0.72] },
    leftLeg: { ctrl: [-0.22, hipY - 0.48], end: [-0.22, hipY - 0.98] },
    rightLeg: { ctrl: [0.22, hipY - 0.48], end: [0.22, hipY - 0.98] },
  };

  switch (pose) {
    case "hand-on-hip":
      return {
        ...base,
        bodyTilt: 0.03,
        leftArm: { ctrl: [-hw - 0.44, shY - 0.18], end: [-hw * 0.88, shY - 0.48] },
        rightArm: { ctrl: [hw + 0.44, shY - 0.18], end: [hw * 0.88, shY - 0.48] },
      };
    case "arms-crossed":
      return {
        ...base,
        leftArm: { ctrl: [-hw - 0.2, shY - 0.35], end: [0.28, shY - 0.28] },
        rightArm: { ctrl: [hw + 0.2, shY - 0.38], end: [-0.28, shY - 0.32] },
      };
    case "point":
      return {
        ...base,
        bodyTilt: -0.04,
        leftArm: { ctrl: [-hw - 0.38, shY - 0.22], end: [-hw * 0.85, shY - 0.5] },
        rightArm: { ctrl: [hw + 0.45, shY + 0.08], end: [hw + 0.85, shY + 0.22] },
      };
    case "shrug":
      return {
        ...base,
        headOffset: [0, -0.05],
        leftArm: { ctrl: [-hw - 0.34, shY - 0.28], end: [-hw - 0.54, shY + 0.16] },
        rightArm: { ctrl: [hw + 0.34, shY - 0.28], end: [hw + 0.54, shY + 0.16] },
      };
    case "wave":
      return {
        ...base,
        bodyTilt: -0.05,
        rightArm: { ctrl: [hw + 0.42, shY + 0.1], end: [hw + 0.46, shY + 0.65] },
      };
    case "facepalm":
      return {
        ...base,
        headTilt: 0.1,
        rightArm: { ctrl: [hw + 0.42, shY + 0.34], end: [0.02, bodyH * 0.45 + 0.46] },
      };
    case "lean-on-object":
      return {
        ...base,
        bodyTilt: 0.12,
        leftArm: { ctrl: [-hw - 0.35, shY - 0.15], end: [-hw - 0.55, shY - 0.48] },
        leftLeg: { ctrl: [-0.3, hipY - 0.45], end: [-0.12, hipY - 0.96] },
        rightLeg: { ctrl: [0.18, hipY - 0.48], end: [0.3, hipY - 0.98] },
      };
    case "sit":
      return {
        ...base,
        bodyOffset: [0, -0.45],
        leftLeg: { ctrl: [-0.24, hipY - 0.05], end: [-0.26, hipY - 0.68] },
        rightLeg: { ctrl: [0.24, hipY - 0.05], end: [0.26, hipY - 0.68] },
      };
    case "sit-on-edge":
      return {
        ...base,
        bodyOffset: [0, -0.35],
        leftArm: { ctrl: [-hw - 0.22, shY - 0.28], end: [-hw - 0.12, hipY - 0.06] },
        rightArm: { ctrl: [hw + 0.22, shY - 0.28], end: [hw + 0.12, hipY - 0.06] },
        leftLeg: { ctrl: [-0.18, hipY - 0.18], end: [-0.28, hipY - 0.78] },
        rightLeg: { ctrl: [0.18, hipY - 0.18], end: [0.28, hipY - 0.78] },
      };
    case "crawl":
      return {
        ...base,
        bodyOffset: [0, -0.9],
        bodyTilt: -1.15,
        headOffset: [0.12, 0.1],
        headTilt: 0.7,
        leftArm: { ctrl: [-0.2, shY - 0.4], end: [0.18, shY - 0.72] },
        rightArm: { ctrl: [0.28, shY - 0.36], end: [0.55, shY - 0.66] },
        leftLeg: { ctrl: [-0.35, hipY - 0.25], end: [-0.6, hipY - 0.55] },
        rightLeg: { ctrl: [-0.1, hipY - 0.2], end: [-0.35, hipY - 0.52] },
      };
    case "dig":
      return {
        ...base,
        bodyTilt: -0.14,
        leftArm: { ctrl: [-0.1, shY - 0.25], end: [0.32, shY - 0.32] },
        rightArm: { ctrl: [hw + 0.2, shY - 0.1], end: [0.35, shY - 0.56] },
        leftLeg: { ctrl: [-0.28, hipY - 0.45], end: [-0.32, hipY - 0.96] },
        rightLeg: { ctrl: [0.28, hipY - 0.45], end: [0.36, hipY - 0.96] },
      };
    case "carry-bag":
      return {
        ...base,
        bodyTilt: -0.05,
        leftArm: { ctrl: [-hw - 0.3, shY - 0.2], end: [-hw - 0.2, shY - 0.58] },
        rightArm: { ctrl: [hw + 0.35, shY - 0.15], end: [hw + 0.42, shY - 0.45] },
      };
    case "hold-phone":
      return {
        ...base,
        headTilt: -0.06,
        rightArm: { ctrl: [hw + 0.32, shY - 0.1], end: [0.25, shY + 0.08] },
      };
    case "drink":
      return {
        ...base,
        headTilt: 0.08,
        leftArm: { ctrl: [-hw - 0.35, shY - 0.12], end: [-0.08, shY + 0.18] },
        rightArm: { ctrl: [hw + 0.3, shY - 0.22], end: [hw * 0.85, shY - 0.52] },
      };
    case "sleep-float":
      return {
        ...base,
        bodyOffset: [0, 0.25],
        bodyTilt: 0.22,
        headTilt: -0.14,
        leftArm: { ctrl: [-hw - 0.4, shY + 0.08], end: [-hw - 0.55, shY - 0.25] },
        rightArm: { ctrl: [hw + 0.4, shY + 0.15], end: [hw + 0.58, shY - 0.18] },
        leftLeg: { ctrl: [-0.32, hipY - 0.38], end: [-0.45, hipY - 0.85] },
        rightLeg: { ctrl: [0.26, hipY - 0.42], end: [0.38, hipY - 0.88] },
      };
    case "jump-out-of-hole":
      return {
        ...base,
        bodyOffset: [0, 0.32],
        squash: 1.12,
        leftArm: { ctrl: [-hw - 0.35, shY + 0.2], end: [-hw - 0.45, shY + 0.65] },
        rightArm: { ctrl: [hw + 0.35, shY + 0.2], end: [hw + 0.45, shY + 0.65] },
        leftLeg: { ctrl: [-0.35, hipY - 0.25], end: [-0.42, hipY - 0.7] },
        rightLeg: { ctrl: [0.35, hipY - 0.25], end: [0.42, hipY - 0.7] },
      };
    case "dive-into-hole":
      return {
        ...base,
        bodyOffset: [0, 0.2],
        bodyTilt: 2.65,
        leftArm: { ctrl: [-hw - 0.2, shY + 0.3], end: [-0.18, shY + 0.72] },
        rightArm: { ctrl: [hw + 0.2, shY + 0.3], end: [0.18, shY + 0.72] },
        leftLeg: { ctrl: [-0.32, hipY - 0.32], end: [-0.52, hipY - 0.82] },
        rightLeg: { ctrl: [0.32, hipY - 0.32], end: [0.52, hipY - 0.82] },
      };
    case "shout-with-fist-up":
      return {
        ...base,
        bodyTilt: -0.06,
        headTilt: -0.1,
        leftArm: { ctrl: [-hw - 0.32, shY - 0.2], end: [-hw - 0.42, shY - 0.55] },
        rightArm: { ctrl: [hw + 0.38, shY + 0.25], end: [hw + 0.28, shY + 0.78] },
      };
    case "slam":
      return {
        ...base,
        bodyTilt: -0.12,
        headTilt: 0.08,
        leftArm: { ctrl: [-hw - 0.3, shY - 0.18], end: [-hw - 0.4, shY - 0.5] },
        rightArm: { ctrl: [hw + 0.44, shY + 0.04], end: [hw + 0.36, shY - 0.44] },
      };
    case "sit-raise":
      return {
        ...base,
        bodyOffset: [0, -0.42],
        bodyTilt: -0.06,
        headTilt: -0.08,
        leftArm: { ctrl: [-hw - 0.24, shY - 0.18], end: [-hw - 0.32, shY - 0.42] },
        rightArm: { ctrl: [hw + 0.42, shY + 0.28], end: [hw + 0.28, shY + 0.72] },
        leftLeg: { ctrl: [-0.24, hipY - 0.05], end: [-0.26, hipY - 0.68] },
        rightLeg: { ctrl: [0.24, hipY - 0.05], end: [0.26, hipY - 0.68] },
      };
    case "sit-slam":
      return {
        ...base,
        bodyOffset: [0, -0.42],
        bodyTilt: -0.1,
        headTilt: 0.06,
        leftArm: { ctrl: [-hw - 0.24, shY - 0.18], end: [-hw - 0.32, shY - 0.42] },
        rightArm: { ctrl: [hw + 0.36, shY + 0.08], end: [0.64, -0.06] },
        leftLeg: { ctrl: [-0.24, hipY - 0.05], end: [-0.26, hipY - 0.68] },
        rightLeg: { ctrl: [0.24, hipY - 0.05], end: [0.26, hipY - 0.68] },
      };
    case "peek-from-behind":
      return {
        ...base,
        bodyTilt: 0.24,
        headOffset: [0.14, 0],
        headTilt: 0.14,
        leftArm: { ctrl: [-hw - 0.2, shY - 0.1], end: [-hw - 0.45, shY + 0.1] },
      };
    case "sneak":
      return {
        ...base,
        bodyOffset: [0, -0.14],
        bodyTilt: -0.22,
        headTilt: 0.15,
        leftArm: { ctrl: [-hw - 0.26, shY - 0.15], end: [-hw - 0.45, shY - 0.32] },
        rightArm: { ctrl: [hw + 0.28, shY - 0.05], end: [hw + 0.5, shY - 0.18] },
        leftLeg: { ctrl: [-0.32, hipY - 0.32], end: [-0.42, hipY - 0.84] },
        rightLeg: { ctrl: [0.24, hipY - 0.28], end: [0.36, hipY - 0.82] },
      };
    default:
      return base;
  }
}

/** Crisp 512x512 face texture with expression swaps (zero tweening, instant swaps on key words). */
export function getFaceTexture(face: FaceState, sweatOffsetPx = 0): THREE.CanvasTexture {
  const key = JSON.stringify({ ...face, sw: Math.round(sweatOffsetPx) });
  const hit = faceTexCache.get(key);
  if (hit) return hit;

  const S = 512;
  const canvas = document.createElement("canvas");
  canvas.width = S;
  canvas.height = S;
  const ctx = canvas.getContext("2d")!;
  ctx.clearRect(0, 0, S, S);

  const ink = T.color.ink;
  ctx.strokeStyle = ink;
  ctx.fillStyle = ink;
  ctx.lineCap = "round";
  ctx.lineJoin = "round";

  // Blush
  if (face.extras.includes("blush")) {
    ctx.fillStyle = "rgba(242, 118, 134, 0.45)";
    ctx.beginPath();
    ctx.ellipse(135, 295, 36, 20, 0, 0, Math.PI * 2);
    ctx.ellipse(377, 295, 36, 20, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // Stress lines on forehead
  if (face.extras.includes("stress-lines")) {
    ctx.strokeStyle = ink;
    ctx.lineWidth = 8;
    for (const [x, y] of [
      [110, 120],
      [132, 108],
      [390, 115],
    ]) {
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x + 12, y + 24);
      ctx.stroke();
    }
  }

  // Bandit mask
  if (face.extras.includes("bandit-mask")) {
    ctx.fillStyle = "#2b282c";
    ctx.beginPath();
    ctx.roundRect(96, 178, 320, 96, 44);
    ctx.fill();
    ctx.fillStyle = "#fbfbf9";
    ctx.beginPath();
    ctx.ellipse(194, 226, 30, 22, 0, 0, Math.PI * 2);
    ctx.ellipse(318, 226, 30, 22, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // Eyes
  const eyePositions: [number, number][] = [
    [194, 226],
    [318, 226],
  ];
  for (let idx = 0; idx < 2; idx++) {
    const [ex, ey] = eyePositions[idx];
    ctx.strokeStyle = ink;
    ctx.fillStyle = ink;
    if (face.eyes === "dot") {
      ctx.beginPath();
      ctx.ellipse(ex, ey, 16, 21, 0, 0, Math.PI * 2);
      ctx.fill();
    } else if (face.eyes === "smug") {
      ctx.beginPath();
      ctx.ellipse(ex, ey + 6, 16, 15, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = T.color.headFill;
      ctx.fillRect(ex - 26, ey - 22, 52, 22);
      ctx.lineWidth = 10;
      ctx.beginPath();
      ctx.moveTo(ex - 24, ey);
      ctx.lineTo(ex + 24, ey);
      ctx.stroke();
    } else if (face.eyes === "wide") {
      ctx.fillStyle = "#f2f0ec";
      ctx.lineWidth = 14;
      ctx.beginPath();
      ctx.arc(ex, ey, 39, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = ink;
      ctx.beginPath();
      ctx.arc(ex, ey, 16, 0, Math.PI * 2);
      ctx.fill();
    } else if (face.eyes === "happy") {
      ctx.lineWidth = 13;
      ctx.beginPath();
      ctx.arc(ex, ey + 10, 24, Math.PI * 1.12, Math.PI * 1.88);
      ctx.stroke();
    } else if (face.eyes === "sleep") {
      ctx.lineWidth = 11;
      ctx.beginPath();
      ctx.arc(ex, ey - 4, 22, Math.PI * 0.15, Math.PI * 0.85);
      ctx.stroke();
    } else if (face.eyes === "squint") {
      ctx.lineWidth = 12;
      const dir = idx === 0 ? 1 : -1;
      ctx.beginPath();
      ctx.moveTo(ex - 22 * dir, ey - 14);
      ctx.lineTo(ex + 18 * dir, ey);
      ctx.lineTo(ex - 22 * dir, ey + 14);
      ctx.stroke();
    } else if (face.eyes === "side") {
      ctx.fillStyle = "#ffffff";
      ctx.lineWidth = 9;
      ctx.beginPath();
      ctx.ellipse(ex, ey, 24, 26, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = ink;
      ctx.beginPath();
      ctx.arc(ex + 9, ey, 10, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Brows
  ctx.strokeStyle = ink;
  ctx.lineWidth = 12;
  for (let idx = 0; idx < 2; idx++) {
    const [ex, ey] = eyePositions[idx];
    const by = ey - 54;
    const sgn = idx === 0 ? -1 : 1;
    ctx.beginPath();
    if (face.brows === "flat") {
      ctx.moveTo(ex - 24, by);
      ctx.lineTo(ex + 24, by);
    } else if (face.brows === "raised") {
      ctx.arc(ex, by + 12, 26, Math.PI * 1.15, Math.PI * 1.85);
    } else if (face.brows === "angry") {
      ctx.moveTo(ex - 24 * -sgn, by - 12);
      ctx.lineTo(ex + 24 * -sgn, by + 14);
    } else if (face.brows === "worried") {
      ctx.moveTo(ex - 24 * -sgn, by + 12);
      ctx.lineTo(ex + 24 * -sgn, by - 10);
    } else if (face.brows === "one-up") {
      const lift = idx === 1 ? -14 : 4;
      ctx.moveTo(ex - 24, by + lift);
      ctx.lineTo(ex + 24, by + lift * 0.4);
    }
    ctx.stroke();
  }

  // Glasses / Sunset Sunglasses
  if (face.extras.includes("glasses")) {
    ctx.strokeStyle = ink;
    ctx.lineWidth = 9;
    ctx.beginPath();
    ctx.arc(194, 226, 44, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(318, 226, 44, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(238, 226);
    ctx.lineTo(274, 226);
    ctx.stroke();
  }
  if (face.extras.includes("sunglasses") || face.extras.includes("sunglasses-sunset")) {
    const isSunset = face.extras.includes("sunglasses-sunset");
    const grad = ctx.createLinearGradient(0, 185, 0, 270);
    if (isSunset) {
      grad.addColorStop(0, "#1d3557");
      grad.addColorStop(0.5, "#457b9d");
      grad.addColorStop(0.7, "#f4a261");
      grad.addColorStop(1, "#e76f51");
    } else {
      grad.addColorStop(0, "#0f172a");
      grad.addColorStop(0.55, "#1e293b");
      grad.addColorStop(1, "#334155");
    }

    ctx.fillStyle = ink;
    ctx.beginPath();
    ctx.roundRect(128, 184, 114, 82, 16);
    ctx.roundRect(270, 184, 114, 82, 16);
    ctx.fill();
    ctx.fillRect(236, 198, 40, 14);

    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.roundRect(138, 194, 94, 62, 10);
    ctx.roundRect(280, 194, 94, 62, 10);
    ctx.fill();

    // Crisp diagonal lens sheen
    ctx.strokeStyle = isSunset ? "rgba(255,255,255,0.65)" : "rgba(255,255,255,0.32)";
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(152, 245);
    ctx.lineTo(182, 202);
    ctx.moveTo(294, 245);
    ctx.lineTo(324, 202);
    ctx.stroke();
  }

  // Stubble / Beard / Mustache
  if (face.extras.includes("stubble")) {
    ctx.fillStyle = "rgba(35,26,23,0.28)";
    const rng = mulberry32(41);
    for (let i = 0; i < 45; i++) {
      const x = 145 + rng() * 222;
      const y = 320 + rng() * 90;
      ctx.beginPath();
      ctx.arc(x, y, 2.5, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  if (face.extras.includes("beard")) {
    ctx.fillStyle = "#e6e4de";
    ctx.strokeStyle = ink;
    ctx.lineWidth = 9;
    ctx.beginPath();
    ctx.arc(256, 315, 118, 0.12 * Math.PI, 0.88 * Math.PI);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }
  if (face.extras.includes("mustache")) {
    ctx.fillStyle = "#6c6966";
    ctx.strokeStyle = ink;
    ctx.lineWidth = 8;
    ctx.beginPath();
    ctx.moveTo(188, 326);
    ctx.quadraticCurveTo(256, 286, 324, 326);
    ctx.quadraticCurveTo(256, 312, 188, 326);
    ctx.fill();
    ctx.stroke();
  }

  // Mouth
  const mx = 256;
  const my = 328;
  ctx.strokeStyle = ink;
  ctx.fillStyle = ink;
  ctx.lineWidth = 11;
  if (face.mouth === "line" || face.mouth === "talk-closed") {
    ctx.beginPath();
    ctx.moveTo(mx - 28, my);
    ctx.lineTo(mx + 28, my);
    ctx.stroke();
  } else if (face.mouth === "smirk") {
    ctx.beginPath();
    ctx.moveTo(mx - 28, my + 4);
    ctx.quadraticCurveTo(mx + 4, my + 10, mx + 34, my - 12);
    ctx.stroke();
  } else if (face.mouth === "o" || face.mouth === "talk-o") {
    ctx.fillStyle = "#3a1414";
    ctx.beginPath();
    ctx.ellipse(mx, my, 20, 24, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  } else if (face.mouth === "open-shout" || face.mouth === "talk-a") {
    ctx.fillStyle = "#3a1414";
    ctx.beginPath();
    ctx.moveTo(mx - 48, my - 10);
    ctx.lineTo(mx + 48, my - 10);
    ctx.quadraticCurveTo(mx + 48, my + 56, mx, my + 56);
    ctx.quadraticCurveTo(mx - 48, my + 56, mx - 48, my - 10);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = "#e05a68";
    ctx.beginPath();
    ctx.ellipse(mx, my + 34, 24, 14, 0, 0, Math.PI * 2);
    ctx.fill();
  } else if (face.mouth === "talk-e") {
    ctx.fillStyle = "#ffffff";
    ctx.beginPath();
    ctx.roundRect(mx - 38, my - 12, 76, 30, 12);
    ctx.fill();
    ctx.stroke();
  } else if (face.mouth === "grin-teeth") {
    ctx.fillStyle = "#ffffff";
    ctx.beginPath();
    ctx.roundRect(mx - 54, my - 18, 108, 44, 14);
    ctx.fill();
    ctx.stroke();
    ctx.lineWidth = 5;
    for (const gx of [-26, 0, 26]) {
      ctx.beginPath();
      ctx.moveTo(mx + gx, my - 16);
      ctx.lineTo(mx + gx, my + 24);
      ctx.stroke();
    }
    ctx.beginPath();
    ctx.moveTo(mx - 52, my + 4);
    ctx.lineTo(mx + 52, my + 4);
    ctx.stroke();
  } else if (face.mouth === "grimace") {
    ctx.fillStyle = "#ffffff";
    ctx.beginPath();
    ctx.roundRect(mx - 48, my - 10, 96, 36, 12);
    ctx.fill();
    ctx.stroke();
    ctx.lineWidth = 4;
    for (const gx of [-22, 0, 22]) {
      ctx.beginPath();
      ctx.moveTo(mx + gx, my - 8);
      ctx.lineTo(mx + gx, my + 24);
      ctx.stroke();
    }
  }

  // Pencil in mouth extra (long full-size pencil emerging out of right corner of the mouth past cheek)
  if (face.extras.includes("pencil-in-mouth")) {
    ctx.save();
    ctx.translate(mx + 26, my + 2);
    ctx.rotate(-0.18);
    ctx.strokeStyle = ink;
    ctx.lineWidth = 4.5;
    // Eraser & metal ferrule tucked right into corner of mouth
    ctx.fillStyle = "#f472b6";
    ctx.beginPath();
    ctx.roundRect(-8, -9, 14, 18, 4);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = "#cbd5e1";
    ctx.fillRect(6, -9, 16, 18);
    ctx.strokeRect(6, -9, 16, 18);
    // Long yellow hexagonal shaft extending clearly out beyond cheek
    ctx.fillStyle = "#facc15";
    ctx.fillRect(22, -9, 148, 18);
    ctx.strokeRect(22, -9, 148, 18);
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(22, -3);
    ctx.lineTo(170, -3);
    ctx.moveTo(22, 3);
    ctx.lineTo(170, 3);
    ctx.stroke();
    // Sharpened wood cone & dark graphite tip
    ctx.lineWidth = 4.5;
    ctx.fillStyle = "#f3d5a5";
    ctx.beginPath();
    ctx.moveTo(170, -9);
    ctx.lineTo(206, 0);
    ctx.lineTo(170, 9);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = ink;
    ctx.beginPath();
    ctx.moveTo(194, -3.5);
    ctx.lineTo(208, 0);
    ctx.lineTo(194, 3.5);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  // Sweat drop
  if (face.extras.includes("sweat-drop")) {
    const sy = 128 + (sweatOffsetPx % 80);
    ctx.fillStyle = "#7dd3fc";
    ctx.strokeStyle = ink;
    ctx.lineWidth = 8;
    ctx.beginPath();
    ctx.moveTo(395, sy - 26);
    ctx.quadraticCurveTo(424, sy + 14, 395, sy + 28);
    ctx.quadraticCurveTo(366, sy + 14, 395, sy - 26);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  faceTexCache.set(key, tex);
  return tex;
}

/** Creates a 2D closed THREE.Shape for bean / capsule / tall / pear / stocky body. */
function makeBodyShape(shapeType: BodyShape, w: number, h: number): THREE.Shape {
  const hw = w * 0.5;
  const hh = h * 0.5;
  const s = new THREE.Shape();
  if (shapeType === "pear") {
    s.moveTo(0, hh);
    s.bezierCurveTo(hw * 0.65, hh, hw * 0.82, hh * 0.2, hw, -hh * 0.55);
    s.bezierCurveTo(hw, -hh, hw * 0.4, -hh, 0, -hh);
    s.bezierCurveTo(-hw * 0.4, -hh, -hw, -hh, -hw, -hh * 0.55);
    s.bezierCurveTo(-hw * 0.82, hh * 0.2, -hw * 0.65, hh, 0, hh);
  } else if (shapeType === "bean") {
    const topW = hw * 0.84;
    const botW = hw * 1.04;
    s.moveTo(0, hh);
    s.bezierCurveTo(topW, hh, botW, hh * 0.25, botW, -hh * 0.45);
    s.bezierCurveTo(botW, -hh, botW * 0.35, -hh, 0, -hh);
    s.bezierCurveTo(-botW * 0.35, -hh, -botW, -hh, -botW, -hh * 0.45);
    s.bezierCurveTo(-botW, hh * 0.25, -topW, hh, 0, hh);
  } else {
    // capsule / tall / stocky rounded capsule
    const r = Math.min(hw, hh * 0.65);
    s.moveTo(-hw + r, hh);
    s.lineTo(hw - r, hh);
    s.quadraticCurveTo(hw, hh, hw, hh - r);
    s.lineTo(hw, -hh + r);
    s.quadraticCurveTo(hw, -hh, hw - r, -hh);
    s.lineTo(-hw + r, -hh);
    s.quadraticCurveTo(-hw, -hh, -hw, -hh + r);
    s.lineTo(-hw, hh - r);
    s.quadraticCurveTo(-hw, hh, -hw + r, hh);
  }
  return s;
}

/** Creates a 2D closed oval shape for the head (1.0 W x 0.92 H). */
function makeHeadShape(rx: number, ry: number): THREE.Shape {
  const s = new THREE.Shape();
  s.absellipse(0, 0, rx, ry, 0, Math.PI * 2, false, 0);
  return s;
}

/** Builds a thick 2D quadratic Bezier ribbon geometry (plus rounded caps) for rubber-hose limbs. */
function makeBezierLimbGeometry(
  root: [number, number],
  ctrl: [number, number],
  end: [number, number],
  halfThickness: number,
  segments = 14
): THREE.BufferGeometry {
  const pts: THREE.Vector2[] = [];
  for (let i = 0; i <= segments; i++) {
    const u = i / segments;
    const x = (1 - u) ** 2 * root[0] + 2 * (1 - u) * u * ctrl[0] + u * u * end[0];
    const y = (1 - u) ** 2 * root[1] + 2 * (1 - u) * u * ctrl[1] + u * u * end[1];
    pts.push(new THREE.Vector2(x, y));
  }
  const positions: number[] = [];
  const indices: number[] = [];
  for (let i = 0; i < pts.length; i++) {
    const prev = pts[Math.max(0, i - 1)];
    const next = pts[Math.min(pts.length - 1, i + 1)];
    const dx = next.x - prev.x;
    const dy = next.y - prev.y;
    const len = Math.hypot(dx, dy) || 1;
    const nx = (-dy / len) * halfThickness;
    const ny = (dx / len) * halfThickness;
    positions.push(pts[i].x + nx, pts[i].y + ny, 0);
    positions.push(pts[i].x - nx, pts[i].y - ny, 0);
    if (i > 0) {
      const b = (i - 1) * 2;
      indices.push(b, b + 1, b + 2, b + 1, b + 3, b + 2);
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

/** Creates a 2D outlined shape (fill mesh + scaled/offset ink outline mesh behind it). */
function makeOutlinedShape(
  shape: THREE.Shape,
  fillHex: string,
  inkHex: string,
  outlinePad: number,
  z = 0
): THREE.Group {
  const g = new THREE.Group();
  const fillGeo = new THREE.ShapeGeometry(shape, 28);
  const fillMat = new THREE.MeshBasicMaterial({ color: fillHex, side: THREE.DoubleSide });
  const fillMesh = new THREE.Mesh(fillGeo, fillMat);
  fillMesh.position.z = z;

  // Outline ring built by sampling shape perimeter and thickening outward
  const pts = shape.getPoints(48);
  const outShape = new THREE.Shape();
  let cx = 0;
  let cy = 0;
  for (const p of pts) {
    cx += p.x;
    cy += p.y;
  }
  cx /= pts.length || 1;
  cy /= pts.length || 1;
  pts.forEach((p, i) => {
    const vx = p.x - cx;
    const vy = p.y - cy;
    const len = Math.hypot(vx, vy) || 1;
    const ox = p.x + (vx / len) * outlinePad;
    const oy = p.y + (vy / len) * outlinePad;
    if (i === 0) outShape.moveTo(ox, oy);
    else outShape.lineTo(ox, oy);
  });
  outShape.closePath();

  const outGeo = new THREE.ShapeGeometry(outShape, 28);
  const outMat = new THREE.MeshBasicMaterial({ color: inkHex, side: THREE.DoubleSide });
  const outMesh = new THREE.Mesh(outGeo, outMat);
  outMesh.position.z = z - 0.004;

  g.add(outMesh, fillMesh);
  return g;
}

/** Thin dark ink accent stroke on top of hair fill for hand-drawn strand/parting detail. */
function makeHairInkStroke(points: Array<[number, number]>, thickness = 0.016, z = 0.025): THREE.Mesh {
  const curvePts: THREE.Vector2[] = [];
  if (points.length === 3) {
    for (let i = 0; i <= 12; i++) {
      const u = i / 12;
      const x = (1 - u) ** 2 * points[0][0] + 2 * (1 - u) * u * points[1][0] + u * u * points[2][0];
      const y = (1 - u) ** 2 * points[0][1] + 2 * (1 - u) * u * points[1][1] + u * u * points[2][1];
      curvePts.push(new THREE.Vector2(x, y));
    }
  } else {
    for (const [x, y] of points) curvePts.push(new THREE.Vector2(x, y));
  }
  const pos: number[] = [];
  const idx: number[] = [];
  for (let i = 0; i < curvePts.length; i++) {
    const prev = curvePts[Math.max(0, i - 1)];
    const next = curvePts[Math.min(curvePts.length - 1, i + 1)];
    const dx = next.x - prev.x;
    const dy = next.y - prev.y;
    const len = Math.hypot(dx, dy) || 1;
    const nx = (-dy / len) * thickness;
    const ny = (dx / len) * thickness;
    pos.push(curvePts[i].x + nx, curvePts[i].y + ny, 0);
    pos.push(curvePts[i].x - nx, curvePts[i].y - ny, 0);
    if (i > 0) {
      const b = (i - 1) * 2;
      idx.push(b, b + 1, b + 2, b + 1, b + 3, b + 2);
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  geo.setIndex(idx);
  const mesh = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color: T.color.ink, side: THREE.DoubleSide }));
  mesh.position.z = z;
  return mesh;
}

/** Builds sculpted 2D ink hair or hat vector group positioned relative to head center. */
function buildHairAndHat(
  hair: HairStyle,
  hairColor: string,
  hat: HatStyle,
  outlinePad: number
): THREE.Group {
  const g = new THREE.Group();

  if (hair === "tuft" || hair === "quiff") {
    // Swept-up front wave crest + tapered temple sides + inner ink sweep
    const sh = new THREE.Shape();
    sh.moveTo(-0.48, 0.08);
    sh.bezierCurveTo(-0.52, 0.36, -0.34, 0.56, -0.08, 0.56);
    sh.bezierCurveTo(0.08, 0.72, 0.38, 0.72, 0.42, 0.48);
    sh.bezierCurveTo(0.54, 0.38, 0.54, 0.16, 0.48, 0.04);
    sh.lineTo(0.41, 0.22);
    sh.bezierCurveTo(0.24, 0.34, 0.02, 0.32, -0.18, 0.26);
    sh.bezierCurveTo(-0.34, 0.22, -0.42, 0.26, -0.44, 0.08);
    sh.closePath();
    g.add(makeOutlinedShape(sh, hairColor, T.color.ink, outlinePad, 0.02));
    g.add(makeHairInkStroke([[-0.12, 0.38], [0.1, 0.56], [0.3, 0.48]], 0.013));
  } else if (hair === "side-part" || hair === "executive-part") {
    // Crisp asymmetrical swept part with notch & neat temple sideburns
    const sh = new THREE.Shape();
    sh.moveTo(-0.49, 0.05);
    sh.bezierCurveTo(-0.52, 0.38, -0.34, 0.54, -0.14, 0.52);
    sh.lineTo(-0.08, 0.42);
    sh.lineTo(-0.02, 0.54);
    sh.bezierCurveTo(0.24, 0.6, 0.52, 0.46, 0.5, 0.08);
    sh.lineTo(0.44, 0.22);
    sh.bezierCurveTo(0.25, 0.32, -0.02, 0.24, -0.12, 0.34);
    sh.bezierCurveTo(-0.28, 0.26, -0.4, 0.24, -0.44, 0.05);
    sh.closePath();
    g.add(makeOutlinedShape(sh, hairColor, T.color.ink, outlinePad, 0.02));
    g.add(makeHairInkStroke([[-0.08, 0.42], [0.16, 0.48], [0.38, 0.36]], 0.013));
  } else if (hair === "slick" || hair === "slick-pomp") {
    // Tall swept-back pompadour volume with twin ink sheen arcs
    const sh = new THREE.Shape();
    sh.moveTo(-0.48, 0.08);
    sh.bezierCurveTo(-0.5, 0.42, -0.26, 0.66, 0.04, 0.66);
    sh.bezierCurveTo(0.32, 0.66, 0.54, 0.44, 0.48, 0.08);
    sh.lineTo(0.42, 0.24);
    sh.bezierCurveTo(0.22, 0.38, -0.22, 0.38, -0.42, 0.24);
    sh.closePath();
    g.add(makeOutlinedShape(sh, hairColor, T.color.ink, outlinePad, 0.02));
    g.add(makeHairInkStroke([[-0.22, 0.46], [0.02, 0.58], [0.26, 0.46]], 0.013));
    g.add(makeHairInkStroke([[-0.12, 0.38], [0.06, 0.46], [0.22, 0.38]], 0.011));
  } else if (hair === "messy-crop") {
    // Textured layered fringe bangs + ruffled top crown
    const sh = new THREE.Shape();
    sh.moveTo(-0.5, 0.08);
    sh.bezierCurveTo(-0.52, 0.42, -0.25, 0.58, 0.0, 0.56);
    sh.bezierCurveTo(0.26, 0.58, 0.52, 0.42, 0.5, 0.08);
    sh.lineTo(0.4, 0.24);
    sh.lineTo(0.28, 0.16);
    sh.lineTo(0.14, 0.27);
    sh.lineTo(0.0, 0.17);
    sh.lineTo(-0.14, 0.27);
    sh.lineTo(-0.28, 0.17);
    sh.lineTo(-0.4, 0.25);
    sh.closePath();
    g.add(makeOutlinedShape(sh, hairColor, T.color.ink, outlinePad, 0.02));
    g.add(makeHairInkStroke([[-0.22, 0.42], [0.0, 0.48], [0.24, 0.4]], 0.012));
  } else if (hair === "bun" || hair === "top-knot") {
    // Swept hairline with parted front wisps + high knotted bun with wrap band
    const bunSh = new THREE.Shape();
    bunSh.absellipse(0.04, 0.62, 0.19, 0.16, 0, Math.PI * 2, false, 0);
    g.add(makeOutlinedShape(bunSh, hairColor, T.color.ink, outlinePad, 0.014));
    const band = new THREE.Shape();
    band.moveTo(-0.12, 0.48);
    band.quadraticCurveTo(0.04, 0.53, 0.2, 0.48);
    band.lineTo(0.18, 0.44);
    band.quadraticCurveTo(0.04, 0.48, -0.1, 0.44);
    band.closePath();
    g.add(makeOutlinedShape(band, "#d9342b", T.color.ink, outlinePad * 0.5, 0.017));

    const baseSh = new THREE.Shape();
    baseSh.moveTo(-0.49, 0.04);
    baseSh.bezierCurveTo(-0.5, 0.42, -0.22, 0.52, 0, 0.52);
    baseSh.bezierCurveTo(0.22, 0.52, 0.5, 0.42, 0.49, 0.04);
    baseSh.lineTo(0.42, 0.24);
    baseSh.bezierCurveTo(0.22, 0.34, 0.06, 0.28, 0, 0.22);
    baseSh.bezierCurveTo(-0.06, 0.28, -0.22, 0.34, -0.42, 0.24);
    baseSh.closePath();
    g.add(makeOutlinedShape(baseSh, hairColor, T.color.ink, outlinePad, 0.02));
  } else if (hair === "spiky" || hair === "spiky-layered") {
    // Dynamic asymmetrical spikes + temple fringe
    const sh = new THREE.Shape();
    sh.moveTo(-0.49, 0.06);
    sh.lineTo(-0.52, 0.34);
    sh.lineTo(-0.36, 0.36);
    sh.lineTo(-0.34, 0.62);
    sh.lineTo(-0.14, 0.48);
    sh.lineTo(0.02, 0.72);
    sh.lineTo(0.18, 0.48);
    sh.lineTo(0.4, 0.6);
    sh.lineTo(0.38, 0.36);
    sh.lineTo(0.52, 0.32);
    sh.lineTo(0.48, 0.06);
    sh.lineTo(0.38, 0.24);
    sh.lineTo(0.18, 0.32);
    sh.lineTo(0.0, 0.22);
    sh.lineTo(-0.18, 0.32);
    sh.lineTo(-0.38, 0.24);
    sh.closePath();
    g.add(makeOutlinedShape(sh, hairColor, T.color.ink, outlinePad, 0.02));
  } else if (hair === "buzz" || hair === "buzz-fade") {
    // Clean contoured close-cut hairline with subtle temple fade (never a flat semicircle)
    const sh = new THREE.Shape();
    sh.moveTo(-0.48, 0.14);
    sh.bezierCurveTo(-0.48, 0.42, -0.22, 0.5, 0, 0.5);
    sh.bezierCurveTo(0.22, 0.5, 0.48, 0.42, 0.48, 0.14);
    sh.lineTo(0.43, 0.25);
    sh.bezierCurveTo(0.28, 0.34, -0.28, 0.34, -0.43, 0.25);
    sh.closePath();
    g.add(makeOutlinedShape(sh, hairColor, T.color.ink, outlinePad, 0.018));
    g.add(makeHairInkStroke([[-0.22, 0.4], [0, 0.44], [0.22, 0.4]], 0.009));
  } else if (hair === "bob" || hair === "wavy-bob") {
    // Cheek-framing wavy side locks + parted bangs
    const sh = new THREE.Shape();
    sh.moveTo(-0.56, -0.24);
    sh.bezierCurveTo(-0.6, 0.08, -0.56, 0.44, -0.26, 0.53);
    sh.bezierCurveTo(-0.08, 0.56, 0.08, 0.56, 0.26, 0.53);
    sh.bezierCurveTo(0.56, 0.44, 0.6, 0.08, 0.56, -0.24);
    sh.bezierCurveTo(0.46, -0.18, 0.44, 0.02, 0.44, 0.22);
    sh.bezierCurveTo(0.24, 0.34, 0.08, 0.26, 0.02, 0.18);
    sh.bezierCurveTo(-0.06, 0.26, -0.24, 0.34, -0.44, 0.22);
    sh.bezierCurveTo(-0.44, 0.02, -0.46, -0.18, -0.56, -0.24);
    sh.closePath();
    g.add(makeOutlinedShape(sh, hairColor, T.color.ink, outlinePad, 0.02));
    g.add(makeHairInkStroke([[-0.5, 0.1], [-0.46, -0.05], [-0.48, -0.16]], 0.011));
    g.add(makeHairInkStroke([[0.5, 0.1], [0.46, -0.05], [0.48, -0.16]], 0.011));
  } else if (hair === "curly-top") {
    // Bouncy scalloped curl clouds along crown
    const sh = new THREE.Shape();
    sh.moveTo(-0.48, 0.12);
    sh.bezierCurveTo(-0.58, 0.28, -0.48, 0.46, -0.32, 0.46);
    sh.bezierCurveTo(-0.34, 0.64, -0.1, 0.68, 0.0, 0.56);
    sh.bezierCurveTo(0.1, 0.68, 0.34, 0.64, 0.32, 0.46);
    sh.bezierCurveTo(0.48, 0.46, 0.58, 0.28, 0.48, 0.12);
    sh.bezierCurveTo(0.32, 0.3, 0.14, 0.26, 0, 0.3);
    sh.bezierCurveTo(-0.14, 0.26, -0.32, 0.3, -0.48, 0.12);
    sh.closePath();
    g.add(makeOutlinedShape(sh, hairColor, T.color.ink, outlinePad, 0.02));
    g.add(makeHairInkStroke([[-0.22, 0.46], [-0.14, 0.52], [-0.06, 0.45]], 0.011));
    g.add(makeHairInkStroke([[0.06, 0.46], [0.16, 0.52], [0.24, 0.45]], 0.011));
  } else if (hair === "bald-shine") {
    // Smooth head with subtle comic crown shine arc
    g.add(makeHairInkStroke([[-0.22, 0.34], [-0.12, 0.4], [-0.02, 0.38]], 0.011, 0.015));
  }

  // Hats
  if (hat === "police-cap" || hat === "captain-cap") {
    const capCol = hat === "police-cap" ? "#3b434d" : "#24436e";
    const crown = new THREE.Shape();
    crown.moveTo(-0.5, 0.28);
    crown.lineTo(-0.54, 0.58);
    crown.quadraticCurveTo(0, 0.72, 0.54, 0.58);
    crown.lineTo(0.5, 0.28);
    crown.closePath();
    g.add(makeOutlinedShape(crown, capCol, T.color.ink, outlinePad, 0.032));

    const brim = new THREE.Shape();
    brim.moveTo(-0.52, 0.3);
    brim.quadraticCurveTo(0, 0.18, 0.52, 0.3);
    brim.lineTo(0.48, 0.36);
    brim.quadraticCurveTo(0, 0.27, -0.48, 0.36);
    brim.closePath();
    g.add(makeOutlinedShape(brim, "#181a1f", T.color.ink, outlinePad * 0.7, 0.038));

    const badge = new THREE.Shape();
    badge.absellipse(0, 0.47, 0.075, 0.085, 0, Math.PI * 2, false, 0);
    g.add(makeOutlinedShape(badge, "#f5c518", T.color.ink, outlinePad * 0.5, 0.042));
  } else if (hat === "beanie") {
    const sh = new THREE.Shape();
    sh.moveTo(-0.48, 0.2);
    sh.bezierCurveTo(-0.46, 0.65, 0.46, 0.65, 0.48, 0.2);
    sh.closePath();
    g.add(makeOutlinedShape(sh, "#4b7b99", T.color.ink, outlinePad, 0.032));
  } else if (hat === "hard-hat") {
    const sh = new THREE.Shape();
    sh.moveTo(-0.54, 0.24);
    sh.bezierCurveTo(-0.46, 0.68, 0.46, 0.68, 0.54, 0.24);
    sh.closePath();
    g.add(makeOutlinedShape(sh, "#f5c518", T.color.ink, outlinePad, 0.032));
  } else if (hat === "crown") {
    const sh = new THREE.Shape();
    sh.moveTo(-0.34, 0.38);
    sh.lineTo(-0.38, 0.68);
    sh.lineTo(-0.14, 0.52);
    sh.lineTo(0, 0.74);
    sh.lineTo(0.14, 0.52);
    sh.lineTo(0.38, 0.68);
    sh.lineTo(0.34, 0.38);
    sh.closePath();
    g.add(makeOutlinedShape(sh, "#f5c518", T.color.ink, outlinePad, 0.032));
  } else if (hat === "headlamp") {
    const strap = new THREE.Shape();
    strap.moveTo(-0.51, 0.22);
    strap.quadraticCurveTo(0, 0.34, 0.51, 0.22);
    strap.lineTo(0.5, 0.3);
    strap.quadraticCurveTo(0, 0.42, -0.5, 0.3);
    strap.closePath();
    g.add(makeOutlinedShape(strap, "#e9edf2", T.color.ink, outlinePad * 0.6, 0.032));
    const lamp = new THREE.Shape();
    lamp.absarc(0, 0.28, 0.09, 0, Math.PI * 2, false);
    g.add(makeOutlinedShape(lamp, "#7690a8", T.color.ink, outlinePad * 0.6, 0.038));
  } else if (hat === "headset") {
    const mic = new THREE.Shape();
    mic.moveTo(0.45, 0.02);
    mic.quadraticCurveTo(0.35, -0.22, 0.08, -0.22);
    mic.lineTo(0.08, -0.26);
    mic.quadraticCurveTo(0.39, -0.26, 0.49, 0.02);
    mic.closePath();
    g.add(makeOutlinedShape(mic, "#202226", T.color.ink, outlinePad * 0.4, 0.035));
    const ear = new THREE.Shape();
    ear.absellipse(0.48, 0.05, 0.09, 0.14, 0, Math.PI * 2, false, 0);
    g.add(makeOutlinedShape(ear, "#2d323a", T.color.ink, outlinePad * 0.6, 0.036));
  }

  return g;
}

function makeNameTagTexture(text: string): THREE.CanvasTexture {
  const canvas2 = document.createElement("canvas");
  canvas2.width = 256;
  canvas2.height = 96;
  const ctx = canvas2.getContext("2d")!;
  ctx.fillStyle = "#ebe6d8";
  ctx.fillRect(0, 0, 256, 96);
  ctx.strokeStyle = T.color.ink;
  ctx.lineWidth = 10;
  ctx.strokeRect(5, 5, 246, 86);
  ctx.fillStyle = T.color.ink;
  ctx.font = `900 44px ${T.font.sign}`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(text, 128, 48, 224);
  const tex = new THREE.CanvasTexture(canvas2);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Builds a complete deterministic flat-ink 2D stickman character group inside 3D space at time `shotLocalTime`.
 * Cylindrical-billboards around world Y toward `cameraPos`, aligns crescent shadow to `keyLightDir`,
 * tints by scene ambient, and includes a hidden cutout silhouette mesh for real cast shadows.
 */
export function buildStickmanActor(
  spec: CastMemberSpec,
  actor: ActorInShot,
  shotLocalTime: number,
  fps: number,
  frameIndex: number,
  cameraPos: THREE.Vector3,
  keyLightPos: THREE.Vector3,
  ambientTintHex: string,
  ambientStrength: number,
  rimColorHex?: string
): THREE.Group {
  const root = new THREE.Group();
  const H = 0.56; // 1 H in world meters -> total character height ~ 1.68 m (3 H)
  const scale = (actor.scale ?? 1.0) * H;

  const bodyW = spec.bodyW ?? (spec.body === "stocky" ? 1.0 : spec.body === "tall" ? 0.84 : 0.9);
  const bodyH = spec.bodyH ?? (spec.body === "tall" ? 1.24 : spec.body === "stocky" ? 0.84 : 0.98);
  const seed = hashStr(spec.id);

  // Determine actor world position (lerp toPos if walking/moving)
  const p = actor.toPos ? [lerp(actor.pos[0], actor.toPos[0], Math.min(1, shotLocalTime / 2.2)), lerp(actor.pos[1], actor.toPos[1], Math.min(1, shotLocalTime / 2.2)), lerp(actor.pos[2], actor.toPos[2], Math.min(1, shotLocalTime / 2.2))] : actor.pos;
  root.position.set(p[0], p[1], p[2]);

  // Cylindrical billboard around Y axis only (keeps character upright when camera tilts!)
  const dx = cameraPos.x - root.position.x;
  const dz = cameraPos.z - root.position.z;
  root.rotation.y = Math.atan2(dx, dz);

  // Screen-space clamped outline width (5..9 px at 1080w -> ~0.025..0.042 H)
  const dist = Math.max(1.0, Math.hypot(dx, cameraPos.y - (root.position.y + 1.2 * scale), dz));
  const outlinePad = THREE.MathUtils.clamp(0.024 * (dist / 2.8), 0.022, 0.044);
  const limbHalf = THREE.MathUtils.clamp(0.03 * (dist / 2.8), 0.024, 0.046);

  // Resolve pose-to-pose with snap (3-5 frames easeOutBack)
  let activePose: PoseId = actor.pose ?? "stand";
  let prevPose: PoseId = activePose;
  let poseBlend = 1;
  let impactSquash = 1;
  if (actor.poses && actor.poses.length > 0) {
    const sorted = [...actor.poses].sort((a, b) => a.at - b.at);
    for (let i = 0; i < sorted.length; i++) {
      if (shotLocalTime >= sorted[i].at) {
        prevPose = i > 0 ? sorted[i - 1].pose : activePose;
        activePose = sorted[i].pose;
        const dtFrames = (shotLocalTime - sorted[i].at) * fps;
        poseBlend = dtFrames < T.motion.poseSnapFrames ? easeOutBack(dtFrames / T.motion.poseSnapFrames) : 1;
        if (sorted[i].squash && dtFrames < 4) {
          impactSquash = lerp(sorted[i].squash!, 1.0, dtFrames / 4);
        }
      }
    }
  }

  // Hold-and-hit freeze on punchline
  let actingTime = shotLocalTime;
  if (actor.punchHoldAt !== undefined && shotLocalTime >= actor.punchHoldAt) {
    const holdDur = T.motion.holdPunchFrames / fps;
    if (shotLocalTime < actor.punchHoldAt + holdDur) {
      actingTime = actor.punchHoldAt;
    } else {
      actingTime = shotLocalTime - holdDur;
    }
  }

  const rigA = getPoseRig(prevPose, bodyW, bodyH);
  const rigB = getPoseRig(activePose, bodyW, bodyH);
  const rig: PoseRig = {
    bodyOffset: lerp2(rigA.bodyOffset, rigB.bodyOffset, poseBlend),
    bodyTilt: lerp(rigA.bodyTilt, rigB.bodyTilt, poseBlend),
    squash: lerp(rigA.squash, rigB.squash, poseBlend) * impactSquash,
    headOffset: lerp2(rigA.headOffset, rigB.headOffset, poseBlend),
    headTilt: lerp(rigA.headTilt, rigB.headTilt, poseBlend),
    leftArm: { ctrl: lerp2(rigA.leftArm.ctrl, rigB.leftArm.ctrl, poseBlend), end: lerp2(rigA.leftArm.end, rigB.leftArm.end, poseBlend) },
    rightArm: { ctrl: lerp2(rigA.rightArm.ctrl, rigB.rightArm.ctrl, poseBlend), end: lerp2(rigA.rightArm.end, rigB.rightArm.end, poseBlend) },
    leftLeg: { ctrl: lerp2(rigA.leftLeg.ctrl, rigB.leftLeg.ctrl, poseBlend), end: lerp2(rigA.leftLeg.end, rigB.leftLeg.end, poseBlend) },
    rightLeg: { ctrl: lerp2(rigA.rightLeg.ctrl, rigB.rightLeg.ctrl, poseBlend), end: lerp2(rigA.rightLeg.end, rigB.rightLeg.end, poseBlend) },
  };

  // Idle life (breathing + subtle head bob + blink every ~3s)
  const phase = (seed % 100) * 0.06;
  const breath = 1 + Math.sin(actingTime * Math.PI * 0.8 + phase) * 0.015;
  const headBob = Math.sin(actingTime * 2.4 + phase) * 0.012;
  const squashY = rig.squash * breath;
  const squashX = 1 / Math.sqrt(Math.max(0.75, squashY));

  // Walk cycle (12-frame bouncy pendulum)
  if (actor.walkCycle) {
    const cyc = (actingTime * fps) / 12 * Math.PI * 2;
    const sw = Math.sin(cyc) * 0.35;
    rig.bodyOffset[1] += Math.abs(Math.sin(cyc)) * 0.05;
    rig.leftLeg.end[0] += sw;
    rig.leftLeg.end[1] += Math.max(0, Math.cos(cyc)) * 0.14;
    rig.rightLeg.end[0] -= sw;
    rig.rightLeg.end[1] += Math.max(0, -Math.cos(cyc)) * 0.14;
    rig.leftArm.end[0] -= sw * 0.65;
    rig.rightArm.end[0] += sw * 0.65;
  }

  // Zero-G float
  if (actor.zeroG) {
    rig.bodyOffset[0] += Math.sin(actingTime * 1.1 + phase) * 0.08;
    rig.bodyOffset[1] += Math.cos(actingTime * 0.9 + phase) * 0.1 + 0.18;
    rig.bodyTilt += Math.sin(actingTime * 0.8 + phase) * 0.08;
  }

  // Resolve face state + blink + lip-flap
  let face: FaceState = {
    eyes: "dot",
    brows: "flat",
    mouth: "line",
    extras: [...(spec.defaultExtras ?? [])],
  };
  if (actor.faces && actor.faces.length > 0) {
    const sortedFaces = [...actor.faces].sort((a, b) => a.at - b.at);
    for (const fc of sortedFaces) {
      if (shotLocalTime >= fc.at) {
        if (fc.eyes) face.eyes = fc.eyes;
        if (fc.brows) face.brows = fc.brows;
        if (fc.mouth) face.mouth = fc.mouth;
        if (fc.extras) face.extras = [...fc.extras];
      }
    }
  }
  // Blink every ~3.1 s for 2 frames
  const blinkCycle = Math.floor((frameIndex + (seed % 70)) % 95);
  if (blinkCycle < 2 && face.eyes !== "wide" && face.eyes !== "sleep") {
    face.eyes = "sleep";
  }
  // Lip-flap during quoted talk ranges (8-10 changes/sec)
  if (actor.talkRanges) {
    for (const [ts, te] of actor.talkRanges) {
      if (shotLocalTime >= ts && shotLocalTime <= te) {
        const shapes: MouthStyle[] = ["talk-a", "talk-e", "talk-o", "talk-closed"];
        const idx = Math.floor((shotLocalTime - ts) * 9) % shapes.length;
        face.mouth = shapes[idx];
      }
    }
  }

  // Compute scene light tinting (never turns black: max 35% drop)
  const tintCol = new THREE.Color(ambientTintHex);
  const tintFactor = THREE.MathUtils.clamp(ambientStrength, 0.65, 1.0);
  const applyTint = (hex: string) => {
    const c = new THREE.Color(hex);
    c.lerp(c.clone().multiply(tintCol), 0.55);
    c.multiplyScalar(tintFactor);
    return `#${c.getHexString()}`;
  };

  // Compute key-light horizontal direction in character local space for crescent shadow
  const toLight = keyLightPos.clone().sub(root.position);
  const rightVec = new THREE.Vector3(1, 0, 0).applyAxisAngle(new THREE.Vector3(0, 1, 0), root.rotation.y);
  const lightSide = toLight.dot(rightVec) >= 0 ? 1 : -1;

  // Assembly group scaled by H
  const charG = new THREE.Group();
  charG.scale.set(scale * (actor.flipX ? -1 : 1), scale, scale);
  // Base y: leg length (~0.98) + half body (~0.48) => body center around 1.44 H
  const bodyCenterY = 1.44 + rig.bodyOffset[1];
  const bodyCenterX = rig.bodyOffset[0];

  const bodyRig = new THREE.Group();
  bodyRig.position.set(bodyCenterX, bodyCenterY, 0);
  bodyRig.rotation.z = rig.bodyTilt;
  bodyRig.scale.set(squashX, squashY, 1);

  // Legs (attached under body)
  const hipY = -bodyH * 0.45;
  const legPairs: Array<[[number, number], { ctrl: [number, number]; end: [number, number] }]> = [
    [[-0.2, hipY], rig.leftLeg],
    [[0.2, hipY], rig.rightLeg],
  ];
  for (const [rootPt, limb] of legPairs) {
    const legGeo = makeBezierLimbGeometry(rootPt, limb.ctrl, limb.end, limbHalf);
    const legMesh = new THREE.Mesh(legGeo, new THREE.MeshBasicMaterial({ color: T.color.ink, side: THREE.DoubleSide }));
    legMesh.position.z = -0.015;
    bodyRig.add(legMesh);

    // Rounded nub foot pointing sideways
    const footSh = new THREE.Shape();
    const footDir = limb.end[0] >= 0 ? 1 : -1;
    footSh.absellipse(limb.end[0] + footDir * 0.055, limb.end[1], 0.09, 0.036, 0, Math.PI * 2, false, 0);
    const footMesh = new THREE.Mesh(new THREE.ShapeGeometry(footSh, 12), new THREE.MeshBasicMaterial({ color: T.color.ink, side: THREE.DoubleSide }));
    footMesh.position.z = -0.014;
    bodyRig.add(footMesh);
  }

  // Body (outlined shape + vertical gradient & crescent shading)
  const bodyShape = makeBodyShape(spec.body ?? "bean", bodyW, bodyH);
  const bodyColor = applyTint(spec.color);
  const bodyMeshGroup = makeOutlinedShape(bodyShape, bodyColor, T.color.ink, outlinePad, 0);
  bodyRig.add(bodyMeshGroup);

  // Subtle body shadow crescent on side away from key light
  const shadowC = new THREE.Mesh(
    new THREE.ShapeGeometry(bodyShape, 24),
    new THREE.MeshBasicMaterial({ color: "#1c1f35", transparent: true, opacity: 0.14, side: THREE.DoubleSide })
  );
  shadowC.scale.set(0.82, 0.94, 1);
  shadowC.position.set(-lightSide * 0.08, -0.03, 0.004);
  bodyRig.add(shadowC);

  // Optional rim light stroke
  if (rimColorHex) {
    const rimMesh = new THREE.Mesh(
      new THREE.ShapeGeometry(bodyShape, 20),
      new THREE.MeshBasicMaterial({ color: rimColorHex, transparent: true, opacity: 0.35, side: THREE.DoubleSide })
    );
    rimMesh.scale.set(1.03, 1.02, 1);
    rimMesh.position.set(0, -0.02, -0.002);
    bodyRig.add(rimMesh);
  }

  // Outfit details (buttons, collar, nametag, tie, gold chain)
  const dets = spec.outfitDetails ?? ["collar", "buttons"];
  if (dets.includes("collar")) {
    const colSh = new THREE.Shape();
    colSh.moveTo(-0.14, bodyH * 0.44);
    colSh.lineTo(0, bodyH * 0.25);
    colSh.lineTo(0.14, bodyH * 0.44);
    colSh.closePath();
    const colM = new THREE.Mesh(new THREE.ShapeGeometry(colSh), new THREE.MeshBasicMaterial({ color: "#fbfbf9", side: THREE.DoubleSide }));
    colM.position.z = 0.008;
    bodyRig.add(colM);
  }
  if (dets.includes("tie")) {
    const tieSh = new THREE.Shape();
    tieSh.moveTo(-0.04, bodyH * 0.34);
    tieSh.lineTo(0.04, bodyH * 0.34);
    tieSh.lineTo(0.06, -0.02);
    tieSh.lineTo(0, -0.1);
    tieSh.lineTo(-0.06, -0.02);
    tieSh.closePath();
    const tieM = new THREE.Mesh(new THREE.ShapeGeometry(tieSh), new THREE.MeshBasicMaterial({ color: "#203354", side: THREE.DoubleSide }));
    tieM.position.z = 0.01;
    bodyRig.add(tieM);
  }
  if (dets.includes("buttons")) {
    for (let bi = 0; bi < 3; bi++) {
      const btn = new THREE.Mesh(
        new THREE.CircleGeometry(0.026, 12),
        new THREE.MeshBasicMaterial({ color: T.color.ink, side: THREE.DoubleSide })
      );
      btn.position.set(0, bodyH * 0.16 - bi * 0.14, 0.01);
      bodyRig.add(btn);
    }
  }
  if (dets.includes("belt")) {
    const beltM = new THREE.Mesh(
      new THREE.PlaneGeometry(bodyW * 0.96, 0.08),
      new THREE.MeshBasicMaterial({ color: T.color.ink, side: THREE.DoubleSide })
    );
    beltM.position.set(0, -bodyH * 0.28, 0.01);
    bodyRig.add(beltM);
    const buckle = new THREE.Mesh(
      new THREE.PlaneGeometry(0.14, 0.09),
      new THREE.MeshBasicMaterial({ color: "#d5dce6", side: THREE.DoubleSide })
    );
    buckle.position.set(0, -bodyH * 0.28, 0.012);
    bodyRig.add(buckle);
  }
  if (dets.includes("gold-chain")) {
    const chain = new THREE.Mesh(
      new THREE.TorusGeometry(0.18, 0.025, 8, 20, Math.PI),
      new THREE.MeshBasicMaterial({ color: "#f5c518" })
    );
    chain.rotation.z = Math.PI;
    chain.position.set(0, bodyH * 0.34, 0.011);
    bodyRig.add(chain);
    const med = new THREE.Mesh(new THREE.CircleGeometry(0.08, 16), new THREE.MeshBasicMaterial({ color: "#f5c518" }));
    med.position.set(0, bodyH * 0.11, 0.012);
    bodyRig.add(med);
  }
  if (spec.nametag) {
    const nt = new THREE.Mesh(
      new THREE.PlaneGeometry(0.32, 0.11),
      new THREE.MeshBasicMaterial({ map: makeNameTagTexture(spec.nametag), side: THREE.DoubleSide })
    );
    nt.position.set(bodyW * 0.18, bodyH * 0.22, 0.012);
    bodyRig.add(nt);
  }

  // Arms + dot hands + 1-of-1 tiny 2px white highlight spark on dot hands + optional heldProp!
  // Raised/gesture hands sit in front of head/facePlane (z = 0.048 > 0.028) so eyes never draw over hands.
  const shY = bodyH * 0.32;
  const hw = bodyW * 0.44;
  const armEntries: Array<{ side: "left" | "right"; root: [number, number]; limb: { ctrl: [number, number]; end: [number, number] } }> = [
    { side: "left", root: [-hw, shY], limb: rig.leftArm },
    { side: "right", root: [hw, shY], limb: rig.rightArm },
  ];
  for (const { side, root: armRoot, limb } of armEntries) {
    const inFrontOfFace =
      limb.end[1] > bodyH * 0.42 ||
      activePose === "facepalm" ||
      activePose === "hold-phone" ||
      activePose === "drink" ||
      activePose === "shout-with-fist-up" ||
      activePose === "slam" ||
      activePose === "sit-raise" ||
      activePose === "sit-slam";
    const armZ = inFrontOfFace ? 0.046 : 0.018;

    const armGeo = makeBezierLimbGeometry(armRoot, limb.ctrl, limb.end, limbHalf);
    const armMesh = new THREE.Mesh(armGeo, new THREE.MeshBasicMaterial({ color: T.color.ink, side: THREE.DoubleSide }));
    armMesh.position.z = armZ;
    bodyRig.add(armMesh);

    const isFacepalmHand = activePose === "facepalm" && side === "right";
    const hand = new THREE.Mesh(
      isFacepalmHand ? new THREE.CircleGeometry(0.088, 16) : new THREE.CircleGeometry(0.062, 16),
      new THREE.MeshBasicMaterial({ color: T.color.ink, side: THREE.DoubleSide })
    );
    if (isFacepalmHand) hand.scale.set(1.15, 0.88, 1);
    hand.position.set(limb.end[0], limb.end[1], armZ + 0.002);
    bodyRig.add(hand);

    // House signature touch: tiny white highlight spark on dot hand
    const spark = new THREE.Mesh(
      new THREE.CircleGeometry(0.015, 8),
      new THREE.MeshBasicMaterial({ color: "#ffffff", side: THREE.DoubleSide })
    );
    spark.position.set(limb.end[0] - 0.018, limb.end[1] + 0.02, armZ + 0.004);
    bodyRig.add(spark);

    // Optional prop attached directly to this hand (briefcase, gavel slam, boarding-pass, letter, etc.)
    const hp = actor.heldProp;
    if (hp && (hp.hand ?? "right") === side) {
      const propGroup = buildProp(
        {
          type: hp.type,
          pos: [0, 0, 0],
          label: hp.type === "gavel" ? "hand-held" : hp.label,
          color: hp.color,
          heroOutline: true,
        },
        shotLocalTime,
        frameIndex
      );
      const hpScale = hp.scale ?? (hp.type === "briefcase" ? 1.35 : hp.type === "gavel" ? 1.35 : 1.08);
      propGroup.scale.setScalar(hpScale);
      if (hp.type === "briefcase") {
        const swing = actor.walkCycle ? Math.sin((actingTime * fps) / 12 * Math.PI * 2) * 0.14 : 0;
        propGroup.position.set(limb.end[0], limb.end[1] - 0.34 * hpScale, armZ + 0.008);
        propGroup.rotation.z = swing;
      } else if (hp.type === "gavel") {
        let slamRot = 0.35;
        if (hp.slamAt !== undefined) {
          const dt = shotLocalTime - hp.slamAt;
          if (dt < -0.1) slamRot = 0.35;
          else if (dt < 0) slamRot = lerp(0.35, -1.32, (dt + 0.1) / 0.1);
          else if (dt < 0.14) slamRot = lerp(-1.32, -1.24, dt / 0.14);
          else slamRot = -1.28;
        }
        propGroup.position.set(limb.end[0], limb.end[1], armZ + 0.014);
        propGroup.rotation.z = slamRot;
        propGroup.rotation.y = 0.14;
      } else {
        propGroup.position.set(limb.end[0] + (side === "right" ? 0.18 : -0.18), limb.end[1] - 0.12, armZ + 0.012);
        propGroup.rotation.z = side === "right" ? -0.08 : 0.08;
      }
      bodyRig.add(propGroup);
    }
  }

  // Head (overlaps top of body by ~10%)
  const headGroup = new THREE.Group();
  headGroup.position.set(rig.headOffset[0], bodyH * 0.45 + 0.41 + rig.headOffset[1] + headBob, 0.016);
  headGroup.rotation.z = rig.headTilt;

  const headShape = makeHeadShape(0.5, 0.46);
  const headFill = applyTint(T.color.headFill);
  const headBase = makeOutlinedShape(headShape, headFill, T.color.ink, outlinePad, 0);
  headGroup.add(headBase);

  // Soft shading crescent on side away from key light
  const crescent = new THREE.Mesh(
    new THREE.RingGeometry(0.32, 0.48, 28, 1, lightSide > 0 ? Math.PI * 0.65 : -Math.PI * 0.35, Math.PI * 0.72),
    new THREE.MeshBasicMaterial({ color: T.color.headShadow, transparent: true, opacity: 0.48, side: THREE.DoubleSide })
  );
  crescent.scale.set(1.0, 0.92, 1);
  crescent.position.z = 0.004;
  headGroup.add(crescent);

  // Face expression layer
  const sweatShift = (frameIndex * 4) % 80;
  const faceTex = getFaceTexture(face, sweatShift);
  const facePlane = new THREE.Mesh(
    new THREE.PlaneGeometry(0.92, 0.92),
    new THREE.MeshBasicMaterial({ map: faceTex, transparent: true, side: THREE.DoubleSide, depthWrite: false })
  );
  facePlane.position.z = 0.012;
  headGroup.add(facePlane);

  // Hair + Hat
  headGroup.add(buildHairAndHat(spec.hair ?? "tuft", spec.hairColor ?? "#6b4a2e", spec.hat ?? "none", outlinePad));

  bodyRig.add(headGroup);
  charG.add(bodyRig);

  // Hidden duplicate silhouette mesh for real 3D cast shadows (stick legs included!)
  const shadowGroup = charG.clone();
  shadowGroup.traverse((obj) => {
    if ((obj as THREE.Mesh).isMesh) {
      const m = obj as THREE.Mesh;
      m.castShadow = true;
      m.receiveShadow = false;
      m.material = new THREE.MeshBasicMaterial({ color: 0x000000, colorWrite: false, depthWrite: false, side: THREE.DoubleSide });
    }
  });
  // Slightly behind main mesh so it casts shadow without self-blocking
  shadowGroup.position.z = -0.02;

  root.add(charG);
  root.add(shadowGroup);
  return root;
}
