// 3D articulated cardstock characters for papercraft-studio.
// Every limb, torso, cloak, and head is a flat laminated paper card spaced along local Z so no card EVER cuts into
// another (respecting SKILL.md section 8's "no card cuts into another, standing or walking" contract).
// Also supports laminated imageCard cutouts from extracted character sheets.
import * as THREE from "three";
import { staticFile } from "remotion";
import * as P2 from "./paperkit-2d.js";
import { hinge, imageCard, makeCard, type PaperHinge, type PaperTextureSet } from "./paperkit-3d.js";
import { PAPERCRAFT_T, PapercraftActorExpression, PapercraftActorPose, PapercraftActorSpec, PapercraftWorldPalette } from "./tokens";

export type BuiltPapercraftActor = {
  spec: PapercraftActorSpec;
  hingeHandle: PaperHinge;
  bodyRoot: THREE.Group;
  leftArm?: THREE.Group;
  rightArm?: THREE.Group;
  leftLeg?: THREE.Group;
  rightLeg?: THREE.Group;
  head?: THREE.Group;
  isCutout: boolean;
};

function drawFace(P: any, expr: PapercraftActorExpression, skin: string, hair: string, ink: string) {
  const { g, box } = P;
  const { x0, y0, w, h } = box;
  P.fill(skin);
  // Hair cap at top (y UP -> y0 + h*0.78..y0 + h)
  g.fillStyle = hair;
  g.fillRect(x0 + w * 0.08, y0 + h * 0.74, w * 0.84, h * 0.28);

  // Cheeks
  g.fillStyle = P2.rgba("#d96b52", 0.35);
  g.beginPath();
  g.ellipse(x0 + w * 0.25, y0 + h * 0.37, w * 0.09, h * 0.05, 0, 0, Math.PI * 2);
  g.ellipse(x0 + w * 0.75, y0 + h * 0.37, w * 0.09, h * 0.05, 0, 0, Math.PI * 2);
  g.fill();

  // Eyes
  g.fillStyle = ink;
  const eyeY = y0 + h * 0.5;
  if (expr === "determined") {
    g.beginPath();
    g.arc(x0 + w * 0.35, eyeY, w * 0.055, 0, Math.PI * 2);
    g.arc(x0 + w * 0.65, eyeY, w * 0.055, 0, Math.PI * 2);
    g.fill();
    g.strokeStyle = ink;
    g.lineWidth = Math.max(0.025, w * 0.035);
    g.beginPath();
    g.moveTo(x0 + w * 0.24, y0 + h * 0.63);
    g.lineTo(x0 + w * 0.44, y0 + h * 0.57);
    g.moveTo(x0 + w * 0.76, y0 + h * 0.63);
    g.lineTo(x0 + w * 0.56, y0 + h * 0.57);
    g.stroke();
  } else if (expr === "shocked") {
    g.beginPath();
    g.arc(x0 + w * 0.35, eyeY, w * 0.075, 0, Math.PI * 2);
    g.arc(x0 + w * 0.65, eyeY, w * 0.075, 0, Math.PI * 2);
    g.fill();
    g.fillStyle = "#fff7e8";
    g.beginPath();
    g.arc(x0 + w * 0.37, eyeY + h * 0.02, w * 0.025, 0, Math.PI * 2);
    g.arc(x0 + w * 0.67, eyeY + h * 0.02, w * 0.025, 0, Math.PI * 2);
    g.fill();
  } else {
    g.beginPath();
    g.arc(x0 + w * 0.35, eyeY, w * 0.055, 0, Math.PI * 2);
    g.arc(x0 + w * 0.65, eyeY, w * 0.055, 0, Math.PI * 2);
    g.fill();
  }

  // Mouth (lower third -> y0 + h*0.24..0.34)
  g.strokeStyle = ink;
  g.fillStyle = ink;
  g.lineWidth = Math.max(0.025, w * 0.035);
  g.lineCap = "round";
  if (expr === "happy") {
    g.beginPath();
    g.arc(x0 + w * 0.5, y0 + h * 0.32, w * 0.13, Math.PI + 0.15, -0.15);
    g.stroke();
  } else if (expr === "shocked") {
    g.beginPath();
    g.ellipse(x0 + w * 0.5, y0 + h * 0.27, w * 0.08, h * 0.07, 0, 0, Math.PI * 2);
    g.fill();
  } else if (expr === "worried") {
    g.beginPath();
    g.arc(x0 + w * 0.5, y0 + h * 0.22, w * 0.11, 0.3, Math.PI - 0.3);
    g.stroke();
  } else {
    g.beginPath();
    g.moveTo(x0 + w * 0.4, y0 + h * 0.29);
    g.lineTo(x0 + w * 0.6, y0 + h * 0.29);
    g.stroke();
  }
}

export function buildPapercraftActor(
  spec: PapercraftActorSpec,
  paper: PaperTextureSet,
  palette: PapercraftWorldPalette,
  loadedImages?: Map<string, HTMLImageElement>
): BuiltPapercraftActor {
  const H = (spec.height ?? PAPERCRAFT_T.heroHeight) * (spec.scale ?? 1);
  const ink = palette.ink || PAPERCRAFT_T.ink;
  const thickness = Math.max(0.055, H * 0.02);
  const edgeWidth = Math.max(0.04, H * 0.015);
  const rimLight: [number, number] = [-0.55, 0.83];

  const bodyRoot = new THREE.Group();

  // Optional laminated cutout image actor (e.g. from extract_cutouts.py)
  const img = spec.cutoutSrc ? loadedImages?.get(spec.cutoutSrc) ?? loadedImages?.get(staticFile(spec.cutoutSrc)) : undefined;
  if (img) {
    const cutout = imageCard(img, {
      height: H,
      paper,
      thickness,
      back: "mirror",
      rim: 0,
    });
    bodyRoot.add(cutout);
    const hingeHandle = hinge(bodyRoot, {
      at: new THREE.Vector3(spec.pos[0], spec.pos[1], spec.pos[2]),
      yaw: spec.yaw ?? 0,
      open: spec.preOpened ? 1 : 0,
      size: H,
    });
    return { spec, hingeHandle, bodyRoot, isCutout: true };
  }

  const tunic = spec.tunicColor ?? palette.primary;
  const cloak = spec.cloakColor ?? palette.accent;
  const hair = spec.hairColor ?? "#473022";
  const skin = spec.skinColor ?? "#f0cfb2";
  const expr = spec.expression ?? "neutral";

  const legH = H * 0.34;
  const legW = H * 0.14;
  const torsoH = H * 0.36;
  const torsoW = H * 0.38;
  const headSize = H * 0.28;
  const armH = H * 0.31;
  const armW = H * 0.11;

  // Z layers spaced well clear of thickness so NO card cuts into another!
  const dz = thickness * 1.45;

  // Legs (pivot at hip y = legH)
  const makeLeg = (zOff: number, seed: number) => {
    const g = new THREE.Group();
    g.position.set(0, legH, zOff);
    const legPts = P2.shape.roundedRect(legW, legH, legW * 0.3);
    // Shift down so pivot is at top (y = 0 at hip, bottom at -legH)
    const shifted: [number, number][] = legPts.map(([x, y]) => [x, y - legH]);
    const m = makeCard(shifted, {
      paper,
      thickness,
      edgeWidth,
      ink,
      seed,
      back: "mirror",
      folds: [],
      rimLight,
      paint: (P: any) => {
        P.fill(P2.shade(tunic, -0.35));
        P.g.fillStyle = ink;
        P.g.fillRect(P.box.x0 - 0.1, P.box.y0, P.box.w + 0.2, P.box.h * 0.32);
      },
    });
    g.add(m);
    return g;
  };
  const leftLeg = makeLeg(dz * 0.7, 101);
  const rightLeg = makeLeg(-dz * 0.7, 102);

  // Cloak card behind torso
  const cloakPts: [number, number][] = [
    [-torsoW * 0.56, 0],
    [torsoW * 0.56, 0],
    [torsoW * 0.4, torsoH * 1.04],
    [-torsoW * 0.4, torsoH * 1.04],
  ];
  const cloakCard = makeCard(cloakPts, {
    paper,
    thickness,
    edgeWidth,
    ink,
    seed: 103,
    back: "mirror",
    folds: [],
    rimLight,
    paint: (P: any) => {
      P.fill(cloak);
      P.g.fillStyle = P2.shade(cloak, 0.25);
      P.g.fillRect(P.box.x0 - 0.1, P.box.y0, P.box.w + 0.2, P.box.h * 0.16);
    },
  });
  cloakCard.position.set(0, legH * 0.88, -dz * 1.35);

  // Torso card (center Z = 0)
  const torsoPts: [number, number][] = [
    [-torsoW * 0.46, 0],
    [torsoW * 0.46, 0],
    [torsoW * 0.38, torsoH],
    [-torsoW * 0.38, torsoH],
  ];
  const torsoCard = makeCard(torsoPts, {
    paper,
    thickness,
    edgeWidth,
    ink,
    seed: 104,
    back: "mirror",
    folds: [],
    rimLight,
    paint: (P: any) => {
      P.fill(tunic);
      const { x0, y0, w, h } = P.box;
      // Belt & collar (y UP: y0 = waist, y0 + h = shoulders)
      P.g.fillStyle = ink;
      P.g.fillRect(x0 - 0.1, y0 + h * 0.24, w + 0.2, h * 0.12);
      P.g.fillStyle = cloak;
      P.g.fillRect(x0 + w * 0.36, y0 + h * 0.22, w * 0.28, h * 0.16);
      P.g.fillStyle = P2.shade(tunic, 0.28);
      P.g.fillRect(x0 + w * 0.28, y0 + h * 0.82, w * 0.44, h * 0.18);
    },
  });
  torsoCard.position.set(0, legH * 0.92, 0);

  // Arms (separated outward in Z so they never clip torso)
  const makeArm = (zOff: number, seed: number) => {
    const g = new THREE.Group();
    g.position.set(0, legH + torsoH * 0.86, zOff);
    const armPts = P2.shape.roundedRect(armW, armH, armW * 0.35).map(([x, y]): [number, number] => [x, y - armH]);
    const m = makeCard(armPts, {
      paper,
      thickness,
      edgeWidth,
      ink,
      seed,
      back: "mirror",
      folds: [],
      rimLight,
      paint: (P: any) => {
        P.fill(P2.shade(tunic, 0.12));
        P.g.fillStyle = skin;
        P.g.fillRect(P.box.x0 - 0.1, P.box.y0, P.box.w + 0.2, P.box.h * 0.28);
      },
    });
    g.add(m);
    return g;
  };
  const leftArm = makeArm(dz * 1.45, 105);
  const rightArm = makeArm(-dz * 1.45, 106);

  // Head card (mounted cleanly above torso)
  const headGroup = new THREE.Group();
  headGroup.position.set(0, legH + torsoH * 0.96, dz * 0.25);
  const headPts = P2.shape.roundedRect(headSize, headSize, headSize * 0.36);
  const headCard = makeCard(headPts, {
    paper,
    thickness,
    edgeWidth,
    ink,
    seed: 107,
    back: "mirror",
    folds: [],
    rimLight,
    paint: (P: any) => drawFace(P, expr, skin, hair, ink),
  });
  headGroup.add(headCard);

  // Optional hat card just in front of head
  if (spec.hat && spec.hat !== "none") {
    const hatPts: [number, number][] =
      spec.hat === "crown"
        ? [
            [-headSize * 0.42, 0],
            [headSize * 0.42, 0],
            [headSize * 0.46, headSize * 0.42],
            [headSize * 0.2, headSize * 0.2],
            [0, headSize * 0.48],
            [-headSize * 0.2, headSize * 0.2],
            [-headSize * 0.46, headSize * 0.42],
          ]
        : [
            [-headSize * 0.52, 0],
            [headSize * 0.52, 0],
            [headSize * 0.34, headSize * 0.42],
            [-headSize * 0.34, headSize * 0.42],
          ];
    const hatCard = makeCard(hatPts, {
      paper,
      thickness,
      edgeWidth,
      ink,
      seed: 108,
      back: "mirror",
      folds: [],
      rimLight,
      paint: (P: any) => {
        P.fill(spec.hat === "crown" ? "#e8b43c" : cloak);
      },
    });
    hatCard.position.set(0, headSize * 0.78, dz * 0.9);
    headGroup.add(hatCard);
  }

  bodyRoot.add(cloakCard, leftLeg, rightLeg, torsoCard, leftArm, rightArm, headGroup);

  const hingeHandle = hinge(bodyRoot, {
    at: new THREE.Vector3(spec.pos[0], spec.pos[1], spec.pos[2]),
    yaw: spec.yaw ?? 0,
    open: spec.preOpened ? 1 : 0,
    size: H,
  });

  return { spec, hingeHandle, bodyRoot, leftArm, rightArm, leftLeg, rightLeg, head: headGroup, isCutout: false };
}

/** Deterministically pose actor limbs & walk offset without any inter-card Z collisions. */
export function updatePapercraftActor(
  actor: BuiltPapercraftActor,
  localSec: number,
  shotStartSec: number
): void {
  const { spec, hingeHandle, bodyRoot, leftArm, rightArm, leftLeg, rightLeg, head } = actor;
  const pose: PapercraftActorPose = spec.pose ?? "idle";

  // Walk trajectory evaluation
  let x = spec.pos[0];
  let y = spec.pos[1];
  let z = spec.pos[2];
  let yaw = spec.yaw ?? 0;
  let isWalking = pose === "walk";

  if (spec.moveTo) {
    const t0 = spec.moveT0 ?? 0.2;
    const t1 = spec.moveT1 ?? Math.max(t0 + 1.5, 3.0);
    const u = Math.max(0, Math.min(1, (localSec - t0) / Math.max(0.1, t1 - t0)));
    const smoothU = u * u * (3 - 2 * u);
    x = spec.pos[0] + (spec.moveTo[0] - spec.pos[0]) * smoothU;
    y = spec.pos[1] + (spec.moveTo[1] - spec.pos[1]) * smoothU;
    z = spec.pos[2] + (spec.moveTo[2] - spec.pos[2]) * smoothU;
    const dx = spec.moveTo[0] - spec.pos[0];
    const dz = spec.moveTo[2] - spec.pos[2];
    if (Math.hypot(dx, dz) > 0.05) {
      // Keep card hero readable at 3/4 to camera (never edge-on sliver), facing left/right by scale.x
      const dirSign = dx >= 0 ? 1 : -1;
      yaw = THREE.MathUtils.clamp(Math.atan2(dx, Math.max(0.4, Math.abs(dz))), -0.45, 0.45) * dirSign;
      bodyRoot.scale.x = dirSign;
    }
    isWalking = u > 0.01 && u < 0.99;
  }

  hingeHandle.group.position.set(x, y, z);
  hingeHandle.group.rotation.y = yaw;

  const t = shotStartSec + localSec;
  const stride = isWalking ? Math.sin(t * 9.5) * 0.55 : 0;
  const bob = isWalking ? Math.abs(Math.sin(t * 9.5)) * 0.14 : Math.sin(t * 2.4) * 0.03;
  bodyRoot.position.y = bob;

  if (leftLeg && rightLeg && leftArm && rightArm && head) {
    leftLeg.rotation.z = stride;
    rightLeg.rotation.z = -stride;

    if (pose === "wave") {
      leftArm.rotation.z = 2.1 + Math.sin(t * 8.0) * 0.35;
      rightArm.rotation.z = -0.25;
      head.rotation.z = Math.sin(t * 3.0) * 0.06;
    } else if (pose === "point") {
      leftArm.rotation.z = 1.35;
      rightArm.rotation.z = -0.2;
      head.rotation.z = -0.05;
    } else if (pose === "shock") {
      leftArm.rotation.z = 2.4;
      rightArm.rotation.z = -2.4;
      head.rotation.z = 0.08 * Math.sin(t * 14);
    } else if (pose === "cheer") {
      leftArm.rotation.z = 2.55 + Math.sin(t * 9) * 0.2;
      rightArm.rotation.z = -2.55 - Math.sin(t * 9) * 0.2;
      head.rotation.z = Math.sin(t * 4.5) * 0.08;
    } else {
      leftArm.rotation.z = -stride * 0.8 + Math.sin(t * 2.2) * 0.05;
      rightArm.rotation.z = stride * 0.8 - Math.sin(t * 2.2) * 0.05;
      head.rotation.z = Math.sin(t * 1.9) * 0.035;
    }
  }
}
