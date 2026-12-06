import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import {
  addBoxInkOutline,
  addInkEdges,
  addInkOutline,
  drawCharacterFace,
  FaceOpts,
  texBreakerLabel,
  texBrickWall,
  texCalligraphy,
  texCeilingGrid,
  texClockFace,
  texDoorSign,
  texEmptyDeskTop,
  texFloorTiles,
  texHazardRing,
  texKeyFob,
  texPhoneDeposit,
  texSignPlaque,
  texTorsoSuit,
  texTwilightSky,
  texVolumetricBeam,
  texWallArt,
  texWoodPanel,
  toonMat,
} from "./threeShaders";

export type RoomMood3D = "isolation" | "study" | "hallway" | "office";

export type PropColorOpts = {
  color?: THREE.ColorRepresentation;
  accentColor?: THREE.ColorRepresentation;
  secondaryColor?: THREE.ColorRepresentation;
  label?: string;
};

/** 1-of-1 signature touch: subtle 1-frame ink outline "boil" (+0..0.6% scale jitter every 3 frames) on hero props. */
export function applyHeroInkBoil(obj: THREE.Object3D, frameIndex: number, amp = 0.006) {
  const step = Math.floor(frameIndex / 3);
  const jx = 1 + Math.abs(Math.sin(step * 12.9898)) * amp;
  const jy = 1 + Math.abs(Math.cos(step * 78.233)) * amp;
  obj.traverse((child) => {
    const m = child as THREE.Mesh;
    if (m.isMesh && m.material && !Array.isArray(m.material) && m.material.side === THREE.BackSide) {
      if (!m.userData.baseOutlineScale) {
        m.userData.baseOutlineScale = m.scale.clone();
      }
      const b = m.userData.baseOutlineScale as THREE.Vector3;
      m.scale.set(b.x * jx, b.y * jy, b.z * jx);
    }
  });
}

/** Builds a 3D enclosed room (floor, ceiling, left/right/back walls) with optional real doorway cutout. */
export function createRoom3D(
  mood: RoomMood3D,
  w = 12,
  h = 6.5,
  d = 12,
  opts?: { doorOpening?: { x: number; w: number; h: number } }
): THREE.Group {
  const g = new THREE.Group();
  const wallTex =
    mood === "isolation"
      ? texBrickWall("#90c688", "#72aa6d", "rgba(22,48,26,0.28)", 4, 3)
      : mood === "study"
      ? texWoodPanel("#987c6c", "#7a6254", 3, 1)
      : mood === "hallway"
      ? texBrickWall("#4869b0", "#3a5696", "rgba(18,28,60,0.24)", 4, 3)
      : texBrickWall("#e8eef6", "#cdd8e8", "rgba(40,60,90,0.14)", 4, 3);

  const floorTex =
    mood === "isolation"
      ? texFloorTiles("#7992aa", "#647b93", "rgba(18,28,42,0.26)", 6, 6)
      : mood === "study"
      ? texFloorTiles("#4c6e63", "#416056", "rgba(6,28,18,0.18)", 6, 6)
      : mood === "hallway"
      ? texFloorTiles("#3e5fa3", "#324f8c", "rgba(160,195,255,0.20)", 6, 6)
      : texFloorTiles("#194ed2", "#133eb0", "rgba(255,255,255,0.12)", 6, 6);

  const ceilTex = texCeilingGrid(mood === "hallway" ? "#4b69a8" : "#dde5ee", mood === "hallway" ? "rgba(18,28,60,0.26)" : "rgba(40,58,86,0.24)", 5, 5);

  const floor = new THREE.Mesh(new THREE.PlaneGeometry(w, d), toonMat(0xffffff, { map: floorTex }));
  floor.rotation.x = -Math.PI / 2;
  floor.receiveShadow = true;
  g.add(floor);

  const ceil = new THREE.Mesh(new THREE.PlaneGeometry(w, d), toonMat(0xffffff, { map: ceilTex }));
  ceil.rotation.x = Math.PI / 2;
  ceil.position.y = h;
  g.add(ceil);

  const doorOp = opts?.doorOpening;
  if (doorOp) {
    // Frame back wall around doorway cutout so outer corridor & walking characters never clip through a solid wall
    const leftEdge = -w / 2;
    const rightEdge = w / 2;
    const dx0 = doorOp.x - doorOp.w / 2;
    const dx1 = doorOp.x + doorOp.w / 2;
    const segs: [number, number, number, number][] = [];
    if (dx0 > leftEdge + 0.05) segs.push([(leftEdge + dx0) / 2, h / 2, dx0 - leftEdge, h]);
    if (rightEdge > dx1 + 0.05) segs.push([(dx1 + rightEdge) / 2, h / 2, rightEdge - dx1, h]);
    if (h > doorOp.h + 0.05) segs.push([doorOp.x, (h + doorOp.h) / 2, doorOp.w, h - doorOp.h]);
    for (const [sx, sy, sw, sh] of segs) {
      const p = new THREE.Mesh(new THREE.PlaneGeometry(sw, sh), toonMat(0xffffff, { map: wallTex }));
      p.position.set(sx, sy, -d / 2);
      p.receiveShadow = true;
      p.userData.qaType = "wall";
      g.add(p);
    }
  } else {
    const back = new THREE.Mesh(new THREE.PlaneGeometry(w, h), toonMat(0xffffff, { map: wallTex }));
    back.position.set(0, h / 2, -d / 2);
    back.receiveShadow = true;
    g.add(back);
  }

  const left = new THREE.Mesh(new THREE.PlaneGeometry(d, h), toonMat(0xffffff, { map: wallTex }));
  left.rotation.y = Math.PI / 2;
  left.position.set(-w / 2, h / 2, 0);
  left.receiveShadow = true;
  g.add(left);

  const right = new THREE.Mesh(new THREE.PlaneGeometry(d, h), toonMat(0xffffff, { map: wallTex }));
  right.rotation.y = -Math.PI / 2;
  right.position.set(w / 2, h / 2, 0);
  right.receiveShadow = true;
  g.add(right);

  // Dado trim line + baseboard + corner ink lines along walls (split back wall around doorway if open)
  const trimCol = mood === "hallway" ? 0x4cc9a4 : mood === "study" ? 0xb58d69 : 0x3b6948;
  const backSegs: [number, number][] = doorOp
    ? [
        ...((doorOp.x - doorOp.w / 2) > -w / 2 + 0.08
          ? [[(-w / 2 + (doorOp.x - doorOp.w / 2)) / 2, (doorOp.x - doorOp.w / 2) - (-w / 2)] as [number, number]]
          : []),
        ...((w / 2) > (doorOp.x + doorOp.w / 2) + 0.08
          ? [[((doorOp.x + doorOp.w / 2) + w / 2) / 2, w / 2 - (doorOp.x + doorOp.w / 2)] as [number, number]]
          : []),
      ]
    : [[0, w]];

  const wallRuns: [number, number, number, number][] = [
    ...backSegs.map(([bx, blen]) => [bx, -d / 2 + 0.02, 0, blen] as [number, number, number, number]),
    [-w / 2 + 0.02, 0, Math.PI / 2, d],
    [w / 2 - 0.02, 0, -Math.PI / 2, d],
  ];
  for (const [px, pz, ry, len] of wallRuns) {
    const trim = new THREE.Mesh(new THREE.BoxGeometry(len, 0.08, 0.04), toonMat(trimCol));
    trim.position.set(px, 2.2, pz);
    trim.rotation.y = ry;
    addBoxInkOutline(trim, 0.012);
    g.add(trim);

    const base = new THREE.Mesh(new THREE.BoxGeometry(len, 0.14, 0.05), toonMat(mood === "study" ? 0x6b381b : trimCol));
    base.position.set(px, 0.07, pz);
    base.rotation.y = ry;
    addBoxInkOutline(base, 0.012);
    g.add(base);
  }
  for (const cx of [-w / 2 + 0.02, w / 2 - 0.02]) {
    const corner = new THREE.Mesh(new THREE.BoxGeometry(0.035, h, 0.035), new THREE.MeshBasicMaterial({ color: 0x0f1218 }));
    corner.position.set(cx, h / 2, -d / 2 + 0.02);
    g.add(corner);
  }

  return g;
}

/** 3D AlarmButton with beveled pedestal, hazard-striped collar, glowing red dome, and front plaque. */
export function createAlarmButton3D(main = "FIRE", sub = "EMPLOYEE") {
  const g = new THREE.Group();
  const base = new THREE.Mesh(new THREE.BoxGeometry(1.18, 0.34, 0.94), toonMat(0x3e4c66));
  base.position.y = 0.17;
  base.castShadow = true;
  base.receiveShadow = true;
  addBoxInkOutline(base, 0.022);
  addInkEdges(base);
  g.add(base);

  const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.38, 0.05, 28), toonMat(0xffffff, { map: texHazardRing() }));
  collar.position.y = 0.36;
  addInkOutline(collar, 1.05);
  g.add(collar);

  const domePivot = new THREE.Group();
  domePivot.position.y = 0.36;
  const dome = new THREE.Mesh(
    new THREE.SphereGeometry(0.24, 24, 16, 0, Math.PI * 2, 0, Math.PI * 0.56),
    toonMat(0xc81e1e, { emissive: 0x3b0707, emissiveIntensity: 0.1 })
  );
  dome.scale.set(1, 0.95, 1);
  addInkOutline(dome, 1.07);
  domePivot.add(dome);

  // Glossy specular highlights
  const spec = new THREE.Mesh(new THREE.SphereGeometry(0.052, 12, 12), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.85, toneMapped: false }));
  spec.position.set(-0.08, 0.16, 0.1);
  domePivot.add(spec);
  const specSm = new THREE.Mesh(new THREE.SphereGeometry(0.022, 10, 10), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.78, toneMapped: false }));
  specSm.position.set(-0.02, 0.19, 0.08);
  domePivot.add(specSm);

  const glow = new THREE.PointLight(0xdc2626, 0.25, 2.5);
  glow.position.set(0, 0.55, 0.18);
  domePivot.add(glow);
  g.add(domePivot);

  const plaque = new THREE.Mesh(new THREE.PlaneGeometry(0.92, 0.25), toonMat(0xffffff, { map: texSignPlaque(main, sub, "#f3c969", "#b91c1c") }));
  plaque.position.set(0, 0.17, 0.475);
  g.add(plaque);

  return { group: g, domePivot, glow, plaque };
}

/** 3D foreground stick arm + mallet with gold band. */
export function createMalletArm3D() {
  const pivot = new THREE.Group();
  const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 1.35, 12), toonMat(0x161922));
  arm.rotation.z = Math.PI / 2;
  arm.position.set(-0.68, 0, 0);
  addInkOutline(arm, 1.12);
  pivot.add(arm);

  const head = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.34, 18), toonMat(0x161922));
  head.position.set(-1.34, 0, 0);
  addInkOutline(head, 1.08);
  pivot.add(head);

  const band = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.08, 14), toonMat(0xf59e0b));
  band.rotation.z = Math.PI / 2;
  band.position.set(-1.22, 0, 0);
  pivot.add(band);

  return pivot;
}

/** 3D Office/Study Desk with legs, drawers, blotter or masking-tape empty top, and TO DO tray. */
export function createDesk3D(variant: "study" | "emptyRoom" = "emptyRoom", opts?: PropColorOpts) {
  const g = new THREE.Group();
  const w = variant === "study" ? 2.8 : 2.3;
  const d = variant === "study" ? 1.45 : 1.1;
  const h = 0.88;

  const topMap = variant === "emptyRoom" ? texEmptyDeskTop() : undefined;
  const topCol = opts?.color ?? (variant === "study" ? 0x9c6e50 : 0xffffff);
  const top = new THREE.Mesh(new THREE.BoxGeometry(w, 0.09, d), toonMat(topCol, { map: topMap }));
  top.position.y = h;
  top.castShadow = true;
  top.receiveShadow = true;
  top.userData.qaType = "obstacle";
  top.userData.qaName = variant === "study" ? "studyDeskTop" : "emptyDeskTop";
  addBoxInkOutline(top, 0.018);
  addInkEdges(top);
  g.add(top);

  if (variant === "study") {
    const blotter = new THREE.Mesh(new THREE.BoxGeometry(1.75, 0.022, 0.96), toonMat(0x487062));
    blotter.position.set(0, h + 0.052, 0);
    blotter.receiveShadow = true;
    addBoxInkOutline(blotter, 0.012);
    g.add(blotter);
  } else {
    // Blue TO DO tray with readable front "TO DO" label + geometric spiderweb + thin S-curve unplugged cable + 3-prong plug
    const tray = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.14, 0.36), toonMat(0x2563eb));
    tray.position.set(0.46, h + 0.11, 0.08);
    addBoxInkOutline(tray, 0.014);
    g.add(tray);

    const todoPlaque = new THREE.Mesh(
      new THREE.PlaneGeometry(0.38, 0.11),
      toonMat(0xffffff, { map: texSignPlaque("TO DO", "", "#f8fafc", "#1d4ed8") })
    );
    todoPlaque.position.set(0.46, h + 0.115, 0.264);
    g.add(todoPlaque);

    // Real geometric spiderweb (radial spokes + 3 concentric web rings) on upper-right tray corner
    const webMat = new THREE.MeshBasicMaterial({ color: 0xf8fafc, transparent: true, opacity: 0.94 });
    const addStrand = (a: THREE.Vector3, b: THREE.Vector3, rad = 0.0055) => {
      const dir = new THREE.Vector3().subVectors(b, a);
      const len = dir.length();
      if (len < 0.001) return;
      const seg = new THREE.Mesh(new THREE.CylinderGeometry(rad, rad, len, 6), webMat);
      seg.position.copy(a).addScaledVector(dir, 0.5);
      seg.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize());
      g.add(seg);
    };
    const hub = new THREE.Vector3(0.68, h + 0.21, -0.08);
    const rimPts = [
      new THREE.Vector3(0.30, h + 0.19, -0.08),
      new THREE.Vector3(0.34, h + 0.19, 0.10),
      new THREE.Vector3(0.46, h + 0.19, 0.24),
      new THREE.Vector3(0.62, h + 0.19, 0.25),
      new THREE.Vector3(0.70, h + 0.18, 0.12),
    ];
    rimPts.forEach((rp) => addStrand(hub, rp, 0.0055));
    for (const frac of [0.38, 0.68, 0.95]) {
      for (let i = 0; i < rimPts.length - 1; i++) {
        const pA = hub.clone().lerp(rimPts[i], frac);
        const pB = hub.clone().lerp(rimPts[i + 1], frac);
        addStrand(pA, pB, 0.0045);
      }
    }

    // Thin natural unplugged cable lying flush on desk top with soft S-curve, visible hanging slack & 3-prong plug
    const cordMat = toonMat(0x1e293b);
    const cordPts = [
      new THREE.Vector3(-0.08, h + 0.053, -0.24),
      new THREE.Vector3(-0.18, h + 0.053, -0.04),
      new THREE.Vector3(-0.14, h + 0.053, 0.20),
      new THREE.Vector3(-0.24, h + 0.053, 0.42),
      new THREE.Vector3(-0.27, h + 0.051, 0.56),
      new THREE.Vector3(-0.26, h - 0.14, 0.63),
      new THREE.Vector3(-0.19, h - 0.34, 0.60),
      new THREE.Vector3(-0.25, 0.35, 0.62),
      new THREE.Vector3(-0.24, 0.27, 0.61),
    ];
    const cordCurve = new THREE.CatmullRomCurve3(cordPts, false, "catmullrom", 0.45);
    const cordGeo = new THREE.TubeGeometry(cordCurve, 44, 0.0095, 8, false);
    const cordMesh = new THREE.Mesh(cordGeo, cordMat);
    addInkOutline(cordMesh, 0.004);
    g.add(cordMesh);

    const plugBody = new THREE.Mesh(new THREE.BoxGeometry(0.088, 0.105, 0.062), toonMat(0x334155));
    plugBody.position.set(-0.24, 0.22, 0.61);
    plugBody.rotation.set(0.08, 0.28, -0.14);
    addBoxInkOutline(plugBody, 0.011);
    g.add(plugBody);
    for (const [px, pz] of [
      [-0.022, 0.008],
      [0.022, 0.008],
      [0, -0.016],
    ] as const) {
      const prong = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.058, 0.014), toonMat(0xe2e8f0));
      prong.position.set(px, -0.072, pz);
      addBoxInkOutline(prong, 0.004);
      plugBody.add(prong);
    }
  }

  // Left leg (flush beneath desktop slab so outlines never z-fight)
  const legH = h - 0.045;
  const leg = new THREE.Mesh(new THREE.BoxGeometry(0.1, legH, d * 0.82), toonMat(opts?.secondaryColor ?? (variant === "study" ? 0x874c27 : 0x334155)));
  leg.position.set(-w / 2 + 0.14, legH / 2, 0);
  leg.castShadow = true;
  leg.userData.qaType = "obstacle";
  leg.userData.qaName = "deskLeg";
  addBoxInkOutline(leg, 0.015);
  g.add(leg);

  // Right drawer pedestal (flush beneath desktop slab)
  const ped = new THREE.Mesh(new THREE.BoxGeometry(0.56, legH, d * 0.86), toonMat(opts?.accentColor ?? opts?.secondaryColor ?? (variant === "study" ? 0x94532b : 0x475569)));
  ped.position.set(w / 2 - 0.32, legH / 2, 0);
  ped.castShadow = true;
  ped.userData.qaType = "obstacle";
  ped.userData.qaName = "deskPedestal";
  addBoxInkOutline(ped, 0.015);
  g.add(ped);

  g.userData.surfaceY = variant === "study" ? h + 0.063 : h + 0.045;
  g.userData.deskWidth = w;
  g.userData.deskDepth = d;
  g.userData.qaType = "obstacle";
  g.userData.qaName = variant === "study" ? "studyDesk" : "emptyDesk";
  return g;
}

/** 3D Study Desk Story Clutter: pink layoff folder stack + brass nameplate + ceramic mug. */
export function createStudyDeskClutter3D() {
  const g = new THREE.Group();
  // Pink/coral stack of termination papers on inner-left of desk (stays in-frame during push-in)
  for (let i = 0; i < 3; i++) {
    const sheet = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.032, 0.34), toonMat(i === 2 ? 0xfca5a5 : 0xf1f5f9));
    sheet.position.set(-0.40, 0.016 + i * 0.034, -0.28);
    sheet.rotation.y = 0.14 * (i - 1);
    addBoxInkOutline(sheet, 0.01);
    g.add(sheet);
  }
  const stamp = new THREE.Mesh(new THREE.PlaneGeometry(0.22, 0.08), toonMat(0xffffff, { map: texSignPlaque("LAYOFFS", "", "#fecaca", "#b91c1c") }));
  stamp.rotation.x = -Math.PI / 2;
  stamp.rotation.z = 0.14;
  stamp.position.set(-0.40, 0.105, -0.28);
  g.add(stamp);

  // Ceramic mug with handle on inner-left blotter
  const mugGroup = new THREE.Group();
  mugGroup.position.set(-0.46, 0, -0.02);
  const mug = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.06, 0.14, 16), toonMat(0xf8fafc));
  mug.position.y = 0.07;
  mug.castShadow = true;
  addInkOutline(mug, 1.09);
  mugGroup.add(mug);
  const handle = new THREE.Mesh(new THREE.TorusGeometry(0.036, 0.011, 8, 14, Math.PI), toonMat(0xf8fafc));
  handle.rotation.z = -Math.PI / 2;
  handle.position.set(0.065, 0.075, 0);
  addInkOutline(handle, 1.12);
  mugGroup.add(handle);
  const coffee = new THREE.Mesh(new THREE.CircleGeometry(0.056, 14), toonMat(0x5c3419));
  coffee.rotation.x = -Math.PI / 2;
  coffee.position.y = 0.142;
  mugGroup.add(coffee);
  g.add(mugGroup);

  // Brass BOSS nameplate grouped cleanly so front face rotates flush with block
  const plateGroup = new THREE.Group();
  plateGroup.position.set(-0.34, 0.055, 0.18);
  plateGroup.rotation.y = 0.28;
  const plate = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.10, 0.065), toonMat(0xd49635));
  addBoxInkOutline(plate, 0.012);
  plateGroup.add(plate);
  const plateFront = new THREE.Mesh(new THREE.PlaneGeometry(0.30, 0.076), toonMat(0xffffff, { map: texSignPlaque("BOSS", "", "#f3d58d", "#78350f") }));
  plateFront.position.z = 0.036;
  plateGroup.add(plateFront);
  g.add(plateGroup);

  return g;
}

/** 3D Office Swivel Chair (supports executive highBack & armrests). */
export function createOfficeChair3D(seatColor = 0x334155, opts?: { highBack?: boolean; armrests?: boolean }) {
  const g = new THREE.Group();
  const highBack = opts?.highBack ?? false;
  const armrests = opts?.armrests ?? highBack;

  const seat = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.13, 0.66), toonMat(seatColor));
  seat.position.y = 0.56;
  seat.castShadow = true;
  addBoxInkOutline(seat, 0.018);
  g.add(seat);

  const backH = highBack ? 1.16 : 0.86;
  const back = new THREE.Mesh(new THREE.BoxGeometry(0.7, backH, 0.13), toonMat(seatColor));
  back.position.set(0, 0.62 + backH / 2, -0.28);
  back.castShadow = true;
  addBoxInkOutline(back, 0.018);
  g.add(back);

  if (armrests) {
    for (const sx of [-0.36, 0.36]) {
      const arm = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.07, 0.48), toonMat(0x2d3748));
      arm.position.set(sx, 0.78, -0.04);
      addBoxInkOutline(arm, 0.012);
      g.add(arm);
    }
  }

  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.45, 10), toonMat(0x1e293b));
  pole.position.y = 0.3;
  addInkOutline(pole, 1.12);
  g.add(pole);

  for (let i = 0; i < 4; i++) {
    const leg = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.05, 0.06), toonMat(0x1e293b));
    leg.rotation.y = (i * Math.PI) / 2 + Math.PI / 4;
    leg.position.y = 0.06;
    addBoxInkOutline(leg, 0.01);
    g.add(leg);
  }
  return g;
}

/** 3D Plush First-Class Airline Seat with headrest pillow, armrests, and cabin pedestal base. */
export function createAirplaneSeat3D(opts?: PropColorOpts) {
  const g = new THREE.Group();
  const seatCol = opts?.color ?? 0x1e3a8a;
  const trimCol = opts?.secondaryColor ?? 0xe2e8f0;
  const baseCol = opts?.accentColor ?? 0x334155;

  const base = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.44, 0.56), toonMat(baseCol));
  base.position.set(0, 0.22, -0.02);
  base.castShadow = true;
  addBoxInkOutline(base, 0.016);
  g.add(base);

  const cushion = new THREE.Mesh(new RoundedBoxGeometry(0.84, 0.18, 0.68, 2, 0.04), toonMat(seatCol));
  cushion.position.set(0, 0.52, 0.02);
  cushion.castShadow = true;
  addBoxInkOutline(cushion, 0.018);
  g.add(cushion);

  const back = new THREE.Mesh(new RoundedBoxGeometry(0.82, 1.18, 0.18, 2, 0.04), toonMat(seatCol));
  back.position.set(0, 1.16, -0.27);
  back.rotation.x = -0.10;
  back.castShadow = true;
  addBoxInkOutline(back, 0.018);
  g.add(back);

  const pillow = new THREE.Mesh(new RoundedBoxGeometry(0.54, 0.28, 0.10, 2, 0.03), toonMat(trimCol));
  pillow.position.set(0, 1.56, -0.19);
  pillow.rotation.x = -0.10;
  addBoxInkOutline(pillow, 0.012);
  g.add(pillow);

  for (const sx of [-0.43, 0.43]) {
    const arm = new THREE.Mesh(new RoundedBoxGeometry(0.11, 0.14, 0.62, 2, 0.025), toonMat(0x1e293b));
    arm.position.set(sx, 0.72, 0.0);
    addBoxInkOutline(arm, 0.013);
    g.add(arm);
  }

  g.userData.surfaceY = 0.61;
  return g;
}

/** 3D Hinged Doorway with see-through window, taped sign, and brass mail slot. */
export function createDoorway3D(signLines: [string, string, string] = ["CAREER", "DEVELOPMENT", "ROOM"], opts?: PropColorOpts) {
  const g = new THREE.Group();
  const w = 1.45;
  const h = 2.95;
  const frameCol = opts?.secondaryColor ?? 0xcbd5e1;
  const leafCol = opts?.color ?? 0x8cb2d9;

  // Frame posts
  const postL = new THREE.Mesh(new THREE.BoxGeometry(0.1, h, 0.22), toonMat(frameCol));
  postL.position.set(-w / 2, h / 2, 0);
  addBoxInkOutline(postL, 0.014);
  g.add(postL);

  const postR = new THREE.Mesh(new THREE.BoxGeometry(0.1, h, 0.22), toonMat(frameCol));
  postR.position.set(w / 2, h / 2, 0);
  addBoxInkOutline(postR, 0.014);
  g.add(postR);

  const lintel = new THREE.Mesh(new THREE.BoxGeometry(w + 0.1, 0.12, 0.22), toonMat(frameCol));
  lintel.position.set(0, h + 0.04, 0);
  addBoxInkOutline(lintel, 0.014);
  g.add(lintel);

  // Swinging door leaf pivoted on left jamb
  const doorPivot = new THREE.Group();
  doorPivot.position.set(-w / 2 + 0.05, 0, 0);

  const leafW = w - 0.1;
  // Upper door around window cutout (build from 4 solid bars so window is genuinely transparent!)
  const botPanel = new THREE.Mesh(new THREE.BoxGeometry(leafW, 1.78, 0.08), toonMat(leafCol));
  botPanel.position.set(leafW / 2, 0.89, 0);
  botPanel.castShadow = true;
  addBoxInkOutline(botPanel, 0.012);
  doorPivot.add(botPanel);

  const topPanel = new THREE.Mesh(new THREE.BoxGeometry(leafW, 0.42, 0.08), toonMat(leafCol));
  topPanel.position.set(leafW / 2, 2.74, 0);
  addBoxInkOutline(topPanel, 0.012);
  doorPivot.add(topPanel);

  const sideL = new THREE.Mesh(new THREE.BoxGeometry(0.35, 0.75, 0.08), toonMat(leafCol));
  sideL.position.set(0.175, 2.155, 0);
  addBoxInkOutline(sideL, 0.012);
  doorPivot.add(sideL);

  const sideR = new THREE.Mesh(new THREE.BoxGeometry(0.35, 0.75, 0.08), toonMat(leafCol));
  sideR.position.set(leafW - 0.175, 2.155, 0);
  addBoxInkOutline(sideR, 0.012);
  doorPivot.add(sideR);

  // Glass pane
  const glass = new THREE.Mesh(new THREE.PlaneGeometry(leafW - 0.7, 0.75), new THREE.MeshBasicMaterial({ color: 0xbae6fd, transparent: true, opacity: 0.18, side: THREE.DoubleSide }));
  glass.position.set(leafW / 2, 2.155, 0);
  doorPivot.add(glass);

  // Taped sign
  const sign = new THREE.Mesh(new THREE.PlaneGeometry(1.1, 0.66), toonMat(0xffffff, { map: texDoorSign(...signLines) }));
  sign.position.set(leafW / 2, 1.46, 0.046);
  doorPivot.add(sign);

  // Brass slot & handle
  const slot = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.09, 0.03), toonMat(0xd99b26));
  slot.position.set(leafW / 2, 1.0, 0.05);
  addInkEdges(slot);
  doorPivot.add(slot);

  const handle = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.04, 0.08), toonMat(0xe2e8f0));
  handle.position.set(leafW - 0.16, 1.28, 0.06);
  addInkEdges(handle);
  doorPivot.add(handle);

  g.add(doorPivot);
  return { group: g, doorPivot, sign, glass };
}

/** 3D Ticking Wall Clock. */
export function createWallClock3D(opts?: PropColorOpts) {
  const g = new THREE.Group();
  const rimCol = opts?.color ?? 0xdc2626;
  const rim = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.46, 0.09, 28), toonMat(rimCol));
  rim.rotation.x = Math.PI / 2;
  addInkOutline(rim, 1.06);
  g.add(rim);

  const face = new THREE.Mesh(new THREE.CircleGeometry(0.4, 28), toonMat(0xffffff, { map: texClockFace() }));
  face.position.z = 0.048;
  g.add(face);

  const secPivot = new THREE.Group();
  secPivot.position.z = 0.06;
  const secHand = new THREE.Mesh(new THREE.BoxGeometry(0.018, 0.32, 0.01), toonMat(opts?.accentColor ?? rimCol));
  secHand.position.y = 0.13;
  secPivot.add(secHand);
  g.add(secPivot);

  const minHand = new THREE.Mesh(new THREE.BoxGeometry(0.028, 0.28, 0.015), toonMat(0x11141a));
  minHand.position.set(0, 0.11, 0.055);
  minHand.rotation.z = -0.35;
  g.add(minHand);

  const hrHand = new THREE.Mesh(new THREE.BoxGeometry(0.036, 0.2, 0.015), toonMat(0x11141a));
  hrHand.position.set(-0.08, 0.02, 0.055);
  hrHand.rotation.z = 1.4;
  g.add(hrHand);

  return { group: g, secPivot, face };
}

/** 3D Hinged Electrical Breaker Panel with toggleable switches & glowing LEDs. */
export function createBreakerPanel3D(labels = ["HOPE", "A/C", "LUNCH", "WI-FI", "WORK", "FRIENDS"]) {
  const g = new THREE.Group();
  const box = new THREE.Mesh(new THREE.BoxGeometry(1.12, 1.42, 0.2), toonMat(0x334155));
  box.castShadow = true;
  addInkEdges(box);
  g.add(box);

  const interior = new THREE.Mesh(new THREE.BoxGeometry(0.98, 1.28, 0.04), toonMat(0x0f172a));
  interior.position.z = 0.09;
  g.add(interior);

  // Open metal door hinged on right edge
  const door = new THREE.Mesh(new THREE.BoxGeometry(1.12, 1.42, 0.05), toonMat(0x64748b));
  door.position.set(1.06, 0, 0.42);
  door.rotation.y = -0.78;
  addInkEdges(door);
  g.add(door);

  const switches: { toggle: THREE.Mesh; led: THREE.Mesh; ledMat: THREE.MeshBasicMaterial }[] = [];
  labels.forEach((lbl, idx) => {
    const col = idx % 2;
    const row = Math.floor(idx / 2);
    const sx = -0.24 + col * 0.48;
    const sy = 0.36 - row * 0.38;

    const lblMesh = new THREE.Mesh(new THREE.PlaneGeometry(0.34, 0.13), toonMat(0xffffff, { map: texBreakerLabel(lbl) }));
    lblMesh.position.set(sx, sy - 0.11, 0.12);
    g.add(lblMesh);

    const ledMat = new THREE.MeshBasicMaterial({ color: 0x22c55e });
    const led = new THREE.Mesh(new THREE.SphereGeometry(0.032, 10, 10), ledMat);
    led.position.set(sx - 0.11, sy + 0.04, 0.12);
    g.add(led);

    const toggle = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.07, 0.08), toonMat(0xe2e8f0));
    toggle.position.set(sx + 0.06, sy + 0.04, 0.13);
    addInkEdges(toggle);
    g.add(toggle);
    switches.push({ toggle, led, ledMat });
  });

  return { group: g, switches };
}

/** 3D Wall Sconce with wall backplate, brass mounting arm, warm bulb & shade. */
export function createWallSconce3D() {
  const g = new THREE.Group();
  const plate = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.34, 0.04), toonMat(0x334155));
  plate.position.set(0, -0.08, -0.16);
  addBoxInkOutline(plate, 0.012);
  g.add(plate);

  const arm = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.06, 0.20), toonMat(0xd97706));
  arm.position.set(0, -0.06, -0.07);
  addBoxInkOutline(arm, 0.010);
  g.add(arm);

  const shade = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.24, 0.24, 16), toonMat(0xfde68a, { emissive: 0xf59e0b, emissiveIntensity: 0.65 }));
  shade.position.set(0, 0.06, 0.04);
  addInkOutline(shade, 1.07);
  g.add(shade);

  const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.065, 10, 10), new THREE.MeshBasicMaterial({ color: 0xfef08a }));
  bulb.position.set(0, -0.02, 0.04);
  g.add(bulb);

  const warmGlow = new THREE.PointLight(0xffb142, 14, 10, 1.35);
  warmGlow.position.set(0, 0.05, 0.45);
  warmGlow.castShadow = true;
  g.add(warmGlow);

  return { group: g, light: warmGlow };
}

/** 3D Bookshelf with colorful books & ink edges. */
export function createBookshelf3D(opts?: PropColorOpts & { bookColors?: THREE.ColorRepresentation[] }) {
  const g = new THREE.Group();
  const frame = new THREE.Mesh(new THREE.BoxGeometry(1.15, 2.05, 0.42), toonMat(opts?.color ?? 0x96552c));
  frame.position.y = 1.025;
  frame.castShadow = true;
  addBoxInkOutline(frame, 0.015);
  addInkEdges(frame);
  g.add(frame);

  const cols = opts?.bookColors ?? [0xc95a5a, 0x5b7db8, 0xd4ad55, 0x4b8f74, 0x7c68a6, 0xc97b4b];
  for (let row = 0; row < 3; row++) {
    for (let b = 0; b < 6; b++) {
      const h = 0.36 + (b % 2) * 0.09;
      const bk = new THREE.Mesh(new THREE.BoxGeometry(0.13, h, 0.28), toonMat(cols[(row * 2 + b) % cols.length]));
      bk.position.set(-0.4 + b * 0.16, 0.36 + row * 0.62 + h / 2 - 0.12, 0.12);
      addBoxInkOutline(bk, 0.01);
      g.add(bk);
    }
  }
  return g;
}

/** 3D Printer on steel frame with OUT OF ORDER note. */
export function createPrinterStand3D(opts?: PropColorOpts) {
  const g = new THREE.Group();
  const stand = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.86, 0.54), toonMat(opts?.secondaryColor ?? 0x475569));
  stand.position.y = 0.43;
  stand.castShadow = true;
  addBoxInkOutline(stand, 0.015);
  g.add(stand);

  const body = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.36, 0.48), toonMat(opts?.color ?? 0xe2e8f0));
  body.position.y = 1.04;
  body.castShadow = true;
  addBoxInkOutline(body, 0.015);
  g.add(body);

  const note = new THREE.Mesh(new THREE.PlaneGeometry(0.46, 0.16), toonMat(0xffffff, { map: texSignPlaque(opts?.label ?? "OUT OF ORDER", "", "#fef08a", "#11141a") }));
  note.position.set(0, 1.05, 0.245);
  g.add(note);
  g.userData.sign = note;
  return g;
}

/** 3D Cardboard moving box with full edge creases, packing tape, and floor-cleared bottom outline. */
export function createCardboardBox3D(w = 0.65, h = 0.52, d = 0.58, opts?: PropColorOpts) {
  const g = new THREE.Group();
  const box = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), toonMat(opts?.color ?? 0xc68b59));
  // Lift slightly so the welded bottom outline sits ON y=0 instead of clipping underneath the floor plane
  box.position.y = h / 2 + 0.012;
  box.castShadow = true;
  box.receiveShadow = true;
  addBoxInkOutline(box, 0.014);
  addInkEdges(box);
  g.add(box);

  // Subtle packing tape strip across top + down front face so boxes read cleanly as dressed props
  const tapeMat = toonMat(opts?.accentColor ?? 0xf3df9d);
  const topTape = new THREE.Mesh(new THREE.BoxGeometry(w * 0.22, 0.01, d + 0.008), tapeMat);
  topTape.position.y = h + 0.014;
  g.add(topTape);

  g.userData.surfaceY = h + 0.016;
  g.userData.baseY = 0;
  return g;
}

/** 3D Museum / Display Pedestal with stepped base plinth, column body, and top trim cap. */
export function createDisplayPedestal3D(w = 0.88, h = 1.05, d = 0.88, opts?: PropColorOpts) {
  const g = new THREE.Group();
  const bodyCol = opts?.color ?? 0x334155;
  const trimCol = opts?.accentColor ?? 0xfacc15;
  const baseH = 0.12;
  const capH = 0.10;
  const midH = Math.max(0.2, h - baseH - capH);

  const plinth = new THREE.Mesh(new THREE.BoxGeometry(w * 1.08, baseH, d * 1.08), toonMat(opts?.secondaryColor ?? 0x1e293b));
  plinth.position.y = baseH / 2 + 0.012;
  plinth.castShadow = true;
  addBoxInkOutline(plinth, 0.013);
  addInkEdges(plinth);
  g.add(plinth);

  const shaft = new THREE.Mesh(new THREE.BoxGeometry(w * 0.92, midH, d * 0.92), toonMat(bodyCol));
  shaft.position.y = baseH + midH / 2 + 0.012;
  shaft.castShadow = true;
  addBoxInkOutline(shaft, 0.013);
  addInkEdges(shaft);
  g.add(shaft);

  const cap = new THREE.Mesh(new THREE.BoxGeometry(w, capH, d), toonMat(trimCol));
  cap.position.y = baseH + midH + capH / 2 + 0.012;
  cap.castShadow = true;
  addBoxInkOutline(cap, 0.013);
  addInkEdges(cap);
  g.add(cap);

  g.userData.surfaceY = baseH + midH + capH + 0.014;
  g.userData.baseY = 0;
  return g;
}

/** 3D Framed Wall Painting / Poster / Blueprint / Portrait with detailed Canvas2D artwork. */
export function createWallFrame3D(opts?: PropColorOpts & { width?: number; height?: number; variant?: "painting" | "poster" | "blueprint" | "portrait" }) {
  const g = new THREE.Group();
  const w = opts?.width ?? 0.95;
  const h = opts?.height ?? 1.15;
  const variant = opts?.variant ?? "painting";

  const frameCol = opts?.color ?? (variant === "blueprint" ? 0x1e3a8a : variant === "portrait" ? 0xb45309 : 0x7c4a21);
  const frame = new THREE.Mesh(new THREE.BoxGeometry(w, h, 0.06), toonMat(frameCol));
  frame.castShadow = true;
  addBoxInkOutline(frame, 0.013);
  addInkEdges(frame);
  g.add(frame);

  const artTex = texWallArt(variant, opts?.label);
  const art = new THREE.Mesh(new THREE.PlaneGeometry(w - 0.13, h - 0.13), toonMat(0xffffff, { map: artTex }));
  art.position.z = 0.032;
  g.add(art);

  return g;
}

/** 3D Wall Air Vent Grille with louvered slats & ink outline. */
export function createVentGrille3D(opts?: PropColorOpts & { width?: number; height?: number }) {
  const g = new THREE.Group();
  const w = opts?.width ?? 0.72;
  const h = opts?.height ?? 0.42;
  const frame = new THREE.Mesh(new THREE.BoxGeometry(w, h, 0.05), toonMat(opts?.color ?? 0xcbd5e1));
  addBoxInkOutline(frame, 0.011);
  addInkEdges(frame);
  g.add(frame);
  for (let i = 0; i < 4; i++) {
    const slat = new THREE.Mesh(new THREE.BoxGeometry(w - 0.12, 0.035, 0.02), toonMat(opts?.secondaryColor ?? 0x334155));
    slat.position.set(0, h * 0.28 - i * (h * 0.19), 0.025);
    g.add(slat);
  }
  return g;
}

/** 3D Industrial Wall Pipe Run with mounting collars and end flanges (defaults to wall-to-wall 10u). */
export function createWallPipe3D(length = 10.0, opts?: PropColorOpts) {
  const g = new THREE.Group();
  const pipe = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.065, length, 12), toonMat(opts?.color ?? 0x64748b));
  pipe.rotation.z = Math.PI / 2;
  addInkOutline(pipe, 0.012);
  g.add(pipe);
  for (const bx of [-length * 0.49, -length * 0.34, 0, length * 0.34, length * 0.49]) {
    const isEnd = Math.abs(bx) > length * 0.45;
    const r = isEnd ? 0.115 : 0.092;
    const collar = new THREE.Mesh(new THREE.CylinderGeometry(r, r, isEnd ? 0.07 : 0.11, 12), toonMat(opts?.accentColor ?? 0x334155));
    collar.rotation.z = Math.PI / 2;
    collar.position.x = bx;
    addInkOutline(collar, 0.011);
    g.add(collar);
  }
  return g;
}

/** 3D Potted Plant (leafy or cactus) for corners, desks, and hallways. */
export function createPottedPlant3D(variant: "leafy" | "cactus" = "leafy", opts?: PropColorOpts) {
  const g = new THREE.Group();
  const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.17, 0.34, 14), toonMat(opts?.secondaryColor ?? 0xc2593f));
  pot.position.y = 0.18;
  pot.castShadow = true;
  addInkOutline(pot, 0.013);
  g.add(pot);

  const rim = new THREE.Mesh(new THREE.CylinderGeometry(0.27, 0.26, 0.07, 14), toonMat(opts?.secondaryColor ?? 0xb45309));
  rim.position.y = 0.34;
  addInkOutline(rim, 0.011);
  g.add(rim);

  const leafCol = opts?.color ?? 0x16a34a;
  if (variant === "cactus") {
    const stem = new THREE.Mesh(new THREE.CapsuleGeometry(0.09, 0.34, 6, 10), toonMat(leafCol));
    stem.position.y = 0.56;
    addInkOutline(stem, 0.012);
    g.add(stem);
    const arm = new THREE.Mesh(new THREE.CapsuleGeometry(0.055, 0.16, 6, 10), toonMat(leafCol));
    arm.position.set(0.14, 0.58, 0);
    arm.rotation.z = -0.45;
    addInkOutline(arm, 0.011);
    g.add(arm);
  } else {
    for (const [lx, ly, lz, r] of [
      [-0.12, 0.52, 0.05, 0.14],
      [0.12, 0.56, -0.04, 0.15],
      [0.0, 0.68, 0.02, 0.17],
    ] as const) {
      const bush = new THREE.Mesh(new THREE.SphereGeometry(r, 12, 10), toonMat(leafCol));
      bush.position.set(lx, ly, lz);
      bush.castShadow = true;
      addInkOutline(bush, 0.012);
      g.add(bush);
    }
  }
  g.userData.baseY = 0;
  return g;
}

/** 3D Wall-Mounted Security Camera Prop with lens & red REC LED. */
export function createSecurityCamProp3D(opts?: PropColorOpts) {
  const g = new THREE.Group();
  const mount = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.16, 0.18), toonMat(opts?.secondaryColor ?? 0x334155));
  mount.position.set(0, 0, -0.09);
  addBoxInkOutline(mount, 0.010);
  g.add(mount);

  const body = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.15, 0.32), toonMat(opts?.color ?? 0xe2e8f0));
  body.position.set(0, -0.04, 0.12);
  body.rotation.x = 0.25;
  addBoxInkOutline(body, 0.011);
  addInkEdges(body);
  g.add(body);

  const lens = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 0.06, 12), toonMat(0x0f172a));
  lens.rotation.x = Math.PI / 2;
  lens.position.set(0, -0.01, 0.17);
  body.add(lens);

  const led = new THREE.Mesh(new THREE.SphereGeometry(0.022, 8, 8), new THREE.MeshBasicMaterial({ color: opts?.accentColor ?? 0xef4444 }));
  led.position.set(0.055, 0.045, 0.165);
  body.add(led);
  return g;
}

/** 3D Lucky Cat figurine (ears, red collar, gold bell, waving paw, eyes). */
export function createLuckyCat3D() {
  const g = new THREE.Group();
  const body = new THREE.Mesh(new THREE.SphereGeometry(0.18, 16, 14), toonMat(0xf8fafc));
  body.scale.set(1, 1.25, 0.9);
  body.position.y = 0.22;
  addInkOutline(body, 1.08);
  g.add(body);
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.15, 16, 14), toonMat(0xf8fafc));
  head.position.y = 0.5;
  addInkOutline(head, 1.08);
  g.add(head);
  // Pointed cat ears
  for (const sx of [-0.1, 0.1]) {
    const ear = new THREE.Mesh(new THREE.ConeGeometry(0.055, 0.11, 8), toonMat(0xf8fafc));
    ear.position.set(sx, 0.65, 0);
    ear.rotation.z = sx < 0 ? 0.28 : -0.28;
    addInkOutline(ear, 1.1);
    g.add(ear);
    const innerEar = new THREE.Mesh(new THREE.ConeGeometry(0.03, 0.06, 6), toonMat(0xfca5a5));
    innerEar.position.set(sx, 0.64, 0.025);
    innerEar.rotation.z = sx < 0 ? 0.28 : -0.28;
    g.add(innerEar);
  }
  // Red collar + gold bell
  const collar = new THREE.Mesh(new THREE.TorusGeometry(0.115, 0.02, 8, 16), toonMat(0xdc2626));
  collar.rotation.x = Math.PI / 2;
  collar.position.y = 0.37;
  g.add(collar);
  const bell = new THREE.Mesh(new THREE.SphereGeometry(0.045, 10, 10), toonMat(0xeab308));
  bell.position.set(0, 0.35, 0.13);
  addInkOutline(bell, 1.12);
  g.add(bell);
  // Raised waving paw
  const paw = new THREE.Mesh(new THREE.CapsuleGeometry(0.038, 0.12, 6, 10), toonMat(0xf8fafc));
  paw.position.set(0.17, 0.44, 0.04);
  paw.rotation.z = -0.25;
  addInkOutline(paw, 1.12);
  g.add(paw);
  // Eyes & nose
  for (const ex of [-0.052, 0.052]) {
    const eye = new THREE.Mesh(new THREE.BoxGeometry(0.036, 0.012, 0.01), new THREE.MeshBasicMaterial({ color: 0x11141a }));
    eye.position.set(ex, 0.52, 0.145);
    g.add(eye);
  }
  const nose = new THREE.Mesh(new THREE.SphereGeometry(0.016, 8, 8), toonMat(0xf87171));
  nose.position.set(0, 0.485, 0.15);
  g.add(nose);
  return g;
}

/** 3D Framed Calligraphy Scroll. */
export function createCalligraphyScroll3D(char = "誠") {
  const frame = new THREE.Mesh(new THREE.BoxGeometry(0.98, 1.46, 0.06), toonMat(0xffffff, { map: texCalligraphy(char) }));
  frame.castShadow = true;
  addBoxInkOutline(frame, 0.015);
  return frame;
}

/** 3D Volumetric Sunbeam Light Shaft + projected floor light patch. */
export function createLightShaft3D() {
  const g = new THREE.Group();
  const beamMat = new THREE.MeshBasicMaterial({
    map: texVolumetricBeam(),
    transparent: true,
    opacity: 0.72,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
  });
  const beam = new THREE.Mesh(new THREE.PlaneGeometry(8.5, 2.8), beamMat);
  beam.rotation.z = -0.32;
  beam.userData.skipBokehDepth = true;
  g.add(beam);
  return g;
}

/** 3D Multi-story glass skyscraper facade with one blazing warm room & twilight skyline backdrop. */
export function createSkyscraper3D() {
  const g = new THREE.Group();
  const sky = new THREE.Mesh(new THREE.PlaneGeometry(40, 30), new THREE.MeshBasicMaterial({ map: texTwilightSky() }));
  sky.position.set(0, 6, -14);
  g.add(sky);

  // Dark glass building facade grid (4 cols x 6 floors)
  const bldg = new THREE.Mesh(new THREE.BoxGeometry(9.6, 16, 4.5), toonMat(0x0c2159));
  bldg.position.set(0, 6, -2.5);
  addInkEdges(bldg);
  g.add(bldg);

  // Glowing hero window on 3rd floor
  const litRoom = new THREE.Mesh(new THREE.BoxGeometry(2.2, 1.65, 1.2), new THREE.MeshBasicMaterial({ color: 0xffcf5c }));
  litRoom.position.set(0.8, 5.4, -0.2);
  addInkEdges(litRoom);
  g.add(litRoom);

  const winLight = new THREE.PointLight(0xffb84d, 6, 8);
  winLight.position.set(0.8, 5.4, 0.8);
  g.add(winLight);

  // Dark office window panes around it
  for (let row = 0; row < 5; row++) {
    for (let col = -1; col <= 1; col++) {
      if (row === 2 && col === 0) continue;
      const pane = new THREE.Mesh(new THREE.PlaneGeometry(2.2, 1.65), toonMat(0x1e40af, { transparent: true, opacity: 0.72 }));
      pane.position.set(col * 2.7 + 0.8, row * 2.4 + 0.6, -0.22);
      addInkEdges(pane);
      g.add(pane);
    }
  }
  return g;
}

/** Crisp 4-point tapered diamond star glint sprite in bright radiant gold for brass keys & rings. */
export function createGlint3D(color = 0xfde047) {
  const g = new THREE.Group();
  const makeStar = (outer: number, inner: number) => {
    const s = new THREE.Shape();
    s.moveTo(0, outer);
    s.lineTo(inner, inner);
    s.lineTo(outer, 0);
    s.lineTo(inner, -inner);
    s.lineTo(0, -outer);
    s.lineTo(-inner, -inner);
    s.lineTo(-outer, 0);
    s.lineTo(-inner, inner);
    s.closePath();
    return new THREE.ShapeGeometry(s);
  };

  const outerMat = new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.96, side: THREE.DoubleSide, depthTest: false, toneMapped: false });
  const outerStar = new THREE.Mesh(makeStar(0.24, 0.028), outerMat);
  outerStar.renderOrder = 10;
  g.add(outerStar);

  const innerMat = new THREE.MeshBasicMaterial({ color: 0xfffbeb, transparent: true, opacity: 1.0, side: THREE.DoubleSide, depthTest: false, toneMapped: false });
  const innerStar = new THREE.Mesh(makeStar(0.15, 0.018), innerMat);
  innerStar.renderOrder = 11;
  g.add(innerStar);

  g.visible = false;
  return g;
}

/** True 3D Keyring + Brass Notched Key + Visible Link + Smaller Readable Red Fob Tag + Gold Glint. */
export function createKeyFob3D(label = "STORAGE") {
  const g = new THREE.Group();
  // Metallic split-ring at top (y = 0)
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.072, 0.016, 10, 24), toonMat(0xfacc15));
  addInkOutline(ring, 1.16);
  g.add(ring);

  // Brass key bow + shaft + teeth angled cleanly from ring
  const keyGroup = new THREE.Group();
  keyGroup.position.set(-0.045, -0.068, 0.016);
  keyGroup.rotation.z = -0.24;
  const bow = new THREE.Mesh(new THREE.CylinderGeometry(0.056, 0.056, 0.018, 16), toonMat(0xfacc15));
  bow.rotation.x = Math.PI / 2;
  bow.position.y = -0.042;
  addInkOutline(bow, 1.12);
  keyGroup.add(bow);

  const shaft = new THREE.Mesh(new THREE.BoxGeometry(0.032, 0.25, 0.016), toonMat(0xfacc15));
  shaft.position.y = -0.19;
  addBoxInkOutline(shaft, 0.01);
  keyGroup.add(shaft);

  for (const [ty, tw] of [
    [-0.24, 0.042],
    [-0.28, 0.028],
    [-0.31, 0.046],
  ] as const) {
    const tooth = new THREE.Mesh(new THREE.BoxGeometry(tw, 0.022, 0.016), toonMat(0xfacc15));
    tooth.position.set(-0.022, ty, 0);
    addBoxInkOutline(tooth, 0.008);
    keyGroup.add(tooth);
  }
  g.add(keyGroup);

  // Visible jump-ring link connecting main ring down to the fob tag grommet
  const fobPivot = new THREE.Group();
  fobPivot.position.set(0.042, -0.068, -0.005);

  const linkRing = new THREE.Mesh(new THREE.TorusGeometry(0.024, 0.0065, 8, 16), toonMat(0xe2e8f0));
  linkRing.rotation.y = Math.PI / 2;
  addInkOutline(linkRing, 1.18);
  fobPivot.add(linkRing);

  // ~30% smaller red fob tag hanging from the visible link with bold STORAGE label
  const fob = new THREE.Mesh(new THREE.BoxGeometry(0.125, 0.308, 0.026), toonMat(0xffffff, { map: texKeyFob(label) }));
  fob.position.set(0.012, -0.17, 0);
  fob.rotation.z = 0.08;
  addBoxInkOutline(fob, 0.012);
  fobPivot.add(fob);

  g.add(fobPivot);
  g.userData.fobPivot = fobPivot;
  g.userData.fobMesh = fob;

  const glint = createGlint3D(0xfde047);
  glint.position.set(-0.02, -0.02, 0.08);
  g.add(glint);
  g.userData.glint = glint;

  return g;
}

/** True 3D Beveled Smartphone Prop with screen texture and speaker notch. */
export function createPhone3D(screenTex: THREE.Texture, scale = 1) {
  const g = new THREE.Group();
  const body = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.58, 0.036), toonMat(0x18181b));
  body.castShadow = true;
  addInkEdges(body);
  g.add(body);

  const screen = new THREE.Mesh(new THREE.PlaneGeometry(0.28, 0.52), new THREE.MeshBasicMaterial({ map: screenTex }));
  screen.position.z = 0.02;
  g.add(screen);

  const notch = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.02, 0.008), toonMat(0x09090b));
  notch.position.set(0, 0.255, 0.021);
  g.add(notch);

  g.scale.setScalar(scale);
  return g;
}

/** 3D Breaking Acoustic Ceiling Tile + Dark Hole above launch path. */
export function createCeilingHole3D() {
  const g = new THREE.Group();
  const hole = new THREE.Mesh(new THREE.PlaneGeometry(1.1, 1.1), new THREE.MeshBasicMaterial({ color: 0x050814, side: THREE.DoubleSide }));
  hole.rotation.x = Math.PI / 2;
  g.add(hole);

  const flapPivot = new THREE.Group();
  flapPivot.position.set(-0.55, -0.02, 0);
  const tile = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.05, 1.1), toonMat(0xe2e8f0));
  tile.position.set(0.55, 0, 0);
  addInkEdges(tile);
  flapPivot.add(tile);
  g.add(flapPivot);

  return { group: g, flapPivot };
}

/** 3D Cartoon Dust Cloud Puff (4 spheres with ink outline). */
export function createDustCloud3D() {
  const g = new THREE.Group();
  const spheres: THREE.Mesh[] = [];
  for (const [dx, r] of [
    [-0.45, 0.22],
    [-0.16, 0.28],
    [0.18, 0.27],
    [0.46, 0.21],
  ] as const) {
    const s = new THREE.Mesh(new THREE.SphereGeometry(r, 12, 10), toonMat(0xe2e8f0));
    s.position.set(dx, r * 0.65, 0);
    addInkOutline(s, 1.09);
    g.add(s);
    spheres.push(s);
  }
  return { group: g, spheres };
}

/** Spherical cap geometry with planar XY UVs facing +Z so 2D face decals never stretch at poles/edges. */
function makeFrontFaceCapGeo(r = 0.378): THREE.BufferGeometry {
  const geo = new THREE.SphereGeometry(r, 28, 22, -Math.PI * 0.36, Math.PI * 0.72, Math.PI * 0.14, Math.PI * 0.72);
  // SphereGeometry phi=0 is at -X, so +90deg Y-rotation centers the cap on +Z (front of head)
  geo.rotateY(Math.PI / 2);
  const pos = geo.attributes.position;
  const uv = geo.attributes.uv;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    uv.setXY(i, x / (r * 1.9) + 0.5, y / (r * 1.9) + 0.5);
  }
  uv.needsUpdate = true;
  return geo;
}

/** True 3D Articulated Stick Character with unstretched front face decal + 3D limbs & outlines. */
export function createCharacter3D(cfg: {
  skin?: string;
  shirt?: string;
  tie?: string;
  suit?: boolean;
  hairColor?: string;
  hairStyle?: "parted" | "slick" | "bob" | "spiky";
  badge?: boolean;
}) {
  const root = new THREE.Group();
  root.userData.qaType = "character";
  const skin = cfg.skin ?? "#f7f3eb";
  const hairCol = cfg.hairColor ?? "#242936";

  // Live face canvas + texture
  const faceCanvas = document.createElement("canvas");
  faceCanvas.width = 512;
  faceCanvas.height = 512;
  const faceCtx = faceCanvas.getContext("2d")!;
  const faceTex = new THREE.CanvasTexture(faceCanvas);
  faceTex.colorSpace = THREE.SRGBColorSpace;

  const torsoPivot = new THREE.Group();
  torsoPivot.position.y = 1.05;
  root.add(torsoPivot);

  // Pill torso
  const torsoTex = texTorsoSuit(cfg.shirt ?? "#3b92d8", cfg.tie ?? "#1e4b8f", cfg.suit ?? false, cfg.badge ?? false);
  const torsoGeo = new THREE.CapsuleGeometry(0.26, 0.36, 8, 18);
  const torso = new THREE.Mesh(torsoGeo, toonMat(0xffffff, { map: torsoTex }));
  torso.rotation.y = -Math.PI / 2;
  torso.castShadow = true;
  addInkOutline(torso, 1.07);
  torsoPivot.add(torso);

  // Head pivot: shaded 3D skin sphere + crisp unstretched planar-UV front decal cap
  const headPivot = new THREE.Group();
  headPivot.position.y = 0.72;
  const headBase = new THREE.Mesh(new THREE.SphereGeometry(0.37, 24, 20), toonMat(skin));
  headBase.castShadow = true;
  addInkOutline(headBase, 1.06);
  headPivot.add(headBase);

  const faceCap = new THREE.Mesh(
    makeFrontFaceCapGeo(0.378),
    toonMat(0xffffff, { map: faceTex, alphaTest: 0.45 })
  );
  headPivot.add(faceCap);
  torsoPivot.add(headPivot);

  // Hair cap on back/top of head (radius slightly inside faceCap so zero z-fighting)
  const backHair = new THREE.Mesh(
    new THREE.SphereGeometry(0.366, 20, 14, 0, Math.PI * 2, 0, Math.PI * 0.42),
    toonMat(hairCol)
  );
  backHair.rotation.x = -0.25;
  headPivot.add(backHair);

  // Siren hat (hidden by default)
  const siren = new THREE.Group();
  siren.position.y = 0.42;
  siren.visible = false;
  const sBase = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.09, 0.07, 12), toonMat(0x475569));
  const sDome = new THREE.Mesh(new THREE.SphereGeometry(0.085, 14, 12), toonMat(0xef4444, { emissive: 0xef4444, emissiveIntensity: 0.7 }));
  sDome.position.y = 0.06;
  addInkOutline(sDome, 1.1);
  siren.add(sBase, sDome);
  headPivot.add(siren);

  // Articulated 2-segment stick limbs helper
  const makeLimb = (len1: number, len2: number, r = 0.035) => {
    const sh = new THREE.Group();
    const seg1 = new THREE.Mesh(new THREE.CylinderGeometry(r, r, len1, 10), toonMat(0x11141a));
    seg1.position.y = -len1 / 2;
    sh.add(seg1);
    const el = new THREE.Group();
    el.position.y = -len1;
    const seg2 = new THREE.Mesh(new THREE.CylinderGeometry(r, r, len2, 10), toonMat(0x11141a));
    seg2.position.y = -len2 / 2;
    el.add(seg2);
    const tip = new THREE.Group();
    tip.position.y = -len2;
    el.add(tip);
    sh.add(el);
    return { sh, el, tip };
  };

  const armL = makeLimb(0.28, 0.28, 0.032);
  armL.sh.position.set(-0.27, 0.22, 0);
  const handL = new THREE.Mesh(new THREE.SphereGeometry(0.068, 12, 12), toonMat(skin));
  addInkOutline(handL, 1.16);
  armL.tip.add(handL);
  torsoPivot.add(armL.sh);

  const armR = makeLimb(0.28, 0.28, 0.032);
  armR.sh.position.set(0.27, 0.22, 0);
  const handR = new THREE.Mesh(new THREE.SphereGeometry(0.068, 12, 12), toonMat(skin));
  addInkOutline(handR, 1.16);
  armR.tip.add(handR);
  torsoPivot.add(armR.sh);

  // Realistic 3D key fob + notched brass key + glint gripped by handR (ring sits in hand grip!)
  const keyProp = createKeyFob3D("STORAGE");
  keyProp.position.set(0.02, -0.05, 0.03);
  keyProp.scale.setScalar(1.55);
  keyProp.visible = false;
  armR.tip.add(keyProp);
  // Thumb/grip curl over top of key ring so hand visibly grips the ring
  const gripThumb = new THREE.Mesh(new THREE.SphereGeometry(0.034, 10, 10), toonMat(skin));
  gripThumb.scale.set(1.2, 0.85, 0.9);
  gripThumb.position.set(-0.01, 0.055, 0.025);
  addInkOutline(gripThumb, 1.18);
  keyProp.add(gripThumb);
  const keyGlint = keyProp.userData.glint as THREE.Group | undefined;
  const keyFobPivot = keyProp.userData.fobPivot as THREE.Group | undefined;
  const keyFobMesh = keyProp.userData.fobMesh as THREE.Mesh | undefined;

  // Realistic 3D beveled phone attached to armR.tip with visible gripping thumb/fingers
  const phoneProp = createPhone3D(texPhoneDeposit("HAWAII"), 0.55);
  phoneProp.position.set(0, 0.14, 0.06);
  phoneProp.visible = false;
  const phoneGrip = new THREE.Mesh(new THREE.SphereGeometry(0.042, 10, 10), toonMat(skin));
  phoneGrip.scale.set(1.15, 0.8, 0.9);
  phoneGrip.position.set(-0.14, -0.04, 0.03);
  addInkOutline(phoneGrip, 1.18);
  phoneProp.add(phoneGrip);
  armR.tip.add(phoneProp);

  const legL = makeLimb(0.38, 0.42, 0.036);
  legL.sh.position.set(-0.12, -0.24, 0);
  const shoeL = new THREE.Mesh(new THREE.SphereGeometry(0.085, 12, 10), toonMat(0x1e1b18));
  shoeL.scale.set(0.95, 0.55, 1.55);
  shoeL.position.set(0, -0.02, 0.05);
  legL.tip.add(shoeL);
  torsoPivot.add(legL.sh);

  const legR = makeLimb(0.38, 0.42, 0.036);
  legR.sh.position.set(0.12, -0.24, 0);
  const shoeR = new THREE.Mesh(new THREE.SphereGeometry(0.085, 12, 10), toonMat(0x1e1b18));
  shoeR.scale.set(0.95, 0.55, 1.55);
  shoeR.position.set(0, -0.02, 0.05);
  legR.tip.add(shoeR);
  torsoPivot.add(legR.sh);

  const updateFace = (opts: Omit<FaceOpts, "skin" | "hairColor" | "hairStyle">) => {
    drawCharacterFace(faceCtx, {
      skin,
      hairColor: hairCol,
      hairStyle: cfg.hairStyle ?? "parted",
      ...opts,
    });
    faceTex.needsUpdate = true;
  };

  updateFace({ mood: "neutral" });

  return {
    root,
    torsoPivot,
    headPivot,
    siren,
    armL,
    armR,
    legL,
    legR,
    keyProp,
    keyGlint,
    keyFobPivot,
    keyFobMesh,
    phoneProp,
    updateFace,
  };
}

export type Character3DRig = ReturnType<typeof createCharacter3D>;

/** Returns smooth 0..1 lip-sync mouth opening synced to words.json at time `s`. */
export function speechOpen(words: { start: number; end: number }[], s: number): number {
  const w = words.find((wd) => s >= wd.start - 0.02 && s <= wd.end + 0.02);
  if (!w) return 0;
  const u = (s - w.start) / Math.max(0.08, w.end - w.start);
  return 0.35 + 0.65 * Math.abs(Math.sin(u * Math.PI * 2.2));
}

/** High-level procedural acting driver for Character3DRig: walk cycles, talking lip-sync, gestures, blinking. */
export function animateCharacter3D(
  c: Character3DRig,
  opts: {
    s: number;
    mode?: "idle" | "walk" | "sit" | "feetUp" | "lean" | "panic" | "reach" | "holdPhone" | "holdKey";
    seated?: boolean;
    gesture?: number; // 0..1 blend for reach/holdPhone/holdKey/panic
    talkOpen?: number; // 0..1 lip-sync
    mood?: FaceOpts["mood"];
    sunglasses?: boolean;
    blush?: boolean;
    sweat?: boolean;
    blink?: boolean;
    lookX?: number;
    lookY?: number;
    browLift?: number;
    headYaw?: number;
    headTilt?: number;
    leanX?: number; // torso forward lean (radians)
    leanZ?: number; // torso forward shift toward camera (world units)
    walkSpeed?: number;
    keyScale?: number;
    keyGlint?: number; // 0..1 star sparkle on key
    squash?: number; // e.g. -0.08..0.08 volume-preserving bounce
  }
) {
  const { s, mode = "idle", gesture = 1, talkOpen = 0 } = opts;
  const g = Math.max(0, Math.min(1, gesture));
  const blink = opts.blink ?? (s + c.root.position.x * 0.37) % 3.6 > 3.48;
  const sq = opts.squash ?? 0;
  const isSeated = mode === "sit" || opts.seated === true;

  // Reset baseline transforms cleanly
  c.torsoPivot.position.set(0, (isSeated ? 0.90 : 1.05) + Math.sin(s * 2.6) * 0.015, opts.leanZ ?? 0);
  c.torsoPivot.rotation.set(opts.leanX ?? 0, 0, 0);
  c.torsoPivot.scale.set(1 + sq, 1 - sq, 1 + sq * 0.5);
  c.headPivot.rotation.set(0, opts.headYaw ?? 0, opts.headTilt ?? 0);
  c.headPivot.scale.set(1 + sq * 0.6, 1 - sq * 0.6, 1 + sq * 0.3);
  c.armL.sh.rotation.set(0, 0, 0);
  c.armL.el.rotation.set(0, 0, 0);
  c.armR.sh.rotation.set(0, 0, 0);
  c.armR.el.rotation.set(0, 0, 0);
  c.legL.sh.rotation.set(0, 0, 0);
  c.legL.el.rotation.set(0, 0, 0);
  c.legR.sh.rotation.set(0, 0, 0);
  c.legR.el.rotation.set(0, 0, 0);
  c.keyProp.visible = false;
  if (c.keyGlint) c.keyGlint.visible = false;
  c.phoneProp.visible = false;

  if (isSeated) {
    // Seated thighs forward & knees bent; arms bent forward so hands rest naturally on desk/armrests
    c.legL.sh.rotation.x = -1.35;
    c.legL.el.rotation.x = 1.25;
    c.legR.sh.rotation.x = -1.35;
    c.legR.el.rotation.x = 1.25;
    c.armL.sh.rotation.set(-0.56, 0.12, -0.22);
    c.armL.el.rotation.set(-0.72, 0, 0.18);
    c.armR.sh.rotation.set(-0.52, -0.1, 0.2);
    c.armR.el.rotation.set(-0.68, 0, -0.16);
  }

  // Talking head nod & micro-gesticulation
  if (talkOpen > 0.05) {
    c.headPivot.rotation.x = -0.04 + talkOpen * 0.08;
    c.headPivot.rotation.z = Math.sin(s * 5.2) * 0.04;
    c.armL.sh.rotation.z = -0.14 - talkOpen * 0.16;
    c.armL.el.rotation.z = -0.22;
  }

  if (mode === "walk") {
    const sp = opts.walkSpeed ?? 8.5;
    const stride = Math.sin(s * sp);
    c.torsoPivot.position.y = 1.05 + Math.abs(Math.cos(s * sp)) * 0.055;
    c.torsoPivot.rotation.x = 0.08;
    c.legL.sh.rotation.x = stride * 0.55;
    c.legL.el.rotation.x = Math.max(0, -stride * 0.65);
    c.legR.sh.rotation.x = -stride * 0.55;
    c.legR.el.rotation.x = Math.max(0, stride * 0.65);
    c.armL.sh.rotation.x = -stride * 0.48;
    c.armR.sh.rotation.x = stride * 0.48;
  } else if (mode === "feetUp") {
    c.torsoPivot.rotation.x = -0.34;
    c.legL.sh.rotation.x = -1.42;
    c.legL.el.rotation.x = 0.25;
    c.legR.sh.rotation.x = -1.36;
    c.legR.el.rotation.x = 0.2;
    c.armL.sh.rotation.z = -0.25;
  } else if (mode === "lean") {
    c.torsoPivot.rotation.x = 0.28;
    c.headPivot.rotation.x = -0.15;
  } else if (mode === "panic") {
    c.armL.sh.rotation.z = -g * 2.45;
    c.armR.sh.rotation.z = g * 2.45;
    c.headPivot.rotation.x = -0.12 * g;
  } else if (mode === "holdKey") {
    c.armR.sh.rotation.set(-0.52 * (1 - g) - g * 0.48, g * 0.32, 0.2 * (1 - g) + g * 1.66);
    c.armR.el.rotation.set(-0.68 * (1 - g), 0, -0.16 * (1 - g) + g * 0.44);
    c.keyProp.visible = g > 0.15;
    c.keyProp.scale.setScalar(opts.keyScale ?? 1.52);
    const swing = Math.sin(s * 5.2) * 0.09;
    c.keyProp.rotation.set(g * 0.22, -0.22, -(c.armR.sh.rotation.z + c.armR.el.rotation.z) + swing);
    if (c.keyFobPivot) {
      c.keyFobPivot.rotation.z = Math.sin(s * 5.2 - 0.6) * 0.12;
    }
    if (c.keyGlint && (opts.keyGlint ?? 0) > 0.05) {
      c.keyGlint.visible = true;
      c.keyGlint.scale.setScalar((opts.keyGlint ?? 0) * 1.2);
      c.keyGlint.rotation.z = s * 2.4;
    }
  } else if (mode === "holdPhone") {
    c.torsoPivot.rotation.x = -0.34;
    c.legL.sh.rotation.x = -1.42;
    c.legL.el.rotation.x = 0.25;
    c.legR.sh.rotation.x = -1.36;
    c.legR.el.rotation.x = 0.2;
    c.armR.sh.rotation.x = -g * 1.05;
    c.armR.sh.rotation.z = -g * 0.3;
    c.armR.sh.rotation.y = g * 0.45;
    c.phoneProp.visible = g > 0.15;
  } else if (mode === "reach") {
    c.armR.sh.rotation.z = g * 1.32;
    c.armR.sh.rotation.x = -g * 0.35;
  }

  c.updateFace({
    mood: opts.mood ?? "neutral",
    talkOpen,
    blink,
    sunglasses: opts.sunglasses,
    blush: opts.blush,
    sweat: opts.sweat,
    lookX: opts.lookX,
    lookY: opts.lookY,
    browLift: opts.browLift,
  });
}

/** 3D Wall/Desk Monitor or TV for in-world graphics & screenReveal transitions (supports custom color, label, and WebGLRenderTarget texture). */
export function createMonitorTV3D(opts?: PropColorOpts & { width?: number; height?: number; screenTex?: THREE.Texture }) {
  const g = new THREE.Group();
  const w = opts?.width ?? 1.55;
  const h = opts?.height ?? 1.05;
  const bezel = new THREE.Mesh(new THREE.BoxGeometry(w, h, 0.12), toonMat(opts?.color ?? 0x1e293b));
  bezel.castShadow = true;
  addBoxInkOutline(bezel, 0.015);
  addInkEdges(bezel);
  g.add(bezel);

  const screenMat = new THREE.MeshBasicMaterial({
    color: opts?.screenTex ? 0xffffff : 0x0f172a,
    map: opts?.screenTex ?? null,
  });
  const screen = new THREE.Mesh(new THREE.PlaneGeometry(w - 0.14, h - 0.14), screenMat);
  screen.position.z = 0.064;
  g.add(screen);

  const led = new THREE.Mesh(new THREE.SphereGeometry(0.022, 8, 8), new THREE.MeshBasicMaterial({ color: opts?.accentColor ?? 0x22c55e }));
  led.position.set(w * 0.42, -h * 0.44, 0.065);
  g.add(led);

  if (opts?.label) {
    const tag = new THREE.Mesh(
      new THREE.PlaneGeometry(Math.min(w * 0.7, 0.72), 0.13),
      toonMat(0xffffff, { map: texSignPlaque(opts.label, "", "#0f172a", "#f8fafc") })
    );
    tag.position.set(0, -h * 0.5 - 0.08, 0.02);
    g.add(tag);
  }

  return { group: g, screen, screenMat, led };
}

/** 3D Color-Variant Lunchbox / Carrying Case with beveled body, arched handle & clasp. */
export function createLunchbox3D(opts?: PropColorOpts) {
  const g = new THREE.Group();
  const body = new THREE.Mesh(new RoundedBoxGeometry(0.42, 0.26, 0.24, 2, 0.025), toonMat(opts?.color ?? 0xd9342b));
  body.position.y = 0.13;
  body.castShadow = true;
  addBoxInkOutline(body, 0.013);
  g.add(body);

  const lid = new THREE.Mesh(new RoundedBoxGeometry(0.435, 0.085, 0.255, 2, 0.022), toonMat(opts?.secondaryColor ?? opts?.color ?? 0xb91c1c));
  lid.position.y = 0.302;
  lid.castShadow = true;
  addBoxInkOutline(lid, 0.012);
  g.add(lid);

  const handle = new THREE.Mesh(new THREE.TorusGeometry(0.085, 0.019, 10, 18, Math.PI), toonMat(opts?.accentColor ?? 0x1e293b));
  handle.position.y = 0.342;
  addInkOutline(handle, 0.012);
  g.add(handle);

  const clasp = new THREE.Mesh(new RoundedBoxGeometry(0.075, 0.062, 0.032, 2, 0.008), toonMat(opts?.accentColor ?? 0xfacc15));
  clasp.position.set(0, 0.255, 0.134);
  addBoxInkOutline(clasp, 0.009);
  g.add(clasp);

  g.userData.handleLocalPos = new THREE.Vector3(0, 0.427, 0);
  g.userData.baseY = 0;
  return g;
}

/** 3D Executive Briefcase with corner trim, twin latches, and arched top handle. */
export function createBriefcase3D(opts?: PropColorOpts) {
  const g = new THREE.Group();
  const bodyCol = opts?.color ?? 0x4a3121;
  const trimCol = opts?.secondaryColor ?? 0x2c1b10;
  const brassCol = opts?.accentColor ?? 0xfacc15;

  const body = new THREE.Mesh(new RoundedBoxGeometry(0.50, 0.34, 0.13, 2, 0.022), toonMat(bodyCol));
  body.position.y = 0.17;
  body.castShadow = true;
  addBoxInkOutline(body, 0.013);
  g.add(body);

  const seam = new THREE.Mesh(new THREE.BoxGeometry(0.506, 0.018, 0.136), toonMat(trimCol));
  seam.position.y = 0.24;
  g.add(seam);

  for (const lx of [-0.13, 0.13]) {
    const latch = new THREE.Mesh(new RoundedBoxGeometry(0.052, 0.048, 0.022, 2, 0.006), toonMat(brassCol));
    latch.position.set(lx, 0.24, 0.072);
    addBoxInkOutline(latch, 0.007);
    g.add(latch);
  }

  const handle = new THREE.Mesh(new THREE.TorusGeometry(0.078, 0.017, 10, 18, Math.PI), toonMat(trimCol));
  handle.position.y = 0.34;
  addInkOutline(handle, 0.011);
  g.add(handle);

  g.userData.handleLocalPos = new THREE.Vector3(0, 0.418, 0);
  g.userData.baseY = 0;
  return g;
}

/** 3D Sweeping Broom with flared straw bristle head, collar band, and long wooden handle. */
export function createBroom3D(opts?: PropColorOpts) {
  const g = new THREE.Group();
  const bristleCol = opts?.color ?? 0xeab308;
  const handleCol = opts?.secondaryColor ?? 0xb47842;
  const bandCol = opts?.accentColor ?? 0xdc2626;

  // Flared broom bristles (4-sided frustum flattened in Z so it reads unmistakably as a broom silhouette)
  const bristleGeo = new THREE.CylinderGeometry(0.075, 0.165, 0.25, 4);
  bristleGeo.rotateY(Math.PI / 4);
  bristleGeo.scale(1.18, 1.0, 0.34);
  const bristles = new THREE.Mesh(bristleGeo, toonMat(bristleCol));
  bristles.position.y = 0.125;
  bristles.castShadow = true;
  addInkOutline(bristles, 0.013);
  g.add(bristles);

  // Horizontal twine/stitching bands on bristle head
  for (const by of [0.16, 0.20]) {
    const band = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.016, 0.088), toonMat(bandCol));
    band.position.y = by;
    addBoxInkOutline(band, 0.006);
    g.add(band);
  }

  // Collar/ferrule connecting bristles to wooden handle
  const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.058, 0.085, 12), toonMat(bandCol));
  collar.position.y = 0.285;
  addInkOutline(collar, 0.011);
  g.add(collar);

  // Long cylindrical wooden handle with rounded top cap
  const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.023, 0.023, 0.98, 12), toonMat(handleCol));
  shaft.position.y = 0.81;
  shaft.castShadow = true;
  addInkOutline(shaft, 0.011);
  g.add(shaft);

  const cap = new THREE.Mesh(new THREE.SphereGeometry(0.028, 10, 10), toonMat(bandCol));
  cap.position.y = 1.305;
  addInkOutline(cap, 0.010);
  g.add(cap);

  g.userData.gripTopY = 1.20;
  g.userData.gripBotY = 0.84;
  g.userData.baseY = 0;
  return g;
}

/** 3D Shovel / Digging Tool with color-variant blade & wooden handle. */
export function createShovel3D(opts?: PropColorOpts) {
  const g = new THREE.Group();
  const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.026, 0.96, 12), toonMat(opts?.secondaryColor ?? 0xb47842));
  shaft.position.y = 0.78;
  shaft.castShadow = true;
  addInkOutline(shaft, 0.011);
  g.add(shaft);

  const grip = new THREE.Mesh(new RoundedBoxGeometry(0.16, 0.044, 0.044, 2, 0.01), toonMat(opts?.accentColor ?? 0x1e293b));
  grip.position.y = 1.26;
  addBoxInkOutline(grip, 0.010);
  g.add(grip);

  const blade = new THREE.Mesh(new RoundedBoxGeometry(0.24, 0.30, 0.036, 2, 0.01), toonMat(opts?.color ?? 0x475569));
  blade.position.y = 0.15;
  blade.castShadow = true;
  addBoxInkOutline(blade, 0.012);
  g.add(blade);

  g.userData.gripTopY = 1.12;
  g.userData.gripBotY = 0.78;
  g.userData.baseY = 0;
  return g;
}

/** 3D Industrial / Office Locker with louver vents & handle in configurable colors. */
export function createLocker3D(opts?: PropColorOpts) {
  const g = new THREE.Group();
  const body = new THREE.Mesh(new THREE.BoxGeometry(0.72, 2.05, 0.56), toonMat(opts?.color ?? 0x64748b));
  body.position.y = 1.025;
  body.castShadow = true;
  addBoxInkOutline(body, 0.015);
  addInkEdges(body);
  g.add(body);

  for (let i = 0; i < 3; i++) {
    const vent = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.03, 0.02), toonMat(0x1e293b));
    vent.position.set(0, 1.78 - i * 0.08, 0.285);
    g.add(vent);
  }

  const handle = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.18, 0.05), toonMat(opts?.accentColor ?? 0xe2e8f0));
  handle.position.set(0.24, 1.08, 0.295);
  addBoxInkOutline(handle, 0.008);
  g.add(handle);

  return g;
}

/** 3D Cash / Money Stack with wrapper band in configurable colors. */
export function createMoneyStack3D(opts?: PropColorOpts) {
  const g = new THREE.Group();
  const bills = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.10, 0.16), toonMat(opts?.color ?? 0x4caf50));
  bills.position.y = 0.05;
  bills.castShadow = true;
  addBoxInkOutline(bills, 0.01);
  g.add(bills);

  const band = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.106, 0.168), toonMat(opts?.accentColor ?? 0xf5c518));
  band.position.y = 0.05;
  addBoxInkOutline(band, 0.006);
  g.add(band);

  return g;
}
