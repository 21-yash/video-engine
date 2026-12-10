// Upgraded original blocky toy-craft character factory, 3D garments & accessories,
// natural motion & gesture choreography, expressive face sync, blocky dogs, and tunnel racers.
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import {
  getClipboardTexture,
  getFaceTexture,
  getKnitNormalMap,
  getTorsoDetailTexture,
} from "./textures";
import {
  BLOCKY_T,
  BlockyActorInShot,
  BlockyCastSpec,
  BlockyFaceName,
  BlockyHairStyle,
  BlockyPoseName,
  BlockyTeamSpec,
  hashStr,
} from "./tokens";

const geoCache = new Map<string, THREE.BufferGeometry>();

function roundedBox(w: number, h: number, d: number, radius = 0.08, segs = 4): THREE.BufferGeometry {
  const key = `rb-${w.toFixed(3)}-${h.toFixed(3)}-${d.toFixed(3)}-${radius.toFixed(3)}-${segs}`;
  const hit = geoCache.get(key);
  if (hit) return hit;
  const g = new RoundedBoxGeometry(w, h, d, segs, radius);
  g.userData.cached = true;
  geoCache.set(key, g);
  return g;
}

function enableShadows(obj: THREE.Object3D) {
  obj.traverse((child) => {
    if ((child as THREE.Mesh).isMesh) {
      child.castShadow = true;
      child.receiveShadow = true;
    }
  });
}

function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = THREE.MathUtils.clamp((x - edge0) / Math.max(0.0001, edge1 - edge0), 0, 1);
  return t * t * (3 - 2 * t);
}

function resolveActorFace(actor: BlockyActorInShot, shotLocalTime: number, actorSeed: number): BlockyFaceName {
  let face: BlockyFaceName = actor.face ?? "neutral";
  if (actor.faces) {
    for (const f of actor.faces) {
      if (shotLocalTime >= f.at) face = f.face;
    }
  }
  if (face === "neutral" || face === "smile" || face === "grin" || face === "stern") {
    const phase = (shotLocalTime + (actorSeed % 17) * 0.19) % 3.1;
    if (phase > 2.98) face = "blink";
  }
  return face;
}

function resolveActorPose(actor: BlockyActorInShot, shotLocalTime: number): BlockyPoseName {
  let pose: BlockyPoseName = actor.pose ?? "idle";
  if (actor.poses) {
    for (const p of actor.poses) {
      if (shotLocalTime >= p.at) pose = p.pose;
    }
  }
  return pose;
}

function buildHairOrHat(style: BlockyHairStyle, hairColor: string, accentColor: string, t: number): THREE.Group {
  const grp = new THREE.Group();
  const hairMat = new THREE.MeshStandardMaterial({
    color: hairColor,
    roughness: 0.48,
    metalness: 0.02,
  });

  if (style === "none") return grp;

  if (style === "cap") {
    const capMat = new THREE.MeshStandardMaterial({ color: accentColor, roughness: 0.72, metalness: 0.05 });
    const crown = new THREE.Mesh(roundedBox(1.12, 0.34, 1.12, 0.08, 3), capMat);
    crown.position.set(0, 0.52, 0);
    grp.add(crown);

    const band = new THREE.Mesh(
      roundedBox(1.14, 0.1, 1.14, 0.03, 2),
      new THREE.MeshStandardMaterial({ color: "#192442", roughness: 0.6 })
    );
    band.position.set(0, 0.37, 0);
    grp.add(band);

    const brim = new THREE.Mesh(
      roundedBox(1.04, 0.07, 0.46, 0.03, 2),
      new THREE.MeshStandardMaterial({ color: "#151D35", roughness: 0.55 })
    );
    brim.position.set(0, 0.36, 0.63);
    grp.add(brim);

    const badge = new THREE.Mesh(
      roundedBox(0.24, 0.12, 0.06, 0.02, 2),
      new THREE.MeshStandardMaterial({ color: "#F6D13B", roughness: 0.35, metalness: 0.25 })
    );
    badge.position.set(0, 0.52, 0.57);
    grp.add(badge);
    return grp;
  }

  if (style === "beanie") {
    const knit = getKnitNormalMap();
    const beanieMat = new THREE.MeshStandardMaterial({
      color: accentColor,
      roughness: 0.85,
      normalMap: knit,
      normalScale: new THREE.Vector2(0.4, 0.4),
    });
    const cuff = new THREE.Mesh(roundedBox(1.16, 0.22, 1.16, 0.06, 3), beanieMat);
    cuff.position.set(0, 0.42, 0);
    grp.add(cuff);
    const dome = new THREE.Mesh(roundedBox(1.06, 0.36, 1.06, 0.14, 3), beanieMat);
    dome.position.set(0, 0.62, -0.02);
    grp.add(dome);
    const pom = new THREE.Mesh(
      new THREE.SphereGeometry(0.18, 12, 10),
      new THREE.MeshStandardMaterial({ color: "#F2F4F8", roughness: 0.9 })
    );
    pom.position.set(0, 0.84, -0.04);
    grp.add(pom);
    return grp;
  }

  if (style === "fedora") {
    const hatMat = new THREE.MeshStandardMaterial({ color: "#363A42", roughness: 0.72 });
    const brim = new THREE.Mesh(roundedBox(1.48, 0.06, 1.48, 0.03, 2), hatMat);
    brim.position.set(0, 0.44, 0.04);
    grp.add(brim);
    const crown = new THREE.Mesh(roundedBox(1.0, 0.42, 1.02, 0.08, 3), hatMat);
    crown.position.set(0, 0.66, 0);
    grp.add(crown);
    const ribbon = new THREE.Mesh(
      roundedBox(1.02, 0.1, 1.04, 0.02, 2),
      new THREE.MeshStandardMaterial({ color: accentColor, roughness: 0.6 })
    );
    ribbon.position.set(0, 0.51, 0);
    grp.add(ribbon);
    return grp;
  }

  // Base hair shell
  const topCap = new THREE.Mesh(roundedBox(1.1, 0.24, 1.1, 0.08, 3), hairMat);
  topCap.position.set(0, 0.48, -0.02);
  grp.add(topCap);

  const backHair = new THREE.Mesh(roundedBox(1.08, 0.78, 0.26, 0.06, 3), hairMat);
  backHair.position.set(0, 0.16, -0.45);
  grp.add(backHair);

  const sideL = new THREE.Mesh(roundedBox(0.15, 0.46, 0.66, 0.05, 2), hairMat);
  sideL.position.set(-0.5, 0.24, -0.18);
  grp.add(sideL);

  const sideR = new THREE.Mesh(roundedBox(0.15, 0.46, 0.66, 0.05, 2), hairMat);
  sideR.position.set(0.5, 0.24, -0.18);
  grp.add(sideR);

  if (style === "spiky") {
    for (let i = -1; i <= 1; i++) {
      const spike = new THREE.Mesh(roundedBox(0.18, 0.28, 0.2, 0.05, 2), hairMat);
      spike.position.set(i * 0.25, 0.65, 0.08 + (i === 0 ? 0.1 : -0.02));
      spike.rotation.x = 0.24;
      spike.rotation.z = -i * 0.16;
      grp.add(spike);
    }
  } else if (style === "quiff") {
    const wave = new THREE.Mesh(roundedBox(0.68, 0.28, 0.56, 0.11, 3), hairMat);
    wave.position.set(0.04, 0.6, 0.24);
    wave.rotation.set(-0.18, 0, -0.1);
    grp.add(wave);
    const tip = new THREE.Mesh(roundedBox(0.42, 0.2, 0.34, 0.08, 3), hairMat);
    tip.position.set(0.08, 0.66, 0.42);
    tip.rotation.set(-0.28, 0, -0.14);
    grp.add(tip);
  } else if (style === "curls") {
    const curlPts: [number, number, number, number][] = [
      [0, 0.62, 0.28, 0.22],
      [-0.3, 0.6, 0.22, 0.2],
      [0.3, 0.6, 0.22, 0.2],
      [-0.45, 0.52, -0.05, 0.2],
      [0.45, 0.52, -0.05, 0.2],
      [0, 0.65, -0.15, 0.24],
    ];
    for (const [cx, cy, cz, r] of curlPts) {
      const c = new THREE.Mesh(new THREE.SphereGeometry(r, 10, 8), hairMat);
      c.position.set(cx, cy, cz);
      grp.add(c);
    }
  } else if (style === "ponytail") {
    const bang = new THREE.Mesh(roundedBox(0.86, 0.14, 0.2, 0.05, 2), hairMat);
    bang.position.set(-0.04, 0.47, 0.44);
    bang.rotation.z = 0.08;
    grp.add(bang);
    const tie = new THREE.Mesh(
      new THREE.TorusGeometry(0.14, 0.045, 8, 16),
      new THREE.MeshStandardMaterial({ color: accentColor, roughness: 0.5 })
    );
    tie.position.set(0, 0.32, -0.58);
    grp.add(tie);
    const tail = new THREE.Mesh(roundedBox(0.32, 0.72, 0.26, 0.1, 3), hairMat);
    tail.position.set(0, 0.02, -0.68);
    tail.rotation.x = 0.25 + Math.sin(t * 4) * 0.06;
    grp.add(tail);
  } else if (style === "flattop") {
    for (let i = 0; i < 4; i++) {
      const slab = new THREE.Mesh(roundedBox(0.24, 0.22, 0.24, 0.05, 3), hairMat);
      slab.position.set(-0.36 + i * 0.24, 0.56, 0.42);
      grp.add(slab);
    }
  } else if (style === "flat") {
    const brow = new THREE.Mesh(roundedBox(0.94, 0.14, 0.18, 0.05, 2), hairMat);
    brow.position.set(0, 0.46, 0.46);
    grp.add(brow);
  } else if (style === "bun") {
    const bun = new THREE.Mesh(roundedBox(0.44, 0.42, 0.36, 0.12, 3), hairMat);
    bun.position.set(0, 0.45, -0.62);
    grp.add(bun);
  } else if (style === "bob") {
    backHair.scale.y = 1.25;
    backHair.position.y = 0.06;
    sideL.scale.y = 1.4;
    sideL.position.y = 0.1;
    sideR.scale.y = 1.4;
    sideR.position.y = 0.1;
  } else if (style === "parted") {
    const bangL = new THREE.Mesh(roundedBox(0.54, 0.15, 0.2, 0.04, 2), hairMat);
    bangL.position.set(-0.2, 0.47, 0.44);
    bangL.rotation.z = 0.08;
    grp.add(bangL);
    const bangR = new THREE.Mesh(roundedBox(0.38, 0.13, 0.18, 0.04, 2), hairMat);
    bangR.position.set(0.28, 0.46, 0.44);
    bangR.rotation.z = -0.12;
    grp.add(bangR);
  }

  return grp;
}

/** Builds a sculpted 3D garment layer (hood, lapels, coat tail, vest collar, etc.) on the torso. */
function buildTorsoGarment3D(
  torsoPivot: THREE.Group,
  top: BlockyCastSpec["top"],
  shirtColor: string,
  secondaryColor: string,
  clothMat: THREE.Material
) {
  const secMat = new THREE.MeshStandardMaterial({ color: secondaryColor, roughness: 0.78 });
  const darkMat = new THREE.MeshStandardMaterial({ color: "#1C222D", roughness: 0.65 });
  const goldMat = new THREE.MeshStandardMaterial({ color: "#F2C84B", roughness: 0.38, metalness: 0.3 });

  // Ribbed bottom waist hem for casual tops
  if (top === "hoodie" || top === "sweater" || top === "jacket") {
    const hem = new THREE.Mesh(roundedBox(2.04, 0.16, 1.04, 0.04, 2), secMat);
    hem.position.set(0, 0.08, 0);
    torsoPivot.add(hem);
  }

  if (top === "hoodie") {
    // 3D draped hood resting behind shoulders + collar wrap + front pocket rim
    const hoodBack = new THREE.Mesh(roundedBox(1.18, 0.46, 0.44, 0.12, 3), clothMat);
    hoodBack.position.set(0, 1.92, -0.52);
    hoodBack.rotation.x = 0.22;
    torsoPivot.add(hoodBack);

    const collarRing = new THREE.Mesh(roundedBox(0.84, 0.18, 0.78, 0.06, 2), clothMat);
    collarRing.position.set(0, 1.98, 0.02);
    torsoPivot.add(collarRing);

    const pocket = new THREE.Mesh(roundedBox(1.14, 0.46, 0.12, 0.05, 2), clothMat);
    pocket.position.set(0, 0.42, 0.5);
    torsoPivot.add(pocket);
  } else if (top === "jacket") {
    // Raised open front jacket panels over contrasting inner tee
    for (const sx of [-0.62, 0.62]) {
      const panel = new THREE.Mesh(roundedBox(0.76, 1.88, 0.12, 0.04, 2), clothMat);
      panel.position.set(sx, 1.02, 0.49);
      torsoPivot.add(panel);
    }
    const collar = new THREE.Mesh(roundedBox(1.18, 0.22, 0.84, 0.06, 2), clothMat);
    collar.position.set(0, 1.98, -0.04);
    torsoPivot.add(collar);
  } else if (top === "coat") {
    // Long doctor/detective coat lapels + hanging lower coat tail
    const tail = new THREE.Mesh(roundedBox(2.06, 0.56, 1.06, 0.06, 3), clothMat);
    tail.position.set(0, -0.14, -0.02);
    torsoPivot.add(tail);

    for (const sx of [-0.46, 0.46]) {
      const lapel = new THREE.Mesh(roundedBox(0.32, 0.68, 0.08, 0.03, 2), clothMat);
      lapel.position.set(sx, 1.65, 0.51);
      lapel.rotation.z = sx > 0 ? -0.22 : 0.22;
      torsoPivot.add(lapel);
    }
  } else if (top === "uniform") {
    // Belt + brass buckle + shoulder epaulettes
    const belt = new THREE.Mesh(roundedBox(2.06, 0.2, 1.06, 0.03, 2), darkMat);
    belt.position.set(0, 0.22, 0);
    torsoPivot.add(belt);
    const buckle = new THREE.Mesh(roundedBox(0.34, 0.22, 0.08, 0.02, 2), goldMat);
    buckle.position.set(0, 0.22, 0.53);
    torsoPivot.add(buckle);
    for (const sx of [-0.82, 0.82]) {
      const ep = new THREE.Mesh(roundedBox(0.36, 0.09, 0.56, 0.03, 2), secMat);
      ep.position.set(sx, 2.02, 0);
      torsoPivot.add(ep);
    }
  } else if (top === "suit") {
    // Necktie in 3D relief
    const tie = new THREE.Mesh(roundedBox(0.22, 0.96, 0.08, 0.02, 2), secMat);
    tie.position.set(0, 1.38, 0.51);
    torsoPivot.add(tie);
  } else if (top === "vest") {
    // Sleeveless quilted vest shell slightly thicker than arms/tee
    const vestShell = new THREE.Mesh(roundedBox(2.06, 1.84, 1.08, 0.08, 3), clothMat);
    vestShell.position.set(0, 0.98, 0);
    torsoPivot.add(vestShell);
  } else if (top === "overalls") {
    const bib = new THREE.Mesh(roundedBox(1.42, 1.12, 0.1, 0.04, 2), secMat);
    bib.position.set(0, 0.82, 0.5);
    torsoPivot.add(bib);
  }
}

/** Builds an original rigged blocky character at its world position/pose for shotLocalTime. */
export function buildBlockyActor(
  id: string,
  cast: BlockyCastSpec,
  actor: BlockyActorInShot,
  teams: { A: BlockyTeamSpec; B: BlockyTeamSpec },
  shotLocalTime: number,
  seedOffset = 0
): THREE.Group {
  const root = new THREE.Group();
  const teamColor = cast.team === "A" ? teams.A.color : cast.team === "B" ? teams.B.color : undefined;
  const shirtColor = cast.shirt ?? teamColor ?? "#1D79D9";
  const secondaryColor =
    cast.secondaryColor ??
    (cast.top === "suit" ? "#D63A3A" : cast.top === "uniform" ? "#F6D13B" : "#ECEFF3");
  const pantsColor = cast.pants ?? BLOCKY_T.color.pantsDark;
  const shoeColor = cast.shoes ?? teamColor ?? "#36404F";
  const skinColor = cast.skin ?? BLOCKY_T.color.skin;
  const hairColor = cast.hairColor ?? BLOCKY_T.color.hair;

  const knitNormal = getKnitNormalMap();
  const clothMat = new THREE.MeshStandardMaterial({
    color: shirtColor,
    roughness: 0.82,
    metalness: 0.02,
    normalMap: knitNormal,
    normalScale: new THREE.Vector2(0.35, 0.35),
  });
  const sleeveMat =
    cast.top === "vest"
      ? new THREE.MeshStandardMaterial({
          color: secondaryColor,
          roughness: 0.82,
          normalMap: knitNormal,
          normalScale: new THREE.Vector2(0.28, 0.28),
        })
      : clothMat;
  const skinMat = new THREE.MeshStandardMaterial({
    color: skinColor,
    roughness: 0.58,
    metalness: 0.0,
  });
  const pantsMat = new THREE.MeshStandardMaterial({
    color: pantsColor,
    roughness: 0.84,
    metalness: 0.0,
    normalMap: knitNormal,
    normalScale: new THREE.Vector2(0.22, 0.22),
  });
  const shoeMat = new THREE.MeshStandardMaterial({ color: shoeColor, roughness: 0.6, metalness: 0.02 });
  const whiteMat = new THREE.MeshStandardMaterial({ color: "#F2F4F7", roughness: 0.55, metalness: 0.0 });
  const cuffMat = new THREE.MeshStandardMaterial({ color: secondaryColor, roughness: 0.72 });

  const seed = hashStr(id) + seedOffset;
  const phaseOff = (seed % 30) * 0.07;

  // Compute movement progress if moveTo is specified
  const p = actor.pos;
  let worldPos = new THREE.Vector3(p[0], p[1], p[2]);
  let isMoving = false;
  let moveHeadingY: number | null = null;
  if (actor.moveTo) {
    const dur = Math.max(0.25, actor.moveDur ?? 1.5);
    const u = smoothstep(0, dur, shotLocalTime);
    const targetVec = new THREE.Vector3(...actor.moveTo);
    worldPos.lerp(targetVec, u);
    isMoving = u > 0.01 && u < 0.995;
    const dx = actor.moveTo[0] - p[0];
    const dz = actor.moveTo[2] - p[2];
    if (Math.hypot(dx, dz) > 0.25 && isMoving) {
      moveHeadingY = Math.atan2(dx, dz);
    }
  }

  let pose = resolveActorPose(actor, shotLocalTime);
  if (isMoving && pose !== "drag_victim" && pose !== "drag_puller" && pose !== "run") {
    pose = "walk";
  }

  const faceName = resolveActorFace(actor, shotLocalTime, seed);

  // Look direction (natural slight curiosity glance in idle if none provided)
  let lookX = actor.lookDir?.[0] ?? 0;
  let lookY = actor.lookDir?.[1] ?? 0;
  if (!actor.lookDir && pose === "idle") {
    const glance = Math.sin(shotLocalTime * 1.15 + phaseOff);
    lookX = glance > 0.6 ? 1 : glance < -0.6 ? -1 : 0;
  }

  const rig = new THREE.Group();
  root.add(rig);

  // Subtle body silhouette build scaling
  const build = cast.build ?? "standard";
  const torsoWidthScale = build === "stocky" ? 1.1 : build === "slim" ? 0.9 : 1.0;

  // 1. Torso
  const torsoPivot = new THREE.Group();
  torsoPivot.position.set(0, 2.0, 0);
  rig.add(torsoPivot);

  const torsoBody = new THREE.Group();
  torsoBody.scale.x = torsoWidthScale;
  torsoPivot.add(torsoBody);

  const torsoMesh = new THREE.Mesh(roundedBox(2.0, 2.0, 1.0, 0.09, 4), clothMat);
  torsoMesh.position.set(0, 1.0, 0);
  torsoBody.add(torsoMesh);

  buildTorsoGarment3D(torsoBody, cast.top, shirtColor, secondaryColor, clothMat);

  const detailTex = getTorsoDetailTexture(cast.top);
  if (detailTex) {
    const detailMat = new THREE.MeshStandardMaterial({
      map: detailTex,
      transparent: true,
      roughness: 0.85,
      metalness: 0.0,
      normalMap: knitNormal,
      normalScale: new THREE.Vector2(0.35, 0.35),
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -1,
    });
    const detailPlane = new THREE.Mesh(new THREE.PlaneGeometry(1.86, 1.88), detailMat);
    detailPlane.position.set(0, 1.0, 0.506);
    torsoBody.add(detailPlane);
  }

  // Optional 3D Backpack
  if (cast.backpack) {
    const bagColor = typeof cast.backpack === "string" ? cast.backpack : "#2A3342";
    const bagMat = new THREE.MeshStandardMaterial({ color: bagColor, roughness: 0.72 });
    const pack = new THREE.Mesh(roundedBox(1.38, 1.48, 0.54, 0.1, 3), bagMat);
    pack.position.set(0, 1.08, -0.74);
    torsoBody.add(pack);
    const pocket = new THREE.Mesh(roundedBox(1.06, 0.7, 0.18, 0.06, 2), cuffMat);
    pocket.position.set(0, 0.75, -1.04);
    torsoBody.add(pocket);
    for (const sx of [-0.58, 0.58]) {
      const strap = new THREE.Mesh(roundedBox(0.22, 1.64, 1.12, 0.04, 2), bagMat);
      strap.position.set(sx, 1.16, -0.02);
      torsoBody.add(strap);
    }
  }

  // Optional 3D Scarf
  let scarfTail: THREE.Mesh | null = null;
  if (cast.scarf) {
    const scarfMat = new THREE.MeshStandardMaterial({
      color: cast.scarf,
      roughness: 0.86,
      normalMap: knitNormal,
      normalScale: new THREE.Vector2(0.3, 0.3),
    });
    const neckWrap = new THREE.Mesh(roundedBox(1.16, 0.28, 1.1, 0.09, 3), scarfMat);
    neckWrap.position.set(0, 2.02, 0.02);
    torsoPivot.add(neckWrap);
    scarfTail = new THREE.Mesh(roundedBox(0.32, 0.88, 0.14, 0.05, 2), scarfMat);
    scarfTail.position.set(0.32, 1.54, 0.56);
    scarfTail.rotation.z = -0.14;
    torsoPivot.add(scarfTail);
  }

  // Optional 3D Satchel
  if (cast.satchel) {
    const satMat = new THREE.MeshStandardMaterial({ color: cast.satchel, roughness: 0.65 });
    const strap = new THREE.Mesh(roundedBox(0.18, 2.08, 1.18, 0.03, 2), satMat);
    strap.position.set(0, 1.05, 0);
    strap.rotation.z = 0.62;
    torsoBody.add(strap);
    const pouch = new THREE.Mesh(roundedBox(0.45, 0.66, 0.68, 0.06, 2), satMat);
    pouch.position.set(1.08, 0.24, 0.02);
    torsoBody.add(pouch);
  }

  // 2. Neck + Head
  const neck = new THREE.Mesh(roundedBox(0.5, 0.2, 0.5, 0.04, 2), skinMat);
  neck.position.set(0, 2.08, 0);
  torsoPivot.add(neck);

  const headPivot = new THREE.Group();
  headPivot.position.set(0, 2.62, 0);
  if (build === "kid") headPivot.scale.setScalar(1.08);
  torsoPivot.add(headPivot);

  const headMesh = new THREE.Mesh(roundedBox(1.06, 1.02, 1.02, 0.09, 4), skinMat);
  headPivot.add(headMesh);

  // Subtle side ears unless covered by headphones
  if (!cast.headphones) {
    for (const ex of [-0.54, 0.54]) {
      const ear = new THREE.Mesh(roundedBox(0.12, 0.28, 0.18, 0.05, 2), skinMat);
      ear.position.set(ex, -0.02, 0);
      headPivot.add(ear);
    }
  }

  // Expressive Face Decal
  const faceTex = getFaceTexture(faceName, {
    glasses: false, // render real 3D glasses if cast.glasses
    blush: cast.blush,
    freckles: cast.freckles,
    mustache: cast.mustache,
    lookX,
    lookY,
  });
  const faceMat = new THREE.MeshStandardMaterial({
    map: faceTex,
    transparent: true,
    roughness: 0.52,
    metalness: 0.0,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -2,
  });
  const facePlane = new THREE.Mesh(new THREE.PlaneGeometry(0.94, 0.94), faceMat);
  facePlane.position.set(0, 0, 0.514);
  headPivot.add(facePlane);

  // 3D Spectacles (rounded square frames)
  if (cast.glasses) {
    const frameMat = new THREE.MeshStandardMaterial({ color: "#1B2028", roughness: 0.35, metalness: 0.25 });
    for (const gx of [-0.21, 0.21]) {
      const rim = new THREE.Mesh(new THREE.TorusGeometry(0.135, 0.022, 8, 20), frameMat);
      rim.position.set(gx, 0.03, 0.535);
      headPivot.add(rim);
    }
    const bridge = new THREE.Mesh(roundedBox(0.14, 0.03, 0.03, 0.01, 2), frameMat);
    bridge.position.set(0, 0.03, 0.535);
    headPivot.add(bridge);
  }

  // Hair / Hat
  const hairGrp = buildHairOrHat(cast.hair, hairColor, shirtColor, shotLocalTime + phaseOff);
  headPivot.add(hairGrp);

  // Connected 3D Headphones (earcups + curved top band)
  if (cast.headphones) {
    const bandMat = new THREE.MeshStandardMaterial({ color: "#20242A", roughness: 0.45 });
    const padMat = new THREE.MeshStandardMaterial({ color: "#F2CE36", roughness: 0.4 });
    for (const sx of [-0.57, 0.57]) {
      const pad = new THREE.Mesh(roundedBox(0.14, 0.36, 0.32, 0.06, 2), bandMat);
      pad.position.set(sx, 0.04, 0);
      headPivot.add(pad);
      const accent = new THREE.Mesh(roundedBox(0.06, 0.18, 0.18, 0.03, 2), padMat);
      accent.position.set(sx + Math.sign(sx) * 0.05, 0.04, 0);
      headPivot.add(accent);
    }
    const topArch = new THREE.Mesh(new THREE.TorusGeometry(0.68, 0.06, 8, 22, Math.PI), bandMat);
    topArch.position.set(0, 0.12, 0);
    headPivot.add(topArch);
  }

  // 3. Arms with sculpted cuffs & thumb silhouette
  const shoulderX = 1.49 * torsoWidthScale;
  const makeArm = (side: -1 | 1) => {
    const pivot = new THREE.Group();
    pivot.position.set(side * shoulderX, 1.94, 0);
    const upper = new THREE.Mesh(roundedBox(0.92, 1.38, 0.92, 0.09, 4), sleeveMat);
    upper.position.set(0, -0.68, 0);
    pivot.add(upper);

    const cuff = new THREE.Mesh(roundedBox(0.95, 0.16, 0.95, 0.05, 3), cuffMat);
    cuff.position.set(0, -1.42, 0);
    pivot.add(cuff);

    const hand = new THREE.Mesh(roundedBox(0.88, 0.48, 0.88, 0.09, 4), skinMat);
    hand.position.set(0, -1.72, 0);
    pivot.add(hand);

    // Expressive inner thumb nub
    const thumb = new THREE.Mesh(roundedBox(0.24, 0.28, 0.24, 0.06, 2), skinMat);
    thumb.position.set(-side * 0.44, -1.64, 0.26);
    pivot.add(thumb);

    torsoPivot.add(pivot);
    return pivot;
  };
  const armL = makeArm(-1);
  const armR = makeArm(1);

  // 4. Legs with trousers cuff & sculpted sneakers
  const makeLeg = (side: -1 | 1) => {
    const pivot = new THREE.Group();
    pivot.position.set(side * 0.51 * torsoWidthScale, 2.0, 0);
    const upper = new THREE.Mesh(roundedBox(0.96, 1.66, 0.98, 0.09, 4), pantsMat);
    upper.position.set(0, -0.84, 0);
    pivot.add(upper);

    const shoe = new THREE.Mesh(roundedBox(0.98, 0.25, 1.06, 0.06, 3), shoeMat);
    shoe.position.set(0, -1.78, 0.03);
    pivot.add(shoe);

    const sole = new THREE.Mesh(roundedBox(1.0, 0.12, 1.08, 0.04, 2), whiteMat);
    sole.position.set(0, -1.94, 0.03);
    pivot.add(sole);

    for (let s = 0; s < 3; s++) {
      const lace = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.025, 0.03), whiteMat);
      lace.position.set(0, -1.71 - s * 0.05, 0.56);
      pivot.add(lace);
    }
    rig.add(pivot);
    return pivot;
  };
  const legL = makeLeg(-1);
  const legR = makeLeg(1);

  // 5. Evaluate expressive natural motion as pure function of shotLocalTime
  const t = shotLocalTime;
  const lt = t + phaseOff;

  if (pose === "idle") {
    const breath = 1 + 0.01 * Math.sin(lt * 2.8);
    const sway = Math.sin(lt * 1.6);
    const armShift = Math.sin(lt * 2.1);
    torsoPivot.scale.y = breath;
    torsoPivot.rotation.z = sway * 0.028;
    torsoPivot.rotation.y = Math.sin(lt * 1.1) * 0.05;
    headPivot.rotation.y = Math.sin(lt * 1.4) * 0.14;
    headPivot.rotation.z = -sway * 0.04;
    headPivot.rotation.x = Math.sin(lt * 2.4) * 0.035;
    armL.rotation.z = -0.06 - sway * 0.02;
    armR.rotation.z = 0.06 - sway * 0.02;
    armL.rotation.x = armShift * 0.06;
    armR.rotation.x = -armShift * 0.06;
  } else if (pose === "walk" || pose === "run") {
    const freq = pose === "run" ? 3.2 : 2.1;
    const amp = pose === "run" ? 0.82 : 0.56;
    const swing = Math.sin(lt * Math.PI * 2 * freq) * amp;
    const step = Math.abs(Math.sin(lt * Math.PI * 2 * freq));
    rig.position.y = step * (pose === "run" ? 0.14 : 0.07);
    torsoPivot.rotation.x = pose === "run" ? 0.16 : 0.05;
    torsoPivot.rotation.y = -swing * 0.18;
    torsoPivot.rotation.z = Math.cos(lt * Math.PI * 2 * freq) * 0.03;
    headPivot.rotation.y = swing * 0.12;
    legL.rotation.x = swing;
    legR.rotation.x = -swing;
    armL.rotation.x = -swing * 0.95;
    armR.rotation.x = swing * 0.95;
    armL.rotation.z = -0.08;
    armR.rotation.z = 0.08;
    if (scarfTail) scarfTail.rotation.x = 0.25 + step * 0.25;
  } else if (pose === "talk_gesture") {
    const beat = Math.sin(t * 9.5 + phaseOff);
    const beat2 = Math.cos(t * 6.3 + phaseOff);
    rig.position.y = Math.abs(beat2) * 0.035;
    torsoPivot.rotation.x = 0.05 + beat2 * 0.03;
    torsoPivot.rotation.y = beat2 * 0.08;
    headPivot.rotation.x = Math.sin(t * 11) * 0.07;
    headPivot.rotation.z = Math.cos(t * 5.2) * 0.06;
    armR.rotation.x = -0.95 + beat * 0.35;
    armR.rotation.z = 0.18 + Math.abs(beat2) * 0.14;
    armL.rotation.x = -0.58 - beat * 0.24;
    armL.rotation.z = -0.16 - Math.abs(beat) * 0.1;
    legL.rotation.x = 0.08;
    legR.rotation.x = -0.08;
  } else if (pose === "argue_lean") {
    const pulse = Math.sin(t * 11.0 + phaseOff);
    const bob = Math.abs(Math.cos(t * 5.5 + phaseOff));
    rig.position.y = bob * 0.05;
    torsoPivot.rotation.x = 0.12 + pulse * 0.04;
    torsoPivot.rotation.y = Math.sin(t * 5.5) * 0.12;
    headPivot.rotation.x = -0.04 + pulse * 0.06;
    headPivot.rotation.y = Math.cos(t * 6.0) * 0.12;
    armR.rotation.x = -1.35 + pulse * 0.42;
    armL.rotation.x = -1.1 - pulse * 0.35;
    armR.rotation.z = 0.18;
    armL.rotation.z = -0.18;
    legL.rotation.x = 0.18;
    legR.rotation.x = -0.16;
  } else if (pose === "point" || pose === "point_jab") {
    const jab = Math.sin(t * 10.5 + phaseOff);
    torsoPivot.rotation.x = 0.07;
    torsoPivot.rotation.y = -0.16 + jab * 0.05;
    headPivot.rotation.y = 0.14;
    headPivot.rotation.x = jab * 0.04;
    armR.rotation.x = -1.52 + jab * (pose === "point_jab" ? 0.24 : 0.1);
    armR.rotation.z = 0.06;
    armL.rotation.x = -0.35 - jab * 0.12;
    armL.rotation.z = -0.14;
    legL.rotation.x = 0.14;
    legR.rotation.x = -0.14;
  } else if (pose === "chant_pump") {
    const pump = 0.5 + 0.5 * Math.sin(lt * Math.PI * 2 * 3.1);
    const alt = Math.sin(lt * Math.PI * 2 * 1.55) * 0.18;
    armL.rotation.x = -THREE.MathUtils.lerp(2.05, 2.75, pump) + alt;
    armR.rotation.x = -THREE.MathUtils.lerp(2.05, 2.75, pump) - alt;
    armL.rotation.z = 0.15;
    armR.rotation.z = -0.15;
    torsoPivot.rotation.x = -0.04 + pump * 0.06;
    headPivot.rotation.x = -0.08 + pump * 0.06;
    rig.position.y = pump * 0.09;
    legL.rotation.x = pump * 0.08;
    legR.rotation.x = -pump * 0.08;
  } else if (pose === "arms_up") {
    const sway = Math.sin(lt * 5.8) * 0.18;
    const bounce = Math.abs(Math.sin(lt * 4.4)) * 0.08;
    rig.position.y = bounce;
    armL.rotation.x = -2.45 + sway;
    armR.rotation.x = -2.45 - sway;
    armL.rotation.z = -0.3 + Math.sin(lt * 3.2) * 0.08;
    armR.rotation.z = 0.3 - Math.sin(lt * 3.2) * 0.08;
    torsoPivot.rotation.z = Math.sin(lt * 3.0) * 0.05;
    headPivot.rotation.z = -Math.sin(lt * 3.0) * 0.07;
  } else if (pose === "wave") {
    torsoPivot.rotation.z = -0.06 + Math.sin(t * 4) * 0.03;
    headPivot.rotation.z = 0.07;
    armR.rotation.x = -2.55;
    armR.rotation.z = 0.28 + Math.sin(t * Math.PI * 2 * 3.2) * 0.3;
    armL.rotation.z = -0.08;
    armL.rotation.x = Math.sin(t * 4) * 0.08;
  } else if (pose === "shrug") {
    const rise = smoothstep(0, 0.25, t);
    armL.rotation.x = -0.85 * rise;
    armR.rotation.x = -0.85 * rise;
    armL.rotation.z = -0.45 * rise;
    armR.rotation.z = 0.45 * rise;
    headPivot.rotation.z = 0.14 * Math.sin(t * 3 + 0.8);
    torsoPivot.position.y = 2.0 + 0.06 * rise;
  } else if (pose === "nod_agree") {
    headPivot.rotation.x = Math.sin(lt * 7.5) * 0.14 + 0.05;
    torsoPivot.rotation.z = Math.sin(lt * 2.0) * 0.03;
    armL.rotation.z = -0.07;
    armR.rotation.z = 0.07;
  } else if (pose === "gasp_recoil") {
    const snap = smoothstep(0, 0.22, t);
    rig.position.y = Math.sin(snap * Math.PI) * 0.12;
    torsoPivot.rotation.x = -0.14 * snap;
    headPivot.rotation.x = -0.08 * snap;
    armL.rotation.x = -1.15 * snap;
    armR.rotation.x = -1.15 * snap;
    armL.rotation.z = -0.25 * snap;
    armR.rotation.z = 0.25 * snap;
    legL.rotation.x = -0.12 * snap;
    legR.rotation.x = 0.16 * snap;
  } else if (pose === "think_chin") {
    armR.rotation.x = -1.65;
    armR.rotation.z = -0.28;
    armL.rotation.x = -0.55;
    armL.rotation.z = 0.22;
    headPivot.rotation.z = -0.11 + Math.sin(lt * 1.8) * 0.04;
    headPivot.rotation.y = 0.08;
  } else if (pose === "paint_brush") {
    const stroke = Math.sin(t * 7.0);
    const reach = Math.cos(t * 4.5);
    torsoPivot.rotation.y = stroke * 0.14;
    headPivot.rotation.x = 0.08 + reach * 0.05;
    armR.rotation.x = -2.18 + reach * 0.3;
    armR.rotation.z = -0.22 + stroke * 0.24;
    armL.rotation.x = -0.45;
    armL.rotation.z = -0.16;

    const pCol = actor.paintColor ?? teamColor ?? "#1D79D9";
    const brushGrp = new THREE.Group();
    brushGrp.position.set(0, -1.95, 0.35);
    brushGrp.rotation.x = -0.7;
    const handle = new THREE.Mesh(
      new THREE.CylinderGeometry(0.055, 0.065, 1.35, 8),
      new THREE.MeshStandardMaterial({ color: "#B87A44", roughness: 0.75 })
    );
    handle.position.y = 0.55;
    brushGrp.add(handle);
    const roller = new THREE.Mesh(
      new THREE.CylinderGeometry(0.18, 0.18, 0.9, 12),
      new THREE.MeshStandardMaterial({ color: pCol, roughness: 0.5 })
    );
    roller.rotation.z = Math.PI / 2;
    roller.position.y = 1.25;
    brushGrp.add(roller);
    armR.add(brushGrp);
  } else if (pose === "hold_hands") {
    const reachSide = actor.handSide ?? -1;
    const bounce = Math.sin(lt * 5.2) * 0.06;
    rig.position.y = Math.max(0, bounce);
    torsoPivot.rotation.z = -reachSide * 0.05 + Math.sin(lt * 3.1) * 0.03;
    headPivot.rotation.z = reachSide * 0.06;
    if (reachSide < 0) {
      armR.rotation.z = -0.44;
      armR.rotation.x = -0.32 + bounce;
      armL.rotation.x = -2.45 + Math.sin(lt * 5.2) * 0.15;
      armL.rotation.z = -0.28;
    } else {
      armL.rotation.z = 0.44;
      armL.rotation.x = -0.32 + bounce;
      armR.rotation.x = -2.45 + Math.sin(lt * 5.2) * 0.15;
      armR.rotation.z = 0.28;
    }
  } else if (pose === "drag_victim") {
    rig.rotation.x = -0.18;
    legL.rotation.x = 0.35 + Math.sin(t * 7) * 0.12;
    legR.rotation.x = 0.5 - Math.sin(t * 7) * 0.12;
    armL.rotation.x = -1.4 + Math.sin(t * 9) * 0.28;
    armR.rotation.x = -1.4 - Math.sin(t * 9) * 0.28;
  } else if (pose === "drag_puller") {
    const swing = Math.sin(t * Math.PI * 2 * 1.8) * 0.45;
    rig.rotation.x = 0.1;
    legL.rotation.x = swing;
    legR.rotation.x = -swing;
    armR.rotation.x = 0.45;
    armL.rotation.x = -swing * 0.5;
  } else if (pose === "clipboard_hold") {
    torsoPivot.rotation.z = Math.sin(lt * 1.8) * 0.02;
    headPivot.rotation.x = Math.sin(lt * 3.2) * 0.04;
    armL.rotation.x = -0.95;
    armR.rotation.x = -0.95;
    armL.rotation.z = 0.28;
    armR.rotation.z = -0.28;

    const clipGroup = new THREE.Group();
    clipGroup.position.set(0.05, 0.9, 1.25);
    clipGroup.rotation.set(-0.22, 0.14, 0.08);
    const board = new THREE.Mesh(
      roundedBox(1.05, 1.38, 0.08, 0.03, 2),
      new THREE.MeshStandardMaterial({ color: "#8C4A2B", roughness: 0.65 })
    );
    clipGroup.add(board);
    const paper = new THREE.Mesh(
      new THREE.PlaneGeometry(0.92, 1.24),
      new THREE.MeshStandardMaterial({
        map: getClipboardTexture(
          actor.clipboardTitle ?? "DELIVERY CHART #101",
          actor.clipboardLines ?? ["DAD HAIR: BLACK", "MOM HAIR: BLACK"]
        ),
        roughness: 0.6,
      })
    );
    paper.position.set(0, 0, 0.045);
    clipGroup.add(paper);
    torsoPivot.add(clipGroup);
  } else if (pose === "baby_hold") {
    const rock = Math.sin(lt * 2.5) * 0.05;
    torsoPivot.rotation.z = rock;
    armL.rotation.x = -1.05;
    armR.rotation.x = -1.05;
    armL.rotation.z = 0.28;
    armR.rotation.z = -0.28;

    const baby = new THREE.Group();
    baby.position.set(0.1, 0.55, 1.05);
    baby.rotation.z = -rock * 0.8;
    const swaddle = new THREE.Mesh(
      new THREE.SphereGeometry(0.56, 20, 16),
      new THREE.MeshStandardMaterial({ color: "#DCE4EC", roughness: 0.8 })
    );
    swaddle.scale.set(1.0, 0.85, 0.9);
    baby.add(swaddle);

    const babyHead = new THREE.Mesh(
      new THREE.SphereGeometry(0.52, 22, 18),
      new THREE.MeshStandardMaterial({ color: BLOCKY_T.color.skinBaby, roughness: 0.55 })
    );
    babyHead.position.set(0, 0.28, 0.25);
    baby.add(babyHead);

    const babyFace = new THREE.Mesh(
      new THREE.PlaneGeometry(0.68, 0.68),
      new THREE.MeshStandardMaterial({
        map: getFaceTexture("baby_happy", { blush: true }),
        transparent: true,
        roughness: 0.5,
        depthWrite: false,
      })
    );
    babyFace.position.set(0, 0.26, 0.78);
    baby.add(babyFace);

    const curlColor = actor.babyHairColor ?? "#E8D86B";
    const curlMat = new THREE.MeshStandardMaterial({ color: curlColor, roughness: 0.55 });
    for (const [cx, cy, cz, r] of [
      [0, 0.78, 0.25, 0.24],
      [-0.22, 0.68, 0.28, 0.18],
      [0.24, 0.68, 0.24, 0.19],
    ] as [number, number, number, number][]) {
      const puff = new THREE.Mesh(new THREE.SphereGeometry(r, 14, 12), curlMat);
      puff.position.set(cx, cy, cz);
      baby.add(puff);
    }
    const swirl = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.42, 12), curlMat);
    swirl.position.set(0.06, 0.98, 0.24);
    swirl.rotation.z = -0.25;
    baby.add(swirl);
    torsoPivot.add(baby);
  }

  // Optional live conversational accent layered when actor is actively speaking
  if (actor.speaking) {
    headPivot.rotation.x += Math.sin(t * 14.0) * 0.055;
    headPivot.rotation.z += Math.sin(t * 5.2) * 0.04;
    if (pose === "idle" || pose === "clipboard_hold") {
      armR.rotation.x += Math.sin(t * 10.2) * 0.12 - 0.15;
    }
  }

  // Position & orientation
  root.position.copy(worldPos);
  if (moveHeadingY !== null && actor.rotY === undefined) {
    root.rotation.y = moveHeadingY;
  } else if (actor.rotY !== undefined) {
    root.rotation.y = actor.rotY;
  }

  const baseScale = cast.scale ?? (build === "kid" ? 0.78 : 1);
  root.scale.setScalar(baseScale);

  enableShadows(root);
  return root;
}

/** Cute lively blocky dog with collar tag, barking bounce, ear flop & tail wag. */
export function buildBlockyDog(furColor: string, collarColor: string, t: number): THREE.Group {
  const g = new THREE.Group();
  const furMat = new THREE.MeshStandardMaterial({ color: furColor, roughness: 0.72 });
  const collarMat = new THREE.MeshStandardMaterial({ color: collarColor, roughness: 0.55 });
  const darkMat = new THREE.MeshStandardMaterial({ color: "#1B1E24", roughness: 0.4 });
  const goldMat = new THREE.MeshStandardMaterial({ color: "#F5CF47", roughness: 0.3, metalness: 0.35 });

  const pant = Math.abs(Math.sin(t * 9.5)) * 0.04;

  const body = new THREE.Mesh(roundedBox(1.42, 0.74, 0.78, 0.08, 3), furMat);
  body.position.set(0, 0.86 + pant, 0);
  g.add(body);

  for (const [lx, lz] of [
    [-0.46, -0.22],
    [-0.46, 0.22],
    [0.46, -0.22],
    [0.46, 0.22],
  ] as [number, number][]) {
    const leg = new THREE.Mesh(roundedBox(0.24, 0.58, 0.24, 0.05, 2), furMat);
    leg.position.set(lx, 0.29, lz);
    g.add(leg);
  }

  const headPivot = new THREE.Group();
  headPivot.position.set(0.68, 1.24 + pant, 0);
  headPivot.rotation.z = Math.sin(t * 8.0) * 0.08;
  g.add(headPivot);

  const head = new THREE.Mesh(roundedBox(0.68, 0.62, 0.64, 0.08, 3), furMat);
  headPivot.add(head);

  const snout = new THREE.Mesh(
    roundedBox(0.28, 0.24, 0.34, 0.05, 2),
    new THREE.MeshStandardMaterial({ color: "#E6D6C3", roughness: 0.65 })
  );
  snout.position.set(0.38, -0.1, 0);
  headPivot.add(snout);

  const nose = new THREE.Mesh(roundedBox(0.1, 0.1, 0.14, 0.03, 2), darkMat);
  nose.position.set(0.52, -0.04, 0);
  headPivot.add(nose);

  for (const [ex, ez] of [
    [0.32, -0.14],
    [0.32, 0.14],
  ] as [number, number][]) {
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.055, 8, 8), darkMat);
    eye.position.set(ex, 0.1, ez);
    headPivot.add(eye);
  }

  for (const ez of [-0.34, 0.34]) {
    const ear = new THREE.Mesh(roundedBox(0.22, 0.36, 0.1, 0.04, 2), furMat);
    ear.position.set(-0.06, -0.02, ez);
    ear.rotation.x = Math.sign(ez) * (0.18 + Math.sin(t * 10) * 0.12);
    headPivot.add(ear);
  }

  const collar = new THREE.Mesh(roundedBox(0.22, 0.56, 0.72, 0.04, 2), collarMat);
  collar.position.set(0.45, 1.0 + pant, 0);
  g.add(collar);

  const tag = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 0.04, 10), goldMat);
  tag.rotation.z = Math.PI / 2;
  tag.position.set(0.57, 0.78 + pant, 0);
  g.add(tag);

  const tail = new THREE.Mesh(roundedBox(0.44, 0.16, 0.16, 0.04, 2), furMat);
  tail.position.set(-0.78, 1.18 + pant, 0);
  tail.rotation.z = 0.55 + Math.sin(t * 15) * 0.3;
  g.add(tail);

  enableShadows(g);
  return g;
}

/** Glossy racer blob with wavy tail + helmet torus ring. */
export function buildTunnelRacer(opts: {
  ringColor?: string;
  face?: BlockyFaceName;
  t: number;
  phase?: number;
}): THREE.Group {
  const g = new THREE.Group();
  const bodyMat = new THREE.MeshStandardMaterial({
    color: "#B4BBC2",
    roughness: 0.25,
    metalness: 0.08,
  });

  const head = new THREE.Mesh(new THREE.SphereGeometry(0.62, 22, 18), bodyMat);
  head.scale.set(1.0, 0.92, 1.15);
  g.add(head);

  const faceMat = new THREE.MeshStandardMaterial({
    map: getFaceTexture(opts.face ?? "neutral"),
    transparent: true,
    roughness: 0.4,
    depthWrite: false,
  });
  const facePlane = new THREE.Mesh(new THREE.PlaneGeometry(0.84, 0.84), faceMat);
  facePlane.position.set(0, 0.06, 0.7);
  g.add(facePlane);

  if (opts.ringColor) {
    const ringMat = new THREE.MeshStandardMaterial({
      color: opts.ringColor,
      roughness: 0.3,
      metalness: 0.1,
    });
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.66, 0.1, 14, 32), ringMat);
    ring.rotation.x = 0.18;
    g.add(ring);

    const antenna = new THREE.Mesh(roundedBox(0.08, 0.34, 0.08, 0.02, 2), ringMat);
    antenna.position.set(0.34, 0.72, -0.2);
    antenna.rotation.z = -0.35;
    g.add(antenna);
  }

  const ph = opts.phase ?? 0;
  for (let i = 0; i < 4; i++) {
    const seg = new THREE.Mesh(new THREE.CapsuleGeometry(0.11 - i * 0.02, 0.32, 6, 10), bodyMat);
    seg.rotation.x = Math.PI / 2;
    const wave = Math.sin(opts.t * 10 + ph - i * 0.9) * (0.08 + i * 0.04);
    seg.position.set(wave, -0.05, -0.78 - i * 0.34);
    g.add(seg);
  }

  enableShadows(g);
  return g;
}
