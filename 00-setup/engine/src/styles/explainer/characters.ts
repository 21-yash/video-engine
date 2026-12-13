// explainer-shorts-studio 6.5-7 head tall sculpted 3D flat-inked characters.
// Identity = unique top colour + silhouette + prop; tiny dot+line faces (< 8% frame height).
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { assignInkIds, getBanknoteTexture, makeCelMat, makeGroundShadow, makeHatchMat } from "./materials";
import { buildPropMesh } from "./sets";
import {
  ExplainerActorInShot,
  ExplainerCastSpec,
  ExplainerPoseName,
  EXPLAINER_T,
  hashStr,
  mulberry32,
} from "./tokens";

const clamp01 = (v: number) => Math.max(0, Math.min(1, v));
const smoothstep = (e0: number, e1: number, x: number) => {
  const t = clamp01((x - e0) / (e1 - e0));
  return t * t * (3 - 2 * t);
};

const geoCache = new Map<string, THREE.BufferGeometry>();

function cachedGeo<T extends THREE.BufferGeometry>(key: string, builder: () => T): T {
  const existing = geoCache.get(key);
  if (existing) return existing as T;
  const g = builder();
  g.userData.cached = true;
  geoCache.set(key, g);
  return g;
}

/** Smooth sculpted oval cranium with jawline & chin taper and clean nape tuck. */
function getSculptedHeadGeo(): THREE.BufferGeometry {
  return cachedGeo("sculpted_head_v1", () => {
    const geo = new THREE.SphereGeometry(0.112, 26, 20);
    const pos = geo.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < pos.count; i++) {
      const vx = pos.getX(i);
      const vy = pos.getY(i);
      const vz = pos.getZ(i);
      const nx = vx / 0.112;
      const ny = vy / 0.112;
      const nz = vz / 0.112;

      let sx = vx * 0.87;
      let sy = vy * 1.12;
      let sz = vz * 0.98;

      // Jaw & chin taper below cheekbone level
      if (ny < -0.1) {
        const low = smoothstep(-0.1, -0.94, ny);
        const jawTaper = 1.0 - 0.34 * low;
        sx *= jawTaper;
        if (nz > 0) {
          // Subtle pointed comic chin & angled front jaw
          sz += 0.013 * low * nz;
          sy -= 0.008 * smoothstep(-0.45, -0.98, ny) * nz;
        } else {
          // Clean occipital nape tuck at back of skull above neck
          sy += 0.018 * low * (-nz);
          sz += 0.008 * low * (-nz);
        }
      }

      // Slight temple/cheek plane flattening so ears seat flush
      if (Math.abs(nx) > 0.7 && ny > -0.35 && ny < 0.45) {
        sx *= 0.97;
      }

      // Slight upper-back cranium volume
      if (ny > 0.1 && nz < 0) {
        sz -= 0.007 * smoothstep(0.1, 0.75, ny) * (-nz);
      }

      pos.setXYZ(i, sx, sy, sz);
    }
    geo.computeVertexNormals();
    return geo;
  });
}

/** Lofted torso with sloped trapezius shoulders, chest fullness, waist taper & curved hem. */
function getSculptedTorsoGeo(): THREE.BufferGeometry {
  return cachedGeo("sculpted_torso_v1", () => {
    const slices: { y: number; rx: number; rz: number; zOff: number }[] = [
      { y: -0.055, rx: 0.158, rz: 0.104, zOff: 0.0 },   // shirt bottom hem
      { y: -0.025, rx: 0.154, rz: 0.102, zOff: 0.0 },   // lower hip drape
      { y: 0.085, rx: 0.136, rz: 0.090, zOff: -0.002 }, // tapered waist
      { y: 0.220, rx: 0.151, rz: 0.100, zOff: 0.003 },  // ribcage
      { y: 0.355, rx: 0.168, rz: 0.110, zOff: 0.006 },  // upper chest
      { y: 0.435, rx: 0.172, rz: 0.100, zOff: 0.002 },  // shoulder ridge
      { y: 0.485, rx: 0.120, rz: 0.078, zOff: -0.002 }, // trapezius slope
      { y: 0.518, rx: 0.062, rz: 0.059, zOff: -0.002 }, // neck collar base
    ];
    const radialSegs = 24;
    const rows = slices.length;
    const positions: number[] = [];
    const uvs: number[] = [];
    const indices: number[] = [];

    for (let r = 0; r < rows; r++) {
      const s = slices[r];
      const v = (s.y + 0.055) / (0.518 + 0.055);
      for (let i = 0; i <= radialSegs; i++) {
        const u = i / radialSegs;
        const th = u * Math.PI * 2 + Math.PI; // start seam at back (-Z)
        const x = s.rx * Math.sin(th);
        const z = s.rz * Math.cos(th) + s.zOff;
        positions.push(x, s.y, z);
        uvs.push(u, v);
      }
    }

    const stride = radialSegs + 1;
    for (let r = 0; r < rows - 1; r++) {
      for (let i = 0; i < radialSegs; i++) {
        const a = r * stride + i;
        const b = r * stride + i + 1;
        const c = (r + 1) * stride + i;
        const d = (r + 1) * stride + i + 1;
        // Winding verified for x = rx*sin(th), z = rz*cos(th): CCW from outside
        indices.push(a, b, c);
        indices.push(b, d, c);
      }
    }

    // Bottom cap
    const botCenterIdx = positions.length / 3;
    positions.push(0, slices[0].y, slices[0].zOff);
    uvs.push(0.5, 0);
    for (let i = 0; i < radialSegs; i++) {
      indices.push(botCenterIdx, i + 1, i);
    }

    // Top cap
    const topCenterIdx = positions.length / 3;
    const topStart = (rows - 1) * stride;
    positions.push(0, slices[rows - 1].y, slices[rows - 1].zOff);
    uvs.push(0.5, 1);
    for (let i = 0; i < radialSegs; i++) {
      indices.push(topCenterIdx, topStart + i, topStart + i + 1);
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
    geo.setAttribute("uv", new THREE.Float32BufferAttribute(uvs, 2));
    geo.setIndex(indices);
    geo.computeVertexNormals();

    // Average seam normals at i=0 and i=radialSegs so there is zero shading seam
    const norm = geo.attributes.normal as THREE.BufferAttribute;
    const n0 = new THREE.Vector3();
    const n1 = new THREE.Vector3();
    for (let r = 0; r < rows; r++) {
      const idx0 = r * stride;
      const idx1 = r * stride + radialSegs;
      n0.fromBufferAttribute(norm, idx0);
      n1.fromBufferAttribute(norm, idx1);
      n0.add(n1).normalize();
      norm.setXYZ(idx0, n0.x, n0.y, n0.z);
      norm.setXYZ(idx1, n0.x, n0.y, n0.z);
    }
    norm.needsUpdate = true;
    return geo;
  });
}

/** Flared short t-shirt sleeve lathe with smooth rounded shoulder cap & cuff lip. */
function getShortSleeveGeo(): THREE.BufferGeometry {
  return cachedGeo("short_sleeve_v1", () => {
    const pts: THREE.Vector2[] = [
      new THREE.Vector2(0.001, 0.042),
      new THREE.Vector2(0.044, 0.036),
      new THREE.Vector2(0.056, 0.015),
      new THREE.Vector2(0.057, -0.045),
      new THREE.Vector2(0.062, -0.115),
      new THREE.Vector2(0.064, -0.132),
      new THREE.Vector2(0.056, -0.134),
      new THREE.Vector2(0.042, -0.125),
    ];
    return new THREE.LatheGeometry(pts, 18);
  });
}

/** Sculpted mitten palm pad via ExtrudeGeometry with curved finger arc. */
function getMittenPalmGeo(): THREE.BufferGeometry {
  return cachedGeo("mitten_palm_v1", () => {
    const shape = new THREE.Shape();
    shape.moveTo(-0.022, 0.0);
    shape.quadraticCurveTo(-0.028, -0.042, -0.020, -0.076);
    shape.quadraticCurveTo(0.0, -0.092, 0.022, -0.076);
    shape.quadraticCurveTo(0.030, -0.040, 0.022, 0.0);
    shape.closePath();

    const geo = new THREE.ExtrudeGeometry(shape, {
      depth: 0.014,
      bevelEnabled: true,
      bevelThickness: 0.009,
      bevelSize: 0.008,
      bevelSegments: 3,
      curveSegments: 10,
    });
    // Center thickness in X and orient palm flat along YZ plane
    geo.translate(0, 0, -0.007);
    geo.rotateY(Math.PI / 2);
    geo.computeVertexNormals();
    return geo;
  });
}

/** Sneaker rubber sole band or upper profile extruded cleanly from 2D footprint. */
function getSneakerPartGeo(kind: "sole" | "upper"): THREE.BufferGeometry {
  return cachedGeo(`sneaker_${kind}_v1`, () => {
    const wScale = kind === "sole" ? 1.0 : 0.93;
    const lScale = kind === "sole" ? 1.0 : 0.96;
    const shape = new THREE.Shape();
    // Foot outline in (x, y): heel at y = -0.075, toe at y = +0.145
    shape.moveTo(0, -0.075 * lScale);
    shape.bezierCurveTo(
      0.046 * wScale, -0.075 * lScale,
      0.048 * wScale, -0.025 * lScale,
      0.044 * wScale, 0.015 * lScale
    );
    shape.bezierCurveTo(
      0.055 * wScale, 0.065 * lScale,
      0.056 * wScale, 0.132 * lScale,
      0, 0.145 * lScale
    );
    shape.bezierCurveTo(
      -0.056 * wScale, 0.132 * lScale,
      -0.055 * wScale, 0.065 * lScale,
      -0.044 * wScale, 0.015 * lScale
    );
    shape.bezierCurveTo(
      -0.048 * wScale, -0.025 * lScale,
      -0.046 * wScale, -0.075 * lScale,
      0, -0.075 * lScale
    );

    const isSole = kind === "sole";
    const geo = new THREE.ExtrudeGeometry(shape, {
      depth: isSole ? 0.018 : 0.036,
      bevelEnabled: true,
      bevelThickness: isSole ? 0.003 : 0.010,
      bevelSize: isSole ? 0.002 : 0.005,
      bevelSegments: isSole ? 2 : 3,
      curveSegments: 12,
    });
    // rotateX(+90deg): shape +Y -> +Z (forward), extrude +Z -> -Y (down)
    geo.rotateX(Math.PI / 2);
    geo.computeVertexNormals();
    return geo;
  });
}

/** Curved baseball cap visor / hardhat peak. */
function getCapVisorGeo(wide = false): THREE.BufferGeometry {
  return cachedGeo(wide ? "cap_visor_wide_v1" : "cap_visor_v1", () => {
    const w = wide ? 0.145 : 0.105;
    const len = wide ? 0.088 : 0.105;
    const shape = new THREE.Shape();
    shape.moveTo(-w, 0);
    shape.quadraticCurveTo(-w * 0.85, len * 0.9, 0, len);
    shape.quadraticCurveTo(w * 0.85, len * 0.9, w, 0);
    shape.quadraticCurveTo(0, 0.018, -w, 0);

    const geo = new THREE.ExtrudeGeometry(shape, {
      depth: 0.010,
      bevelEnabled: true,
      bevelThickness: 0.003,
      bevelSize: 0.003,
      bevelSegments: 2,
      curveSegments: 12,
    });
    geo.rotateX(Math.PI / 2);
    // Subtle arch across X so visor curves like a real cap bill
    const pos = geo.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < pos.count; i++) {
      const px = pos.getX(i);
      const py = pos.getY(i);
      const pz = pos.getZ(i);
      const arch = -(px * px) * 1.15;
      pos.setXYZ(i, px, py + arch, pz);
    }
    geo.computeVertexNormals();
    return geo;
  });
}

function resolvePose(actor: ExplainerActorInShot, shotLocalSec: number): ExplainerPoseName {
  let pose: ExplainerPoseName = actor.pose ?? "idle";
  if (actor.poses) {
    for (const kf of actor.poses) {
      if (shotLocalSec >= kf.at) pose = kf.pose;
    }
  }
  return pose;
}

type ArmAngles = {
  shRx: number;
  shRy: number;
  shRz: number;
  elRx: number;
  elRy: number;
  wristRx: number;
  wristRy: number;
};

function computeArmAngles(
  pose: ExplainerPoseName,
  side: -1 | 1,
  isWalking: boolean,
  stride: number,
  absSec: number
): ArmAngles {
  const base: ArmAngles = {
    shRx: -0.05,
    shRy: 0,
    shRz: side * 0.08,
    elRx: -0.18,
    elRy: 0,
    wristRx: 0,
    wristRy: side * 0.12,
  };

  if (pose === "arms_up") {
    return { ...base, shRx: -2.25, shRz: side * 0.34, elRx: -0.42, wristRy: 0 };
  }
  if (pose === "carry_box") {
    return {
      shRx: -0.58,
      shRy: -side * 0.16,
      shRz: -side * 0.10,
      elRx: -0.96,
      elRy: -side * 0.22,
      wristRx: 0.12,
      wristRy: -side * 0.25,
    };
  }
  if (pose === "point") {
    if (side === 1) {
      return { ...base, shRx: -1.18, shRy: -0.08, shRz: 0.10, elRx: -0.24 };
    }
    return { ...base, shRx: 0.04, shRz: -0.10, elRx: -0.32 };
  }
  if (pose === "type_keypad") {
    if (side === 1) {
      return {
        shRx: -0.64,
        shRy: -0.14,
        shRz: 0.04,
        elRx: -0.92 + Math.sin(absSec * 14) * 0.06,
        elRy: -0.12,
        wristRx: 0.15,
        wristRy: 0,
      };
    }
    return { ...base, shRx: -0.22, shRz: -0.14, elRx: -0.55 };
  }
  if (pose === "hold_cash") {
    if (side === 1) {
      return {
        shRx: -0.70,
        shRy: -0.12,
        shRz: 0.12,
        elRx: -1.04,
        elRy: -0.08,
        wristRx: 0.06,
        wristRy: -0.20,
      };
    }
    return { ...base, shRx: 0.04, shRz: -0.12, elRx: -0.35 };
  }
  if (pose === "wave_cash") {
    if (side === 1) {
      return {
        shRx: -1.25 + Math.sin(absSec * 7) * 0.22,
        shRy: -0.1,
        shRz: 0.34,
        elRx: -0.88 + Math.cos(absSec * 7) * 0.14,
        elRy: 0,
        wristRx: 0,
        wristRy: -0.15,
      };
    }
    return { ...base, shRx: -0.1, shRz: -0.14, elRx: -0.34 };
  }
  if (pose === "pry_open") {
    return {
      shRx: -0.78 + Math.sin(absSec * 8) * 0.12,
      shRy: -side * 0.12,
      shRz: -side * 0.06,
      elRx: -0.72,
      elRy: -side * 0.15,
      wristRx: 0.1,
      wristRy: 0,
    };
  }
  if (pose === "squat_pickup") {
    return {
      shRx: -0.92,
      shRy: -side * 0.1,
      shRz: -side * 0.06,
      elRx: -0.36,
      elRy: 0,
      wristRx: 0.1,
      wristRy: 0,
    };
  }
  if (pose === "slump") {
    return { ...base, shRx: 0.14, shRz: side * 0.06, elRx: -0.24 };
  }
  if (isWalking) {
    const swing = -side * stride;
    return {
      ...base,
      shRx: swing * 0.48,
      shRz: side * 0.08,
      elRx: -0.26 - Math.max(0, swing) * 0.36,
    };
  }
  return base;
}

/** Builds sculpted layered hair matching comic cel silhouettes (hero swept, older, longer). */
function buildHairGroup(
  cast: ExplainerCastSpec,
  hairMat: THREE.Material,
  hairInkId: number
): THREE.Group {
  const hg = new THREE.Group();
  const roleLow = (cast.role ?? "").toLowerCase();
  const isOlder = roleLow.includes("guesser") || roleLow.includes("old");
  const isLong = roleLow.includes("customer") || roleLow.includes("woman") || roleLow.includes("female");
  const hasTopHat = cast.hat === "cap" || cast.hat === "vendor_cap" || cast.hat === "hardhat";

  const addHairPart = (mesh: THREE.Mesh) => {
    mesh.userData.inkId = hairInkId;
    mesh.castShadow = true;
    hg.add(mesh);
  };

  if (cast.hat === "hood") {
    // Only front bangs peeking neatly under the hood rim
    const fringe = new THREE.Mesh(new THREE.CapsuleGeometry(0.024, 0.068, 6, 10), hairMat);
    fringe.rotation.set(0.25, 0.12, Math.PI / 2 - 0.16);
    fringe.scale.set(0.75, 1.0, 0.85);
    fringe.position.set(0.008, 0.084, 0.072);
    addHairPart(fringe);
    return hg;
  }

  // 1. Crown & occipital back hair shell
  const crownPhiLen = isOlder ? Math.PI * 0.44 : Math.PI * 0.54;
  const crown = new THREE.Mesh(
    new THREE.SphereGeometry(0.116, 22, 16, 0, Math.PI * 2, 0, crownPhiLen),
    hairMat
  );
  crown.scale.set(0.90, 1.08, 1.02);
  crown.rotation.x = isOlder ? -0.62 : -0.48;
  crown.position.set(0, isOlder ? 0.012 : 0.028, isOlder ? -0.024 : -0.016);
  addHairPart(crown);

  // 2. Back nape hair skirt behind ears
  const nape = new THREE.Mesh(
    new THREE.SphereGeometry(0.102, 18, 12),
    hairMat
  );
  nape.scale.set(0.88, isLong ? 1.25 : 0.72, 0.62);
  nape.position.set(0, isLong ? -0.075 : -0.042, -0.052);
  addHairPart(nape);

  if (!hasTopHat && !isOlder) {
    // 3. Sculpted swept front bangs / fringe locks kept cleanly above eye level (y=0.014)
    const mainBangs = new THREE.Mesh(new THREE.CapsuleGeometry(0.024, 0.076, 6, 12), hairMat);
    mainBangs.rotation.set(0.18, -0.16, Math.PI / 2 - 0.10);
    mainBangs.scale.set(0.78, 1.0, 0.90);
    mainBangs.position.set(-0.010, 0.112, 0.062);
    addHairPart(mainBangs);

    const sideSweep = new THREE.Mesh(new THREE.CapsuleGeometry(0.020, 0.058, 6, 10), hairMat);
    sideSweep.rotation.set(0.22, 0.28, Math.PI / 2 + 0.14);
    sideSweep.scale.set(0.76, 1.0, 0.88);
    sideSweep.position.set(0.036, 0.104, 0.060);
    addHairPart(sideSweep);

    // Top crown puff so silhouette isn't a flat ball
    const crest = new THREE.Mesh(new THREE.SphereGeometry(0.086, 16, 12), hairMat);
    crest.scale.set(0.92, 0.56, 1.08);
    crest.position.set(0, 0.108, 0.008);
    addHairPart(crest);
  }

  // 4. Temple sideburns in front of ears
  for (const side of [-1, 1] as const) {
    const sideburn = new THREE.Mesh(
      new RoundedBoxGeometry(0.020, isLong ? 0.12 : 0.056, 0.032, 2, 0.008),
      hairMat
    );
    sideburn.position.set(side * 0.088, isLong ? -0.02 : 0.018, 0.020);
    sideburn.rotation.set(0.14, side * 0.12, 0);
    addHairPart(sideburn);
  }

  return hg;
}

/** Builds a 6.5-7 head tall sculpted cel-shaded character with distinct per-part ink IDs. */
export function buildExplainerActor(
  actor: ExplainerActorInShot,
  cast: ExplainerCastSpec,
  absSec: number,
  shotLocalSec: number,
  seedOffset = 100
): THREE.Group {
  const root = new THREE.Group();
  const baseScale = cast.scale ?? 1.0;
  const headHeightScale = cast.heightHeads
    ? THREE.MathUtils.clamp(cast.heightHeads / 6.8, 0.92, 1.08)
    : 1.0;
  const scale = baseScale * headHeightScale;

  // Deterministic seed for subtle per-cast styling
  const rnd = mulberry32(hashStr(`${actor.id}_${cast.role}_${cast.top}`) ^ seedOffset);
  void rnd();

  // Position & walk interpolation
  let px = actor.pos[0];
  let py = actor.pos[1];
  let pz = actor.pos[2];
  let rotY = actor.rotY ?? 0;
  let isWalking = false;

  if (actor.moveTo) {
    const t0 = actor.moveT0 ?? 0;
    const t1 = actor.moveT1 ?? Math.max(t0 + 0.8, 1.5);
    const u = clamp01((shotLocalSec - t0) / Math.max(0.05, t1 - t0));
    if (u > 0 && u < 1) isWalking = true;
    const smoothU = u * u * (3 - 2 * u);
    px = THREE.MathUtils.lerp(actor.pos[0], actor.moveTo[0], smoothU);
    py = THREE.MathUtils.lerp(actor.pos[1], actor.moveTo[1], smoothU);
    pz = THREE.MathUtils.lerp(actor.pos[2], actor.moveTo[2], smoothU);
    if (
      actor.rotY === undefined &&
      (Math.abs(actor.moveTo[0] - actor.pos[0]) > 0.02 ||
        Math.abs(actor.moveTo[2] - actor.pos[2]) > 0.02)
    ) {
      rotY = Math.atan2(actor.moveTo[0] - actor.pos[0], actor.moveTo[2] - actor.pos[2]);
    }
  }

  const pose = isWalking ? "walk" : resolvePose(actor, shotLocalSec);
  if (pose === "walk") isWalking = true;

  // 12-frame walk loop cadence (2 cycles/sec)
  const walkPhase = absSec * Math.PI * 4.0;
  const stride = isWalking ? Math.sin(walkPhase) : 0;
  const bounce = isWalking ? Math.abs(Math.sin(walkPhase)) * 0.032 : 0;

  root.position.set(px, py, pz);
  root.rotation.y = rotY;
  root.scale.setScalar(scale);

  // Soft ground shadow (stays on y = 0.012, excluded from InkPass)
  const shadow = makeGroundShadow(0.68, 0.45, 0.34);
  shadow.position.set(0.06, 0.012, 0.05);
  root.add(shadow);

  const bodyGroup = new THREE.Group();
  const squatY = pose === "squat_pickup" ? -0.32 : pose === "slump" ? -0.05 : 0;
  bodyGroup.position.y = bounce + squatY;
  root.add(bodyGroup);

  // Materials
  const topMat = cast.plaid
    ? makeHatchMat(cast.top, undefined, 3, 3)
    : makeCelMat(cast.top);
  const pantsMat = makeCelMat(cast.bottom);
  const skinMat = makeCelMat(cast.skin);
  const hairMat = makeCelMat(cast.hair);
  const shoeMat = makeCelMat(cast.shoes ?? "#2d323c");
  const soleMat = makeCelMat("#e8e4dc");
  const inkMat = makeCelMat(EXPLAINER_T.inkHex);
  const maskColor = cast.hatColor ?? "#23262e";
  const maskMat = makeCelMat(maskColor);

  const isLongSleeve =
    !!cast.plaid || cast.hat === "hood" || cast.hat === "balaclava" || cast.hat === "hardhat";
  const isGloved = cast.hat === "balaclava";
  const handMat = isGloved ? maskMat : skinMat;

  // Deterministic Ink ID layout within [seedOffset + 1 .. seedOffset + 39]
  const ID_TORSO = seedOffset + 1;
  const ID_COLLAR = seedOffset + 2;
  const ID_NECK = seedOffset + 3;
  const ID_HEAD = seedOffset + 4;
  const ID_EAR_L = seedOffset + 5;
  const ID_EAR_R = seedOffset + 6;
  const ID_HAIR = seedOffset + 7;
  const ID_HAT = seedOffset + 8;
  const ID_HAT_ACC = seedOffset + 9;
  const ID_PELVIS = seedOffset + 10;
  const ID_LEG_L = seedOffset + 11;
  const ID_LEG_R = seedOffset + 12;
  const ID_CUFF_L = seedOffset + 13;
  const ID_CUFF_R = seedOffset + 14;
  const ID_SHOE_L = seedOffset + 15;
  const ID_SOLE_L = seedOffset + 16;
  const ID_SHOE_R = seedOffset + 17;
  const ID_SOLE_R = seedOffset + 18;
  const ID_SLEEVE_L = seedOffset + 19;
  const ID_SLEEVE_R = seedOffset + 20;
  const ID_ARM_L = seedOffset + 21;
  const ID_ARM_R = seedOffset + 22;
  const ID_HAND_L = seedOffset + 23;
  const ID_THUMB_L = seedOffset + 24;
  const ID_HAND_R = seedOffset + 25;
  const ID_THUMB_R = seedOffset + 26;

  // 1. Fitted Pelvis + Articulated 2-Segment Legs + Ankle Cuffs + Two-Tone Sneakers
  const pelvis = new THREE.Mesh(
    new RoundedBoxGeometry(0.242, 0.142, 0.154, 3, 0.044),
    pantsMat
  );
  pelvis.position.set(0, 0.76, 0);
  pelvis.userData.inkId = ID_PELVIS;
  pelvis.castShadow = true;
  bodyGroup.add(pelvis);

  const thighLen = 0.35;
  const calfLen = 0.32;

  for (const side of [-1, 1] as const) {
    const legSwing = side === -1 ? stride : -stride;
    const legInkId = side === -1 ? ID_LEG_L : ID_LEG_R;
    const cuffInkId = side === -1 ? ID_CUFF_L : ID_CUFF_R;
    const shoeInkId = side === -1 ? ID_SHOE_L : ID_SHOE_R;
    const soleInkId = side === -1 ? ID_SOLE_L : ID_SOLE_R;

    const hip = new THREE.Group();
    hip.position.set(side * 0.092, 0.76, 0);

    let hipRx = 0;
    let kneeRx = 0.03;
    if (pose === "squat_pickup") {
      hipRx = -0.92;
      kneeRx = 1.38;
    } else if (isWalking) {
      hipRx = legSwing * 0.48;
      kneeRx = Math.max(0.04, -legSwing * 0.45 + (legSwing > 0 ? legSwing * 0.25 : 0));
    }
    hip.rotation.x = hipRx;

    // Seamless hip cap + tapered thigh
    const hipCap = new THREE.Mesh(new THREE.SphereGeometry(0.075, 12, 10), pantsMat);
    hipCap.userData.inkId = legInkId;
    hip.add(hipCap);

    const thigh = new THREE.Mesh(
      new THREE.CylinderGeometry(0.076, 0.060, thighLen, 14),
      pantsMat
    );
    thigh.position.y = -thighLen / 2;
    thigh.castShadow = true;
    thigh.userData.inkId = legInkId;
    hip.add(thigh);

    // Articulated Knee
    const knee = new THREE.Group();
    knee.position.y = -thighLen;
    knee.rotation.x = kneeRx;
    hip.add(knee);

    const kneeSphere = new THREE.Mesh(new THREE.SphereGeometry(0.060, 12, 10), pantsMat);
    kneeSphere.userData.inkId = legInkId;
    knee.add(kneeSphere);

    const calf = new THREE.Mesh(
      new THREE.CylinderGeometry(0.060, 0.046, calfLen, 14),
      pantsMat
    );
    calf.position.y = -calfLen / 2;
    calf.castShadow = true;
    calf.userData.inkId = legInkId;
    knee.add(calf);

    // Rolled / tailored trouser cuff at ankle
    const cuff = new THREE.Mesh(
      new THREE.CylinderGeometry(0.052, 0.054, 0.044, 14),
      pantsMat
    );
    cuff.position.y = -calfLen + 0.015;
    cuff.userData.inkId = cuffInkId;
    knee.add(cuff);

    // Ankle + Two-Tone Sneaker (keep shoe horizontal on ground when standing/squatting)
    const ankle = new THREE.Group();
    ankle.position.y = -calfLen;
    ankle.rotation.x = pose === "squat_pickup" ? -(hipRx + kneeRx) * 0.85 : -(hipRx + kneeRx) * 0.55;
    knee.add(ankle);

    // Light rubber outsole band (touches y=0 when standing)
    const sole = new THREE.Mesh(getSneakerPartGeo("sole"), soleMat);
    sole.position.set(0, -0.069, 0.022);
    sole.userData.inkId = soleInkId;
    sole.castShadow = true;
    ankle.add(sole);

    // Sneaker upper + rounded toe cap + padded collar/tongue
    const upper = new THREE.Mesh(getSneakerPartGeo("upper"), shoeMat);
    upper.position.set(0, -0.025, 0.020);
    upper.userData.inkId = shoeInkId;
    upper.castShadow = true;
    ankle.add(upper);

    const toeCap = new THREE.Mesh(new THREE.SphereGeometry(0.050, 12, 10), shoeMat);
    toeCap.scale.set(0.95, 0.56, 1.35);
    toeCap.position.set(0, -0.048, 0.095);
    toeCap.userData.inkId = shoeInkId;
    ankle.add(toeCap);

    const shoeCollar = new THREE.Mesh(
      new THREE.CylinderGeometry(0.049, 0.053, 0.046, 14),
      shoeMat
    );
    shoeCollar.position.set(0, -0.012, -0.014);
    shoeCollar.userData.inkId = shoeInkId;
    ankle.add(shoeCollar);

    const tongue = new THREE.Mesh(
      new RoundedBoxGeometry(0.058, 0.042, 0.022, 2, 0.008),
      shoeMat
    );
    tongue.position.set(0, -0.010, 0.032);
    tongue.rotation.x = -0.45;
    tongue.userData.inkId = shoeInkId;
    ankle.add(tongue);

    bodyGroup.add(hip);
  }

  // 2. Sculpted Chest/Torso with shoulder slope & waist taper (pivot at y = 0.78m)
  const torsoPivot = new THREE.Group();
  torsoPivot.position.set(0, 0.78, 0);
  torsoPivot.rotation.x =
    pose === "squat_pickup"
      ? 0.52
      : pose === "pry_open"
        ? 0.24
        : isWalking
          ? 0.07
          : pose === "slump"
            ? 0.14
            : 0;
  bodyGroup.add(torsoPivot);

  const torso = new THREE.Mesh(getSculptedTorsoGeo(), topMat);
  torso.castShadow = true;
  torso.userData.inkId = ID_TORSO;
  torsoPivot.add(torso);

  // Crew-neck collar ring (or hoodie base fold)
  const collar = new THREE.Mesh(
    new THREE.TorusGeometry(0.062, 0.015, 10, 20),
    cast.hat === "balaclava" ? maskMat : topMat
  );
  collar.scale.set(1.06, 1.0, 0.92);
  collar.rotation.set(Math.PI / 2 + 0.14, 0, 0);
  collar.position.set(0, 0.514, 0.003);
  collar.userData.inkId = ID_COLLAR;
  torsoPivot.add(collar);

  // 3. Tapered Neck + Sculpted Head + Ears + Nose + Tiny Dot/Line Face + Hair/Hats
  const neck = new THREE.Mesh(
    new THREE.CylinderGeometry(0.043, 0.052, 0.105, 14),
    cast.hat === "balaclava" ? maskMat : skinMat
  );
  neck.position.set(0, 0.556, -0.004);
  neck.rotation.x = 0.08;
  neck.userData.inkId = ID_NECK;
  torsoPivot.add(neck);

  const headGroup = new THREE.Group();
  headGroup.position.set(0, 0.695, 0.007);
  if (pose === "slump") headGroup.rotation.x = 0.22;
  torsoPivot.add(headGroup);

  const head = new THREE.Mesh(
    getSculptedHeadGeo(),
    cast.hat === "balaclava" ? maskMat : skinMat
  );
  head.castShadow = true;
  head.userData.inkId = ID_HEAD;
  headGroup.add(head);

  if (cast.hat === "balaclava") {
    // Sleek eye opening strip + tiny dot eyes for balaclava thieves
    const eyeStrip = new THREE.Mesh(
      new RoundedBoxGeometry(0.112, 0.032, 0.035, 2, 0.010),
      skinMat
    );
    eyeStrip.position.set(0, 0.015, 0.088);
    eyeStrip.userData.inkId = ID_HAT_ACC;
    headGroup.add(eyeStrip);

    for (const ex of [-0.034, 0.034]) {
      const eye = new THREE.Mesh(new THREE.SphereGeometry(0.011, 8, 6), inkMat);
      eye.position.set(ex, 0.016, 0.103);
      eye.userData.noInk = true;
      headGroup.add(eye);
    }
  } else {
    // Subtle tiny nose ridge (shares ID_HEAD so profile silhouette is crisp without front ring)
    const nose = new THREE.Mesh(new THREE.CapsuleGeometry(0.0085, 0.017, 6, 8), skinMat);
    nose.scale.set(0.85, 1.0, 1.15);
    nose.rotation.x = -0.26;
    nose.position.set(0, -0.008, 0.104);
    nose.userData.inkId = ID_HEAD;
    headGroup.add(nose);

    // Tiny nose underside hint for front-facing shots
    const noseTipTick = new THREE.Mesh(
      new THREE.BoxGeometry(0.010, 0.0035, 0.004),
      inkMat
    );
    noseTipTick.position.set(0, -0.020, 0.108);
    noseTipTick.userData.noInk = true;
    headGroup.add(noseTipTick);

    // Subtle side ears + delicate inner ear curve
    for (const side of [-1, 1] as const) {
      const ear = new THREE.Mesh(new THREE.SphereGeometry(0.024, 12, 10), skinMat);
      ear.scale.set(0.42, 1.05, 0.68);
      ear.rotation.set(0.05, side * 0.25, -side * 0.12);
      ear.position.set(side * 0.094, -0.012, -0.008);
      ear.userData.inkId = side === -1 ? ID_EAR_L : ID_EAR_R;
      headGroup.add(ear);

      const earCurl = new THREE.Mesh(
        new THREE.TorusGeometry(0.009, 0.0022, 6, 10, Math.PI * 1.15),
        inkMat
      );
      earCurl.rotation.set(0, side * Math.PI * 0.45, -Math.PI * 0.35);
      earCurl.position.set(side * 0.102, -0.012, -0.008);
      earCurl.userData.noInk = true;
      headGroup.add(earCurl);
    }

    // Tiny dot eyes (0.011) + crisp dark line mouth (#1c1a24)
    for (const ex of [-0.036, 0.036]) {
      const eye = new THREE.Mesh(new THREE.SphereGeometry(0.011, 10, 8), inkMat);
      eye.position.set(ex, 0.014, 0.098);
      eye.userData.noInk = true;
      headGroup.add(eye);
    }

    const mouth = new THREE.Mesh(
      new THREE.CapsuleGeometry(0.0036, 0.028, 4, 8),
      inkMat
    );
    mouth.rotation.z = Math.PI / 2;
    mouth.position.set(0, -0.044, 0.098);
    mouth.userData.noInk = true;
    headGroup.add(mouth);

    // Layered sculpted hair
    headGroup.add(buildHairGroup(cast, hairMat, ID_HAIR));

    // Hats over hair
    if (cast.hat === "hood") {
      const hoodShell = new THREE.Mesh(
        new THREE.SphereGeometry(0.132, 20, 14, 0, Math.PI * 2, 0, Math.PI * 0.72),
        topMat
      );
      hoodShell.scale.set(0.95, 1.08, 1.06);
      hoodShell.rotation.x = -0.32;
      hoodShell.position.set(0, 0.008, -0.014);
      hoodShell.userData.inkId = ID_HAT;
      hoodShell.castShadow = true;
      headGroup.add(hoodShell);

      const hoodRim = new THREE.Mesh(
        new THREE.TorusGeometry(0.114, 0.020, 10, 22, Math.PI * 1.48),
        topMat
      );
      hoodRim.rotation.set(-0.22, 0, -Math.PI * 0.24);
      hoodRim.position.set(0, 0.012, 0.056);
      hoodRim.userData.inkId = ID_HAT_ACC;
      headGroup.add(hoodRim);
    } else if (cast.hat === "hardhat") {
      const hatMat = makeCelMat(cast.hatColor ?? "#f6c744");
      const dome = new THREE.Mesh(
        new THREE.SphereGeometry(0.128, 20, 12, 0, Math.PI * 2, 0, Math.PI * 0.52),
        hatMat
      );
      dome.scale.set(0.95, 0.98, 1.06);
      dome.position.set(0, 0.042, 0);
      dome.userData.inkId = ID_HAT;
      dome.castShadow = true;
      headGroup.add(dome);

      const rib = new THREE.Mesh(
        new RoundedBoxGeometry(0.032, 0.026, 0.22, 2, 0.010),
        hatMat
      );
      rib.position.set(0, 0.162, 0);
      rib.userData.inkId = ID_HAT_ACC;
      headGroup.add(rib);

      const brimRing = new THREE.Mesh(
        new THREE.CylinderGeometry(0.145, 0.152, 0.016, 22),
        hatMat
      );
      brimRing.scale.set(0.95, 1.0, 1.08);
      brimRing.position.set(0, 0.042, 0.012);
      brimRing.userData.inkId = ID_HAT_ACC;
      headGroup.add(brimRing);

      const frontPeak = new THREE.Mesh(getCapVisorGeo(true), hatMat);
      frontPeak.position.set(0, 0.045, 0.092);
      frontPeak.rotation.x = 0.14;
      frontPeak.userData.inkId = ID_HAT_ACC;
      headGroup.add(frontPeak);
    } else if (cast.hat === "cap" || cast.hat === "vendor_cap") {
      const capMat = makeCelMat(cast.hatColor ?? "#d6402f");
      const capDome = new THREE.Mesh(
        new THREE.SphereGeometry(0.122, 18, 12, 0, Math.PI * 2, 0, Math.PI * 0.52),
        capMat
      );
      capDome.scale.set(0.93, 0.96, 1.04);
      capDome.position.set(0, 0.044, -0.002);
      capDome.userData.inkId = ID_HAT;
      capDome.castShadow = true;
      headGroup.add(capDome);

      const topButton = new THREE.Mesh(new THREE.SphereGeometry(0.014, 10, 8), capMat);
      topButton.scale.set(1, 0.6, 1);
      topButton.position.set(0, 0.162, -0.002);
      topButton.userData.inkId = ID_HAT_ACC;
      headGroup.add(topButton);

      const visor = new THREE.Mesh(getCapVisorGeo(false), capMat);
      visor.position.set(0, 0.048, 0.095);
      visor.rotation.x = 0.16;
      visor.userData.inkId = ID_HAT_ACC;
      headGroup.add(visor);
    }
  }

  // 4. Articulated 2-Segment Arms (upper sleeve + bicep + seamless elbow + forearm + sculpted mitten hand)
  const handAnchors: Record<-1 | 1, THREE.Group> = {
    [-1]: new THREE.Group(),
    [1]: new THREE.Group(),
  };

  for (const side of [-1, 1] as const) {
    const sleeveInkId = side === -1 ? ID_SLEEVE_L : ID_SLEEVE_R;
    const armInkId = side === -1 ? ID_ARM_L : ID_ARM_R;
    const handInkId = side === -1 ? ID_HAND_L : ID_HAND_R;
    const thumbInkId = side === -1 ? ID_THUMB_L : ID_THUMB_R;

    const ang = computeArmAngles(pose, side, isWalking, stride, absSec);

    const shoulder = new THREE.Group();
    shoulder.position.set(side * 0.172, 0.435, -0.002);
    shoulder.rotation.set(ang.shRx, ang.shRy, ang.shRz);
    torsoPivot.add(shoulder);

    if (isLongSleeve) {
      // Long-sleeve upper + elbow + forearm sharing sleeveInkId (zero elbow cut-line)
      const shCap = new THREE.Mesh(new THREE.SphereGeometry(0.052, 12, 10), topMat);
      shCap.userData.inkId = sleeveInkId;
      shoulder.add(shCap);

      const upperSleeve = new THREE.Mesh(
        new THREE.CylinderGeometry(0.052, 0.045, 0.24, 14),
        topMat
      );
      upperSleeve.position.y = -0.12;
      upperSleeve.castShadow = true;
      upperSleeve.userData.inkId = sleeveInkId;
      shoulder.add(upperSleeve);
    } else {
      // Flared short t-shirt sleeve wrapping shoulder cleanly (zero sphere z-fighting!)
      const shortSleeve = new THREE.Mesh(getShortSleeveGeo(), topMat);
      shortSleeve.position.y = -0.012;
      shortSleeve.castShadow = true;
      shortSleeve.userData.inkId = sleeveInkId;
      shoulder.add(shortSleeve);

      const upperArm = new THREE.Mesh(
        new THREE.CylinderGeometry(0.039, 0.037, 0.16, 12),
        skinMat
      );
      upperArm.position.y = -0.16;
      upperArm.castShadow = true;
      upperArm.userData.inkId = armInkId;
      shoulder.add(upperArm);
    }

    // Seamless Elbow Pivot
    const elbow = new THREE.Group();
    elbow.position.y = -0.24;
    elbow.rotation.set(ang.elRx, ang.elRy, 0);
    shoulder.add(elbow);

    if (isLongSleeve) {
      const elSleeveSphere = new THREE.Mesh(new THREE.SphereGeometry(0.045, 12, 10), topMat);
      elSleeveSphere.userData.inkId = sleeveInkId;
      elbow.add(elSleeveSphere);

      const foreSleeve = new THREE.Mesh(
        new THREE.CylinderGeometry(0.045, 0.037, 0.215, 14),
        topMat
      );
      foreSleeve.position.y = -0.107;
      foreSleeve.castShadow = true;
      foreSleeve.userData.inkId = sleeveInkId;
      elbow.add(foreSleeve);

      const wristCuff = new THREE.Mesh(
        new THREE.CylinderGeometry(0.041, 0.041, 0.032, 14),
        topMat
      );
      wristCuff.position.y = -0.214;
      wristCuff.userData.inkId = sleeveInkId;
      elbow.add(wristCuff);
    } else {
      const elSphere = new THREE.Mesh(new THREE.SphereGeometry(0.038, 12, 10), skinMat);
      elSphere.userData.inkId = armInkId;
      elbow.add(elSphere);

      const forearm = new THREE.Mesh(
        new THREE.CylinderGeometry(0.038, 0.030, 0.225, 12),
        skinMat
      );
      forearm.position.y = -0.112;
      forearm.castShadow = true;
      forearm.userData.inkId = armInkId;
      elbow.add(forearm);
    }

    // Wrist & Sculpted Mitten Hand (palm pad + distinct opposable thumb)
    const wrist = new THREE.Group();
    wrist.position.y = -0.232;
    wrist.rotation.set(ang.wristRx, ang.wristRy, 0);
    elbow.add(wrist);

    const wristCap = new THREE.Mesh(new THREE.SphereGeometry(0.027, 10, 8), handMat);
    wristCap.userData.inkId = handInkId;
    wrist.add(wristCap);

    const palm = new THREE.Mesh(getMittenPalmGeo(), handMat);
    palm.position.set(0, -0.008, 0.006);
    palm.userData.inkId = handInkId;
    palm.castShadow = true;
    wrist.add(palm);

    const thumb = new THREE.Mesh(new THREE.CapsuleGeometry(0.0115, 0.028, 6, 8), handMat);
    thumb.position.set(-side * 0.017, -0.026, 0.028);
    thumb.rotation.set(0.55, 0, side * 0.30);
    thumb.userData.inkId = thumbInkId;
    wrist.add(thumb);

    handAnchors[side] = wrist;
  }

  // 5. Optional ink splatter marks on character (dye-pack gag)
  if (actor.inkStained) {
    const splatMat = makeCelMat("#1f374f");
    const stains: [number, number, number, number][] = [
      [-0.075, 0.34, 0.106, seedOffset + 27],
      [0.088, 0.21, 0.102, seedOffset + 28],
      [0.022, 0.67, 0.104, seedOffset + 29],
    ];
    for (const [sx, sy, sz, sid] of stains) {
      const dot = new THREE.Mesh(new THREE.SphereGeometry(0.034, 10, 8), splatMat);
      dot.scale.set(1.25, 0.9, 0.28);
      dot.position.set(sx, sy, sz);
      dot.userData.inkId = sid;
      torsoPivot.add(dot);
    }
  }

  // 6. Optional carried prop (hand-held props attach directly to right hand!)
  if (actor.carryProp === "cash_box") {
    const box = buildPropMesh(
      { id: "held_box", kind: "cash_box", pos: [0, 0.92, 0.36], scale: 0.65 },
      shotLocalSec
    );
    bodyGroup.add(box);
  } else if (actor.carryProp === "cash_fan" || actor.carryProp === "stained_cash") {
    const billCol = actor.carryProp === "stained_cash" ? "#3b5670" : "#6aa86a";
    const billTex = getBanknoteTexture("$20", billCol);
    const billMat = makeCelMat("#ffffff", { map: billTex });
    const fanGroup = new THREE.Group();
    // Place neatly inside right palm & thumb grip
    fanGroup.position.set(-0.01, -0.055, 0.068);
    fanGroup.rotation.set(Math.PI / 2 - 0.15, 0, -0.2);
    for (let i = -1; i <= 1; i++) {
      const bill = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.098, 0.010), billMat);
      bill.position.set(i * 0.036, Math.abs(i) * 0.012, i * 0.008);
      bill.rotation.z = i * 0.28;
      bill.userData.inkId = seedOffset + 31 + i;
      fanGroup.add(bill);
    }
    handAnchors[1].add(fanGroup);
  } else if (actor.carryProp === "card") {
    const card = new THREE.Mesh(
      new RoundedBoxGeometry(0.135, 0.086, 0.010, 2, 0.003),
      makeCelMat("#ff7aa8")
    );
    card.position.set(-0.008, -0.052, 0.055);
    card.rotation.set(Math.PI / 2 - 0.2, 0.15, 0);
    card.userData.inkId = seedOffset + 30;
    handAnchors[1].add(card);
  } else if (actor.carryProp === "crowbar") {
    const crowMat = makeCelMat("#e03a2f");
    const crowGroup = new THREE.Group();
    crowGroup.position.set(0, -0.05, 0.03);
    crowGroup.rotation.set(Math.PI / 2 - 0.25, 0, 0);
    const shaft = new THREE.Mesh(
      new THREE.CylinderGeometry(0.018, 0.018, 0.56, 10),
      crowMat
    );
    shaft.position.set(0, 0.14, 0);
    shaft.userData.inkId = seedOffset + 30;
    crowGroup.add(shaft);

    const hook = new THREE.Mesh(
      new THREE.TorusGeometry(0.055, 0.017, 8, 14, Math.PI * 0.9),
      crowMat
    );
    hook.position.set(0, 0.42, 0.055);
    hook.rotation.y = Math.PI / 2;
    hook.userData.inkId = seedOffset + 30;
    crowGroup.add(hook);

    handAnchors[1].add(crowGroup);
  }

  assignInkIds(root, seedOffset);
  return root;
}
