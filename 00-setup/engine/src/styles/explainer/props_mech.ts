// explainer-shorts-studio mechanical & diagram props (9mm cartridge, cutaways, pistol cutaway, 3D gauge, calipers, ruler, cork bottle, football).
// Multi-part sculpted 3D geometry (LatheGeometry, ExtrudeGeometry, TubeGeometry, RoundedBoxGeometry) with per-part ink IDs.
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import {
  assignInkIds,
  getRiflingTexture,
  makeCelMat,
  makeGaugeDialTexture,
  makeGroundShadow,
  makeHatchMat,
} from "./materials";
import { EXPLAINER_T, ExplainerPropSpec, hashStr, mulberry32 } from "./tokens";

const clamp01 = (v: number) => Math.max(0, Math.min(1, v));

const localTexCache = new Map<string, THREE.CanvasTexture>();

function getLocalTex(key: string, builder: () => THREE.CanvasTexture): THREE.CanvasTexture {
  const existing = localTexCache.get(key);
  if (existing) return existing;
  const tex = builder();
  localTexCache.set(key, tex);
  return tex;
}

function propInkStart(spec: ExplainerPropSpec): number {
  return 500 + (hashStr(spec.id || "mech") % 400);
}

/** Scales ExtrudeGeometry UVs so world-space cross-section hatches align cleanly at 45 degrees. */
function scaleExtrudeUVs(geo: THREE.BufferGeometry, scaleU: number, scaleV: number): void {
  const uv = geo.attributes.uv;
  if (!uv) return;
  for (let i = 0; i < uv.count; i++) {
    uv.setXY(i, uv.getX(i) * scaleU, uv.getY(i) * scaleV);
  }
  uv.needsUpdate = true;
}

/** Builds a flat sliced cutaway cross-section slab with hatched front/back caps and solid cel side rims. */
function makeCutawaySlab(
  shape: THREE.Shape,
  depth: number,
  capMat: THREE.Material,
  sideMat: THREE.Material,
  uvScaleU: number,
  uvScaleV: number
): THREE.Mesh {
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth,
    bevelEnabled: false,
    curveSegments: 20,
  });
  scaleExtrudeUVs(geo, uvScaleU, uvScaleV);
  return new THREE.Mesh(geo, [capMat, sideMat]);
}

/** Builds a sculpted outer shell with crisp bevelled edges. */
function makeBeveledShell(
  shape: THREE.Shape,
  depth: number,
  mat: THREE.Material,
  bevelSize = 0.022,
  bevelThickness = 0.028
): THREE.Mesh {
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth,
    bevelEnabled: true,
    bevelSize,
    bevelThickness,
    bevelSegments: 2,
    curveSegments: 20,
  });
  return new THREE.Mesh(geo, mat);
}

/** Parametric 3D helix curve for recoil springs and firing pin springs along +X. */
class HelixCurve3 extends THREE.Curve<THREE.Vector3> {
  constructor(
    private x0: number,
    private x1: number,
    private radius: number,
    private turns: number
  ) {
    super();
  }
  getPoint(t: number, target = new THREE.Vector3()): THREE.Vector3 {
    const ang = t * this.turns * Math.PI * 2;
    const x = THREE.MathUtils.lerp(this.x0, this.x1, t);
    const y = Math.sin(ang) * this.radius;
    const z = Math.cos(ang) * this.radius;
    return target.set(x, y, z);
  }
}

/** Smooth 2D rounded-rectangle Path for trigger guard cutouts and recesses. */
function makeRoundedRectPath(x0: number, y0: number, x1: number, y1: number, r: number): THREE.Path {
  const p = new THREE.Path();
  p.moveTo(x0 + r, y0);
  p.lineTo(x1 - r, y0);
  p.quadraticCurveTo(x1, y0, x1, y0 + r);
  p.lineTo(x1, y1 - r);
  p.quadraticCurveTo(x1, y1, x1 - r, y1);
  p.lineTo(x0 + r, y1);
  p.quadraticCurveTo(x0, y1, x0, y1 - r);
  p.lineTo(x0, y0 + r);
  p.quadraticCurveTo(x0, y0, x0 + r, y0);
  return p;
}

/** Builds the closed-base smooth 9mm ogive copper bullet mesh pointing along +X. */
function buildOgiveBulletMesh(
  color: THREE.ColorRepresentation,
  glow: boolean
): THREE.Mesh {
  const pts: THREE.Vector2[] = [
    new THREE.Vector2(0.0, 0.0),
    new THREE.Vector2(0.315, 0.0),
    new THREE.Vector2(0.344, 0.038),
    new THREE.Vector2(0.347, 0.32),
  ];
  const ogiveSteps = 18;
  for (let i = 1; i <= ogiveSteps; i++) {
    const t = i / ogiveSteps;
    const r = 0.347 * Math.sqrt(Math.max(0, 1 - Math.pow(t, 1.85)));
    const y = 0.32 + 0.82 * t;
    pts.push(new THREE.Vector2(Math.max(0, r), y));
  }
  const geo = new THREE.LatheGeometry(pts, 36);
  const mat = makeCelMat(color, {
    gloss: true,
    emissive: glow ? "#f6c744" : "#000000",
    emissiveIntensity: glow ? 0.24 : 0,
  });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.rotation.z = -Math.PI / 2;
  mesh.castShadow = true;
  return mesh;
}

/** Internal cartridge builder allowing pistol subassemblies to omit floor grains & ground shadows. */
function buildCartridgeAssembly(
  spec: ExplainerPropSpec,
  opts: { includeShadow: boolean; includeFloorGrains: boolean }
): THREE.Group {
  const g = new THREE.Group();
  const split = spec.splitAmt ?? 0;
  const casingX = -1.16 - split * 0.46;

  // 1. Exact 9mm casing profile (chamfered rim r=0.39, groove r=0.32, tapered body 0.385->0.365, stepped mouth)
  const casingPts: THREE.Vector2[] = [
    new THREE.Vector2(0.0, 0.036),
    new THREE.Vector2(0.172, 0.036),
    new THREE.Vector2(0.174, 0.0),
    new THREE.Vector2(0.338, 0.0),
    new THREE.Vector2(0.382, 0.022),
    new THREE.Vector2(0.39, 0.042),
    new THREE.Vector2(0.39, 0.095),
    new THREE.Vector2(0.372, 0.114),
    new THREE.Vector2(0.32, 0.134),
    new THREE.Vector2(0.32, 0.204),
    new THREE.Vector2(0.366, 0.228),
    new THREE.Vector2(0.385, 0.255),
    new THREE.Vector2(0.365, 1.44),
    new THREE.Vector2(0.354, 1.484),
    new THREE.Vector2(0.348, 1.5),
    new THREE.Vector2(0.332, 1.5),
    new THREE.Vector2(0.332, 1.18),
    new THREE.Vector2(0.0, 1.18),
  ];
  const casing = new THREE.Mesh(
    new THREE.LatheGeometry(casingPts, 36),
    makeCelMat(spec.color ?? EXPLAINER_T.diagramWorld.brass[0], { gloss: true })
  );
  casing.rotation.z = -Math.PI / 2;
  casing.position.x = casingX;
  casing.castShadow = true;
  g.add(casing);

  // 2. Dark primer pocket ring (#6b7d92) + recessed silver primer cap (#a7b8c8)
  const pocketRing = new THREE.Mesh(
    new THREE.CylinderGeometry(0.17, 0.17, 0.022, 24),
    makeCelMat(EXPLAINER_T.diagramWorld.steel[1])
  );
  pocketRing.rotation.z = Math.PI / 2;
  pocketRing.position.x = casingX + 0.024;
  g.add(pocketRing);

  const primerPts: THREE.Vector2[] = [
    new THREE.Vector2(0.0, 0.0),
    new THREE.Vector2(0.132, 0.0),
    new THREE.Vector2(0.146, 0.012),
    new THREE.Vector2(0.146, 0.032),
    new THREE.Vector2(0.0, 0.032),
  ];
  const primer = new THREE.Mesh(
    new THREE.LatheGeometry(primerPts, 24),
    makeCelMat(EXPLAINER_T.diagramWorld.steel[0], { gloss: true })
  );
  primer.rotation.z = Math.PI / 2;
  primer.position.x = casingX + 0.034;
  g.add(primer);

  // 3. Closed-base smooth ogive copper bullet (#e0662c)
  const bullet = buildOgiveBulletMesh(
    spec.accentColor ?? EXPLAINER_T.diagramWorld.copper[0],
    !!spec.glow
  );
  bullet.position.x = 0.02 + split * 0.65;
  g.add(bullet);

  // 4. Optional golden halo when spec.glow is enabled
  if (spec.glow) {
    const innerHalo = new THREE.Mesh(
      new THREE.CapsuleGeometry(0.45, 1.56, 8, 20),
      new THREE.MeshBasicMaterial({
        color: "#f6c744",
        transparent: true,
        opacity: 0.24,
        depthWrite: false,
      })
    );
    innerHalo.rotation.z = Math.PI / 2;
    innerHalo.position.x = split * 0.1;
    innerHalo.userData.noInk = true;
    g.add(innerHalo);

    const outerHalo = new THREE.Mesh(
      new THREE.CapsuleGeometry(0.56, 1.66, 8, 20),
      new THREE.MeshBasicMaterial({
        color: "#ffe17a",
        transparent: true,
        opacity: 0.12,
        depthWrite: false,
      })
    );
    outerHalo.rotation.z = Math.PI / 2;
    outerHalo.position.x = split * 0.1;
    outerHalo.userData.noInk = true;
    g.add(outerHalo);
  }

  // 5. Scattered dark gunpowder grains near base when lying on the floor
  if (opts.includeFloorGrains) {
    const rnd = mulberry32(hashStr(spec.id || "cart") + 17);
    const grainMats = [makeCelMat("#383d46"), makeCelMat("#4a505b"), makeCelMat("#2b3038")];
    for (let i = 0; i < 11; i++) {
      const r = 0.018 + rnd() * 0.016;
      const grain = new THREE.Mesh(new THREE.SphereGeometry(r, 8, 6), grainMats[i % grainMats.length]);
      const nearTip = i >= 8;
      const gx = nearTip ? 1.05 + rnd() * 0.34 : -1.42 + rnd() * 0.48;
      const gz = (rnd() - 0.5) * 0.66;
      grain.position.set(gx, -0.372 + r * 0.5, gz);
      g.add(grain);
    }
  }

  // 6. Ground contact shadow directly beneath (y = -0.38 local for floor resting at pos[1] = 0.39)
  if (opts.includeShadow) {
    if (split > 0.15) {
      const shCase = makeGroundShadow(1.65, 0.9, 0.28);
      shCase.position.set(-0.42 - split * 0.45, -0.38, 0.06);
      g.add(shCase);

      const shBullet = makeGroundShadow(1.25, 0.8, 0.28);
      shBullet.position.set(0.6 + split * 0.65, -0.38, 0.06);
      g.add(shBullet);
    } else {
      const sh = makeGroundShadow(2.55, 0.94, 0.3);
      sh.position.set(0.05, -0.38, 0.06);
      g.add(sh);
    }
  }

  return g;
}

/** 1. Sculpted 9mm cartridge (chamfered rim, groove, tapered brass, recessed primer, ogive copper bullet). */
export function buildCartridgeProp(spec: ExplainerPropSpec): THREE.Group {
  const isHorizontal = !spec.rot || (Math.abs(spec.rot[2]) < 0.45 && Math.abs(spec.rot[0]) < 0.45);
  const onFloor = isHorizontal && Math.abs((spec.pos?.[1] ?? 0.39) - 0.39) < 0.2 && !spec.splitAmt && !spec.glow;
  const g = buildCartridgeAssembly(spec, {
    includeShadow: isHorizontal,
    includeFloorGrains: onFloor,
  });
  assignInkIds(g, propInkStart(spec));
  return g;
}

/** 2. Half-cutaway 9mm cartridge with 45-degree hatched walls, primer cup + anvil, and packed charcoal powder. */
export function buildCartridgeCutawayProp(spec: ExplainerPropSpec): THREE.Group {
  const g = new THREE.Group();
  const split = spec.splitAmt ?? 0;
  const casingX = -1.16 - split * 0.46;

  // Half-cut brass casing outer/inner shell (back half z <= 0, front z > 0 open toward camera)
  const shellPts: THREE.Vector2[] = [
    new THREE.Vector2(0.175, 0.0),
    new THREE.Vector2(0.338, 0.0),
    new THREE.Vector2(0.382, 0.022),
    new THREE.Vector2(0.39, 0.042),
    new THREE.Vector2(0.39, 0.095),
    new THREE.Vector2(0.372, 0.114),
    new THREE.Vector2(0.32, 0.134),
    new THREE.Vector2(0.32, 0.204),
    new THREE.Vector2(0.366, 0.228),
    new THREE.Vector2(0.385, 0.255),
    new THREE.Vector2(0.365, 1.44),
    new THREE.Vector2(0.354, 1.484),
    new THREE.Vector2(0.348, 1.5),
    new THREE.Vector2(0.305, 1.5),
    new THREE.Vector2(0.295, 0.3),
    new THREE.Vector2(0.275, 0.275),
    new THREE.Vector2(0.055, 0.275),
    new THREE.Vector2(0.055, 0.205),
    new THREE.Vector2(0.175, 0.205),
    new THREE.Vector2(0.175, 0.0),
  ];
  const casingShell = new THREE.Mesh(
    new THREE.LatheGeometry(shellPts, 28, Math.PI * 0.5, Math.PI),
    makeCelMat(EXPLAINER_T.diagramWorld.brass[0], { gloss: true, side: THREE.DoubleSide })
  );
  casingShell.rotation.z = -Math.PI / 2;
  casingShell.position.x = casingX;
  casingShell.castShadow = true;
  g.add(casingShell);

  // Hatched flat ExtrudeGeometry cutaway wall caps (upper & lower wall slices on z = 0)
  const hatchMat = makeHatchMat(EXPLAINER_T.diagramWorld.brass[0], "#947744", 6, 6);
  const wallSideMat = makeCelMat("#b2935e");
  for (const sign of [1, -1] as const) {
    const wallShape = new THREE.Shape();
    wallShape.moveTo(0.205, sign * 0.052);
    wallShape.lineTo(0.205, sign * 0.175);
    wallShape.lineTo(0.0, sign * 0.175);
    wallShape.lineTo(0.0, sign * 0.338);
    wallShape.lineTo(0.022, sign * 0.382);
    wallShape.lineTo(0.042, sign * 0.39);
    wallShape.lineTo(0.095, sign * 0.39);
    wallShape.lineTo(0.114, sign * 0.372);
    wallShape.lineTo(0.134, sign * 0.32);
    wallShape.lineTo(0.204, sign * 0.32);
    wallShape.lineTo(0.228, sign * 0.366);
    wallShape.lineTo(0.255, sign * 0.385);
    wallShape.lineTo(1.44, sign * 0.365);
    wallShape.lineTo(1.484, sign * 0.354);
    wallShape.lineTo(1.5, sign * 0.348);
    wallShape.lineTo(1.5, sign * 0.305);
    wallShape.lineTo(0.3, sign * 0.295);
    wallShape.lineTo(0.275, sign * 0.175);
    wallShape.lineTo(0.275, sign * 0.052);
    wallShape.closePath();

    const wallSlab = makeCutawaySlab(wallShape, 0.018, hatchMat, wallSideMat, 0.55, 0.55);
    wallSlab.position.set(casingX, 0, -0.009);
    g.add(wallSlab);
  }

  // Cutaway silver primer cup + internal anvil at base
  const cupPts: THREE.Vector2[] = [
    new THREE.Vector2(0.0, 0.0),
    new THREE.Vector2(0.168, 0.0),
    new THREE.Vector2(0.168, 0.195),
    new THREE.Vector2(0.125, 0.195),
    new THREE.Vector2(0.125, 0.042),
    new THREE.Vector2(0.0, 0.042),
  ];
  const cup = new THREE.Mesh(
    new THREE.LatheGeometry(cupPts, 20, Math.PI * 0.5, Math.PI),
    makeCelMat(EXPLAINER_T.diagramWorld.steel[0], { gloss: true, side: THREE.DoubleSide })
  );
  cup.rotation.z = -Math.PI / 2;
  cup.position.x = casingX + 0.012;
  g.add(cup);

  const cupHatchMat = makeHatchMat(EXPLAINER_T.diagramWorld.steel[0], EXPLAINER_T.diagramWorld.steel[1], 6, 6);
  const cupSideMat = makeCelMat(EXPLAINER_T.diagramWorld.steel[1]);
  const cupBackShape = new THREE.Shape();
  cupBackShape.moveTo(0, -0.168);
  cupBackShape.lineTo(0.195, -0.168);
  cupBackShape.lineTo(0.195, -0.125);
  cupBackShape.lineTo(0.042, -0.125);
  cupBackShape.lineTo(0.042, 0.125);
  cupBackShape.lineTo(0.195, 0.125);
  cupBackShape.lineTo(0.195, 0.168);
  cupBackShape.lineTo(0, 0.168);
  cupBackShape.closePath();
  const cupSlice = makeCutawaySlab(cupBackShape, 0.016, cupHatchMat, cupSideMat, 0.9, 0.9);
  cupSlice.position.set(casingX + 0.012, 0, -0.008);
  g.add(cupSlice);

  // Brass/steel primer anvil inside the cup
  const anvilShape = new THREE.Shape();
  anvilShape.moveTo(0.055, -0.095);
  anvilShape.lineTo(0.18, -0.05);
  anvilShape.lineTo(0.18, 0.05);
  anvilShape.lineTo(0.055, 0.095);
  anvilShape.lineTo(0.095, 0.0);
  anvilShape.closePath();
  const anvil = makeBeveledShell(anvilShape, 0.04, makeCelMat("#7c8ea3", { gloss: true }), 0.006, 0.006);
  anvil.position.set(casingX + 0.015, 0, -0.02);
  g.add(anvil);

  // Packed cluster of tiny dark charcoal powder spheres inside cavity (or ember glow if spec.glow)
  const rnd = mulberry32(hashStr(spec.id || "cut_cart") + 53);
  const powderCols = spec.glow
    ? EXPLAINER_T.diagramWorld.gas
    : (["#363b44", "#454c58", "#2d323b"] as const);
  const powderMats = powderCols.map((c) =>
    makeCelMat(c, {
      emissive: spec.glow ? c : "#000000",
      emissiveIntensity: spec.glow ? 0.35 : 0,
    })
  );
  const cavityX0 = casingX + 0.34;
  const cavityX1 = casingX + 1.13;
  const grainCount = 52;
  for (let i = 0; i < grainCount; i++) {
    const row = i % 5;
    const col = Math.floor(i / 5);
    const u = (col + 0.4 + (rnd() - 0.5) * 0.5) / 11;
    const v = (row - 2 + (rnd() - 0.5) * 0.55) / 2.4;
    const px = THREE.MathUtils.lerp(cavityX0, cavityX1, clamp01(u));
    const py = v * 0.235;
    const maxZ = Math.sqrt(Math.max(0.01, 0.24 * 0.24 - py * py));
    const pz = -maxZ * (0.1 + rnd() * 0.65) + (i % 3 === 0 ? 0.075 : 0);
    const r = 0.04 + rnd() * 0.022;
    const grain = new THREE.Mesh(new THREE.SphereGeometry(r, 9, 7), powderMats[i % powderMats.length]);
    grain.position.set(px, py, pz);
    g.add(grain);
  }

  // Seated copper bullet
  const bullet = buildOgiveBulletMesh(
    spec.accentColor ?? EXPLAINER_T.diagramWorld.copper[0],
    false
  );
  bullet.position.x = 0.02 + split * 0.65;
  g.add(bullet);

  const isHorizontal = !spec.rot || (Math.abs(spec.rot[2]) < 0.45 && Math.abs(spec.rot[0]) < 0.45);
  if (isHorizontal) {
    const sh = makeGroundShadow(2.55, 0.94, 0.3);
    sh.position.set(0.05, -0.38, 0.06);
    g.add(sh);
  }

  assignInkIds(g, propInkStart(spec));
  return g;
}

/** 3. Multi-part cutaway semi-auto pistol (olive frame, mag spring/follower/5 rounds, slate slide, rifled bore, recoil spring, firing pin, extractor, ejector, optional bolted gauge). */
export function buildPistolCutawayProp(spec: ExplainerPropSpec): THREE.Group {
  const g = new THREE.Group();
  const baseInkId = propInkStart(spec);
  const slideOffsetX = -(spec.slideBack ?? 0) * 1.15;

  const greenMat = makeCelMat(EXPLAINER_T.diagramWorld.pistolGreen);
  const greenSideMat = makeCelMat("#5e7848");
  const greenHatchMat = makeHatchMat(EXPLAINER_T.diagramWorld.pistolGreen, "#546b3e", 8, 8);
  const greenPocketMat = makeCelMat("#3b4a2d");

  const slideSolidMat = makeCelMat(EXPLAINER_T.diagramWorld.steel[1], { gloss: true });
  const slideHatchMat = makeHatchMat(EXPLAINER_T.diagramWorld.steel[0], EXPLAINER_T.diagramWorld.steel[1], 8, 3);
  const slideGrooveMat = makeCelMat(EXPLAINER_T.diagramWorld.steel[2]);

  const barrelHatchMat = makeHatchMat("#b8c8d8", "#7d90a6", 6, 6);
  const barrelSideMat = makeCelMat("#8da0b5");

  // --- A. OLIVE-GREEN POLYMER FRAME (contoured grip ~18 deg, beavertail, finger undercut, Picatinny rails, trigger guard) ---
  const buildFramePerimeter = (shape: THREE.Shape) => {
    shape.moveTo(2.05, 1.46);
    shape.lineTo(2.05, 1.21);
    shape.lineTo(1.98, 1.16);
    // Picatinny rail slots along front dust cover underside
    shape.lineTo(1.88, 1.16);
    shape.lineTo(1.88, 1.11);
    shape.lineTo(1.74, 1.11);
    shape.lineTo(1.74, 1.16);
    shape.lineTo(1.6, 1.16);
    shape.lineTo(1.6, 1.11);
    shape.lineTo(1.46, 1.11);
    shape.lineTo(1.46, 1.16);
    shape.lineTo(0.46, 1.16);
    // Trigger guard front curve & finger-rest undercut
    shape.lineTo(0.42, 0.72);
    shape.quadraticCurveTo(0.39, 0.64, 0.28, 0.64);
    shape.lineTo(-0.46, 0.64);
    shape.quadraticCurveTo(-0.59, 0.64, -0.64, 0.71);
    shape.quadraticCurveTo(-0.72, 0.71, -0.75, 0.61);
    // ~18-degree angled front grip strap
    shape.lineTo(-1.09, -0.52);
    shape.lineTo(-2.12, -0.52);
    // ~18-degree rear grip strap up to beavertail tang
    shape.lineTo(-1.73, 0.96);
    shape.quadraticCurveTo(-1.68, 1.16, -1.82, 1.32);
    shape.quadraticCurveTo(-1.92, 1.43, -1.72, 1.48);
    shape.lineTo(-0.56, 1.48);
    shape.lineTo(-0.56, 1.38);
    shape.lineTo(0.18, 1.38);
    shape.lineTo(0.18, 1.46);
    shape.closePath();
  };

  // Solid back frame shell + hollow perimeter rim (shared inkId so frame outline stays continuous without horizontal seam lines)
  const frameBackShape = new THREE.Shape();
  buildFramePerimeter(frameBackShape);
  frameBackShape.holes.push(makeRoundedRectPath(-0.48, 0.75, 0.31, 1.25, 0.08));
  const frameBack = makeBeveledShell(frameBackShape, 0.07, greenMat, 0.015, 0.014);
  frameBack.position.set(0, 0, -0.26);
  frameBack.castShadow = true;
  frameBack.userData.inkId = baseInkId;
  g.add(frameBack);

  // Magazine well cavity cutout (~18 deg slant)
  const magHole = new THREE.Path();
  magHole.moveTo(-1.97, -0.52);
  magHole.lineTo(-1.17, -0.52);
  magHole.lineTo(-0.76, 1.28);
  magHole.lineTo(-1.56, 1.28);
  magHole.closePath();

  // Recoil spring & trigger cam recess
  const mechHole = new THREE.Path();
  mechHole.moveTo(-0.58, 1.26);
  mechHole.lineTo(2.04, 1.26);
  mechHole.lineTo(2.04, 1.48);
  mechHole.lineTo(-0.58, 1.48);
  mechHole.closePath();

  const frameRimShape = new THREE.Shape();
  buildFramePerimeter(frameRimShape);
  frameRimShape.holes.push(makeRoundedRectPath(-0.48, 0.75, 0.31, 1.25, 0.08));
  frameRimShape.holes.push(magHole);
  frameRimShape.holes.push(mechHole);

  const frameRim = makeCutawaySlab(frameRimShape, 0.19, greenSideMat, greenSideMat, 0.34, 0.34);
  frameRim.position.set(0, 0, -0.19);
  frameRim.userData.inkId = baseInkId;
  g.add(frameRim);

  // Hatched cutaway front frame wall
  const frameFrontShape = new THREE.Shape();
  buildFramePerimeter(frameFrontShape);
  frameFrontShape.holes.push(makeRoundedRectPath(-0.48, 0.75, 0.31, 1.25, 0.08));
  frameFrontShape.holes.push(magHole);
  frameFrontShape.holes.push(mechHole);

  const frameFront = makeCutawaySlab(frameFrontShape, 0.04, greenHatchMat, greenSideMat, 0.34, 0.34);
  frameFront.position.set(0, 0, 0.0);
  frameFront.userData.inkId = baseInkId;
  g.add(frameFront);

  // Recessed dark magwell tube walls + black floorplate
  const magLinerShape = new THREE.Shape();
  magLinerShape.moveTo(-1.97, -0.52);
  magLinerShape.lineTo(-1.17, -0.52);
  magLinerShape.lineTo(-0.76, 1.28);
  magLinerShape.lineTo(-1.56, 1.28);
  magLinerShape.closePath();
  const magLiner = makeCutawaySlab(magLinerShape, 0.025, makeCelMat("#232730"), makeCelMat("#1d2028"), 1, 1);
  magLiner.position.set(0, 0, -0.185);
  g.add(magLiner);

  const floorPlate = new THREE.Mesh(
    new RoundedBoxGeometry(0.98, 0.13, 0.32, 2, 0.025),
    makeCelMat("#242830")
  );
  floorPlate.position.set(-1.61, -0.57, -0.11);
  g.add(floorPlate);

  // Dark olive internal cam pocket backing + red sear safety indicator dot
  const camBacking = new THREE.Mesh(
    new THREE.BoxGeometry(0.84, 0.28, 0.04),
    greenPocketMat
  );
  camBacking.position.set(-0.24, 1.4, -0.17);
  g.add(camBacking);

  const searSlot = new THREE.Mesh(
    new RoundedBoxGeometry(0.24, 0.1, 0.04, 2, 0.03),
    makeCelMat("#22262e")
  );
  searSlot.position.set(-0.22, 1.52, -0.13);
  searSlot.rotation.z = 0.28;
  g.add(searSlot);

  const searRedDot = new THREE.Mesh(
    new THREE.CylinderGeometry(0.036, 0.036, 0.05, 14),
    makeCelMat("#e03a2f")
  );
  searRedDot.rotation.x = Math.PI / 2;
  searRedDot.position.set(-0.27, 1.49, -0.11);
  g.add(searRedDot);

  // Curved black trigger blade
  const trigShape = new THREE.Shape();
  trigShape.moveTo(-0.08, 1.26);
  trigShape.lineTo(0.02, 1.26);
  trigShape.quadraticCurveTo(-0.06, 1.03, 0.04, 0.82);
  trigShape.lineTo(-0.05, 0.81);
  trigShape.quadraticCurveTo(-0.14, 1.03, -0.08, 1.26);
  const trigger = makeBeveledShell(trigShape, 0.08, makeCelMat("#2a2f38"), 0.01, 0.012);
  trigger.position.set(0, 0, -0.15);
  g.add(trigger);

  // 2 Steel takedown pins on frame side
  for (const px of [0.38, 1.44]) {
    const pin = new THREE.Mesh(
      new THREE.CylinderGeometry(0.046, 0.046, 0.31, 16),
      makeCelMat(EXPLAINER_T.diagramWorld.steel[0], { gloss: true })
    );
    pin.rotation.x = Math.PI / 2;
    pin.position.set(px, 1.32, -0.105);
    g.add(pin);
  }

  // --- B. MAGAZINE ZIG-ZAG WIRE SPRING + RED FOLLOWER + 5 TILTED CARTRIDGES ---
  // Zig-zag wire spring (TubeGeometry) from floorplate up to red follower
  const springPts: THREE.Vector3[] = [];
  const zigBends = 7;
  for (let i = 0; i <= zigBends; i++) {
    const u = i / zigBends;
    const cy = THREE.MathUtils.lerp(-0.46, 0.05, u);
    const centerX = THREE.MathUtils.lerp(-1.58, -1.43, u);
    const dir = i % 2 === 0 ? -1 : 1;
    const wx = centerX + dir * 0.28;
    const wz = -0.07 + (i % 2 === 0 ? -0.015 : 0.015);
    if (i > 0 && i < zigBends) {
      springPts.push(new THREE.Vector3(wx - dir * 0.03, cy - 0.012, wz));
      springPts.push(new THREE.Vector3(wx, cy, wz));
      springPts.push(new THREE.Vector3(wx - dir * 0.03, cy + 0.012, wz));
    } else {
      springPts.push(new THREE.Vector3(wx, cy, wz));
    }
  }
  const magSpringCurve = new THREE.CatmullRomCurve3(springPts, false, "centripetal", 0.15);
  const magSpring = new THREE.Mesh(
    new THREE.TubeGeometry(magSpringCurve, 96, 0.02, 8, false),
    makeCelMat("#cfd7df", { gloss: true })
  );
  g.add(magSpring);

  // Red magazine follower
  const followerShape = new THREE.Shape();
  followerShape.moveTo(-0.34, -0.045);
  followerShape.lineTo(0.32, -0.045);
  followerShape.lineTo(0.35, 0.035);
  followerShape.lineTo(0.06, 0.035);
  followerShape.lineTo(-0.04, 0.065);
  followerShape.lineTo(-0.34, 0.065);
  followerShape.closePath();
  const follower = makeBeveledShell(followerShape, 0.14, makeCelMat("#e03a2f"), 0.01, 0.01);
  follower.position.set(-1.42, 0.1, -0.14);
  follower.rotation.z = 0.08;
  g.add(follower);

  // 5 Tilted 9mm cartridges stacked in magazine
  for (let i = 0; i < 5; i++) {
    const round = buildCartridgeAssembly(
      { id: `${spec.id}_mag_${i}`, kind: "cartridge", pos: [0, 0, 0] },
      { includeShadow: false, includeFloorGrains: false }
    );
    round.position.set(-1.38 + i * 0.068, 0.25 + i * 0.245, -0.025);
    round.rotation.z = 0.09;
    round.scale.setScalar(0.345);
    g.add(round);
  }

  // --- C. SCULPTED SLATE-BLUE SLIDE (shifted back by spec.slideBack) ---
  const slideGroup = new THREE.Group();
  slideGroup.position.x = slideOffsetX;
  const slideInkId = baseInkId + 45;

  // Back solid slide shell with rear sight, front beveled nose, front sight, and open ejection port
  const slideBackShape = new THREE.Shape();
  slideBackShape.moveTo(-1.78, 1.56);
  slideBackShape.lineTo(2.08, 1.56);
  slideBackShape.lineTo(2.08, 2.08);
  slideBackShape.lineTo(1.98, 2.25);
  slideBackShape.lineTo(1.94, 2.35);
  slideBackShape.lineTo(1.83, 2.35);
  slideBackShape.lineTo(1.81, 2.25);
  // Open ejection port cutout over chamber
  slideBackShape.lineTo(0.42, 2.25);
  slideBackShape.lineTo(0.42, 1.98);
  slideBackShape.lineTo(-0.38, 1.98);
  slideBackShape.lineTo(-0.38, 2.25);
  // Rear sight notch
  slideBackShape.lineTo(-1.44, 2.25);
  slideBackShape.lineTo(-1.5, 2.36);
  slideBackShape.lineTo(-1.7, 2.36);
  slideBackShape.lineTo(-1.73, 2.25);
  slideBackShape.lineTo(-1.78, 2.2);
  slideBackShape.closePath();

  const slideBack = makeBeveledShell(slideBackShape, 0.065, slideSolidMat, 0.015, 0.015);
  slideBack.position.set(0, 0, -0.27);
  slideBack.castShadow = true;
  slideBack.userData.inkId = slideInkId;
  slideGroup.add(slideBack);

  // Hatched cutaway slide cross-section (extruded from z = -0.205 to +0.04 so internal striker/barrel pockets are genuinely hollow)
  const breechTopShape = new THREE.Shape();
  breechTopShape.moveTo(-1.76, 2.03);
  breechTopShape.lineTo(-0.53, 2.03);
  breechTopShape.lineTo(-0.53, 2.25);
  breechTopShape.lineTo(-1.44, 2.25);
  breechTopShape.lineTo(-1.5, 2.35);
  breechTopShape.lineTo(-1.7, 2.35);
  breechTopShape.lineTo(-1.73, 2.25);
  breechTopShape.lineTo(-1.76, 2.2);
  breechTopShape.closePath();
  const breechTop = makeCutawaySlab(breechTopShape, 0.245, slideHatchMat, slideSolidMat, 0.34, 0.34 * (8 / 3));
  breechTop.position.z = -0.205;
  breechTop.userData.inkId = slideInkId;
  slideGroup.add(breechTop);

  const breechBotShape = new THREE.Shape();
  breechBotShape.moveTo(-1.76, 1.57);
  breechBotShape.lineTo(-0.53, 1.57);
  breechBotShape.lineTo(-0.53, 1.81);
  breechBotShape.lineTo(-1.76, 1.81);
  breechBotShape.closePath();
  const breechBot = makeCutawaySlab(breechBotShape, 0.245, slideHatchMat, slideSolidMat, 0.34, 0.34 * (8 / 3));
  breechBot.position.z = -0.205;
  breechBot.userData.inkId = slideInkId;
  slideGroup.add(breechBot);

  const slideFrontShape = new THREE.Shape();
  slideFrontShape.moveTo(0.42, 2.16);
  slideFrontShape.lineTo(1.81, 2.16);
  slideFrontShape.lineTo(1.83, 2.34);
  slideFrontShape.lineTo(1.94, 2.34);
  slideFrontShape.lineTo(1.98, 2.25);
  slideFrontShape.lineTo(2.08, 2.16);
  slideFrontShape.closePath();
  const slideFront = makeCutawaySlab(slideFrontShape, 0.245, slideHatchMat, slideSolidMat, 0.34, 0.34 * (8 / 3));
  slideFront.position.z = -0.205;
  slideFront.userData.inkId = slideInkId;
  slideGroup.add(slideFront);

  // Lower muzzle bushing below barrel bore so slide retracts cleanly under barrel
  const muzzleBushingShape = new THREE.Shape();
  muzzleBushingShape.moveTo(1.96, 1.57);
  muzzleBushingShape.lineTo(2.08, 1.57);
  muzzleBushingShape.lineTo(2.08, 1.68);
  muzzleBushingShape.lineTo(1.96, 1.68);
  muzzleBushingShape.closePath();
  const muzzleBushing = makeCutawaySlab(muzzleBushingShape, 0.245, slideHatchMat, slideSolidMat, 0.34, 0.34 * (8 / 3));
  muzzleBushing.position.z = -0.205;
  muzzleBushing.userData.inkId = slideInkId;
  slideGroup.add(muzzleBushing);

  // Dark striker channel backing inside slide
  const strikerChannel = new THREE.Mesh(
    new THREE.BoxGeometry(1.22, 0.22, 0.04),
    makeCelMat("#242a33")
  );
  strikerChannel.position.set(-1.14, 1.92, -0.18);
  slideGroup.add(strikerChannel);

  // Angled rear slide serration grooves
  for (let i = 0; i < 4; i++) {
    const serration = new THREE.Mesh(
      new THREE.BoxGeometry(0.042, 0.48, 0.025),
      slideGrooveMat
    );
    serration.position.set(-1.62 + i * 0.11, 1.92, 0.042);
    serration.rotation.z = -0.12;
    slideGroup.add(serration);
  }

  // Firing pin (stepped LatheGeometry) & rear helical firing pin spring
  const fpPts: THREE.Vector2[] = [
    new THREE.Vector2(0.0, 0.0),
    new THREE.Vector2(0.036, 0.0),
    new THREE.Vector2(0.036, 0.06),
    new THREE.Vector2(0.062, 0.06),
    new THREE.Vector2(0.062, 0.56),
    new THREE.Vector2(0.028, 0.6),
    new THREE.Vector2(0.022, 0.72),
    new THREE.Vector2(0.0, 0.73),
  ];
  const firingPin = new THREE.Mesh(
    new THREE.LatheGeometry(fpPts, 18),
    makeCelMat("#cfd9e3", { gloss: true })
  );
  firingPin.rotation.z = -Math.PI / 2;
  firingPin.position.set(-1.26, 1.92, -0.05);
  slideGroup.add(firingPin);

  const fpSpringCurve = new HelixCurve3(-1.72, -1.24, 0.046, 7);
  const fpSpring = new THREE.Mesh(
    new THREE.TubeGeometry(fpSpringCurve, 84, 0.013, 6, false),
    makeCelMat("#9fb0c2", { gloss: true })
  );
  fpSpring.position.set(0, 1.92, -0.05);
  slideGroup.add(fpSpring);

  // Pivoting orange extractor (#f58a1f) with silver pivot pin
  const extShape = new THREE.Shape();
  extShape.moveTo(-1.14, 2.07);
  extShape.lineTo(-0.54, 2.07);
  extShape.lineTo(-0.52, 2.01);
  extShape.lineTo(-0.46, 2.01);
  extShape.lineTo(-0.46, 2.15);
  extShape.lineTo(-1.14, 2.15);
  extShape.closePath();
  const extractor = makeBeveledShell(extShape, 0.055, makeCelMat("#f58a1f"), 0.008, 0.008);
  extractor.position.set(0, 0, 0.042);
  slideGroup.add(extractor);

  const extPin = new THREE.Mesh(
    new THREE.CylinderGeometry(0.028, 0.028, 0.075, 14),
    makeCelMat("#f2f6fa", { gloss: true })
  );
  extPin.rotation.x = Math.PI / 2;
  extPin.position.set(-0.96, 2.11, 0.07);
  slideGroup.add(extPin);

  g.add(slideGroup);

  // --- D. BLUE EJECTOR (#3aa0e8) ON FRAME ---
  const ejShape = new THREE.Shape();
  ejShape.moveTo(-1.78, 1.5);
  ejShape.lineTo(-1.32, 1.5);
  ejShape.lineTo(-1.32, 1.62);
  ejShape.lineTo(-1.46, 1.62);
  ejShape.lineTo(-1.52, 1.76);
  ejShape.lineTo(-1.78, 1.76);
  ejShape.closePath();
  const ejector = makeBeveledShell(ejShape, 0.045, makeCelMat("#3aa0e8"), 0.008, 0.008);
  ejector.position.set(0, 0, 0.045);
  g.add(ejector);

  // --- E. CUTAWAY SPIRAL-RIFLED BARREL + CHAMBER BLOCK ---
  // Chamber outer/back shell + lower locking lug with cam slot
  const chamberInkId = baseInkId + 70;
  const chamberBackShape = new THREE.Shape();
  chamberBackShape.moveTo(-0.52, 1.68);
  chamberBackShape.lineTo(-0.34, 1.68);
  chamberBackShape.lineTo(-0.34, 1.38);
  chamberBackShape.lineTo(0.14, 1.38);
  chamberBackShape.lineTo(0.18, 1.68);
  chamberBackShape.lineTo(0.18, 2.155);
  chamberBackShape.lineTo(-0.52, 2.155);
  chamberBackShape.closePath();
  const chamberBack = makeBeveledShell(chamberBackShape, 0.055, makeCelMat(EXPLAINER_T.diagramWorld.steel[0], { gloss: true }), 0.01, 0.01);
  chamberBack.position.set(0, 0, -0.2);
  chamberBack.userData.inkId = chamberInkId;
  g.add(chamberBack);

  // Hatched chamber walls framing the chambered cartridge & locking lug
  const chamberTopShape = new THREE.Shape();
  chamberTopShape.moveTo(-0.52, 2.08);
  chamberTopShape.lineTo(0.18, 2.08);
  chamberTopShape.lineTo(0.18, 2.155);
  chamberTopShape.lineTo(-0.52, 2.155);
  chamberTopShape.closePath();
  const chamberTop = makeCutawaySlab(chamberTopShape, 0.18, barrelHatchMat, barrelSideMat, 0.5, 0.5);
  chamberTop.position.z = -0.144;
  chamberTop.userData.inkId = chamberInkId;
  g.add(chamberTop);

  const chamberBotShape = new THREE.Shape();
  chamberBotShape.moveTo(-0.52, 1.68);
  chamberBotShape.lineTo(-0.34, 1.68);
  chamberBotShape.lineTo(-0.34, 1.38);
  chamberBotShape.lineTo(0.14, 1.38);
  chamberBotShape.lineTo(0.18, 1.68);
  chamberBotShape.lineTo(0.18, 1.76);
  chamberBotShape.lineTo(-0.52, 1.76);
  chamberBotShape.closePath();
  const chamberBot = makeCutawaySlab(chamberBotShape, 0.18, barrelHatchMat, barrelSideMat, 0.5, 0.5);
  chamberBot.position.z = -0.144;
  chamberBot.userData.inkId = chamberInkId;
  g.add(chamberBot);

  // Curved kidney cam slot inside lower locking lug
  const camSlot = new THREE.Mesh(
    new RoundedBoxGeometry(0.24, 0.085, 0.04, 2, 0.028),
    makeCelMat("#5a6778")
  );
  camSlot.position.set(-0.1, 1.52, 0.022);
  camSlot.rotation.z = 0.25;
  g.add(camSlot);

  // Half-cylinder cutaway spiral-rifled barrel bore (LatheGeometry + getRiflingTexture)
  const boreLen = 1.94;
  const borePts = [
    new THREE.Vector2(0.165, 0),
    new THREE.Vector2(0.165, boreLen),
  ];
  const boreGeo = new THREE.LatheGeometry(borePts, 24, Math.PI * 0.5, Math.PI);
  const boreUv = boreGeo.attributes.uv;
  if (boreUv) {
    for (let i = 0; i < boreUv.count; i++) {
      boreUv.setXY(i, boreUv.getX(i) * 0.25, boreUv.getY(i) * 3.5);
    }
    boreUv.needsUpdate = true;
  }
  const bore = new THREE.Mesh(
    boreGeo,
    makeCelMat("#ffffff", {
      map: getRiflingTexture(EXPLAINER_T.diagramWorld.steel[0], EXPLAINER_T.diagramWorld.steel[2]),
      side: THREE.DoubleSide,
    })
  );
  bore.rotation.z = -Math.PI / 2;
  bore.position.set(0.16, 1.92, 0.015);
  g.add(bore);

  // Hatched upper & lower barrel wall strips framing the rifled bore
  for (const [y0, y1] of [
    [2.08, 2.155],
    [1.685, 1.76],
  ]) {
    const bWall = new THREE.Shape();
    bWall.moveTo(0.16, y0);
    bWall.lineTo(2.1, y0);
    bWall.lineTo(2.1, y1);
    bWall.lineTo(0.16, y1);
    bWall.closePath();
    const bSlab = makeCutawaySlab(bWall, 0.18, barrelHatchMat, barrelSideMat, 0.5, 0.5);
    bSlab.position.z = -0.144;
    g.add(bSlab);
  }

  // Chambered 9mm cartridge seated in breech
  const chamberRound = buildCartridgeAssembly(
    { id: `${spec.id}_chamber`, kind: "cartridge", pos: [0, 0, 0] },
    { includeShadow: false, includeFloorGrains: false }
  );
  chamberRound.position.set(-0.22, 1.92, -0.01);
  chamberRound.scale.setScalar(0.415);
  g.add(chamberRound);

  // --- F. WOUND 12-TURN HELICAL RECOIL SPRING ON STEEL GUIDE ROD ---
  const guideRod = new THREE.Mesh(
    new THREE.CylinderGeometry(0.036, 0.036, 1.84, 12),
    makeCelMat(EXPLAINER_T.diagramWorld.steel[0], { gloss: true })
  );
  guideRod.rotation.z = Math.PI / 2;
  guideRod.position.set(1.11, 1.49, -0.05);
  g.add(guideRod);

  const guideFlange = new THREE.Mesh(
    new THREE.CylinderGeometry(0.092, 0.092, 0.055, 16),
    makeCelMat(EXPLAINER_T.diagramWorld.steel[1], { gloss: true })
  );
  guideFlange.rotation.z = Math.PI / 2;
  guideFlange.position.set(0.21, 1.49, -0.05);
  g.add(guideFlange);

  const recoilEnd = Math.max(0.95, 1.98 + slideOffsetX * 0.42);
  const recoilCurve = new HelixCurve3(0.24, recoilEnd, 0.088, 12);
  const recoilSpring = new THREE.Mesh(
    new THREE.TubeGeometry(recoilCurve, 156, 0.018, 8, false),
    makeCelMat("#d5dfe8", { gloss: true })
  );
  recoilSpring.position.set(0, 1.49, -0.05);
  g.add(recoilSpring);

  // --- G. OPTIONAL 3D BOLTED PRESSURE GAUGE MOUNTED DIRECTLY ON TOP OF BREECH ---
  if (spec.gaugeNorm !== undefined) {
    const gauge = buildPressureGauge3D({
      ...spec,
      id: `${spec.id}_gauge`,
      pos: [0, 0, 0],
      rot: undefined,
      scale: 1,
    });
    gauge.position.set(-0.18, 2.86, -0.05);
    gauge.scale.setScalar(0.68);
    g.add(gauge);
  }

  const sh = makeGroundShadow(4.1, 1.15, 0.28);
  sh.position.set(-0.05, -0.63, 0.04);
  g.add(sh);

  assignInkIds(g, baseInkId);
  return g;
}

/** 4. 3D bolted pressure gauge with steel neck/flange, dial texture, 3D red needle driven by spec.gaugeNorm, and center cap. */
export function buildPressureGauge3D(spec: ExplainerPropSpec): THREE.Group {
  const g = new THREE.Group();
  const handle = spec.handleText ?? "@studio";

  // Steel pipe neck + chamfered bolted mounting flange collar
  const flange = new THREE.Mesh(
    new THREE.CylinderGeometry(0.2, 0.23, 0.11, 12),
    makeCelMat(EXPLAINER_T.diagramWorld.steel[0], { gloss: true })
  );
  flange.position.set(0, -0.99, 0);
  g.add(flange);

  const upperCollar = new THREE.Mesh(
    new THREE.CylinderGeometry(0.15, 0.16, 0.07, 16),
    makeCelMat(EXPLAINER_T.diagramWorld.steel[0], { gloss: true })
  );
  upperCollar.position.set(0, -0.74, 0);
  g.add(upperCollar);

  const stem = new THREE.Mesh(
    new THREE.CylinderGeometry(0.11, 0.11, 0.3, 16),
    makeCelMat(EXPLAINER_T.diagramWorld.steel[1], { gloss: true })
  );
  stem.position.set(0, -0.87, 0);
  g.add(stem);

  // Dark steel bezel drum + front torus rim
  const bezel = new THREE.Mesh(
    new THREE.CylinderGeometry(0.75, 0.75, 0.22, 36),
    makeCelMat(EXPLAINER_T.diagramWorld.steel[1], { gloss: true })
  );
  bezel.rotation.x = Math.PI / 2;
  bezel.castShadow = true;
  g.add(bezel);

  const rim = new THREE.Mesh(
    new THREE.TorusGeometry(0.71, 0.062, 12, 36),
    makeCelMat("#5a6c82", { gloss: true })
  );
  rim.position.z = 0.095;
  g.add(rim);

  // Cream dial face textured via makeGaugeDialTexture
  const dialMat = new THREE.MeshBasicMaterial({
    map: makeGaugeDialTexture(handle),
  });
  const dialFace = new THREE.Mesh(new THREE.CircleGeometry(0.66, 36), dialMat);
  dialFace.position.z = 0.116;
  g.add(dialFace);

  // Sculpted 3D red needle pivoting smoothly around center (0, 0)
  const norm = clamp01(spec.gaugeNorm ?? 0.65);
  const angle = THREE.MathUtils.lerp((125 * Math.PI) / 180, -(125 * Math.PI) / 180, norm);

  const needlePivot = new THREE.Group();
  needlePivot.position.set(0, 0, 0.136);
  needlePivot.rotation.z = angle;

  const needleShape = new THREE.Shape();
  needleShape.moveTo(-0.036, -0.1);
  needleShape.lineTo(0.036, -0.1);
  needleShape.lineTo(0.016, 0.51);
  needleShape.lineTo(0.0, 0.54);
  needleShape.lineTo(-0.016, 0.51);
  needleShape.closePath();
  const needle = makeBeveledShell(needleShape, 0.022, makeCelMat("#e03a2f"), 0.005, 0.006);
  needlePivot.add(needle);
  g.add(needlePivot);

  // Center black cap
  const cap = new THREE.Mesh(
    new THREE.CylinderGeometry(0.088, 0.096, 0.05, 24),
    makeCelMat(EXPLAINER_T.inkHex)
  );
  cap.rotation.x = Math.PI / 2;
  cap.position.set(0, 0, 0.155);
  g.add(cap);

  assignInkIds(g, propInkStart(spec));
  return g;
}

/** Deterministic Canvas2D texture for caliper beam ticks and ruler ticks. */
function getMetricScaleTexture(
  bgHex: string,
  widthPx: number,
  heightPx: number,
  vertical: boolean,
  labelText?: string
): THREE.CanvasTexture {
  const key = `scale_${bgHex}_${widthPx}x${heightPx}_${vertical ? "V" : "H"}_${labelText ?? ""}`;
  return getLocalTex(key, () => {
    const c = document.createElement("canvas");
    c.width = widthPx;
    c.height = heightPx;
    const g = c.getContext("2d")!;
    g.fillStyle = bgHex;
    g.fillRect(0, 0, widthPx, heightPx);

    g.strokeStyle = EXPLAINER_T.inkHex;
    g.fillStyle = EXPLAINER_T.inkHex;
    g.lineWidth = 4;

    if (vertical) {
      const steps = 28;
      for (let i = 1; i < steps; i++) {
        const y = (i / steps) * heightPx;
        const major = i % 5 === 0;
        g.beginPath();
        g.moveTo(0, y);
        g.lineTo(major ? widthPx * 0.52 : widthPx * 0.3, y);
        g.stroke();
      }
    } else {
      const steps = 32;
      for (let i = 1; i < steps; i++) {
        const x = (i / steps) * widthPx;
        const major = i % 5 === 0;
        const tickH = major ? heightPx * 0.44 : heightPx * 0.25;
        g.beginPath();
        g.moveTo(x, heightPx);
        g.lineTo(x, heightPx - tickH);
        g.stroke();
      }
    }

    if (labelText) {
      g.font = "bold 36px Poppins, sans-serif";
      g.textAlign = "center";
      g.textBaseline = "middle";
      g.fillText(labelText, widthPx * 0.5, heightPx * 0.62);
    }

    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 4;
    return t;
  });
}

/** 5. Sculpted vernier calipers with beveled jaws, metric beam, yellow housing, and thumb wheel. */
export function buildCalipersProp(spec: ExplainerPropSpec): THREE.Group {
  const g = new THREE.Group();
  const handle = spec.handleText ?? "@studio";
  const jawGap = 0.7 + (spec.splitAmt ?? 0) * 0.4;
  const upperJawY = -0.35 + jawGap;
  const steelMat = makeCelMat(EXPLAINER_T.diagramWorld.steel[0], { gloss: true });

  // Vertical steel scale beam + top internal measuring nib
  const beamShape = new THREE.Shape();
  beamShape.moveTo(0.06, -0.68);
  beamShape.lineTo(0.32, -0.68);
  beamShape.lineTo(0.32, 0.88);
  beamShape.lineTo(0.14, 1.06);
  beamShape.lineTo(0.06, 1.06);
  beamShape.closePath();
  const beam = makeBeveledShell(beamShape, 0.06, steelMat, 0.01, 0.012);
  beam.position.z = -0.03;
  beam.castShadow = true;
  g.add(beam);

  const scaleTicks = new THREE.Mesh(
    new THREE.PlaneGeometry(0.22, 1.44),
    new THREE.MeshBasicMaterial({
      map: getMetricScaleTexture(EXPLAINER_T.diagramWorld.steel[0], 128, 512, true),
    })
  );
  scaleTicks.position.set(0.19, 0.12, 0.044);
  scaleTicks.userData.noInk = true;
  g.add(scaleTicks);

  // Fixed lower measuring jaw (flat upper edge at y = -0.35)
  const lowerJawShape = new THREE.Shape();
  lowerJawShape.moveTo(-0.58, -0.35);
  lowerJawShape.lineTo(0.32, -0.35);
  lowerJawShape.lineTo(0.32, -0.64);
  lowerJawShape.lineTo(-0.1, -0.64);
  lowerJawShape.quadraticCurveTo(-0.34, -0.6, -0.58, -0.38);
  lowerJawShape.closePath();
  const lowerJaw = makeBeveledShell(lowerJawShape, 0.068, steelMat, 0.01, 0.012);
  lowerJaw.position.z = -0.034;
  g.add(lowerJaw);

  // Sliding upper jaw + carriage sleeve + yellow digital/vernier housing + thumb wheel
  const sliderGroup = new THREE.Group();
  sliderGroup.position.y = upperJawY;

  const upperJawShape = new THREE.Shape();
  upperJawShape.moveTo(-0.58, 0.0);
  upperJawShape.lineTo(0.12, 0.0);
  upperJawShape.lineTo(0.12, 0.28);
  upperJawShape.lineTo(-0.14, 0.28);
  upperJawShape.quadraticCurveTo(-0.36, 0.23, -0.58, 0.03);
  upperJawShape.closePath();
  const upperJaw = makeBeveledShell(upperJawShape, 0.068, steelMat, 0.01, 0.012);
  upperJaw.position.z = -0.034;
  sliderGroup.add(upperJaw);

  const carriage = new THREE.Mesh(
    new RoundedBoxGeometry(0.34, 0.42, 0.11, 2, 0.02),
    makeCelMat(EXPLAINER_T.diagramWorld.steel[1], { gloss: true })
  );
  carriage.position.set(0.2, 0.12, 0);
  sliderGroup.add(carriage);

  const yellowBox = new THREE.Mesh(
    new RoundedBoxGeometry(0.68, 0.36, 0.12, 2, 0.025),
    makeCelMat(spec.color ?? "#f6c744")
  );
  yellowBox.position.set(0.46, 0.14, 0.01);
  sliderGroup.add(yellowBox);

  const housingFace = new THREE.Mesh(
    new THREE.PlaneGeometry(0.58, 0.26),
    new THREE.MeshBasicMaterial({
      map: getMetricScaleTexture("#f6c744", 256, 128, false, handle),
    })
  );
  housingFace.position.set(0.46, 0.14, 0.072);
  housingFace.userData.noInk = true;
  sliderGroup.add(housingFace);

  // Knurled thumb wheel + lock screw
  const thumbWheel = new THREE.Mesh(
    new THREE.CylinderGeometry(0.105, 0.105, 0.09, 20),
    makeCelMat(EXPLAINER_T.diagramWorld.steel[1], { gloss: true })
  );
  thumbWheel.rotation.x = Math.PI / 2;
  thumbWheel.position.set(0.26, -0.15, 0.0);
  sliderGroup.add(thumbWheel);

  const thumbAxle = new THREE.Mesh(
    new THREE.CylinderGeometry(0.032, 0.032, 0.105, 12),
    makeCelMat(EXPLAINER_T.diagramWorld.steel[0], { gloss: true })
  );
  thumbAxle.rotation.x = Math.PI / 2;
  thumbAxle.position.set(0.26, -0.15, 0.0);
  sliderGroup.add(thumbAxle);

  const lockScrew = new THREE.Mesh(
    new THREE.CylinderGeometry(0.045, 0.045, 0.09, 12),
    makeCelMat(EXPLAINER_T.diagramWorld.steel[0], { gloss: true })
  );
  lockScrew.position.set(0.22, 0.37, 0);
  sliderGroup.add(lockScrew);

  g.add(sliderGroup);

  if ((spec.pos?.[1] ?? 1) < 0.75) {
    const sh = makeGroundShadow(1.6, 0.65, 0.24);
    sh.position.set(0.08, -0.68, 0.04);
    g.add(sh);
  }

  assignInkIds(g, propInkStart(spec));
  return g;
}

/** 6. Yellow metric drafting ruler with beveled profile and sharp black millimeter tick marks. */
export function buildRulerProp(spec: ExplainerPropSpec): THREE.Group {
  const g = new THREE.Group();
  const yellow = spec.color ?? "#f6c744";

  const rulerShape = new THREE.Shape();
  rulerShape.moveTo(-0.76, -0.17);
  rulerShape.lineTo(0.76, -0.17);
  rulerShape.lineTo(0.76, 0.17);
  rulerShape.lineTo(-0.76, 0.17);
  rulerShape.closePath();

  const body = makeBeveledShell(rulerShape, 0.065, makeCelMat(yellow), 0.015, 0.018);
  body.position.z = -0.032;
  body.castShadow = true;
  g.add(body);

  // Subtle raised top grip ridge
  const ridge = new THREE.Mesh(
    new RoundedBoxGeometry(1.42, 0.065, 0.04, 2, 0.01),
    makeCelMat("#e0b22d")
  );
  ridge.position.set(0, 0.09, 0.042);
  g.add(ridge);

  // Crisp black metric ticks along bottom edge
  const tickFace = new THREE.Mesh(
    new THREE.PlaneGeometry(1.48, 0.24),
    new THREE.MeshBasicMaterial({
      map: getMetricScaleTexture(yellow, 512, 128, false),
    })
  );
  tickFace.position.set(0, -0.045, 0.052);
  tickFace.userData.noInk = true;
  g.add(tickFace);

  assignInkIds(g, propInkStart(spec));
  return g;
}

/** 7. Tapered green glass bottle with rolled neck lip, translucent walls, inner gas bubbles, and cork stopper. */
export function buildCorkBottleProp(spec: ExplainerPropSpec): THREE.Group {
  const g = new THREE.Group();
  const corkPop = spec.splitAmt ?? 0;

  // Sculpted bottle silhouette (punt heel -> body -> S-curve neck -> rolled lip)
  const bottlePts: THREE.Vector2[] = [
    new THREE.Vector2(0.0, 0.02),
    new THREE.Vector2(0.29, 0.02),
    new THREE.Vector2(0.35, 0.05),
    new THREE.Vector2(0.37, 0.11),
    new THREE.Vector2(0.355, 0.72),
    new THREE.Vector2(0.32, 0.82),
    new THREE.Vector2(0.22, 0.94),
    new THREE.Vector2(0.152, 1.06),
    new THREE.Vector2(0.145, 1.32),
    new THREE.Vector2(0.178, 1.355),
    new THREE.Vector2(0.178, 1.4),
    new THREE.Vector2(0.14, 1.41),
  ];
  const bottleMat = makeCelMat(spec.color ?? "#3a945b", {
    gloss: true,
    transparent: true,
    opacity: 0.76,
  });
  bottleMat.depthWrite = false;

  const bottle = new THREE.Mesh(new THREE.LatheGeometry(bottlePts, 32), bottleMat);
  bottle.castShadow = true;
  g.add(bottle);

  // Subtle green liquid base inside bottle
  const liquid = new THREE.Mesh(
    new THREE.CylinderGeometry(0.32, 0.33, 0.42, 24),
    makeCelMat("#2a7a48", { transparent: true, opacity: 0.52 })
  );
  liquid.position.y = 0.25;
  liquid.userData.noInk = true;
  g.add(liquid);

  // Inner bright green gas bubbles visible through translucent glass
  const rnd = mulberry32(hashStr(spec.id || "bottle") + 89);
  const bubbleCols = ["#7ed957", "#a4f26b", "#57c27a"];
  const bubbleMats = bubbleCols.map((c) =>
    makeCelMat(c, { emissive: c, emissiveIntensity: 0.25 })
  );
  for (let i = 0; i < 14; i++) {
    const ang = rnd() * Math.PI * 2;
    const rad = rnd() * 0.22;
    const by = 0.18 + (i / 14) * 0.82 + (rnd() - 0.5) * 0.06;
    const maxR = by > 0.75 ? 0.1 : 0.23;
    const br = 0.036 + rnd() * 0.034;
    const bubble = new THREE.Mesh(new THREE.SphereGeometry(br, 10, 8), bubbleMats[i % bubbleMats.length]);
    bubble.position.set(Math.cos(ang) * Math.min(rad, maxR), by, Math.sin(ang) * Math.min(rad, maxR));
    g.add(bubble);
  }

  // Tapered beveled cork stopper
  const corkPts: THREE.Vector2[] = [
    new THREE.Vector2(0.0, 0.0),
    new THREE.Vector2(0.11, 0.0),
    new THREE.Vector2(0.122, 0.025),
    new THREE.Vector2(0.148, 0.255),
    new THREE.Vector2(0.132, 0.28),
    new THREE.Vector2(0.0, 0.28),
  ];
  const cork = new THREE.Mesh(
    new THREE.LatheGeometry(corkPts, 22),
    makeCelMat("#c89658", { grain: true })
  );
  cork.position.y = 1.31 + corkPop * 0.5;
  g.add(cork);

  if ((spec.pos?.[1] ?? 1) < 0.25) {
    const sh = makeGroundShadow(1.0, 0.85, 0.26);
    sh.position.set(0.04, 0.01, 0.04);
    g.add(sh);
  }

  assignInkIds(g, propInkStart(spec));
  return g;
}

/** 8. Sculpted prolate American football with pointed tips, white end stripes, curved panel seams, and 3D laces. */
export function buildFootballProp(spec: ExplainerPropSpec): THREE.Group {
  const g = new THREE.Group();
  const halfLen = 0.72;
  const maxR = 0.42;

  const radiusAtU = (u: number) => maxR * Math.pow(Math.sin(Math.PI * clamp01(u)), 0.78);

  // Main pigskin body (LatheGeometry along X via rotation.z = -Math.PI/2)
  const bodyPts: THREE.Vector2[] = [];
  const steps = 36;
  for (let i = 0; i <= steps; i++) {
    const u = i / steps;
    bodyPts.push(new THREE.Vector2(radiusAtU(u), (u - 0.5) * 2 * halfLen));
  }
  const body = new THREE.Mesh(
    new THREE.LatheGeometry(bodyPts, 32),
    makeCelMat(spec.color ?? "#8c4a2b", { grain: true })
  );
  body.rotation.z = -Math.PI / 2;
  body.castShadow = true;
  g.add(body);

  // Two crisp white circumferential stripes near the ends
  const stripeMat = makeCelMat(EXPLAINER_T.white);
  for (const [u0, u1] of [
    [0.165, 0.22],
    [0.78, 0.835],
  ]) {
    const sPts: THREE.Vector2[] = [];
    for (let i = 0; i <= 4; i++) {
      const u = THREE.MathUtils.lerp(u0, u1, i / 4);
      sPts.push(new THREE.Vector2(radiusAtU(u) + 0.005, (u - 0.5) * 2 * halfLen));
    }
    const band = new THREE.Mesh(new THREE.LatheGeometry(sPts, 32), stripeMat);
    band.rotation.z = -Math.PI / 2;
    g.add(band);
  }

  // 4 Curved panel seam ribs
  const seamMat = makeCelMat("#542714");
  for (let s = 0; s < 4; s++) {
    const phi = (s * Math.PI) / 2;
    const seamPts: THREE.Vector3[] = [];
    for (let i = 1; i < 16; i++) {
      const u = i / 16;
      const r = radiusAtU(u) + 0.003;
      const x = (u - 0.5) * 2 * halfLen;
      seamPts.push(new THREE.Vector3(x, Math.cos(phi) * r, Math.sin(phi) * r));
    }
    const seamCurve = new THREE.CatmullRomCurve3(seamPts);
    g.add(new THREE.Mesh(new THREE.TubeGeometry(seamCurve, 24, 0.009, 6, false), seamMat));
  }

  // Center white lace spine + 7 curved cross-laces
  const spinePts: THREE.Vector3[] = [];
  for (let i = 0; i <= 12; i++) {
    const u = THREE.MathUtils.lerp(0.34, 0.66, i / 12);
    const x = (u - 0.5) * 2 * halfLen;
    spinePts.push(new THREE.Vector3(x, radiusAtU(u) + 0.012, 0));
  }
  const laceMat = makeCelMat(EXPLAINER_T.white);
  g.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(spinePts), 16, 0.015, 6, false), laceMat));

  for (let i = 0; i < 7; i++) {
    const u = THREE.MathUtils.lerp(0.355, 0.645, i / 6);
    const x = (u - 0.5) * 2 * halfLen;
    const r = radiusAtU(u) + 0.014;
    const crossPts: THREE.Vector3[] = [];
    for (let j = 0; j <= 4; j++) {
      const a = THREE.MathUtils.lerp(-0.18, 0.18, j / 4);
      crossPts.push(new THREE.Vector3(x, Math.cos(a) * r, Math.sin(a) * r));
    }
    const crossCurve = new THREE.CatmullRomCurve3(crossPts);
    g.add(new THREE.Mesh(new THREE.TubeGeometry(crossCurve, 8, 0.014, 6, false), laceMat));
  }

  assignInkIds(g, propInkStart(spec));
  return g;
}
