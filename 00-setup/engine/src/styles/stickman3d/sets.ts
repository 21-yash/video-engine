// Procedural 3D painted sets (chunky beveled geometry, 25+ props per set, readable signs,
// selective hero outlines with ink boil, animated emissive screens, and exploded/cross-section views).
import * as THREE from "three";
import {
  addHeroOutline,
  makeContractTexture,
  makeDishTexture,
  makeEarthTexture,
  makeMarsTexture,
  makePaintedMaterial,
  makeScreenTexture,
  makeSignTexture,
  makeSolarPanelTexture,
  roundedBox,
} from "./painted";
import { hashStr, mulberry32, PropInShot, SetId, T } from "./tokens";

function boxMesh(
  w: number,
  h: number,
  d: number,
  mat: THREE.Material,
  pos: [number, number, number],
  rot: [number, number, number] = [0, 0, 0],
  castShadow = true,
  receiveShadow = true
): THREE.Mesh {
  const m = new THREE.Mesh(roundedBox(w, h, d), mat);
  m.position.set(pos[0], pos[1], pos[2]);
  m.rotation.set(rot[0], rot[1], rot[2]);
  m.castShadow = castShadow;
  m.receiveShadow = receiveShadow;
  return m;
}

function signPlane(w: number, h: number, tex: THREE.Texture, pos: [number, number, number], rotY = 0): THREE.Mesh {
  const m = new THREE.Mesh(
    new THREE.PlaneGeometry(w, h),
    new THREE.MeshBasicMaterial({ map: tex, side: THREE.DoubleSide })
  );
  m.position.set(pos[0], pos[1], pos[2]);
  m.rotation.y = rotY;
  return m;
}

/** Builds the detailed Mars Climate Orbiter 3D spacecraft (gold foil bus, glass solar wing, ribbed dish + tripod feed-horn, visible RCS pods & layered plumes). */
function buildMarsOrbiterModel(
  phase: string,
  shotLocalTime: number,
  frameIndex: number,
  markHero?: (m: THREE.Mesh, name: string, scale?: number) => THREE.Mesh
): THREE.Group {
  const probe = new THREE.Group();

  const goldMat = new THREE.MeshStandardMaterial({
    color: "#f5c542",
    emissive: "#523a00",
    emissiveIntensity: 0.24,
    roughness: 0.24,
    metalness: 0.65,
  });
  const silverMat = new THREE.MeshStandardMaterial({
    color: "#cbd5e1",
    emissive: "#1e293b",
    emissiveIntensity: 0.14,
    roughness: 0.25,
    metalness: 0.78,
  });
  const darkMetal = new THREE.MeshStandardMaterial({ color: "#334155", roughness: 0.35, metalness: 0.65 });
  const rcsCollarMat = new THREE.MeshStandardMaterial({
    color: "#f28a2e",
    emissive: "#7c2d12",
    emissiveIntensity: 0.2,
    roughness: 0.35,
  });
  const solarGlassMat = new THREE.MeshStandardMaterial({
    map: makeSolarPanelTexture(),
    emissive: "#12428c",
    emissiveIntensity: 0.42,
    roughness: 0.12,
    metalness: 0.55,
  });
  const dishMat = new THREE.MeshStandardMaterial({
    map: makeDishTexture(),
    emissive: "#1e293b",
    emissiveIntensity: 0.18,
    roughness: 0.28,
    metalness: 0.38,
  });

  const wrap = (m: THREE.Mesh, name: string, sc = 1.035) => {
    if (markHero) return markHero(m, name, sc);
    m.name = name;
    addHeroOutline(m, sc, 0.72, frameIndex);
    return m;
  };

  // Main gold thermal-foil bus + top/bottom silver deck plates + corner struts
  const bus = wrap(boxMesh(0.76, 0.68, 0.72, goldMat, [0, 0, 0]), "mco-bus");
  probe.add(bus);
  probe.add(boxMesh(0.82, 0.06, 0.78, silverMat, [0, 0.35, 0]));
  probe.add(boxMesh(0.82, 0.06, 0.78, silverMat, [0, -0.35, 0]));
  for (const [sx, sz] of [
    [-0.36, -0.34],
    [0.36, -0.34],
    [-0.36, 0.34],
    [0.36, 0.34],
  ]) {
    probe.add(boxMesh(0.07, 0.72, 0.07, silverMat, [sx, 0, sz]));
  }

  // Front reaction-wheel housing + spinning rotor + star tracker optic lens
  const rwRing = new THREE.Mesh(new THREE.TorusGeometry(0.16, 0.025, 10, 20), silverMat);
  rwRing.position.set(0, 0.04, 0.37);
  const rwHub = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.13, 0.04, 16), darkMetal);
  rwHub.rotation.x = Math.PI / 2;
  rwHub.position.set(0, 0.04, 0.365);
  const rwSpoke = boxMesh(0.22, 0.03, 0.05, rcsCollarMat, [0, 0.04, 0.385], [0, 0, shotLocalTime * (phase === "thruster-puff" ? 8 : 3)]);
  const optic = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.07, 0.14, 14), darkMetal);
  optic.rotation.x = Math.PI / 2;
  optic.position.set(0.2, -0.16, 0.4);
  const lens = new THREE.Mesh(new THREE.CircleGeometry(0.05, 14), new THREE.MeshBasicMaterial({ color: "#38d6ff" }));
  lens.position.set(0.2, -0.16, 0.475);
  probe.add(rwRing, rwHub, rwSpoke, optic, lens);

  // Detailed parabolic high-gain dish + tripod feed-horn struts
  const dish = wrap(new THREE.Mesh(new THREE.CylinderGeometry(0.56, 0.14, 0.18, 28), dishMat), "mco-dish", 1.03);
  dish.position.set(0, 0.47, 0);
  const dishRim = new THREE.Mesh(new THREE.TorusGeometry(0.555, 0.022, 8, 28), silverMat);
  dishRim.rotation.x = Math.PI / 2;
  dishRim.position.set(0, 0.56, 0);
  const feedCap = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.08, 0.1, 14), darkMetal);
  feedCap.position.set(0, 0.78, 0);
  const feedTip = new THREE.Mesh(new THREE.SphereGeometry(0.045, 12, 10), rcsCollarMat);
  feedTip.position.set(0, 0.84, 0);
  probe.add(dish, dishRim, feedCap, feedTip);
  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * Math.PI * 2 + 0.3;
    const strut = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.44, 8), silverMat);
    strut.position.set(Math.cos(a) * 0.2, 0.64, Math.sin(a) * 0.2);
    strut.rotation.z = Math.cos(a) * 0.58;
    strut.rotation.x = -Math.sin(a) * 0.58;
    probe.add(strut);
  }

  // Glossy sapphire solar-cell glass wing + silver mounting yoke
  const arm = boxMesh(0.22, 0.08, 0.1, silverMat, [0.47, 0.02, 0]);
  const solarFrame = boxMesh(1.52, 0.04, 0.74, silverMat, [1.28, 0.02, 0], [0.42, 0, 0]);
  const solarGlass = new THREE.Mesh(new THREE.BoxGeometry(1.46, 0.055, 0.68), solarGlassMat);
  solarGlass.position.set(1.28, 0.02, 0);
  solarGlass.rotation.x = 0.42;
  probe.add(arm, solarFrame, solarGlass);

  // Main engine nozzle bell
  const engineBell = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.24, 0.32, 18), darkMetal);
  engineBell.position.set(0, -0.5, 0);
  const engineRim = new THREE.Mesh(new THREE.TorusGeometry(0.235, 0.02, 8, 18), silverMat);
  engineRim.rotation.x = Math.PI / 2;
  engineRim.position.set(0, -0.65, 0);
  probe.add(engineBell, engineRim);

  // 4 Prominent corner RCS Thruster Pods + Flared Nozzles (orange collar + silver nozzle cone)
  const rcsOffsets: Array<[number, number, number, number]> = [
    [-0.44, 0.22, 0.18, 1],
    [-0.44, -0.2, -0.18, 1],
    [0.44, -0.22, 0.18, -1],
  ];
  for (const [rx, ry, rz, dir] of rcsOffsets) {
    const pod = boxMesh(0.14, 0.12, 0.12, darkMetal, [rx, ry, rz]);
    const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.052, 0.052, 0.06, 12), rcsCollarMat);
    collar.rotation.z = Math.PI / 2;
    collar.position.set(rx - dir * 0.08, ry, rz);
    const nozzle = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.068, 0.11, 12), silverMat);
    nozzle.rotation.z = (dir * Math.PI) / 2;
    nozzle.position.set(rx - dir * 0.14, ry, rz);
    probe.add(pod, collar, nozzle);
  }

  // RCS Thruster Firing Plumes (attached directly to left RCS nozzle throats!)
  if (phase === "thruster-puff" || phase === "surge-445") {
    const isSurge = phase === "surge-445";
    const pulse = 0.9 + 0.18 * Math.sin(shotLocalTime * 28);
    const len = (isSurge ? 1.15 : 0.62) * pulse;
    for (const [ry, rz] of [
      [0.22, 0.18],
      [-0.2, -0.18],
    ]) {
      const throatX = -0.62;
      const coreJet = new THREE.Mesh(
        new THREE.ConeGeometry(isSurge ? 0.09 : 0.065, len, 12),
        new THREE.MeshBasicMaterial({ color: isSurge ? "#fff7c2" : "#ffffff", transparent: true, opacity: 0.95 })
      );
      coreJet.rotation.z = -Math.PI / 2;
      coreJet.position.set(throatX - len * 0.48, ry, rz);

      const outerJet = new THREE.Mesh(
        new THREE.ConeGeometry(isSurge ? 0.17 : 0.12, len * 1.28, 14),
        new THREE.MeshBasicMaterial({ color: isSurge ? "#ff9f1c" : "#99e9ff", transparent: true, opacity: 0.45 })
      );
      outerJet.rotation.z = -Math.PI / 2;
      outerJet.position.set(throatX - len * 0.62, ry, rz);
      probe.add(coreJet, outerJet);

      // Small dissipating gas puffs streaming straight from nozzle tip
      for (let p = 0; p < 3; p++) {
        const pr = (0.07 + p * 0.045) * (isSurge ? 1.3 : 1.0);
        const puff = new THREE.Mesh(
          new THREE.SphereGeometry(pr, 10, 8),
          new THREE.MeshBasicMaterial({ color: isSurge ? "#ffd84a" : "#e0f7ff", transparent: true, opacity: 0.45 - p * 0.12 })
        );
        puff.position.set(throatX - len * (0.95 + p * 0.28), ry, rz);
        probe.add(puff);
      }
    }
  }

  // Multi-layered realistic main engine exhaust plume (curved bell profile + opaque white-hot core + Mach diamonds)
  if (phase === "moi-burn") {
    const flick = 0.94 + 0.1 * Math.sin(shotLocalTime * 26);
    const plumePts = (rMax: number, len: number) => [
      new THREE.Vector2(0.01, -len),
      new THREE.Vector2(rMax * 0.52, -len * 0.65),
      new THREE.Vector2(rMax, -len * 0.25),
      new THREE.Vector2(rMax * 0.72, 0),
    ];

    const innerCore = new THREE.Mesh(
      new THREE.LatheGeometry(plumePts(0.16, 0.95 * flick), 18),
      new THREE.MeshBasicMaterial({ color: "#ffffff" })
    );
    innerCore.position.set(0, -0.64, 0);

    const midPlume = new THREE.Mesh(
      new THREE.LatheGeometry(plumePts(0.28, 1.48 * flick), 20),
      new THREE.MeshBasicMaterial({ color: "#ffd147", transparent: true, opacity: 0.7, depthWrite: false })
    );
    midPlume.position.set(0, -0.64, 0);
    midPlume.renderOrder = 2;

    const outerPlume = new THREE.Mesh(
      new THREE.LatheGeometry(plumePts(0.42, 1.92 * flick), 22),
      new THREE.MeshBasicMaterial({ color: "#ff7b24", transparent: true, opacity: 0.36, depthWrite: false })
    );
    outerPlume.position.set(0, -0.64, 0);
    outerPlume.renderOrder = 3;

    probe.add(innerCore, midPlume, outerPlume);
    for (let d = 0; d < 3; d++) {
      const diamond = new THREE.Mesh(
        new THREE.OctahedronGeometry(0.11 - d * 0.025, 0),
        new THREE.MeshBasicMaterial({ color: "#fffdf0" })
      );
      diamond.scale.set(0.85, 1.7, 0.85);
      diamond.position.set(0, -0.84 - d * 0.3, 0);
      probe.add(diamond);
    }
  }

  // Atmospheric entry bow-shock plasma arc (realistic heat-shield glow wrapping probe nose/underside)
  if (phase === "plunge-57") {
    const flick = 0.96 + 0.08 * Math.sin(shotLocalTime * 22);
    const outerBow = new THREE.Mesh(
      new THREE.SphereGeometry(0.82, 24, 16, 0, Math.PI * 2, Math.PI * 0.56, Math.PI * 0.44),
      new THREE.MeshBasicMaterial({ color: "#ff5a1f", transparent: true, opacity: 0.45, side: THREE.DoubleSide })
    );
    outerBow.scale.set(1.15 * flick, 0.85, 1.15 * flick);
    outerBow.position.set(0, -0.15, 0);

    const innerBow = new THREE.Mesh(
      new THREE.SphereGeometry(0.68, 22, 14, 0, Math.PI * 2, Math.PI * 0.62, Math.PI * 0.38),
      new THREE.MeshBasicMaterial({ color: "#ffd86b", transparent: true, opacity: 0.78, side: THREE.DoubleSide })
    );
    innerBow.scale.set(1.08, 0.75, 1.08);
    innerBow.position.set(0, -0.18, 0);
    probe.add(outerBow, innerBow);
  }

  return probe;
}

/** Builds a story prop with optional hero outline + ink boil. */
export function buildProp(
  prop: PropInShot,
  shotLocalTime: number,
  frameIndex: number
): THREE.Group {
  const g = new THREE.Group();
  g.position.set(prop.pos[0], prop.pos[1], prop.pos[2]);
  if (prop.rot) g.rotation.set(prop.rot[0], prop.rot[1], prop.rot[2]);
  if (prop.scale) g.scale.setScalar(prop.scale);

  const hero = prop.heroOutline !== false;
  const whiteCeramic = makePaintedMaterial({ color: "#eef2f6", pattern: "solid", seed: "ceramic", roughness: 0.25, metalness: 0.05 });
  const chromeMat = new THREE.MeshStandardMaterial({ color: "#b6c0cc", roughness: 0.25, metalness: 0.75 });
  const darkInkMat = makePaintedMaterial({ color: "#191514", pattern: "solid", seed: "darkhole", roughness: 0.9 });

  const markHero = (m: THREE.Mesh, name: string, scale = 1.035) => {
    m.name = name;
    if (hero) addHeroOutline(m, scale, 0.85, frameIndex);
    return m;
  };

  if (prop.type === "toilet") {
    const base = markHero(new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.22, 0.36, 20), whiteCeramic), "toilet-base");
    base.position.set(0, 0.18, 0);
    base.castShadow = true;
    base.receiveShadow = true;
    const bowl = markHero(new THREE.Mesh(new THREE.CylinderGeometry(0.27, 0.19, 0.24, 22), whiteCeramic), "toilet-bowl");
    bowl.position.set(0, 0.42, 0.04);
    bowl.castShadow = true;
    const tank = markHero(boxMesh(0.46, 0.44, 0.22, whiteCeramic, [0, 0.64, -0.18]), "toilet-tank");
    const lid = markHero(new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 0.04, 20), whiteCeramic), "toilet-lid");
    lid.rotation.x = Math.PI / 2 - 0.18;
    lid.position.set(0, 0.72, -0.05);
    const handle = new THREE.Mesh(roundedBox(0.14, 0.035, 0.035, 0.01), chromeMat);
    handle.position.set(-0.26, 0.74, -0.1);
    const swirl = prop.anim?.some((a) => a.do === "flush-swirl" && shotLocalTime >= a.at);
    if (swirl) {
      const water = new THREE.Mesh(
        new THREE.CircleGeometry(0.21, 20),
        new THREE.MeshBasicMaterial({ color: "#58d4ff" })
      );
      water.rotation.x = -Math.PI / 2;
      water.position.set(0, 0.545, 0.04);
      g.add(water);
    }
    g.add(base, bowl, tank, lid, handle);
  } else if (prop.type === "hole") {
    const rimMat = makePaintedMaterial({ color: "#8c6d4e", pattern: "soil-strata", seed: "holerim", roughness: 0.85 });
    const rim = markHero(new THREE.Mesh(new THREE.TorusGeometry(0.55, 0.09, 10, 24), rimMat), "hole-rim", 1.04);
    rim.rotation.x = Math.PI / 2;
    rim.position.y = 0.02;
    const pit = new THREE.Mesh(new THREE.CircleGeometry(0.52, 24), darkInkMat);
    pit.rotation.x = -Math.PI / 2;
    pit.position.y = 0.015;
    // Glow inside pit if labeled glow
    if (prop.label === "glow") {
      const glow = new THREE.Mesh(
        new THREE.CircleGeometry(0.46, 20),
        new THREE.MeshBasicMaterial({ color: "#ffb347", transparent: true, opacity: 0.72 })
      );
      glow.rotation.x = -Math.PI / 2;
      glow.position.y = 0.02;
      g.add(glow);
    }
    g.add(rim, pit);
  } else if (prop.type === "shovel") {
    const wood = makePaintedMaterial({ color: "#c99654", pattern: "wood", seed: "shovel", roughness: 0.7 });
    const metal = makePaintedMaterial({ color: "#3d5563", pattern: "metal-panel", seed: "shovelm", roughness: 0.45, metalness: 0.4 });
    const shaft = markHero(new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.95, 10), wood), "shovel-shaft");
    shaft.position.y = 0.55;
    const blade = markHero(boxMesh(0.24, 0.3, 0.03, metal, [0, 0.16, 0]), "shovel-blade");
    const grip = markHero(boxMesh(0.16, 0.04, 0.04, metal, [0, 1.04, 0]), "shovel-grip");
    g.add(shaft, blade, grip);
  } else if (prop.type === "lunchbox") {
    const boxMat = makePaintedMaterial({ color: prop.color ?? "#3a7bd5", pattern: "solid", seed: `lb${prop.color}`, roughness: 0.4 });
    const box = markHero(boxMesh(0.38, 0.26, 0.22, boxMat, [0, 0.13, 0]), "lunchbox");
    const handle = new THREE.Mesh(new THREE.TorusGeometry(0.07, 0.015, 8, 16, Math.PI), chromeMat);
    handle.position.set(0, 0.26, 0);
    g.add(box, handle);
  } else if (prop.type === "money-bag") {
    const sackMat = makePaintedMaterial({ color: "#d4be92", pattern: "solid", seed: "sack", roughness: 0.85 });
    const sack = markHero(new THREE.Mesh(new THREE.SphereGeometry(0.28, 16, 14), sackMat), "money-bag");
    sack.scale.set(1, 1.15, 0.85);
    sack.position.y = 0.28;
    const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.11, 0.12, 12), sackMat);
    neck.position.y = 0.6;
    const badge = signPlane(0.26, 0.26, makeSignTexture("$", "", "#2e7d32", "#ffffff", "#f5c518", 128, 128), [0, 0.28, 0.245]);
    g.add(sack, neck, badge);
  } else if (prop.type === "money-stack") {
    const billMat = makePaintedMaterial({ color: "#4e9f56", pattern: "solid", seed: "bills", roughness: 0.6 });
    const strapMat = makePaintedMaterial({ color: "#f5c518", pattern: "solid", seed: "strap", roughness: 0.5 });
    for (let i = 0; i < 3; i++) {
      const b = markHero(boxMesh(0.32, 0.08, 0.16, billMat, [0, 0.04 + i * 0.082, 0], [0, (i % 2 ? 0.12 : -0.08), 0]), `stack${i}`);
      const s = boxMesh(0.08, 0.084, 0.164, strapMat, [0, 0.04 + i * 0.082, 0], [0, (i % 2 ? 0.12 : -0.08), 0]);
      g.add(b, s);
    }
  } else if (prop.type === "screen-tv") {
    const frameMat = makePaintedMaterial({ color: "#1c222b", pattern: "metal-panel", seed: "tv", roughness: 0.4 });
    const casing = boxMesh(1.65, 1.05, 0.1, frameMat, [0, 0.55, 0]);
    const scrTex = makeScreenTexture("cctv", prop.label ?? "CAM 24", shotLocalTime);
    const scr = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 0.9), new THREE.MeshBasicMaterial({ map: scrTex }));
    scr.position.set(0, 0.55, 0.056);
    g.add(casing, scr);
  } else if (prop.type === "button-pedestal") {
    const pedMat = makePaintedMaterial({ color: "#323b4a", pattern: "metal-panel", seed: "ped", roughness: 0.5 });
    const base = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.28, 0.06, 20), pedMat);
    base.position.y = 0.03;
    const ring = new THREE.Mesh(new THREE.RingGeometry(0.25, 0.3, 24), new THREE.MeshBasicMaterial({ color: prop.color ?? "#f5c518", side: THREE.DoubleSide }));
    ring.rotation.x = -Math.PI / 2;
    ring.position.y = 0.015;
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.05, 0.88, 12), pedMat);
    pole.position.y = 0.46;
    const top = boxMesh(0.28, 0.08, 0.28, pedMat, [0, 0.92, 0], [0.25, 0, 0]);
    const btnMat = new THREE.MeshStandardMaterial({
      color: prop.color ?? "#2ec4b6",
      emissive: prop.color ?? "#2ec4b6",
      emissiveIntensity: 0.9,
      roughness: 0.2,
    });
    const btn = markHero(boxMesh(0.16, 0.07, 0.16, btnMat, [0, 0.98, 0.01], [0.25, 0, 0]), "btn-ped");
    g.add(base, ring, pole, top, btn);
  } else if (prop.type === "sign-board") {
    const tex = makeSignTexture(prop.label ?? "NOTICE", "", "#1b2838", "#ffffff", prop.color ?? "#f5c518");
    const board = boxMesh(1.4, 0.55, 0.06, makePaintedMaterial({ color: "#1c2532", seed: "sb" }), [0, 0, 0]);
    const face = signPlane(1.32, 0.48, tex, [0, 0, 0.035]);
    g.add(board, face);
  } else if (prop.type === "phone-pov") {
    const bodyMat = makePaintedMaterial({ color: "#22262e", seed: "phone", roughness: 0.3 });
    const phone = markHero(boxMesh(0.74, 1.35, 0.05, bodyMat, [0, 0, 0]), "phone-pov");
    const tex = makeSignTexture(prop.label ?? "NO GPS SIGNAL", "LOCATION UNAVAILABLE", "#f4f6f9", "#1d222b", "#e63946", 512, 768);
    const scr = signPlane(0.66, 1.24, tex, [0, 0, 0.03]);
    g.add(phone, scr);
  } else if (prop.type === "mattress-split") {
    const matBlue = makePaintedMaterial({ color: "#345995", pattern: "solid", seed: "mattress", roughness: 0.7 });
    const foam = makePaintedMaterial({ color: "#e6dec8", pattern: "solid", seed: "foam", roughness: 0.9 });
    const leftHalf = markHero(boxMesh(0.55, 0.22, 0.75, matBlue, [-0.42, 0.38, 0], [0.2, 0.3, 0.45]), "mat-l");
    const rightHalf = markHero(boxMesh(0.55, 0.22, 0.75, matBlue, [0.42, 0.38, 0], [0.2, -0.3, -0.45]), "mat-r");
    const fluff = markHero(new THREE.Mesh(new THREE.SphereGeometry(0.18, 12, 10), foam), "fluff");
    fluff.position.set(0, 0.42, 0.06);
    g.add(leftHalf, rightHalf, fluff);
  } else if (prop.type === "donut") {
    const dough = makePaintedMaterial({ color: "#d89c5e", seed: "dough", roughness: 0.7 });
    const icing = makePaintedMaterial({ color: "#f28fb3", seed: "icing", roughness: 0.4 });
    const base = markHero(new THREE.Mesh(new THREE.TorusGeometry(0.11, 0.05, 12, 20), dough), "donut");
    const top = new THREE.Mesh(new THREE.TorusGeometry(0.11, 0.048, 10, 20), icing);
    top.position.z = 0.015;
    g.add(base, top);
  } else if (prop.type === "mug") {
    const mugMat = makePaintedMaterial({ color: prop.color ?? "#2f5fd0", seed: "mug", roughness: 0.35 });
    const cup = markHero(new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.075, 0.18, 14), mugMat), "mug");
    cup.position.y = 0.09;
    g.add(cup);
  } else if (prop.type === "crate") {
    const crateMat = makePaintedMaterial({ color: prop.color ?? "#c48c4e", pattern: "wood", seed: "crate", roughness: 0.78 });
    g.add(boxMesh(0.65, 0.55, 0.65, crateMat, [0, 0.275, 0]));
  } else if (prop.type === "desk" || prop.type === "table") {
    const topMat = makePaintedMaterial({ color: prop.color ?? "#4b5563", pattern: "metal-panel", seed: "desk", roughness: 0.5 });
    g.add(boxMesh(1.6, 0.08, 0.8, topMat, [0, 0.76, 0]));
    g.add(boxMesh(0.08, 0.76, 0.7, topMat, [-0.72, 0.38, 0]));
    g.add(boxMesh(0.08, 0.76, 0.7, topMat, [0.72, 0.38, 0]));
  } else if (prop.type === "bunk") {
    const steel = makePaintedMaterial({ color: "#718096", pattern: "metal-panel", seed: "bunk", roughness: 0.5, metalness: 0.3 });
    const matBlue = makePaintedMaterial({ color: "#3b5998", seed: "bunkmat", roughness: 0.75 });
    for (const [px, pz] of [
      [-0.45, -0.95],
      [0.45, -0.95],
      [-0.45, 0.95],
      [0.45, 0.95],
    ]) {
      g.add(boxMesh(0.08, 2.1, 0.08, steel, [px, 1.05, pz]));
    }
    g.add(boxMesh(0.95, 0.08, 1.95, steel, [0, 0.45, 0]));
    g.add(boxMesh(0.88, 0.14, 1.85, matBlue, [0, 0.56, 0]));
    g.add(boxMesh(0.95, 0.08, 1.95, steel, [0, 1.48, 0]));
    g.add(boxMesh(0.88, 0.14, 1.85, matBlue, [0, 1.59, 0]));
  } else if (prop.type === "golden-pass") {
    const gold = new THREE.MeshStandardMaterial({ color: "#e5b822", emissive: "#8a6408", emissiveIntensity: 0.1, roughness: 0.28, metalness: 0.75 });
    const card = markHero(boxMesh(0.46, 0.04, 0.3, gold, [0, 0.02, 0]), "golden-pass", 1.06);
    const tex = makeSignTexture(prop.label ?? "GOLD PASS", "FIRST CLASS · LIFE", "#dfa818", "#231a17", "#fef3c7", 512, 320);
    const top = signPlane(0.42, 0.26, tex, [0, 0.043, 0]);
    top.rotation.x = -Math.PI / 2;
    g.add(card, top);
  } else if (prop.type === "briefcase") {
    const leather = makePaintedMaterial({ color: prop.color ?? "#6b4a2e", pattern: "wood", seed: "briefcase", roughness: 0.55 });
    const brass = new THREE.MeshStandardMaterial({ color: "#f4b942", roughness: 0.25, metalness: 0.8 });
    const caseMesh = markHero(boxMesh(0.46, 0.34, 0.18, leather, [0, 0.17, 0]), "briefcase", 1.05);
    const handle = new THREE.Mesh(new THREE.TorusGeometry(0.06, 0.014, 8, 14, Math.PI), leather);
    handle.position.set(0, 0.35, 0);
    const latchL = boxMesh(0.05, 0.04, 0.03, brass, [-0.12, 0.28, 0.095]);
    const latchR = boxMesh(0.05, 0.04, 0.03, brass, [0.12, 0.28, 0.095]);
    g.add(caseMesh, handle, latchL, latchR);
    if (prop.label) {
      const tag = signPlane(0.44, 0.2, makeSignTexture(prop.label, "SEAT 1B", "#162032", "#f5c518", "#e63946", 360, 180), [0, 0.17, 0.1]);
      g.add(tag);
    }
  } else if (prop.type === "contract") {
    const hasSplit = Boolean(prop.label && prop.label.includes("|"));
    if (hasSplit) {
      const [cTitle, cSub, cDetail, cStamp, cFooter] = (prop.label ?? "METRIC ONLY|NASA MCO-98").split("|");
      const standMat = makePaintedMaterial({ color: "#2b3547", pattern: "metal-panel", seed: "easel", roughness: 0.4 });
      // Tabletop easel stand + angled upright readable contract board
      g.add(boxMesh(0.46, 0.03, 0.28, standMat, [0, 0.015, 0.04]));
      g.add(boxMesh(0.08, 0.56, 0.04, standMat, [0, 0.3, -0.08], [0.22, 0, 0]));
      const boardGroup = new THREE.Group();
      boardGroup.position.set(0, 0.42, 0.02);
      boardGroup.rotation.x = -0.26;
      const paper = makePaintedMaterial({ color: "#f4efe4", seed: "contractup", roughness: 0.85 });
      const sheet = markHero(boxMesh(0.62, 0.76, 0.03, paper, [0, 0, 0]), "contract", 1.04);
      const tex = makeContractTexture(cTitle, cSub, cDetail, cStamp, cFooter);
      const face = signPlane(0.58, 0.72, tex, [0, 0, 0.024]);
      boardGroup.add(sheet, face);
      g.add(boardGroup);
    } else {
      const paper = makePaintedMaterial({ color: "#e5dcc8", seed: "contract", roughness: 0.88 });
      const sheet = markHero(boxMesh(0.42, 0.025, 0.54, paper, [0, 0.015, 0]), "contract", 1.05);
      const tex = makeSignTexture(prop.label ?? "LIFETIME PASS", "$250,000 · SIGNED", "#e8dfd0", "#231a17", "#b8262b", 384, 512);
      const face = signPlane(0.38, 0.48, tex, [0, 0.03, 0]);
      face.rotation.x = -Math.PI / 2;
      g.add(sheet, face);
    }
  } else if (prop.type === "boarding-pass") {
    const cardMat = makePaintedMaterial({ color: "#ebe4d2", seed: "bpass", roughness: 0.75 });
    const ticket = markHero(boxMesh(0.76, 0.38, 0.03, cardMat, [0, 0.19, 0]), "boarding-pass", 1.04);
    const tex = makeSignTexture(prop.label ?? "BAG ROTHSTEIN", "SEAT 1B · FIRST CLASS", "#1b2838", "#f5c518", "#38d6ff", 512, 256);
    const face = signPlane(0.7, 0.34, tex, [0, 0.19, 0.02]);
    g.add(ticket, face);
  } else if (prop.type === "termination-letter") {
    const paper = makePaintedMaterial({ color: "#ebe4e2", seed: "termletter", roughness: 0.85 });
    const sheet = markHero(boxMesh(0.56, 0.72, 0.03, paper, [0, 0.36, 0]), "term-letter", 1.04);
    const tex = makeSignTexture(prop.label ?? "REVOKED", "TERMINATION NOTICE", "#ebe4e2", "#d9342b", "#d9342b", 400, 512);
    const face = signPlane(0.52, 0.66, tex, [0, 0.36, 0.02]);
    g.add(sheet, face);
  } else if (prop.type === "gavel") {
    const wood = makePaintedMaterial({ color: "#6b3e22", pattern: "wood", seed: "gavel", roughness: 0.45 });
    const brass = new THREE.MeshStandardMaterial({ color: "#f4b942", roughness: 0.25, metalness: 0.8 });
    if (prop.label === "hand-held") {
      // Pivot at grip origin (0,0,0) so actor hand holds handle end and swings mallet head cleanly
      const handle = markHero(new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.03, 0.5, 10), wood), "gavel-handle");
      handle.position.set(0, 0.25, 0);
      const head = markHero(new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.085, 0.28, 14), wood), "gavel-head");
      head.rotation.z = Math.PI / 2;
      head.position.set(0, 0.5, 0);
      const band = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 0.05, 14), brass);
      band.rotation.z = Math.PI / 2;
      band.position.set(0, 0.5, 0);
      g.add(handle, head, band);
    } else {
      const block = markHero(new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.18, 0.07, 16), wood), "gavel-block");
      block.position.y = 0.035;
      const head = markHero(new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.065, 0.24, 14), wood), "gavel-head");
      head.rotation.z = Math.PI / 2;
      head.position.set(0, 0.24, 0);
      const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.024, 0.36, 10), wood);
      handle.position.set(0.18, 0.18, 0);
      handle.rotation.z = -0.55;
      g.add(block, head, handle);
    }
  } else if (prop.type === "london-lunch") {
    const plateMat = makePaintedMaterial({ color: "#f8fafc", seed: "plate", roughness: 0.2 });
    const steakMat = makePaintedMaterial({ color: "#7a3b28", seed: "steak", roughness: 0.65 });
    const plate = markHero(new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.2, 0.03, 20), plateMat), "plate");
    plate.position.y = 0.015;
    const steak = new THREE.Mesh(roundedBox(0.22, 0.06, 0.14, 0.02), steakMat);
    steak.position.set(-0.02, 0.05, 0);
    const glass = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.02, 0.14, 12), new THREE.MeshStandardMaterial({ color: "#e63946", roughness: 0.15 }));
    glass.position.set(0.22, 0.09, -0.08);
    g.add(plate, steak, glass);
  } else if (prop.type === "first-class-seat") {
    const leather = makePaintedMaterial({ color: prop.color ?? "#1f355c", pattern: "solid", seed: "fcseat", roughness: 0.55 });
    const trim = makePaintedMaterial({ color: "#d5dce6", pattern: "metal-panel", seed: "fctrim", roughness: 0.35, metalness: 0.4 });
    g.add(boxMesh(0.76, 0.36, 0.72, leather, [0, 0.22, 0]));
    g.add(boxMesh(0.76, 0.96, 0.18, leather, [0, 0.78, -0.28], [-0.14, 0, 0]));
    g.add(boxMesh(0.1, 0.42, 0.74, trim, [-0.4, 0.38, 0]));
    g.add(boxMesh(0.1, 0.42, 0.74, trim, [0.4, 0.38, 0]));
  } else if (prop.type === "blueprint") {
    const bpMat = makePaintedMaterial({ color: "#154c8a", pattern: "solid", seed: "bpmat", roughness: 0.65 });
    const rollMat = makePaintedMaterial({ color: "#e6eef8", pattern: "solid", seed: "bproll", roughness: 0.7 });
    const sheet = markHero(boxMesh(0.86, 0.025, 0.62, bpMat, [0, 0.014, 0]), "blueprint", 1.04);
    const tex = makeSignTexture(prop.label ?? "MCO-98 BLUEPRINT", "PROPULSION · METRIC (N·s)", "#154c8a", "#ffffff", "#38d6ff", 512, 360);
    const face = signPlane(0.82, 0.58, tex, [0, 0.029, 0]);
    face.rotation.x = -Math.PI / 2;
    const roll = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.64, 14), rollMat);
    roll.rotation.x = Math.PI / 2;
    roll.position.set(0.42, 0.04, 0);
    g.add(sheet, face, roll);
  } else if (prop.type === "mars-probe") {
    const probe = buildMarsOrbiterModel("prop", shotLocalTime, frameIndex, markHero);
    probe.scale.setScalar(0.52);
    probe.position.set(0, 0.36, 0);
    g.add(probe);
  } else if (prop.type === "siren-beacon") {
    const baseMat = makePaintedMaterial({ color: "#1f2937", pattern: "metal-panel", seed: "sirenbase", roughness: 0.45 });
    const redPulse = 0.65 + 0.35 * Math.sin(shotLocalTime * 14);
    const domeMat = new THREE.MeshStandardMaterial({
      color: "#e63946",
      emissive: "#ff2a3c",
      emissiveIntensity: 1.6 * redPulse,
      roughness: 0.15,
    });
    const base = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.24, 0.12, 18), baseMat);
    base.position.y = 0.06;
    const dome = markHero(new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.16, 0.26, 18), domeMat), "siren-dome", 1.06);
    dome.position.y = 0.25;
    const rotor = boxMesh(0.24, 0.12, 0.05, new THREE.MeshBasicMaterial({ color: "#ffd84a" }), [0, 0.25, 0], [0, shotLocalTime * 10, 0]);
    g.add(base, dome, rotor);
  } else if (prop.type === "harrier-jet") {
    // Stylized military AV-8B Harrier II jump jet (swept shoulder wings, twin intakes, cockpit canopy, tail fin, swivel nozzles, landing gear)
    const hull = makePaintedMaterial({ color: prop.color ?? "#5b6775", pattern: "metal-panel", seed: "harrierhull", roughness: 0.42, metalness: 0.35 });
    const darkTrim = makePaintedMaterial({ color: "#2d3748", pattern: "solid", seed: "harriertrim", roughness: 0.5, metalness: 0.5 });
    const glass = new THREE.MeshStandardMaterial({ color: "#111b2e", roughness: 0.12, metalness: 0.7 });
    const tireMat = makePaintedMaterial({ color: "#18181b", pattern: "solid", seed: "htire", roughness: 0.85 });

    // Main fuselage along X (-1.45 nose .. +1.55 tail)
    const fusePts = [
      new THREE.Vector2(0.0, -1.52),
      new THREE.Vector2(0.07, -1.35),
      new THREE.Vector2(0.18, -0.95),
      new THREE.Vector2(0.24, -0.35),
      new THREE.Vector2(0.25, 0.55),
      new THREE.Vector2(0.16, 1.15),
      new THREE.Vector2(0.07, 1.55),
      new THREE.Vector2(0.0, 1.58),
    ];
    const fuseGeo = new THREE.LatheGeometry(fusePts, 20);
    fuseGeo.rotateZ(-Math.PI / 2);
    const fuse = markHero(new THREE.Mesh(fuseGeo, hull), "harrier-fuse", 1.03);
    fuse.position.y = 0.62;
    fuse.castShadow = true;
    g.add(fuse);

    // Twin side air intakes + dark compressor fans
    for (const sz of [-0.26, 0.26]) {
      const intake = markHero(boxMesh(0.68, 0.28, 0.2, hull, [-0.25, 0.62, sz]), `harrier-int-${sz}`, 1.03);
      const mouth = new THREE.Mesh(new THREE.PlaneGeometry(0.16, 0.22), darkTrim);
      mouth.rotation.y = -Math.PI / 2;
      mouth.position.set(-0.595, 0.62, sz);
      const nozzle = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.085, 0.16, 12), darkTrim);
      nozzle.position.set(0.12, 0.44, sz * 1.02);
      nozzle.rotation.z = 0.35;
      g.add(intake, mouth, nozzle);
    }

    // Bubble cockpit canopy
    const canopy = markHero(new THREE.Mesh(new THREE.SphereGeometry(0.18, 16, 12), glass), "harrier-canopy", 1.04);
    canopy.scale.set(2.2, 0.88, 0.82);
    canopy.position.set(-0.62, 0.82, 0);
    g.add(canopy);

    // Swept shoulder-mounted anhedral wings
    for (const wz of [-1, 1]) {
      const ws = new THREE.Shape();
      ws.moveTo(-0.22, 0.16);
      ws.lineTo(0.45, 0.16);
      ws.lineTo(0.76, 1.25);
      ws.lineTo(0.46, 1.27);
      ws.closePath();
      const wg = new THREE.ExtrudeGeometry(ws, { depth: 0.05, bevelEnabled: true, bevelThickness: 0.014, bevelSize: 0.014, bevelSegments: 2 });
      wg.rotateX(wz > 0 ? Math.PI / 2 : -Math.PI / 2);
      const wm = markHero(new THREE.Mesh(wg, hull), `harrier-wing-${wz}`, 1.03);
      wm.position.set(0.05, 0.72, 0);
      wm.rotation.x = wz > 0 ? 0.12 : -0.12;
      wm.castShadow = true;
      g.add(wm);
    }

    // Swept vertical tail fin + horizontal stabilators
    const vt = new THREE.Shape();
    vt.moveTo(0.85, 0.1);
    vt.lineTo(1.48, 0.05);
    vt.lineTo(1.66, 0.85);
    vt.lineTo(1.3, 0.85);
    vt.closePath();
    const vtg = new THREE.ExtrudeGeometry(vt, { depth: 0.045, bevelEnabled: true, bevelThickness: 0.01, bevelSize: 0.01, bevelSegments: 2 });
    vtg.translate(0, 0, -0.022);
    const vtm = markHero(new THREE.Mesh(vtg, hull), "harrier-tail", 1.03);
    vtm.position.y = 0.65;
    vtm.castShadow = true;
    g.add(vtm);

    // Tricycle landing gear + wheels grounded at y=0
    for (const [gx, gz] of [[-0.85, 0], [0.22, -0.24], [0.22, 0.24]]) {
      const strut = boxMesh(0.05, 0.46, 0.05, darkTrim, [gx, 0.34, gz]);
      const wheel = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.07, 14), tireMat);
      wheel.rotation.x = Math.PI / 2;
      wheel.position.set(gx, 0.11, gz);
      g.add(strut, wheel);
    }
    if (prop.label) {
      g.add(signPlane(1.15, 0.36, makeSignTexture(prop.label, "AV-8B HARRIER II", "#152036", "#ffd84a", "#e63946", 420, 140), [-0.05, 1.52, 0.28]));
    }
  } else if (prop.type === "soda-pack") {
    const canRed = makePaintedMaterial({ color: prop.color ?? "#1d4ed8", pattern: "solid", seed: "sodacan", roughness: 0.25, metalness: 0.45 });
    const stripeRed = makePaintedMaterial({ color: "#d9232e", pattern: "solid", seed: "sodastripe", roughness: 0.28 });
    const canPositions: Array<[number, number, number]> = [
      [-0.22, 0.16, 0.1], [0, 0.16, 0.1], [0.22, 0.16, 0.1],
      [-0.11, 0.16, -0.14], [0.11, 0.16, -0.14],
      [0, 0.48, 0.0],
    ];
    for (let i = 0; i < canPositions.length; i++) {
      const [cx, cy, cz] = canPositions[i];
      const can = markHero(new THREE.Mesh(new THREE.CylinderGeometry(0.095, 0.095, 0.3, 16), canRed), `soda-can-${i}`, 1.04);
      can.position.set(cx, cy, cz);
      can.castShadow = true;
      const band = new THREE.Mesh(new THREE.CylinderGeometry(0.097, 0.097, 0.09, 16), stripeRed);
      band.position.set(cx, cy + 0.02, cz);
      const top = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.095, 0.02, 16), chromeMat);
      top.position.set(cx, cy + 0.155, cz);
      g.add(can, band, top);
    }
    if (prop.label) {
      g.add(signPlane(0.62, 0.24, makeSignTexture(prop.label, "PEPSI POINTS", "#0f172a", "#ffd84a", "#38d6ff", 300, 120), [0, 0.76, 0.16]));
    }
  } else if (prop.type === "bike-rack") {
    const galv = new THREE.MeshStandardMaterial({ color: "#9aa5b4", roughness: 0.35, metalness: 0.72 });
    const bikeRed = makePaintedMaterial({ color: "#e63946", pattern: "solid", seed: "bikered", roughness: 0.4 });
    const tireMat = makePaintedMaterial({ color: "#18181b", pattern: "solid", seed: "biketire", roughness: 0.85 });
    // Base rails + 4 U-hoops
    g.add(boxMesh(1.35, 0.04, 0.06, galv, [0, 0.02, 0.25]));
    g.add(boxMesh(1.35, 0.04, 0.06, galv, [0, 0.02, -0.25]));
    for (let i = 0; i < 4; i++) {
      const hx = -0.48 + i * 0.32;
      const hoop = markHero(new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.024, 8, 16, Math.PI), galv), `rack-hoop-${i}`, 1.05);
      hoop.rotation.y = Math.PI / 2;
      hoop.position.set(hx, 0.36, 0);
      g.add(hoop);
    }
    // Parked red bicycle in slot 1 for instant visual scale
    for (const wz of [-0.32, 0.32]) {
      const wheel = new THREE.Mesh(new THREE.TorusGeometry(0.22, 0.03, 8, 18), tireMat);
      wheel.rotation.y = Math.PI / 2;
      wheel.position.set(-0.48, 0.24, wz);
      g.add(wheel);
    }
    g.add(boxMesh(0.04, 0.04, 0.64, bikeRed, [-0.48, 0.44, 0]));
    g.add(boxMesh(0.04, 0.38, 0.04, bikeRed, [-0.48, 0.44, 0.12], [0.3, 0, 0]));
    g.add(signPlane(0.72, 0.24, makeSignTexture(prop.label ?? "BIKE RACK", "STUDENT PARKING", "#1e293b", "#ffffff", "#f5c518", 320, 110), [0.15, 0.85, -0.25]));
  } else if (prop.type === "check-slip") {
    const checkBg = makePaintedMaterial({ color: "#eaf4ec", pattern: "solid", seed: "checkslip", roughness: 0.78 });
    const card = markHero(boxMesh(1.18, 0.62, 0.035, checkBg, [0, 0.36, 0], [-0.18, 0, 0]), "check-slip", 1.04);
    const tex = makeSignTexture(prop.label ?? "$700,008.50", "PAY TO: PEPSI-COLA · 1 HARRIER JET", "#eaf4ec", "#143d28", "#231a17", 640, 340);
    const face = signPlane(1.1, 0.56, tex, [0, 0.36, 0.025]);
    face.rotation.x = -0.18;
    g.add(card, face);
  } else if (prop.type === "catalog-book") {
    const cover = makePaintedMaterial({ color: "#1d3557", pattern: "solid", seed: "catcov", roughness: 0.45 });
    const page = makePaintedMaterial({ color: "#e8dec8", pattern: "solid", seed: "catpage", roughness: 0.88 });
    g.add(boxMesh(0.92, 0.04, 0.64, cover, [0, 0.02, 0]));
    const leftP = markHero(boxMesh(0.42, 0.035, 0.58, page, [-0.22, 0.055, 0], [0, 0, 0.06]), "cat-left", 1.04);
    const rightP = markHero(boxMesh(0.42, 0.035, 0.58, page, [0.22, 0.055, 0], [0, 0, -0.06]), "cat-right", 1.04);
    const lTex = makeSignTexture("PEPSI STUFF", "15 REAL LABELS", "#e8dec8", "#111827", "#b91c1c", 320, 420);
    const rTex = makeSignTexture(prop.label ?? "10¢ / POINT", "NO JET LISTED", "#e8dec8", "#b91c1c", "#111827", 320, 420);
    const lf = signPlane(0.38, 0.52, lTex, [-0.22, 0.088, 0]);
    lf.rotation.set(-Math.PI / 2, 0, 0);
    const rf = signPlane(0.38, 0.52, rTex, [0.22, 0.088, 0]);
    rf.rotation.set(-Math.PI / 2, 0, 0);
    g.add(leftP, rightP, lf, rf);
  } else if (prop.type === "buffet-counter") {
    const wood = makePaintedMaterial({ color: "#5c341d", pattern: "wood", seed: "bufwood", roughness: 0.55 });
    const marble = makePaintedMaterial({ color: "#ebe6dc", pattern: "tile", seed: "bufmarb", roughness: 0.25 });
    const brass = new THREE.MeshStandardMaterial({ color: "#eab308", roughness: 0.22, metalness: 0.82 });
    const steel = new THREE.MeshStandardMaterial({ color: "#cbd5e1", roughness: 0.22, metalness: 0.78 });
    g.add(boxMesh(1.8, 0.76, 0.68, wood, [0, 0.38, 0]));
    g.add(boxMesh(1.88, 0.08, 0.74, marble, [0, 0.8, 0]));
    g.add(boxMesh(1.82, 0.05, 0.7, brass, [0, 0.73, 0]));
    for (const cx of [-0.46, 0.16]) {
      g.add(boxMesh(0.42, 0.12, 0.32, brass, [cx, 0.9, -0.04]));
      const lid = markHero(new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.2, 0.12, 16), steel), `chafer-${cx}`, 1.04);
      lid.position.set(cx, 1.02, -0.04);
      g.add(lid);
    }
    for (let p = 0; p < 5; p++) {
      const pl = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.12, 0.025, 16), makePaintedMaterial({ color: "#f8fafc", seed: `pl${p}`, roughness: 0.2 }));
      pl.position.set(0.66, 0.855 + p * 0.026, 0.04);
      g.add(pl);
    }
    g.add(signPlane(1.1, 0.26, makeSignTexture(prop.label ?? "VIP BUFFET", "COMPLIMENTARY", "#1a120e", "#ffd84a", "#f4b942", 420, 110), [0, 0.42, 0.355]));
  } else if (prop.type === "noodle-bowl") {
    const bowlMat = makePaintedMaterial({ color: "#f8fafc", seed: "nbowl", roughness: 0.2 });
    const brothMat = makePaintedMaterial({ color: "#d97724", seed: "nbroth", roughness: 0.3 });
    const noodleMat = makePaintedMaterial({ color: "#f7d468", seed: "nnood", roughness: 0.65 });
    const bowl = markHero(new THREE.Mesh(new THREE.CylinderGeometry(0.21, 0.12, 0.14, 20), bowlMat), "noodle-bowl", 1.04);
    bowl.position.y = 0.07;
    const broth = new THREE.Mesh(new THREE.CircleGeometry(0.185, 18), brothMat);
    broth.rotation.x = -Math.PI / 2;
    broth.position.y = 0.125;
    const mound = new THREE.Mesh(new THREE.SphereGeometry(0.12, 14, 10), noodleMat);
    mound.scale.set(1.15, 0.48, 1.15);
    mound.position.y = 0.125;
    const chopMat = makePaintedMaterial({ color: "#5c2e14", pattern: "wood", seed: "chop" });
    g.add(bowl, broth, mound, boxMesh(0.32, 0.014, 0.014, chopMat, [0.06, 0.15, 0.06], [0, 0.22, -0.05]), boxMesh(0.32, 0.014, 0.014, chopMat, [0.06, 0.15, 0.09], [0, 0.14, -0.05]));
  } else if (prop.type === "security-arch") {
    const frameMat = makePaintedMaterial({ color: "#d7dfe8", pattern: "metal-panel", seed: "secarch", roughness: 0.35, metalness: 0.3 });
    const trimMat = makePaintedMaterial({ color: "#1d3557", pattern: "solid", seed: "sectrim", roughness: 0.45 });
    const greenLed = new THREE.MeshStandardMaterial({ color: "#22c55e", emissive: "#22c55e", emissiveIntensity: 1.4 });
    g.add(boxMesh(0.16, 2.38, 0.56, frameMat, [-0.66, 1.19, 0]));
    g.add(boxMesh(0.16, 2.38, 0.56, frameMat, [0.66, 1.19, 0]));
    g.add(boxMesh(1.48, 0.34, 0.58, trimMat, [0, 2.48, 0]));
    g.add(boxMesh(0.05, 1.85, 0.06, greenLed, [-0.57, 1.15, 0.26]));
    g.add(boxMesh(0.05, 1.85, 0.06, greenLed, [0.57, 1.15, 0.26]));
    g.add(signPlane(1.18, 0.24, makeSignTexture(prop.label ?? "SECURITY", "CLEARED · PASS", "#0f172a", "#22c55e", "#ffffff", 400, 96), [0, 2.48, 0.3]));
  } else if (prop.type === "calendar-flip") {
    const standMat = makePaintedMaterial({ color: "#1e293b", pattern: "metal-panel", seed: "calstand", roughness: 0.45 });
    const cardMat = makePaintedMaterial({ color: "#f8fafc", seed: "calcard", roughness: 0.78 });
    g.add(boxMesh(0.86, 0.04, 0.34, standMat, [0, 0.02, 0]));
    g.add(boxMesh(0.76, 0.72, 0.08, cardMat, [0, 0.4, 0], [-0.14, 0, 0]));
    const tex = makeSignTexture(prop.label ?? "DAY 300+", prop.color ?? "SAME TICKET", "#f8fafc", "#d9342b", "#1e293b", 480, 420);
    const face = signPlane(0.7, 0.66, tex, [0, 0.4, 0.046]);
    face.rotation.x = -0.14;
    g.add(face);
  } else if (prop.type === "logbook-stack") {
    const cols = ["#8c1d24", "#1d3557", "#2d6a4f", "#7c2d12"];
    for (let i = 0; i < 4; i++) {
      const b = markHero(boxMesh(0.54, 0.11, 0.4, makePaintedMaterial({ color: cols[i], seed: `log${i}` }), [0, 0.055 + i * 0.115, 0], [0, (i % 2 ? 0.08 : -0.06), 0]), `logbook-${i}`, 1.03);
      g.add(b);
    }
    const lbl = signPlane(0.46, 0.32, makeSignTexture(prop.label ?? "FLIGHT LOG", "300+ CHANGES", "#1a0b0e", "#ffd84a", "#ff4d6d", 320, 220), [0, 0.47, 0.01]);
    lbl.rotation.x = -Math.PI / 2;
    g.add(lbl);
  }

  return g;
}

/** Exploded toilet mechanism (parts stagger outward with easeOutBack). */
export function buildExplodedToilet(pos: [number, number, number], at: number, shotLocalTime: number, frameIndex: number): THREE.Group {
  const g = new THREE.Group();
  g.position.set(pos[0], pos[1], pos[2]);
  const whiteCeramic = makePaintedMaterial({ color: "#eef2f6", seed: "expceramic", roughness: 0.25 });
  const pipeMat = makePaintedMaterial({ color: "#f28a2e", pattern: "metal-panel", seed: "exppipe", roughness: 0.45 });
  const parts: Array<{ mesh: THREE.Mesh; base: [number, number, number]; offset: [number, number, number]; delay: number }> = [
    { mesh: new THREE.Mesh(new THREE.CylinderGeometry(0.19, 0.23, 0.36, 18), whiteCeramic), base: [0, 0.18, 0], offset: [0, -0.1, 0.22], delay: 0 },
    { mesh: new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.2, 0.24, 18), whiteCeramic), base: [0, 0.44, 0.04], offset: [-0.25, 0.22, 0.15], delay: 0.08 },
    { mesh: new THREE.Mesh(roundedBox(0.46, 0.44, 0.22), whiteCeramic), base: [0, 0.68, -0.18], offset: [0.35, 0.28, -0.25], delay: 0.16 },
    { mesh: new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 0.04, 18), whiteCeramic), base: [0, 0.85, 0], offset: [0, 0.58, 0.25], delay: 0.24 },
    { mesh: new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.7, 12), pipeMat), base: [0.1, 0.35, -0.35], offset: [0.42, -0.05, -0.32], delay: 0.3 },
  ];
  for (let i = 0; i < parts.length; i++) {
    const p = parts[i];
    const u = THREE.MathUtils.clamp((shotLocalTime - (at + p.delay)) / 0.25, 0, 1);
    const ease = 1 - Math.pow(1 - u, 3);
    p.mesh.position.set(p.base[0] + p.offset[0] * ease, p.base[1] + p.offset[1] * ease, p.base[2] + p.offset[2] * ease);
    p.mesh.name = `exp-${i}`;
    addHeroOutline(p.mesh, 1.035, 0.85, frameIndex);
    p.mesh.castShadow = true;
    g.add(p.mesh);
  }
  return g;
}

/** Builds one of the 10 rich painted 3D sets (25-60 props, architectural details, signs, screens). */
export function buildSet(
  setId: SetId,
  opts: Record<string, string | number | boolean> = {},
  shotLocalTime: number,
  frameIndex: number
): THREE.Group {
  const g = new THREE.Group();
  const rng = mulberry32(hashStr(setId));

  if (setId === "prison-cell") {
    const wallTop = makePaintedMaterial({ color: "#dce2e6", pattern: "cinder-block", seed: "celltop", repeat: [3, 2], inkLines: true });
    const wallBot = makePaintedMaterial({ color: "#4e7c94", pattern: "cinder-block", seed: "cellbot", repeat: [3, 1], grime: 0.4 });
    const floorMat = makePaintedMaterial({ color: "#5c2a3a", pattern: "concrete", seed: "cellfl", roughness: 0.55, grime: 0.4 });
    const steel = makePaintedMaterial({ color: "#4c5c6b", pattern: "metal-panel", seed: "cellst", roughness: 0.45, metalness: 0.4 });

    // Floor, ceiling, back wall, side walls
    g.add(boxMesh(5.6, 0.2, 5.8, floorMat, [0, -0.1, 0], [0, 0, 0], false, true));
    g.add(boxMesh(5.6, 0.2, 5.8, wallTop, [0, 4.1, 0], [0, 0, 0], false, true));
    g.add(boxMesh(5.6, 2.3, 0.2, wallTop, [0, 2.85, -2.5], [0, 0, 0], false, true));
    g.add(boxMesh(5.6, 1.7, 0.2, wallBot, [0, 0.85, -2.5], [0, 0, 0], false, true));
    g.add(boxMesh(0.2, 2.3, 5.8, wallTop, [-2.7, 2.85, 0], [0, 0, 0], false, true));
    g.add(boxMesh(0.2, 1.7, 5.8, wallBot, [-2.7, 0.85, 0], [0, 0, 0], false, true));
    g.add(boxMesh(0.2, 2.3, 5.8, wallTop, [2.7, 2.85, 0], [0, 0, 0], false, true));
    g.add(boxMesh(0.2, 1.7, 5.8, wallBot, [2.7, 0.85, 0], [0, 0, 0], false, true));
    // Dado stripe
    g.add(boxMesh(5.5, 0.08, 0.24, steel, [0, 1.72, -2.46]));

    // High barred window on right wall
    g.add(boxMesh(0.28, 1.15, 0.9, steel, [2.62, 2.95, -0.8]));
    const skyGlow = new THREE.Mesh(
      new THREE.PlaneGeometry(0.75, 1.0),
      new THREE.MeshBasicMaterial({ color: opts.night ? "#3650a8" : "#dceeff", side: THREE.DoubleSide })
    );
    skyGlow.rotation.y = -Math.PI / 2;
    skyGlow.position.set(2.58, 2.95, -0.8);
    g.add(skyGlow);
    for (let b = -2; b <= 2; b++) {
      g.add(boxMesh(0.06, 1.0, 0.03, steel, [2.56, 2.95, -0.8 + b * 0.16]));
    }

    // Bunk bed + toilet + shelf + cups + books + vent + cell bars + pipework + sign
    g.add(buildProp({ type: "bunk", pos: [-1.75, 0, -1.1] }, shotLocalTime, frameIndex));
    g.add(buildProp({ type: "toilet", pos: [1.7, 0, -1.9], heroOutline: true }, shotLocalTime, frameIndex));
    // Shelf with toilet paper, mug, stacked books
    g.add(boxMesh(0.9, 0.06, 0.34, steel, [-2.2, 1.85, -1.6]));
    g.add(new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.14, 12), makePaintedMaterial({ color: "#f8fafc", seed: "tp" })).translateX(-2.38).translateY(1.95).translateZ(-1.6));
    g.add(buildProp({ type: "mug", pos: [-2.15, 1.88, -1.6], color: "#d9342b" }, shotLocalTime, frameIndex));
    for (let k = 0; k < 3; k++) {
      g.add(boxMesh(0.2, 0.05, 0.26, makePaintedMaterial({ color: k === 0 ? "#2f5fd0" : k === 1 ? "#f28a2e" : "#4caf50", seed: `bk${k}` }), [-1.92, 1.91 + k * 0.052, -1.6]));
    }
    // Vent & pipes
    g.add(boxMesh(0.55, 0.32, 0.06, steel, [0.4, 3.3, -2.38]));
    for (let p = 0; p < 2; p++) {
      const pipe = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 4.0, 10), makePaintedMaterial({ color: "#7c8d9e", seed: `pp${p}`, metalness: 0.4 }));
      pipe.position.set(2.38, 2.0, -2.1 + p * 0.22);
      g.add(pipe);
    }
    // Cell sign & poster
    g.add(signPlane(0.75, 0.32, makeSignTexture("CELL 24", "BLOCK C", "#1c2636", "#ffffff", "#f5c518"), [0.3, 2.35, -2.38]));
    g.add(signPlane(0.52, 0.68, makeSignTexture("RULES", "LIGHTS OUT 22:00", "#ebe3cf", "#231a17", "#b8262b", 256, 360), [-0.7, 2.15, -2.38]));

    // Foreground cell bars at side edges for depth occlusion
    for (const bx of [-2.4, -2.05, 2.1, 2.45]) {
      g.add(boxMesh(0.05, 4.0, 0.05, steel, [bx, 2.0, 1.85]));
    }
  } else if (setId === "vault") {
    const floorMat = makePaintedMaterial({ color: "#ece6da", pattern: "tile", seed: "vfloor", roughness: 0.3, repeat: [4, 4] });
    const wallMat = makePaintedMaterial({ color: "#23395b", pattern: "metal-panel", seed: "vwall", roughness: 0.45, metalness: 0.25, repeat: [4, 2] });
    const goldMat = new THREE.MeshStandardMaterial({ color: "#f4b942", roughness: 0.22, metalness: 0.85 });
    const steelMat = new THREE.MeshStandardMaterial({ color: "#9da8b6", roughness: 0.3, metalness: 0.7 });

    g.add(boxMesh(8.0, 0.2, 8.0, floorMat, [0, -0.1, 0], [0, 0, 0], false, true));
    g.add(boxMesh(8.0, 5.2, 0.25, wallMat, [0, 2.6, -2.8], [0, 0, 0], false, true));
    g.add(boxMesh(0.25, 5.2, 8.0, wallMat, [-3.6, 2.6, 0], [0, 0, 0], false, true));
    g.add(boxMesh(0.25, 5.2, 8.0, wallMat, [3.6, 2.6, 0], [0, 0, 0], false, true));

    // Giant circular vault door at back
    const ring = new THREE.Mesh(new THREE.CylinderGeometry(1.75, 1.75, 0.24, 32), steelMat);
    ring.rotation.x = Math.PI / 2;
    ring.position.set(0, 1.95, -2.55);
    const inner = new THREE.Mesh(new THREE.CylinderGeometry(1.38, 1.38, 0.28, 32), goldMat);
    inner.rotation.x = Math.PI / 2;
    inner.position.set(0, 1.95, -2.5);
    g.add(ring, inner);
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * Math.PI * 2;
      const bolt = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.32, 10), steelMat);
      bolt.rotation.z = a + Math.PI / 2;
      bolt.position.set(Math.cos(a) * 1.62, 1.95 + Math.sin(a) * 1.62, -2.5);
      g.add(bolt);
    }

    // Gold bars & money stacks & safety deposit boxes
    for (let s = 0; s < 5; s++) {
      g.add(boxMesh(0.45, 0.16, 0.22, goldMat, [-2.2 + (s % 2) * 0.48, 0.08 + Math.floor(s / 2) * 0.165, -1.4]));
      g.add(buildProp({ type: "money-stack", pos: [2.1, Math.floor(s / 2) * 0.25, -1.5 + (s % 2) * 0.35] }, shotLocalTime, frameIndex));
    }
    // Deposit box grid on side walls
    for (let r = 0; r < 5; r++) {
      for (let c = 0; c < 4; c++) {
        g.add(boxMesh(0.06, 0.36, 0.55, goldMat, [-3.42, 0.7 + r * 0.44, -2.0 + c * 0.65]));
        g.add(boxMesh(0.06, 0.36, 0.55, goldMat, [3.42, 0.7 + r * 0.44, -2.0 + c * 0.65]));
      }
    }
    g.add(signPlane(1.8, 0.42, makeSignTexture("FIRST NATIONAL VAULT", "EST. 1924", "#1b2838", "#f4b942", "#f4b942"), [0, 3.95, -2.62]));
  } else if (setId === "control-room") {
    const floorMat = makePaintedMaterial({ color: "#2d4375", pattern: "carpet", seed: "crfl", roughness: 0.78, repeat: [4, 4] });
    const wallMat = makePaintedMaterial({ color: "#121b33", pattern: "metal-panel", seed: "crwall", roughness: 0.6, repeat: [4, 2] });
    const ceilMat = makePaintedMaterial({ color: "#283659", pattern: "tile", seed: "crceil", roughness: 0.6, repeat: [4, 4] });

    g.add(boxMesh(8.0, 0.2, 8.0, floorMat, [0, -0.1, 0], [0, 0, 0], false, true));
    g.add(boxMesh(8.0, 0.2, 8.0, ceilMat, [0, 4.4, 0], [0, 0, 0], false, true));
    g.add(boxMesh(8.0, 4.5, 0.2, wallMat, [0, 2.2, -2.8], [0, 0, 0], false, true));
    g.add(boxMesh(0.2, 4.5, 8.0, wallMat, [-3.6, 2.2, 0], [0, 0, 0], false, true));
    g.add(boxMesh(0.2, 4.5, 8.0, wallMat, [3.6, 2.2, 0], [0, 0, 0], false, true));

    // Big central mission screen + side screens + clock ticker bar
    const mainMode = (opts.screenMode as any) ?? "countdown";
    const mainTex = makeScreenTexture(mainMode, String(opts.screenLabel ?? "STATUS WINDOW"), shotLocalTime);
    g.add(boxMesh(2.55, 1.65, 0.12, makePaintedMaterial({ color: "#192238", seed: "mframe" }), [0, 2.35, -2.64]));
    const mainScr = new THREE.Mesh(new THREE.PlaneGeometry(2.38, 1.48), new THREE.MeshBasicMaterial({ map: mainTex }));
    mainScr.position.set(0, 2.35, -2.56);
    g.add(mainScr);

    const sideMode = (opts.sideMode as any) ?? "telemetry";
    const sideTex = makeScreenTexture(sideMode, String(opts.sideLabel ?? "ORBITAL VECTOR"), shotLocalTime);
    g.add(boxMesh(1.3, 1.4, 0.1, makePaintedMaterial({ color: "#192238", seed: "sframe" }), [2.5, 2.35, -2.64]));
    const sideScr = new THREE.Mesh(new THREE.PlaneGeometry(1.18, 1.26), new THREE.MeshBasicMaterial({ map: sideTex }));
    sideScr.position.set(2.5, 2.35, -2.57);
    g.add(sideScr);

    g.add(signPlane(2.45, 0.3, makeSignTexture(String(opts.headerTitle ?? "MET 012:04:17:35"), String(opts.headerSub ?? "MISSION CONTROL"), "#0a0f1e", "#ffb703", "#38d6ff"), [0, 3.45, -2.62]));
    // Consoles + chairs + pedestals + binders + mugs
    g.add(buildProp({ type: "desk", pos: [-1.35, 0, -1.0], color: "#2b354b" }, shotLocalTime, frameIndex));
    g.add(buildProp({ type: "desk", pos: [1.65, 0, -1.2], color: "#2b354b" }, shotLocalTime, frameIndex));
    g.add(buildProp({ type: "button-pedestal", pos: [-0.45, 0, 0.2], color: "#2ec4b6" }, shotLocalTime, frameIndex));
    g.add(buildProp({ type: "button-pedestal", pos: [0.65, 0, 0.2], color: "#f5c518" }, shotLocalTime, frameIndex));
    for (let b = 0; b < 4; b++) {
      const col = ["#f8fafc", "#d9342b", "#f5c518", "#2f5fd0"][b];
      g.add(boxMesh(0.08, 0.36, 0.24, makePaintedMaterial({ color: col, seed: `bind${b}` }), [1.85 + b * 0.09, 0.98, -1.2]));
    }
  } else if (setId === "space-bathroom" || setId === "space-galley") {
    const wallMat = makePaintedMaterial({ color: "#4c5766", pattern: "metal-panel", seed: "spwall", roughness: 0.45, metalness: 0.3, repeat: [3, 2] });
    const floorMat = makePaintedMaterial({ color: "#eef2f6", secondaryColor: "#1d222b", pattern: "checker", seed: "spfl", roughness: 0.22, repeat: [3, 3] });

    g.add(boxMesh(6.0, 0.2, 6.0, floorMat, [0, -0.1, 0], [0, 0, 0], false, true));
    g.add(boxMesh(6.0, 4.4, 0.2, wallMat, [0, 2.2, -2.2], [0, 0, 0], false, true));
    g.add(boxMesh(0.2, 4.4, 6.0, wallMat, [-2.6, 2.2, 0], [0, 0, 0], false, true));
    g.add(boxMesh(0.2, 4.4, 6.0, wallMat, [2.6, 2.2, 0], [0, 0, 0], false, true));

    // Porthole window looking out onto space + glowing curved Earth (strictly behind z=-2.2 wall!)
    const starBackdrop = new THREE.Mesh(
      new THREE.PlaneGeometry(16, 12),
      makePaintedMaterial({ color: "#050712", pattern: "solid", seed: "spacebg", brushCount: 40 })
    );
    starBackdrop.position.set(0, 2.5, -9.8);
    g.add(starBackdrop);
    // Crisp stars in porthole view
    const spRng = mulberry32(hashStr("porthole-stars"));
    for (let st = 0; st < 45; st++) {
      const star = new THREE.Mesh(
        new THREE.CircleGeometry(0.03 + spRng() * 0.03, 6),
        new THREE.MeshBasicMaterial({ color: "#ffffff" })
      );
      star.position.set((spRng() - 0.5) * 9, 1.8 + spRng() * 4.5, -9.6);
      g.add(star);
    }

    const earthMesh = new THREE.Mesh(
      new THREE.SphereGeometry(3.2, 36, 28),
      new THREE.MeshBasicMaterial({ map: makeEarthTexture() })
    );
    earthMesh.position.set(0, -0.5, -6.2);
    earthMesh.rotation.y = shotLocalTime * 0.04;
    g.add(earthMesh);

    // Wall surround around porthole cutout instead of solid wall blocking window
    g.remove(g.children[1]); // replace solid back wall with 4 wall segments framing the porthole
    g.add(boxMesh(6.0, 0.85, 0.2, wallMat, [0, 3.98, -2.2], [0, 0, 0], false, true));
    g.add(boxMesh(6.0, 1.52, 0.2, wallMat, [0, 0.76, -2.2], [0, 0, 0], false, true));
    g.add(boxMesh(1.65, 2.2, 0.2, wallMat, [-2.18, 2.55, -2.2], [0, 0, 0], false, true));
    g.add(boxMesh(1.65, 2.2, 0.2, wallMat, [2.18, 2.55, -2.2], [0, 0, 0], false, true));

    // Porthole frame + counter + orange handrail + toilet + plant + sign
    const frameMat = makePaintedMaterial({ color: "#7d8b99", pattern: "metal-panel", seed: "porthole", metalness: 0.5 });
    g.add(boxMesh(3.2, 0.22, 0.28, frameMat, [0, 3.65, -2.02]));
    g.add(boxMesh(3.2, 0.22, 0.28, frameMat, [0, 1.48, -2.02]));
    g.add(boxMesh(0.25, 2.2, 0.28, frameMat, [-1.45, 2.55, -2.02]));
    g.add(boxMesh(0.25, 2.2, 0.28, frameMat, [1.45, 2.55, -2.02]));

    // Wooden counter shelf + orange grab bar
    g.add(boxMesh(4.6, 0.12, 0.65, makePaintedMaterial({ color: "#b56a38", pattern: "wood", seed: "spcnt" }), [0, 1.38, -1.78]));
    g.add(boxMesh(0.06, 1.8, 0.06, makePaintedMaterial({ color: "#f28a2e", seed: "grab" }), [1.85, 2.45, -1.85]));

    if (setId === "space-bathroom") {
      g.add(buildProp({ type: "toilet", pos: [0.45, 0, -1.15], heroOutline: true }, shotLocalTime, frameIndex));
      g.add(boxMesh(0.14, 0.16, 0.14, makePaintedMaterial({ color: "#f8fafc", seed: "pot" }), [1.1, 1.52, -1.65]));
      g.add(boxMesh(0.04, 0.18, 0.04, makePaintedMaterial({ color: "#4caf50", seed: "leaf" }), [1.1, 1.66, -1.65]));
    } else {
      const scrTex = makeScreenTexture("alert", "NO FLUSHING TONIGHT", shotLocalTime);
      g.add(boxMesh(1.45, 1.75, 0.1, makePaintedMaterial({ color: "#1c222b", seed: "galscr" }), [0, 2.55, -2.02]));
      const scr = new THREE.Mesh(new THREE.PlaneGeometry(1.32, 1.6), new THREE.MeshBasicMaterial({ map: scrTex }));
      scr.position.set(0, 2.55, -1.96);
      g.add(scr);
      g.add(signPlane(0.65, 0.72, makeSignTexture("HEAD", "AFT ▼", "#657d34", "#ffffff", "#f5c518", 256, 300), [1.75, 2.4, -2.04]));
      g.add(buildProp({ type: "crate", pos: [-1.45, 2.95, -1.8], color: "#2f5fd0" }, shotLocalTime, frameIndex));
      g.add(buildProp({ type: "crate", pos: [1.35, 2.95, -1.8], color: "#f28a2e" }, shotLocalTime, frameIndex));
    }
  } else if (setId === "space-exterior" && opts.planet === "mars") {
    const phase = String(opts.marsPhase ?? "cruise");
    const marsTex = makeMarsTexture();
    const mars = new THREE.Mesh(
      new THREE.SphereGeometry(5.8, 64, 48),
      new THREE.MeshStandardMaterial({
        map: marsTex,
        bumpMap: marsTex,
        bumpScale: 0.08,
        roughness: 0.84,
        metalness: 0.04,
      })
    );
    mars.position.set(0.2, -5.85, -2.4);
    mars.rotation.set(-0.42, -0.65 + shotLocalTime * 0.04, 0.14);
    mars.receiveShadow = true;
    g.add(mars);

    // Subtle planetary surface fill light so craters, canyons & polar cap read richly
    const marsFill = new THREE.PointLight("#ffcfab", 14, 16);
    marsFill.position.set(-1.5, 2.2, 2.5);
    g.add(marsFill);

    const atmoColor = phase === "plunge-57" || phase === "vaporize" ? "#ff5722" : "#ff9b66";
    const atmo = new THREE.Mesh(
      new THREE.SphereGeometry(6.08, 48, 36),
      new THREE.MeshBasicMaterial({ color: atmoColor, transparent: true, opacity: phase === "plunge-57" || phase === "vaporize" ? 0.34 : 0.22, side: THREE.BackSide })
    );
    atmo.position.copy(mars.position);
    g.add(atmo);

    // Local spacecraft fill + rim lights so every gold seam, glass solar grid, dish rib & RCS nozzle reads crisply
    const fillLight = new THREE.PointLight("#fff2dc", 7.5, 9);
    fillLight.position.set(-2.0, 2.6, 3.2);
    const rimLight = new THREE.PointLight("#8ecaff", 4.5, 9);
    rimLight.position.set(2.2, 1.8, -1.8);
    g.add(fillLight, rimLight);

    const probe = buildMarsOrbiterModel(phase, shotLocalTime, frameIndex);

    const driftY = phase === "plunge-57" || phase === "vaporize" ? 0.98 - shotLocalTime * 0.2 : phase === "surge-445" ? 1.55 + Math.sin(shotLocalTime * 6) * 0.06 : 1.52 + Math.sin(shotLocalTime * 1.4) * 0.06;
    const driftX = phase === "cruise" ? -0.3 + shotLocalTime * 0.16 : phase === "surge-445" ? -0.25 + shotLocalTime * 0.3 : -0.1;
    probe.position.set(driftX, driftY, 0.25);
    probe.rotation.set(0.22, -0.34, phase === "plunge-57" ? -0.52 : -0.14);
    if (phase === "vaporize") probe.scale.setScalar(Math.max(0.24, 0.88 - shotLocalTime * 0.26));
    else probe.scale.setScalar(0.84);
    g.add(probe);

    if (phase === "target-226" || phase === "danger-80" || phase === "drift-gap") {
      const ringColor = phase === "target-226" ? "#2ec4b6" : "#e63946";
      const arc = new THREE.Mesh(
        new THREE.TorusGeometry(6.55, 0.06, 10, 48, Math.PI * 0.42),
        new THREE.MeshBasicMaterial({ color: ringColor })
      );
      arc.position.copy(mars.position);
      arc.rotation.z = Math.PI * 0.29;
      g.add(arc);
      const badgeTitle = phase === "target-226" ? "TARGET: 226 KM" : phase === "danger-80" ? "DANGER: < 80 KM" : "4.45x OFF COURSE";
      g.add(signPlane(1.65, 0.42, makeSignTexture(badgeTitle, "MARS ORBIT INSERTION", "#0b1326", "#ffffff", ringColor), [0, 2.38, -0.6]));
    }
    if (phase === "plunge-57" && !opts.banner) {
      g.add(signPlane(1.55, 0.4, makeSignTexture("ALTITUDE: 57 KM", "ATMOSPHERIC ENTRY", "#1a080c", "#ff4d6d", "#ffd84a"), [0, 2.38, -0.5]));
    }
    if (opts.banner) {
      g.add(signPlane(1.65, 0.4, makeSignTexture(String(opts.banner), String(opts.bannerSub ?? "$125 MILLION PROBE"), "#110a10", "#ffd84a", "#e63946"), [0, 2.62, -0.65]));
    }
  } else if (setId === "space-exterior") {
    // Painted Earth + orbiting modular ship
    const earth = new THREE.Mesh(
      new THREE.SphereGeometry(5.8, 48, 36),
      new THREE.MeshStandardMaterial({ map: makeEarthTexture(), roughness: 0.7 })
    );
    earth.position.set(0.5, -5.6, -2.5);
    earth.rotation.y = shotLocalTime * 0.03;
    earth.receiveShadow = true;
    g.add(earth);

    // Atmosphere rim halo
    const atmo = new THREE.Mesh(
      new THREE.SphereGeometry(6.02, 48, 36),
      new THREE.MeshBasicMaterial({ color: "#5ec8ff", transparent: true, opacity: 0.22, side: THREE.BackSide })
    );
    atmo.position.copy(earth.position);
    g.add(atmo);

    // Stylized spacecraft
    const ship = new THREE.Group();
    const hullMat = makePaintedMaterial({ color: "#272d38", pattern: "metal-panel", seed: "shiphull", roughness: 0.4, metalness: 0.5 });
    const goldMat = makePaintedMaterial({ color: "#eab308", pattern: "metal-panel", seed: "shipgold", roughness: 0.3, metalness: 0.6 });
    const panelMat = makePaintedMaterial({ color: "#1d2738", pattern: "tile", seed: "solar", roughness: 0.3, metalness: 0.6 });

    const body = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.36, 1.9, 16), hullMat);
    body.rotation.z = Math.PI / 2;
    const nose = new THREE.Mesh(new THREE.ConeGeometry(0.32, 0.65, 16), hullMat);
    nose.rotation.z = Math.PI / 2;
    nose.position.x = -1.25;
    const tank = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 0.65, 16), goldMat);
    tank.rotation.z = Math.PI / 2;
    tank.position.x = 1.15;
    const wingTop = boxMesh(0.85, 0.04, 1.35, panelMat, [1.0, 0.85, 0], [0.25, 0, 0]);
    const wingBot = boxMesh(0.85, 0.04, 1.35, panelMat, [1.0, -0.85, 0], [-0.25, 0, 0]);
    const engine = boxMesh(0.55, 0.5, 0.5, hullMat, [2.05, 0, 0]);
    // Windows lit
    for (let w = 0; w < 6; w++) {
      const win = new THREE.Mesh(new THREE.PlaneGeometry(0.11, 0.14), new THREE.MeshBasicMaterial({ color: "#ffda79" }));
      win.position.set(-0.65 + w * 0.24, 0.06, 0.34);
      ship.add(win);
    }
    ship.add(body, nose, tank, wingTop, wingBot, engine);
    ship.position.set(-0.2 + Math.sin(shotLocalTime * 0.5) * 0.12, 1.4, 0.4);
    ship.rotation.z = -0.14;
    g.add(ship);
  } else if (setId === "exterior-street" && opts.launchPad) {
    const padMat = makePaintedMaterial({ color: "#4b5563", pattern: "concrete", seed: "lpad", roughness: 0.85, repeat: [4, 4] });
    const deckMat = makePaintedMaterial({ color: "#334155", pattern: "metal-panel", seed: "lpdeck", roughness: 0.55 });
    const steelMat = makePaintedMaterial({ color: "#b83c2b", pattern: "metal-panel", seed: "ltower", roughness: 0.48 });
    const clampMat = makePaintedMaterial({ color: "#f5c518", pattern: "solid", seed: "lpclamp", roughness: 0.45 });
    const darkTrench = makePaintedMaterial({ color: "#111827", pattern: "solid", seed: "lptrench", roughness: 0.9 });
    const rocketWhite = makePaintedMaterial({ color: "#f8fafc", pattern: "solid", seed: "delta2", roughness: 0.28 });
    const rocketBlue = makePaintedMaterial({ color: "#1d4ed8", pattern: "solid", seed: "d2blue", roughness: 0.32 });
    const silverMat = new THREE.MeshStandardMaterial({ color: "#cbd5e1", roughness: 0.25, metalness: 0.75 });

    // Concrete apron + raised steel Mobile Launch Platform (MLP) with central flame trench
    g.add(boxMesh(14, 0.25, 14, padMat, [0, -0.12, 0], [0, 0, 0], false, true));
    g.add(boxMesh(2.5, 0.65, 1.8, deckMat, [-0.1, 0.32, -1.1]));
    g.add(boxMesh(1.0, 0.42, 1.9, darkTrench, [0.15, 0.22, -1.1]));
    // 4 yellow steel hold-down launch clamps gripping rocket base
    for (const [cx, cz] of [
      [-0.2, -0.78],
      [0.5, -0.78],
      [-0.2, -1.42],
      [0.5, -1.42],
    ]) {
      g.add(boxMesh(0.14, 0.38, 0.14, clampMat, [cx, 0.78, cz]));
    }

    // Detailed lattice launch gantry tower (left of rocket) + service decks + lightning spire
    const tx = -1.25;
    const tz = -1.1;
    for (const [ox, oz] of [
      [-0.28, -0.28],
      [0.28, -0.28],
      [-0.28, 0.28],
      [0.28, 0.28],
    ]) {
      g.add(boxMesh(0.09, 4.3, 0.09, steelMat, [tx + ox, 2.15, tz + oz]));
    }
    for (const dy of [1.1, 2.0, 2.9, 3.8, 4.25]) {
      g.add(boxMesh(0.68, 0.1, 0.68, steelMat, [tx, dy, tz]));
    }
    const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.04, 0.85, 8), silverMat);
    mast.position.set(tx, 4.7, tz);
    g.add(mast);

    // Articulated umbilical swing arms connected to rocket at start, swinging away smoothly as rocket lifts
    const lift = Math.max(0, shotLocalTime - 0.55) * 0.72;
    const swingAngle = Math.min(0.65, Math.max(0, shotLocalTime - 0.5) * 0.55);
    for (const armY of [1.95, 2.85]) {
      const armPivot = new THREE.Group();
      armPivot.position.set(tx + 0.32, armY, tz);
      armPivot.rotation.y = -swingAngle;
      armPivot.add(boxMesh(1.02, 0.12, 0.14, steelMat, [0.5, 0, 0]));
      armPivot.add(boxMesh(0.12, 0.22, 0.22, clampMat, [1.02, 0, 0]));
      g.add(armPivot);
    }

    // Detailed Delta II Rocket + 4 White Strap-On Solid Rocket Boosters + Multi-layer Liftoff Flame
    const rocket = new THREE.Group();
    const core = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.25, 2.15, 20), rocketBlue);
    core.position.y = 1.15;
    const interstage = new THREE.Mesh(new THREE.CylinderGeometry(0.255, 0.255, 0.22, 20), silverMat);
    interstage.position.y = 2.18;
    const fairingBase = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.255, 0.52, 20), rocketWhite);
    fairingBase.position.y = 2.55;
    const fairing = new THREE.Mesh(new THREE.ConeGeometry(0.26, 0.65, 20), rocketWhite);
    fairing.position.y = 3.13;
    const mainNozzle = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.18, 0.22, 16), silverMat);
    mainNozzle.position.y = -0.02;
    rocket.add(core, interstage, fairingBase, fairing, mainNozzle);

    // 4 White strap-on SRBs clustered tightly around lower core
    for (const [bx, bz] of [
      [-0.29, 0.08],
      [0.29, 0.08],
      [-0.14, -0.27],
      [0.14, -0.27],
    ]) {
      const srb = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.085, 1.18, 14), rocketWhite);
      srb.position.set(bx, 0.64, bz);
      const srbCone = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.22, 14), rocketWhite);
      srbCone.position.set(bx, 1.34, bz);
      const srbBand = new THREE.Mesh(new THREE.CylinderGeometry(0.086, 0.086, 0.06, 12), clampMat);
      srbBand.position.set(bx, 0.2, bz);
      rocket.add(srb, srbCone, srbBand);
    }

    // Multi-layered realistic liftoff plume seated right into launch mount trench
    const flick = 0.94 + 0.1 * Math.sin(shotLocalTime * 26);
    const flameH = (0.72 + Math.min(0.65, lift * 0.45)) * flick;
    const innerFlame = new THREE.Mesh(new THREE.ConeGeometry(0.14, flameH * 0.72, 14), new THREE.MeshBasicMaterial({ color: "#ffffff" }));
    innerFlame.rotation.x = Math.PI;
    innerFlame.position.y = -flameH * 0.36;
    const midFlame = new THREE.Mesh(
      new THREE.ConeGeometry(0.28, flameH, 16),
      new THREE.MeshBasicMaterial({ color: "#ffbe3b", transparent: true, opacity: 0.78, depthWrite: false })
    );
    midFlame.rotation.x = Math.PI;
    midFlame.position.y = -flameH * 0.5;
    const outerFlame = new THREE.Mesh(
      new THREE.ConeGeometry(0.42, flameH * 1.18, 16),
      new THREE.MeshBasicMaterial({ color: "#ff6a1a", transparent: true, opacity: 0.38, depthWrite: false })
    );
    outerFlame.rotation.x = Math.PI;
    outerFlame.position.y = -flameH * 0.58;
    rocket.add(innerFlame, midFlame, outerFlame);

    rocket.position.set(0.15, 0.72 + lift, tz);
    g.add(rocket);

    // Pad-level billowing steam clouds bursting out of the flame trench
    for (let st = 0; st < 7; st++) {
      const side = st % 2 === 0 ? -1 : 1;
      const sx = 0.15 + side * (0.45 + (st * 0.24) + Math.min(0.8, shotLocalTime * 0.35));
      const sy = 0.25 + (st % 3) * 0.18;
      const sr = 0.28 + (st % 3) * 0.12;
      const steam = new THREE.Mesh(
        new THREE.SphereGeometry(sr, 12, 10),
        new THREE.MeshBasicMaterial({ color: "#f1f5f9", transparent: true, opacity: 0.55 })
      );
      steam.position.set(sx, sy, tz + 0.3);
      g.add(steam);
    }

    g.add(signPlane(1.65, 0.4, makeSignTexture("CAPE CANAVERAL", "DEC 11, 1998 · DELTA II", "#0f172a", "#ffffff", "#ffd84a"), [-0.05, 4.18, -2.2]));
  } else if (setId === "exterior-street" && opts.schoolYard) {
    // High School campus courtyard: concrete quad, green lawns, red-brick school facade w/ windows, clock, flagpole, yellow school bus
    const quadMat = makePaintedMaterial({ color: "#cfc9bc", pattern: "concrete", seed: "squad", roughness: 0.85, repeat: [4, 4] });
    const lawnMat = makePaintedMaterial({ color: "#4c9a45", pattern: "solid", seed: "slawn", roughness: 0.92, brushCount: 300 });
    const brickMat = makePaintedMaterial({ color: "#b55246", pattern: "brick", seed: "sbrick", repeat: [4, 2] });
    const stoneMat = makePaintedMaterial({ color: "#e8e2d5", pattern: "concrete", seed: "sstone", roughness: 0.7 });
    const woodDoor = makePaintedMaterial({ color: "#5c3621", pattern: "wood", seed: "sdoor", roughness: 0.6 });
    const winGlass = new THREE.MeshBasicMaterial({ color: "#ffe7a3" });
    const busYellow = makePaintedMaterial({ color: "#f5b818", pattern: "solid", seed: "sbus", roughness: 0.35 });
    const darkTrim = makePaintedMaterial({ color: "#1e293b", pattern: "solid", seed: "sdark", roughness: 0.6 });

    g.add(boxMesh(14, 0.2, 16, quadMat, [0, -0.1, 0], [0, 0, 0], false, true));
    // Green school lawns framing left & right edges + concrete curb
    g.add(boxMesh(4.2, 0.14, 14, lawnMat, [-3.6, 0.03, -0.5], [0, 0, 0], false, true));
    g.add(boxMesh(4.2, 0.14, 14, lawnMat, [3.6, 0.03, -0.5], [0, 0, 0], false, true));
    g.add(boxMesh(0.14, 0.16, 14, stoneMat, [-1.52, 0.04, -0.5]));
    g.add(boxMesh(0.14, 0.16, 14, stoneMat, [1.52, 0.04, -0.5]));

    // Classic Red-Brick High School Building across background (z = -4.2)
    g.add(boxMesh(8.4, 3.6, 1.4, brickMat, [0, 1.8, -4.4]));
    g.add(boxMesh(8.7, 0.24, 1.6, stoneMat, [0, 3.68, -4.4])); // cornice
    g.add(boxMesh(2.6, 0.45, 1.55, stoneMat, [0, 3.92, -4.4])); // central pediment header
    // Entrance columns, steps, and double school doors
    g.add(boxMesh(1.8, 0.22, 0.75, stoneMat, [0, 0.11, -3.55]));
    g.add(boxMesh(1.15, 1.55, 0.1, woodDoor, [0, 0.98, -3.68]));
    for (const cx of [-0.72, 0.72]) {
      const col = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.12, 2.35, 12), stoneMat);
      col.position.set(cx, 1.38, -3.45);
      g.add(col);
    }
    // Warm-lit classroom windows with white mullions (left & right wings)
    for (const wx of [-2.4, -1.5, 1.5, 2.4]) {
      for (const wy of [1.25, 2.55]) {
        g.add(boxMesh(0.58, 0.78, 0.08, stoneMat, [wx, wy, -3.68]));
        const pane = new THREE.Mesh(new THREE.PlaneGeometry(0.46, 0.66), winGlass);
        pane.position.set(wx, wy, -3.63);
        g.add(pane);
      }
    }
    // School wall clock above entrance
    const clockRim = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.34, 0.08, 20), stoneMat);
    clockRim.rotation.x = Math.PI / 2;
    clockRim.position.set(0, 3.08, -3.66);
    const clockFace = new THREE.Mesh(new THREE.CircleGeometry(0.28, 20), new THREE.MeshBasicMaterial({ color: "#f8fafc" }));
    clockFace.position.set(0, 3.08, -3.61);
    g.add(clockRim, clockFace, boxMesh(0.03, 0.16, 0.02, darkTrim, [0, 3.14, -3.59]), boxMesh(0.13, 0.03, 0.02, darkTrim, [0.06, 3.08, -3.59]));
    // High School marquee banner (placed cleanly in front of porch columns)
    g.add(signPlane(2.45, 0.46, makeSignTexture("OAKRIDGE HIGH SCHOOL", "CLASS OF 1996", "#162032", "#ffd84a", "#ffffff"), [0, 2.42, -3.3]));

    // Tall flagpole + fluttering school pennant on left lawn
    const poleMat = new THREE.MeshStandardMaterial({ color: "#cbd5e1", roughness: 0.25, metalness: 0.75 });
    g.add(new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.06, 4.1, 10), poleMat).translateX(-1.85).translateY(2.05).translateZ(-2.6));
    g.add(boxMesh(0.75, 0.42, 0.04, makePaintedMaterial({ color: "#2f5fd0", seed: "sflag" }), [-1.45, 3.78, -2.6], [0, 0.15 * Math.sin(shotLocalTime * 4), 0]));

    // Yellow School Bus parked at right background for instant visual cue
    const bus = new THREE.Group();
    bus.add(boxMesh(1.65, 1.35, 3.1, busYellow, [0, 0.92, 0]));
    bus.add(boxMesh(1.7, 0.14, 3.16, darkTrim, [0, 0.72, 0]));
    bus.add(boxMesh(1.45, 0.45, 0.08, darkTrim, [0, 1.25, 1.54]));
    bus.add(signPlane(1.15, 0.24, makeSignTexture("SCHOOL BUS", "OAKRIDGE", "#f5b818", "#111827", "#111827", 280, 72), [0, 1.56, 1.56]));
    for (const [wx, wz] of [[-0.82, 0.95], [0.82, 0.95], [-0.82, -0.95], [0.82, -0.95]]) {
      const wh = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 0.14, 14), darkTrim);
      wh.rotation.z = Math.PI / 2;
      wh.position.set(wx, 0.28, wz);
      bus.add(wh);
    }
    bus.position.set(2.45, 0, -2.35);
    bus.rotation.y = -0.28;
    g.add(bus);
  } else if (setId === "exterior-street" && opts.airportExit) {
    // Xi'an Airport Arrivals & Exit Terminal Plaza (open sidewalk, zero actor collisions)
    const walkMat = makePaintedMaterial({ color: "#dcd7cc", pattern: "concrete", seed: "apwalk", roughness: 0.82, repeat: [4, 4] });
    const roadMat = makePaintedMaterial({ color: "#343b46", pattern: "asphalt", seed: "aproad", roughness: 0.88, repeat: [4, 4] });
    const wallMat = makePaintedMaterial({ color: "#cbd5e1", pattern: "metal-panel", seed: "apterm", roughness: 0.4, metalness: 0.25 });
    const glassMat = new THREE.MeshStandardMaterial({ color: "#9fd6f5", roughness: 0.15, metalness: 0.55 });
    const steelMat = new THREE.MeshStandardMaterial({ color: "#64748b", roughness: 0.3, metalness: 0.7 });
    const taxiYellow = makePaintedMaterial({ color: "#f5b818", seed: "aptaxi", roughness: 0.35 });

    g.add(boxMesh(16, 0.2, 10, walkMat, [0, -0.1, -1.2], [0, 0, 0], false, true));
    g.add(boxMesh(16, 0.2, 8, roadMat, [0, -0.14, 4.4], [0, 0, 0], false, true));
    g.add(boxMesh(16, 0.12, 0.24, makePaintedMaterial({ color: "#f5c518", seed: "curb" }), [0, 0.0, 1.85]));
    g.add(boxMesh(9.2, 4.2, 0.4, wallMat, [0, 2.1, -2.55]));
    g.add(boxMesh(6.2, 0.22, 1.75, steelMat, [0, 2.55, -1.75]));
    for (const gx of [-2.2, 0, 2.2]) {
      g.add(boxMesh(1.85, 2.2, 0.08, glassMat, [gx, 1.15, -2.3]));
    }
    g.add(signPlane(2.2, 0.52, makeSignTexture("EXIT · ARRIVALS", "XI'AN TERMINAL 3", "#0b4f3a", "#ffffff", "#ffd84a"), [0, 3.05, -1.65]));
    for (const bx of [-2.1, -0.9, 0.9, 2.1]) {
      g.add(new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.09, 0.78, 12), makePaintedMaterial({ color: "#f5c518", seed: `bol${bx}` })).translateX(bx).translateY(0.39).translateZ(1.65));
    }
    g.add(boxMesh(2.2, 0.72, 1.15, taxiYellow, [1.85, 0.48, 2.85], [0, -0.18, 0]));
    g.add(boxMesh(1.2, 0.5, 1.05, taxiYellow, [1.85, 1.02, 2.85], [0, -0.18, 0]));
    g.add(signPlane(0.45, 0.16, makeSignTexture("TAXI", "", "#111827", "#ffd84a", "#ffd84a", 160, 64), [1.85, 1.35, 2.85]));
  } else if (setId === "exterior-street") {
    const roadMat = makePaintedMaterial({ color: "#383e4a", pattern: "asphalt", seed: "road", roughness: 0.85, repeat: [4, 4] });
    const sideMat = makePaintedMaterial({ color: "#ddd8cd", pattern: "concrete", seed: "sidewalk", roughness: 0.85, repeat: [4, 4] });
    const brickA = makePaintedMaterial({ color: "#b55246", pattern: "brick", seed: "bldgA", repeat: [3, 3] });
    const brickB = makePaintedMaterial({ color: "#ded6c6", pattern: "cinder-block", seed: "bldgB", repeat: [3, 3] });

    // Ground, sidewalk, road stripes
    g.add(boxMesh(16, 0.2, 16, roadMat, [0, -0.1, 0], [0, 0, 0], false, true));
    g.add(boxMesh(4.5, 0.16, 16, sideMat, [-3.4, 0.02, 0], [0, 0, 0], false, true));
    g.add(boxMesh(4.5, 0.16, 16, sideMat, [4.2, 0.02, 0], [0, 0, 0], false, true));
    for (let s = -6; s <= 6; s += 2.2) {
      g.add(boxMesh(0.14, 0.02, 1.1, makePaintedMaterial({ color: "#f5c518", seed: `st${s}` }), [0.4, 0.01, s]));
    }
    // Buildings + bank facade + distant church spire + bare trees + streetlamp
    g.add(boxMesh(4.0, 5.2, 5.5, brickB, [-4.2, 2.6, -2.5]));
    g.add(boxMesh(4.2, 4.6, 5.5, brickA, [4.5, 2.3, -2.8]));
    g.add(signPlane(2.4, 0.6, makeSignTexture("BANK & TRUST", "MAIN STREET", "#1b2838", "#ffffff", "#f5c518"), [-2.15, 3.6, -1.6], Math.PI / 2));
    // Distant church spire
    g.add(boxMesh(1.4, 3.2, 1.4, makePaintedMaterial({ color: "#d67b6c", pattern: "brick", seed: "church" }), [0.4, 1.6, -11]));
    const spire = new THREE.Mesh(new THREE.ConeGeometry(0.65, 2.6, 4), makePaintedMaterial({ color: "#f4f6f9", seed: "spire" }));
    spire.position.set(0.4, 4.5, -11);
    g.add(spire);
    // Streetlamp + bare tree branches
    const poleMat = makePaintedMaterial({ color: "#272e3a", seed: "lamp" });
    g.add(new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.07, 3.6, 10), poleMat).translateX(2.1).translateY(1.8).translateZ(-1.2));
    const trunkMat = makePaintedMaterial({ color: "#5c432d", pattern: "wood", seed: "tree" });
    for (const tz of [-0.5, -4.5]) {
      g.add(new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.14, 2.8, 10), trunkMat).translateX(-1.6).translateY(1.4).translateZ(tz));
      for (let br = 0; br < 4; br++) {
        const branch = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.05, 1.3, 6), trunkMat);
        branch.position.set(-1.6 + (br % 2 ? 0.35 : -0.35), 2.8 + br * 0.25, tz);
        branch.rotation.z = br % 2 ? -0.65 : 0.65;
        g.add(branch);
      }
    }
    // Lunchboxes stacked on sidewalk if requested
    if (opts.lunchboxes) {
      const cols = ["#2f5fd0", "#ef8fb3", "#4caf50", "#f5c518"];
      for (let i = 0; i < 6; i++) {
        g.add(buildProp({ type: "lunchbox", pos: [-1.1 + Math.floor(i / 3) * 0.45, 0.1 + (i % 3) * 0.27, 0.3], color: cols[i % cols.length] }, shotLocalTime, frameIndex));
      }
    }
  } else if (setId === "cross-section" && opts.orbitalCutaway) {
    const spaceMat = makePaintedMaterial({ color: "#0b1122", pattern: "solid", seed: "ocspace", roughness: 0.9 });
    const marsTex = makeMarsTexture();
    const marsMat = new THREE.MeshStandardMaterial({ map: marsTex, bumpMap: marsTex, bumpScale: 0.05, roughness: 0.85 });
    g.add(boxMesh(9.0, 5.2, 0.3, spaceMat, [0, 2.1, -1.6], [0, 0, 0], false, true));
    const marsGlobe = new THREE.Mesh(new THREE.SphereGeometry(2.65, 36, 28), marsMat);
    marsGlobe.position.set(2.1, -0.5, -1.35);
    marsGlobe.rotation.set(0.25, -0.6, 0.1);
    const marsAtmo = new THREE.Mesh(
      new THREE.SphereGeometry(2.78, 36, 28),
      new THREE.MeshBasicMaterial({ color: "#ff8c5a", transparent: true, opacity: 0.24, side: THREE.BackSide })
    );
    marsAtmo.position.copy(marsGlobe.position);
    g.add(marsGlobe, marsAtmo);
    // Green intended trajectory vs red 4.45x plunge path
    for (let i = 0; i < 9; i++) {
      const x = -2.2 + i * 0.48;
      g.add(boxMesh(0.22, 0.07, 0.08, new THREE.MeshBasicMaterial({ color: "#2ec4b6" }), [x, 2.45 + Math.sin(i * 0.25) * 0.15, -0.9]));
      g.add(boxMesh(0.24, 0.08, 0.08, new THREE.MeshBasicMaterial({ color: "#e63946" }), [x, 2.42 - Math.pow(i / 8, 1.8) * 1.95, -0.85]));
    }
    g.add(signPlane(2.3, 0.46, makeSignTexture("4.45x ERROR", "TINY PUFF -> HUGE MISS", "#121a2d", "#ffd84a", "#e63946"), [-0.1, 3.55, -1.0]));
  } else if (setId === "cross-section" && opts.legalBoard) {
    const wallMat = makePaintedMaterial({ color: "#293f66", pattern: "metal-panel", seed: "legalwall", roughness: 0.55, repeat: [4, 2] });
    const floorMat = makePaintedMaterial({ color: "#364d75", pattern: "tile", seed: "legalfl", roughness: 0.4, repeat: [4, 4] });
    g.add(boxMesh(9.0, 0.2, 8.0, floorMat, [0, -0.1, 0], [0, 0, 0], false, true));
    g.add(boxMesh(9.0, 5.0, 0.25, wallMat, [0, 2.5, -2.0], [0, 0, 0], false, true));
    g.add(boxMesh(0.25, 5.0, 8.0, wallMat, [-3.6, 2.5, 0], [0, 0, 0], false, true));
    g.add(boxMesh(0.25, 5.0, 8.0, wallMat, [3.6, 2.5, 0], [0, 0, 0], false, true));
    const fill = new THREE.PointLight("#fff2d6", 12, 14);
    fill.position.set(0, 2.8, 2.2);
    g.add(fill);
    g.add(buildProp({ type: "table", pos: [0, 0, -0.8], color: "#526587" }, shotLocalTime, frameIndex));
    g.add(signPlane(1.88, 0.42, makeSignTexture(String(opts.boardTitle ?? "FINE PRINT"), String(opts.boardSub ?? "LOOPHOLE BREAKDOWN"), "#0f172a", "#ffd84a", "#38d6ff"), [0, 2.26, -1.78]));
  } else if (setId === "cross-section") {
    const soilMat = makePaintedMaterial({ color: "#c48436", pattern: "soil-strata", seed: "antfarm", repeat: [2, 1], inkLines: true });
    const streetMat = makePaintedMaterial({ color: "#4d5563", pattern: "concrete", seed: "csstreet" });
    const brickMat = makePaintedMaterial({ color: "#9c4338", pattern: "brick", seed: "csshaft", repeat: [1, 3] });

    // Ant-farm slice block
    g.add(boxMesh(9.0, 4.4, 1.2, soilMat, [0, -0.5, -0.8], [0, 0, 0], false, true));
    // Street surface on top
    g.add(boxMesh(9.0, 0.28, 1.6, streetMat, [0, 1.82, -0.7]));
    // Distant buildings above street
    g.add(boxMesh(2.2, 2.2, 0.9, makePaintedMaterial({ color: "#b55246", pattern: "brick", seed: "csb1" }), [-2.5, 3.0, -1.4]));
    g.add(boxMesh(2.2, 2.6, 0.9, makePaintedMaterial({ color: "#dce2e8", pattern: "cinder-block", seed: "csb2" }), [2.5, 3.2, -1.4]));
    // Vertical brick shaft + horizontal tunnel
    g.add(boxMesh(0.95, 2.8, 0.35, brickMat, [1.1, 0.35, -0.1]));
    g.add(boxMesh(4.4, 0.72, 0.45, makePaintedMaterial({ color: "#3d271c", seed: "cstun" }), [-0.6, -1.35, -0.05]));
    // Underground pipes
    for (const [px, py] of [
      [-1.8, 0.55],
      [0.1, 0.15],
      [-2.4, -2.05],
    ]) {
      const pipe = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, 1.3, 14), makePaintedMaterial({ color: "#2d343d", seed: `csp${px}` }));
      pipe.rotation.x = Math.PI / 2;
      pipe.position.set(px, py, -0.15);
      addHeroOutline(pipe, 1.05, 0.85, frameIndex);
      g.add(pipe);
    }
  } else if (setId === "screening-hall" || setId === "office-room") {
    const wallMat = makePaintedMaterial({
      color: setId === "screening-hall" ? "#3b5670" : "#e8e3d8",
      pattern: "cinder-block",
      seed: setId,
      repeat: [4, 2],
    });
    const floorMat = makePaintedMaterial({ color: "#d6dbe0", pattern: "tile", seed: `${setId}fl`, roughness: 0.35, repeat: [4, 4] });
    g.add(boxMesh(8.0, 0.2, 8.0, floorMat, [0, -0.1, 0], [0, 0, 0], false, true));
    g.add(boxMesh(8.0, 4.6, 0.2, wallMat, [0, 2.3, -2.6], [0, 0, 0], false, true));
    g.add(boxMesh(0.2, 4.6, 8.0, wallMat, [-3.4, 2.3, 0], [0, 0, 0], false, true));
    g.add(boxMesh(0.2, 4.6, 8.0, wallMat, [3.4, 2.3, 0], [0, 0, 0], false, true));

    if (setId === "screening-hall" && opts.tvOnly) {
      // Warm 1996 retro living-room TV den (replaces dark blue bunker)
      const warmWall = makePaintedMaterial({ color: "#efe6d2", pattern: "solid", seed: "tvwall", roughness: 0.72 });
      const wainscot = makePaintedMaterial({ color: "#7d4f2d", pattern: "wood", seed: "tvwain", roughness: 0.6 });
      const oakFloor = makePaintedMaterial({ color: "#c2925e", pattern: "wood", seed: "tvoak", roughness: 0.5, repeat: [3, 3] });
      g.add(boxMesh(8.0, 0.22, 8.0, oakFloor, [0, -0.09, 0], [0, 0, 0], false, true));
      g.add(boxMesh(8.0, 4.6, 0.22, warmWall, [0, 2.3, -2.55], [0, 0, 0], false, true));
      g.add(boxMesh(8.0, 1.15, 0.25, wainscot, [0, 0.58, -2.52], [0, 0, 0], false, true));
      const mode = (opts.screenMode as any) ?? "pepsi-ad";
      const xTex = makeScreenTexture(mode, String(opts.screenLabel ?? "7,000,000 PEPSI POINTS"), shotLocalTime);
      // Retro wood-grain CRT console + V-shaped rabbit-ear antennas
      g.add(boxMesh(2.95, 1.78, 0.26, wainscot, [0, 1.95, -2.18]));
      g.add(boxMesh(2.76, 1.6, 0.1, makePaintedMaterial({ color: "#1d222b", seed: "tvbezel" }), [0, 1.95, -2.08]));
      const xScr = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 1.46), new THREE.MeshBasicMaterial({ map: xTex }));
      xScr.position.set(0, 1.95, -2.01);
      g.add(xScr);
      const antMat = new THREE.MeshStandardMaterial({ color: "#cbd5e1", metalness: 0.8, roughness: 0.2 });
      g.add(boxMesh(0.03, 0.48, 0.03, antMat, [-0.22, 3.0, -2.18], [0, 0, 0.46]));
      g.add(boxMesh(0.03, 0.48, 0.03, antMat, [0.22, 3.0, -2.18], [0, 0, -0.46]));
      g.add(boxMesh(3.15, 0.72, 0.72, wainscot, [0, 0.36, -2.0], [0, 0, 0], true, true));
      g.add(signPlane(1.75, 0.38, makeSignTexture(String(opts.signTitle ?? "PEPSI STUFF 1996"), String(opts.signSub ?? "TV COMMERCIAL"), "#131c2e", "#ffffff", "#ffd84a"), [0, 3.55, -2.36]));
    } else if (setId === "screening-hall") {
      // X-ray tunnel + conveyor belt + huge monitor
      const machMat = makePaintedMaterial({ color: "#f0f4f8", pattern: "metal-panel", seed: "xraym", roughness: 0.3 });
      g.add(boxMesh(1.4, 1.35, 1.1, machMat, [-0.55, 0.68, -0.4]));
      g.add(boxMesh(1.4, 0.22, 1.12, makePaintedMaterial({ color: "#1d3557", seed: "xraystripe" }), [-0.55, 1.05, -0.4]));
      g.add(boxMesh(4.4, 0.14, 0.72, makePaintedMaterial({ color: "#5e6875", pattern: "metal-panel", seed: "conv" }), [0, 0.62, -0.4]));
      const xTex = makeScreenTexture("xray", "LANE 2 · STAFF SCREENING", shotLocalTime);
      g.add(boxMesh(2.8, 1.65, 0.1, makePaintedMaterial({ color: "#1d222b", seed: "xmon" }), [-0.35, 2.35, -2.35]));
      const xScr = new THREE.Mesh(new THREE.PlaneGeometry(2.65, 1.5), new THREE.MeshBasicMaterial({ map: xTex }));
      xScr.position.set(-0.35, 2.35, -2.28);
      g.add(xScr);
      g.add(signPlane(2.3, 0.45, makeSignTexture("LANE 2", "STAFF SCREENING", "#1c2636", "#ffffff", "#f5c518"), [-0.35, 3.65, -2.45]));
      g.add(buildProp({ type: "lunchbox", pos: [-1.85, 0.7, -0.35], color: "#4caf50" }, shotLocalTime, frameIndex));
    } else if (opts.splitDesks) {
      // Split Denver (warm wood) vs Pasadena (cool steel) desks with low desk partition
      g.add(buildProp({ type: "desk", pos: [-0.95, 0, -0.82], scale: 0.88, color: "#8c5c38" }, shotLocalTime, frameIndex));
      g.add(buildProp({ type: "desk", pos: [0.95, 0, -0.82], scale: 0.88, color: "#4b5b73" }, shotLocalTime, frameIndex));
      g.add(boxMesh(0.06, 1.15, 0.95, makePaintedMaterial({ color: "#d9342b", seed: "splitseam" }), [0, 0.58, -0.82]));
      g.add(buildProp({ type: "mug", pos: [-1.42, 0.71, -0.78], color: "#f28a2e" }, shotLocalTime, frameIndex));
      g.add(buildProp({ type: "mug", pos: [1.42, 0.71, -0.78], color: "#2f5fd0" }, shotLocalTime, frameIndex));
      if (opts.screenMode) {
        const scrTex = makeScreenTexture(opts.screenMode as any, String(opts.screenLabel ?? "MCO TELEMETRY"), shotLocalTime);
        g.add(boxMesh(2.05, 1.25, 0.1, makePaintedMaterial({ color: "#192238", seed: "offscr" }), [0, 2.55, -2.42]));
        const scr = new THREE.Mesh(new THREE.PlaneGeometry(1.9, 1.1), new THREE.MeshBasicMaterial({ map: scrTex }));
        scr.position.set(0, 2.55, -2.36);
        g.add(scr);
      } else {
        g.add(signPlane(0.95, 0.34, makeSignTexture("DENVER", "IMPERIAL (lbf·s)", "#2d1e14", "#ffd84a", "#f28a2e"), [-0.88, 2.55, -2.42]));
        g.add(signPlane(0.95, 0.34, makeSignTexture("PASADENA", "METRIC (N·s)", "#111c2d", "#38d6ff", "#2f5fd0"), [0.88, 2.55, -2.42]));
      }
    } else if (setId === "office-room" && opts.securityLane) {
      const xRayMat = makePaintedMaterial({ color: "#dce3ec", pattern: "metal-panel", seed: "xraysec", roughness: 0.38 });
      const darkBelt = makePaintedMaterial({ color: "#2d3748", pattern: "metal-panel", seed: "secbelt", roughness: 0.6 });
      const brass = new THREE.MeshStandardMaterial({ color: "#eab308", roughness: 0.25, metalness: 0.78 });
      g.add(buildProp({ type: "security-arch", pos: [0, 0, -0.45], label: String(opts.archLabel ?? "SECURITY") }, shotLocalTime, frameIndex));
      g.add(boxMesh(1.1, 1.25, 1.0, xRayMat, [-1.75, 0.62, -0.45]));
      g.add(boxMesh(0.85, 0.16, 2.4, darkBelt, [-1.75, 0.64, -0.45]));
      g.add(buildProp({ type: "crate", pos: [-1.75, 0.72, 0.35], scale: 0.55, color: "#3b82f6" }, shotLocalTime, frameIndex));
      for (const sz of [-0.9, 0.1]) {
        g.add(new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.045, 0.96, 10), brass).translateX(1.38).translateY(0.48).translateZ(sz));
        g.add(new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.2, 0.05, 14), brass).translateX(1.38).translateY(0.025).translateZ(sz));
      }
      g.add(boxMesh(0.05, 0.05, 1.0, makePaintedMaterial({ color: "#b8262b", seed: "secrope" }), [1.38, 0.86, -0.4]));
      g.add(signPlane(2.15, 0.44, makeSignTexture(String(opts.signTitle ?? "TERMINAL 3 · SECURITY"), String(opts.signSub ?? "FIRST CLASS FAST TRACK"), "#0f172a", "#ffd84a", "#38d6ff"), [0, 3.02, -2.42]));
      const scrTex = makeScreenTexture((opts.screenMode as any) ?? "checkin-pass", String(opts.screenLabel ?? "XI'AN · VIP LANE"), shotLocalTime);
      g.add(boxMesh(1.8, 1.05, 0.08, makePaintedMaterial({ color: "#151d2b", seed: "secscr" }), [1.75, 2.15, -2.44]));
      const scr = new THREE.Mesh(new THREE.PlaneGeometry(1.68, 0.94), new THREE.MeshBasicMaterial({ map: scrTex }));
      scr.position.set(1.75, 2.15, -2.39);
      g.add(scr);
    } else {
      // office-room
      g.add(buildProp({ type: "desk", pos: [0, 0, -0.8], color: "#8c5c38" }, shotLocalTime, frameIndex));
      if (!opts.noMug) {
        g.add(buildProp({ type: "mug", pos: [0.65, 0.8, -0.88], color: "#d9342b" }, shotLocalTime, frameIndex));
      }
      if (opts.screenMode) {
        const scrTex = makeScreenTexture(opts.screenMode as any, String(opts.screenLabel ?? "SM_FORCES"), shotLocalTime);
        g.add(boxMesh(2.2, 1.38, 0.1, makePaintedMaterial({ color: "#192238", seed: "offscr2" }), [0, 2.35, -2.42]));
        const scr = new THREE.Mesh(new THREE.PlaneGeometry(2.04, 1.2), new THREE.MeshBasicMaterial({ map: scrTex }));
        scr.position.set(0, 2.35, -2.36);
        g.add(scr);
      } else {
        g.add(signPlane(1.5, 0.62, makeSignTexture(String(opts.signTitle ?? "OPERATIONS"), String(opts.signSub ?? "SECTOR 4"), "#f8fafc", "#231a17", "#2f5fd0"), [0, 2.45, -2.45]));
      }
    }
  } else if (setId === "executive-boardroom" && opts.vipLounge) {
    const oakFloor = makePaintedMaterial({ color: "#a87444", pattern: "wood", seed: "vipfl", roughness: 0.45, repeat: [4, 4] });
    const rugMat = makePaintedMaterial({ color: "#7f1d2b", pattern: "carpet", seed: "viprug", roughness: 0.85, repeat: [2, 3] });
    const woodWall = makePaintedMaterial({ color: "#4d2c1a", pattern: "wood", seed: "vipwall", roughness: 0.6, repeat: [3, 2] });
    const velvet = makePaintedMaterial({ color: "#8c1d2e", pattern: "solid", seed: "vipvelv", roughness: 0.72 });
    const brass = new THREE.MeshStandardMaterial({ color: "#eab308", roughness: 0.22, metalness: 0.82 });

    g.add(boxMesh(8.8, 0.2, 8.8, oakFloor, [0, -0.1, 0], [0, 0, 0], false, true));
    g.add(boxMesh(2.6, 0.02, 5.2, rugMat, [-0.55, 0.01, 0.15], [0, 0, 0], false, true));
    g.add(boxMesh(8.8, 1.05, 0.22, woodWall, [0, 0.52, -2.6], [0, 0, 0], false, true));
    g.add(boxMesh(8.8, 1.1, 0.22, woodWall, [0, 4.15, -2.6], [0, 0, 0], false, true));
    g.add(boxMesh(2.2, 2.6, 0.22, woodWall, [-3.3, 2.35, -2.6], [0, 0, 0], false, true));
    g.add(boxMesh(2.2, 2.6, 0.22, woodWall, [3.3, 2.35, -2.6], [0, 0, 0], false, true));
    g.add(boxMesh(0.22, 4.8, 8.8, woodWall, [-4.0, 2.4, 0], [0, 0, 0], false, true));
    g.add(boxMesh(0.22, 4.8, 8.8, woodWall, [4.0, 2.4, 0], [0, 0, 0], false, true));
    const sky = new THREE.Mesh(new THREE.PlaneGeometry(11, 6), new THREE.MeshBasicMaterial({ color: "#b8daf8" }));
    sky.position.set(0, 2.4, -6.2);
    g.add(sky);
    // Painted distant airport control tower & bright white cloud puffs
    g.add(boxMesh(0.32, 1.35, 0.32, makePaintedMaterial({ color: "#8fa2b8", seed: "twr" }), [1.65, 1.75, -5.1]));
    g.add(boxMesh(0.68, 0.28, 0.45, makePaintedMaterial({ color: "#334155", seed: "twrcap" }), [1.65, 2.52, -5.1]));
    for (const [cx, cy] of [[-1.3, 2.95], [0.25, 3.15], [1.55, 3.0]]) {
      const puff = new THREE.Mesh(
        new THREE.SphereGeometry(0.4, 12, 10),
        new THREE.MeshBasicMaterial({ color: "#f8fafc", transparent: true, opacity: 0.9 })
      );
      puff.scale.set(1.9, 0.52, 0.5);
      puff.position.set(cx, cy, -5.6);
      g.add(puff);
    }

    g.add(buildProp({ type: "buffet-counter", pos: [-1.85, 0, -1.35], label: "VIP BUFFET · FREE" }, shotLocalTime, frameIndex));

    g.add(boxMesh(1.42, 0.44, 0.46, velvet, [0.55, 0.22, -1.06]));
    g.add(boxMesh(1.42, 0.72, 0.18, velvet, [0.55, 0.74, -1.24]));
    g.add(boxMesh(1.44, 0.06, 0.18, brass, [0.55, 1.12, -1.24]));
    g.add(boxMesh(1.18, 0.07, 0.56, makePaintedMaterial({ color: "#f4efe4", pattern: "tile", seed: "viptab", roughness: 0.25 }), [0.55, 0.74, -0.26]));
    g.add(boxMesh(0.1, 0.72, 0.1, brass, [0.55, 0.36, -0.26]));
    g.add(new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.32, 0.04, 16), brass).translateX(0.55).translateY(0.02).translateZ(-0.26));
    g.add(buildProp({ type: "noodle-bowl", pos: [0.32, 0.775, -0.26] }, shotLocalTime, frameIndex));
    g.add(buildProp({ type: "london-lunch", pos: [0.78, 0.775, -0.28], scale: 0.72 }, shotLocalTime, frameIndex));
    g.add(buildProp({ type: "mug", pos: [0.58, 0.775, -0.08], scale: 0.75, color: "#f59e0b" }, shotLocalTime, frameIndex));

    for (const [lx, lz] of [[-1.7, -1.1], [0.55, -0.28]]) {
      g.add(new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 1.4, 8), brass).translateX(lx).translateY(3.7).translateZ(lz));
      g.add(new THREE.Mesh(new THREE.ConeGeometry(0.28, 0.22, 16, 1, true), brass).translateX(lx).translateY(2.96).translateZ(lz));
    }
    g.add(signPlane(1.75, 0.38, makeSignTexture(String(opts.suiteTitle ?? "VIP LOUNGE"), String(opts.suiteSub ?? "FIRST CLASS ONLY"), "#1a120e", "#ffd84a", "#f4b942"), [0.25, 2.55, -2.42]));
    const monTex = makeScreenTexture((opts.screenMode as any) ?? "vip-lounge-menu", String(opts.screenLabel ?? "FIRST CLASS · BUFFET"), shotLocalTime);
    g.add(boxMesh(1.55, 0.98, 0.1, makePaintedMaterial({ color: "#1c222b", seed: "vipmon" }), [-2.35, 2.25, -2.42]));
    const mon = new THREE.Mesh(new THREE.PlaneGeometry(1.42, 0.86), new THREE.MeshBasicMaterial({ map: monTex }));
    mon.position.set(-2.35, 2.25, -2.36);
    g.add(mon);
  } else if (setId === "executive-boardroom") {
    const woodWall = makePaintedMaterial({ color: "#5e3c26", pattern: "wood", seed: "execwall", roughness: 0.65, repeat: [3, 2] });
    const carpet = makePaintedMaterial({ color: "#21334f", pattern: "carpet", seed: "execcarp", roughness: 0.82, repeat: [4, 4] });
    const trim = makePaintedMaterial({ color: "#d4af37", pattern: "solid", seed: "exectrim", roughness: 0.35, metalness: 0.6 });

    g.add(boxMesh(8.4, 0.2, 8.4, carpet, [0, -0.1, 0], [0, 0, 0], false, true));
    // Back wall with large skyline window cutout
    g.add(boxMesh(8.4, 1.1, 0.22, woodWall, [0, 0.55, -2.6], [0, 0, 0], false, true));
    g.add(boxMesh(8.4, 1.0, 0.22, woodWall, [0, 4.1, -2.6], [0, 0, 0], false, true));
    g.add(boxMesh(2.2, 2.5, 0.22, woodWall, [-3.1, 2.35, -2.6], [0, 0, 0], false, true));
    g.add(boxMesh(2.2, 2.5, 0.22, woodWall, [3.1, 2.35, -2.6], [0, 0, 0], false, true));
    g.add(boxMesh(0.22, 4.8, 8.4, woodWall, [-3.8, 2.4, 0], [0, 0, 0], false, true));
    g.add(boxMesh(0.22, 4.8, 8.4, woodWall, [3.8, 2.4, 0], [0, 0, 0], false, true));
    // Daylight sky & distant towers behind window
    const sky = new THREE.Mesh(new THREE.PlaneGeometry(10, 6), new THREE.MeshBasicMaterial({ color: "#b6d8f7" }));
    sky.position.set(0, 2.4, -5.8);
    g.add(sky);
    for (let t = -3; t <= 3; t++) {
      g.add(boxMesh(0.55, 1.6 + (Math.abs(t) % 2) * 0.8, 0.5, makePaintedMaterial({ color: "#768aa6", seed: `tw${t}` }), [t * 0.72, 1.6, -4.6]));
    }
    // Mahogany executive desk + modesty panel + gold trim + front plaque (leaves tabletop 100% unobstructed)
    const deskWood = makePaintedMaterial({ color: "#7a4728", pattern: "wood", seed: "execdesk", roughness: 0.5 });
    g.add(buildProp({ type: "desk", pos: [0, 0, -0.55], color: "#7a4728" }, shotLocalTime, frameIndex));
    g.add(boxMesh(1.42, 0.56, 0.06, deskWood, [0, 0.44, -0.22]));
    g.add(boxMesh(1.62, 0.04, 0.82, trim, [0, 0.76, -0.55]));
    g.add(signPlane(0.62, 0.2, makeSignTexture(String(opts.plaqueTitle ?? "CEO · 1981"), String(opts.plaqueSub ?? "SKYLINE AIR"), "#1b222c", "#f5c518", "#f5c518", 256, 96), [0, 0.54, -0.18]));
    // Wall monitor showing cash crisis / airline loss
    const monTex = makeScreenTexture((opts.screenMode as any) ?? (opts.crisis ? "airline-loss" : "alert"), String(opts.screenLabel ?? "Q4 CASH FLOW: CRITICAL"), shotLocalTime);
    g.add(boxMesh(1.85, 1.15, 0.1, makePaintedMaterial({ color: "#1c222b", seed: "execmon" }), [-2.55, 2.35, -2.42]));
    const mon = new THREE.Mesh(new THREE.PlaneGeometry(1.72, 1.02), new THREE.MeshBasicMaterial({ map: monTex }));
    mon.position.set(-2.55, 2.35, -2.36);
    g.add(mon);
    g.add(signPlane(1.5, 0.42, makeSignTexture(String(opts.suiteTitle ?? "SKYLINE AIRLINES"), String(opts.suiteSub ?? "EXECUTIVE SUITE"), "#141d2e", "#ffffff", "#f5c518"), [2.45, 2.75, -2.45]));
  } else if (setId === "airport-gate") {
    const floorMat = makePaintedMaterial({ color: "#e8edf2", secondaryColor: "#263142", pattern: "checker", seed: "gatefl", roughness: 0.28, repeat: [4, 4] });
    const wallMat = makePaintedMaterial({ color: "#3b5675", pattern: "metal-panel", seed: "gatewall", roughness: 0.48, repeat: [4, 2] });
    const brass = new THREE.MeshStandardMaterial({ color: "#eab308", roughness: 0.25, metalness: 0.75 });

    g.add(boxMesh(9.0, 0.2, 9.0, floorMat, [0, -0.1, 0], [0, 0, 0], false, true));
    g.add(boxMesh(9.0, 4.8, 0.22, wallMat, [0, 2.4, -2.6], [0, 0, 0], false, true));
    g.add(boxMesh(0.22, 4.8, 9.0, wallMat, [-3.8, 2.4, 0], [0, 0, 0], false, true));
    g.add(boxMesh(0.22, 4.8, 9.0, wallMat, [3.8, 2.4, 0], [0, 0, 0], false, true));

    // Gate doorway + check-in desk + departure board (compact 9:16-safe framing)
    g.add(boxMesh(1.25, 2.45, 0.16, makePaintedMaterial({ color: "#1d2738", pattern: "metal-panel", seed: "gatedoor" }), [1.15, 1.22, -2.42]));
    g.add(signPlane(1.18, 0.36, makeSignTexture(String(opts.gateLabel ?? "GATE B12"), "FIRST CLASS · LONDON", "#0f172a", "#f5c518", "#38d6ff"), [1.15, 2.75, -2.44]));
    const depTex = makeScreenTexture((opts.screenMode as any) ?? "telemetry", String(opts.boardLabel ?? "FLT 104 · BOARDING NOW"), shotLocalTime);
    g.add(boxMesh(2.05, 1.15, 0.1, makePaintedMaterial({ color: "#151d2b", seed: "depb" }), [-0.72, 2.45, -2.44]));
    const dep = new THREE.Mesh(new THREE.PlaneGeometry(1.92, 1.02), new THREE.MeshBasicMaterial({ map: depTex }));
    dep.position.set(-0.72, 2.45, -2.37);
    g.add(dep);
    // Check-in podium + velvet rope stanchions
    g.add(buildProp({ type: "desk", pos: [-0.95, 0, -0.95], color: "#2b3d59" }, shotLocalTime, frameIndex));
    if (opts.xianCounter) {
      g.add(boxMesh(0.46, 0.34, 0.05, makePaintedMaterial({ color: "#151d2b", seed: "cntmon" }), [-1.25, 0.98, -0.98], [0, 0.25, 0]));
      g.add(boxMesh(0.24, 0.05, 0.18, makePaintedMaterial({ color: "#1d4ed8", seed: "scan" }), [-0.62, 0.825, -0.82]));
      g.add(boxMesh(0.18, 0.025, 0.14, makePaintedMaterial({ color: "#b8262b", seed: "passp" }), [-0.92, 0.815, -0.78]));
    }
    for (const sx of [0.35, 1.35]) {
      g.add(new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.04, 0.95, 10), brass).translateX(sx).translateY(0.47).translateZ(0.35));
      g.add(new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.2, 0.05, 14), brass).translateX(sx).translateY(0.025).translateZ(0.35));
    }
    g.add(boxMesh(1.0, 0.04, 0.04, makePaintedMaterial({ color: "#b8262b", seed: "rope" }), [0.85, 0.85, 0.35]));
  } else if (setId === "airplane-cabin") {
    const wallMat = makePaintedMaterial({ color: "#dfe6ee", pattern: "metal-panel", seed: "cabwall", roughness: 0.4, repeat: [3, 2] });
    const carpet = makePaintedMaterial({ color: "#1d3557", pattern: "carpet", seed: "cabfl", roughness: 0.85, repeat: [3, 3] });
    const binMat = makePaintedMaterial({ color: "#f1f5f9", pattern: "metal-panel", seed: "bins", roughness: 0.35 });

    g.add(boxMesh(6.4, 0.2, 7.0, carpet, [0, -0.1, 0], [0, 0, 0], false, true));
    g.add(boxMesh(6.4, 4.4, 0.2, wallMat, [0, 2.2, -2.2], [0, 0, 0], false, true));
    g.add(boxMesh(0.2, 4.4, 7.0, wallMat, [-2.6, 2.2, 0], [0, 0, 0], false, true));
    g.add(boxMesh(0.2, 4.4, 7.0, wallMat, [2.6, 2.2, 0], [0, 0, 0], false, true));
    // Overhead bins
    g.add(boxMesh(5.2, 0.72, 0.85, binMat, [0, 3.35, -1.75]));
    // 3 oval cabin windows looking out to bright sky + clouds
    for (const wx of [-1.4, 0, 1.4]) {
      const frame = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.38, 0.14, 24), makePaintedMaterial({ color: "#8c9bab", seed: `cw${wx}` }));
      frame.rotation.x = Math.PI / 2;
      frame.scale.set(0.85, 1, 1.15);
      frame.position.set(wx, 2.15, -2.08);
      const sky = new THREE.Mesh(new THREE.CircleGeometry(0.32, 24), new THREE.MeshBasicMaterial({ color: "#6ec1ff" }));
      sky.scale.set(0.85, 1.15, 1);
      sky.position.set(wx, 2.15, -2.0);
      const cloud = new THREE.Mesh(new THREE.CircleGeometry(0.14, 14), new THREE.MeshBasicMaterial({ color: "#ffffff" }));
      cloud.position.set(wx + (((shotLocalTime * 0.4) % 0.35) - 0.18), 2.08, -1.99);
      g.add(frame, sky, cloud);
    }
    // Two side-by-side First Class seats (1A + 1B) + snack tray table
    g.add(buildProp({ type: "first-class-seat", pos: [-0.62, 0, -0.65], color: "#1b365d" }, shotLocalTime, frameIndex));
    g.add(buildProp({ type: "first-class-seat", pos: [0.62, 0, -0.65], color: "#1b365d" }, shotLocalTime, frameIndex));
    g.add(signPlane(1.4, 0.34, makeSignTexture("FIRST CLASS", "CABIN 1A · 1B", "#0f172a", "#f5c518", "#f5c518"), [0, 2.88, -2.06]));
  } else if (setId === "skyline-exterior") {
    if (opts.tarmac) {
      const apronMat = makePaintedMaterial({ color: "#4c5460", pattern: "concrete", seed: "tarmac", roughness: 0.88, repeat: [4, 4] });
      g.add(boxMesh(18, 0.24, 16, apronMat, [0, -0.12, -1.0], [0, 0, 0], false, true));
      for (let s = -4; s <= 4; s += 2) {
        g.add(boxMesh(1.1, 0.02, 0.14, makePaintedMaterial({ color: "#f5c518", seed: `tline${s}` }), [s, 0.01, -0.45]));
      }
      g.add(boxMesh(10, 2.4, 1.2, makePaintedMaterial({ color: "#94a3b8", pattern: "metal-panel", seed: "termbg" }), [-1.2, 1.2, -5.2]));
      g.add(boxMesh(8.4, 1.1, 0.1, new THREE.MeshBasicMaterial({ color: "#93c5fd" }), [-1.2, 1.5, -4.55]));
    } else {
      // Open sky + layered 3D cloud deck below (clean horizon, zero distracting background boxes)
      const cloudMat = makePaintedMaterial({ color: "#f8fafc", seed: "clouds", roughness: 0.92 });
      for (let c = 0; c < 14; c++) {
        const cx = ((c - 7) * 1.4 - ((shotLocalTime * 1.1) % 2.8));
        const puff = new THREE.Mesh(new THREE.SphereGeometry(0.95 + (c % 3) * 0.35, 14, 12), cloudMat);
        puff.scale.set(1.8, 0.55, 1.2);
        puff.position.set(cx, -1.45 - (c % 2) * 0.25, -1.8 - (c % 3) * 1.4);
        g.add(puff);
      }
    }

    // Stylized sculpted 3D commercial jetliner (Lathe fuselage, cockpit visor, swept tapered wings + winglets, swept tail, twin jet engines)
    const plane = new THREE.Group();
    const fuseMat = makePaintedMaterial({ color: "#f1f5f9", pattern: "solid", seed: "airliner", roughness: 0.32, metalness: 0.08 });
    const bellyMat = makePaintedMaterial({ color: "#cbd5e1", pattern: "solid", seed: "belly", roughness: 0.38, metalness: 0.15 });
    const stripeMat = makePaintedMaterial({ color: "#d9342b", seed: "livery", roughness: 0.35 });
    const wingMat = makePaintedMaterial({ color: "#dce3ec", pattern: "metal-panel", seed: "wing", roughness: 0.35, metalness: 0.15 });
    const engMat = makePaintedMaterial({ color: "#475569", pattern: "solid", seed: "engine", roughness: 0.3, metalness: 0.45 });
    const glassMat = new THREE.MeshStandardMaterial({ color: "#111b2e", roughness: 0.12, metalness: 0.65 });
    const chromeMat = new THREE.MeshStandardMaterial({ color: "#d5dce6", roughness: 0.2, metalness: 0.85 });

    // Sculpted Lathe fuselage along X-axis (-1.78 nose .. +1.86 tail tip)
    const lathePts = [
      new THREE.Vector2(0.0, -1.78),
      new THREE.Vector2(0.11, -1.7),
      new THREE.Vector2(0.24, -1.48),
      new THREE.Vector2(0.33, -1.16),
      new THREE.Vector2(0.35, -0.78),
      new THREE.Vector2(0.35, 0.72),
      new THREE.Vector2(0.26, 1.26),
      new THREE.Vector2(0.14, 1.66),
      new THREE.Vector2(0.055, 1.86),
      new THREE.Vector2(0.0, 1.88),
    ];
    const fuseGeo = new THREE.LatheGeometry(lathePts, 28);
    fuseGeo.rotateZ(-Math.PI / 2);
    const fuseMesh = new THREE.Mesh(fuseGeo, fuseMat);
    fuseMesh.castShadow = true;
    plane.add(fuseMesh);

    // Lower belly fairing
    const belly = new THREE.Mesh(new THREE.SphereGeometry(0.34, 16, 12), bellyMat);
    belly.scale.set(2.8, 0.55, 0.92);
    belly.position.set(0.05, -0.22, 0);
    plane.add(belly);

    // Cockpit wrap-around windshield visor (Lathe arc hugging nose curvature flush)
    const visorPts = [
      new THREE.Vector2(0.195, -1.56),
      new THREE.Vector2(0.268, -1.42),
      new THREE.Vector2(0.322, -1.24),
    ];
    const visorGeo = new THREE.LatheGeometry(visorPts, 20, Math.PI * 1.15, Math.PI * 0.7);
    visorGeo.rotateZ(-Math.PI / 2);
    const visor = new THREE.Mesh(visorGeo, glassMat);
    visor.scale.set(1.0, 1.02, 1.02);
    plane.add(visor);

    // Sleek thin red airline cheatline along cabin sides + crisp oval passenger windows
    for (const side of [-1, 1]) {
      const cheatline = new THREE.Mesh(new THREE.BoxGeometry(1.88, 0.055, 0.02), stripeMat);
      cheatline.position.set(-0.08, -0.01, side * 0.345);
      plane.add(cheatline);
      for (let w = 0; w < 9; w++) {
        const win = new THREE.Mesh(
          new THREE.CircleGeometry(0.042, 12),
          new THREE.MeshBasicMaterial({ color: "#1e293b" })
        );
        win.scale.set(0.85, 1.15, 1);
        win.position.set(-0.88 + w * 0.21, 0.09, side * 0.353);
        if (side < 0) win.rotation.y = Math.PI;
        plane.add(win);
      }
    }

    // Swept tapered main wings + upturned winglets (left & right)
    const wingExtrude = (zSign: number) => {
      const ws = new THREE.Shape();
      ws.moveTo(-0.34, 0.22);
      ws.lineTo(0.42, 0.22);
      ws.lineTo(0.86, 1.72);
      ws.lineTo(0.56, 1.74);
      ws.closePath();
      const wg = new THREE.ExtrudeGeometry(ws, { depth: 0.055, bevelEnabled: true, bevelThickness: 0.015, bevelSize: 0.015, bevelSegments: 2 });
      wg.rotateX(zSign > 0 ? Math.PI / 2 : -Math.PI / 2);
      const wm = new THREE.Mesh(wg, wingMat);
      wm.position.set(0, -0.1, 0);
      wm.rotation.x = zSign > 0 ? -0.06 : 0.06;
      wm.castShadow = true;
      plane.add(wm);

      // Winglet tip
      const wl = new THREE.Shape();
      wl.moveTo(0.56, 0);
      wl.lineTo(0.86, 0);
      wl.lineTo(0.95, 0.22);
      wl.lineTo(0.76, 0.22);
      wl.closePath();
      const wlg = new THREE.ExtrudeGeometry(wl, { depth: 0.03, bevelEnabled: true, bevelThickness: 0.008, bevelSize: 0.008, bevelSegments: 1 });
      const wlm = new THREE.Mesh(wlg, stripeMat);
      wlm.position.set(0, -0.02, zSign * 1.71);
      wlm.rotation.x = zSign * 0.22;
      plane.add(wlm);
    };
    wingExtrude(1);
    wingExtrude(-1);

    // Under-wing twin jet engines + pylons + silver intake rims
    for (const ez of [-0.72, 0.72]) {
      const pylon = boxMesh(0.36, 0.14, 0.05, wingMat, [0.08, -0.15, ez]);
      const pod = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.12, 0.56, 18), engMat);
      pod.rotation.z = Math.PI / 2;
      pod.position.set(-0.04, -0.24, ez);
      const lip = new THREE.Mesh(new THREE.TorusGeometry(0.132, 0.022, 10, 20), chromeMat);
      lip.rotation.y = Math.PI / 2;
      lip.position.set(-0.32, -0.24, ez);
      const fan = new THREE.Mesh(new THREE.CircleGeometry(0.122, 16), new THREE.MeshBasicMaterial({ color: "#0f172a" }));
      fan.rotation.y = -Math.PI / 2;
      fan.position.set(-0.325, -0.24, ez);
      plane.add(pylon, pod, lip, fan);
    }

    // Swept vertical tail fin (Empennage)
    const vTail = new THREE.Shape();
    vTail.moveTo(1.02, 0.12);
    vTail.lineTo(1.78, 0.06);
    vTail.lineTo(2.04, 1.02);
    vTail.lineTo(1.62, 1.02);
    vTail.closePath();
    const vTailGeo = new THREE.ExtrudeGeometry(vTail, { depth: 0.05, bevelEnabled: true, bevelThickness: 0.012, bevelSize: 0.012, bevelSegments: 2 });
    vTailGeo.translate(0, 0, -0.025);
    const vTailMesh = new THREE.Mesh(vTailGeo, stripeMat);
    vTailMesh.castShadow = true;
    plane.add(vTailMesh);

    // Swept horizontal tailplanes (left & right)
    for (const tz of [-1, 1]) {
      const hs = new THREE.Shape();
      hs.moveTo(1.36, 0.1);
      hs.lineTo(1.8, 0.1);
      hs.lineTo(1.98, 0.68);
      hs.lineTo(1.74, 0.68);
      hs.closePath();
      const hg = new THREE.ExtrudeGeometry(hs, { depth: 0.036, bevelEnabled: true, bevelThickness: 0.01, bevelSize: 0.01, bevelSegments: 1 });
      hg.rotateX(tz > 0 ? Math.PI / 2 : -Math.PI / 2);
      const hm = new THREE.Mesh(hg, wingMat);
      hm.position.set(0, 0.09, 0);
      plane.add(hm);
    }

    plane.scale.setScalar(0.64);
    if (opts.tarmac) {
      plane.position.set(0.65, 0.42, -1.95);
      plane.rotation.set(0.02, 0.55, 0.0);
    } else {
      plane.position.set(0.0, 1.38 + Math.sin(shotLocalTime * 1.4) * 0.08, -0.35);
      plane.rotation.set(0.11, 0.46, 0.09);
    }
    g.add(plane);
    if (opts.banner) {
      g.add(signPlane(2.1, 0.48, makeSignTexture(String(opts.banner), String(opts.bannerSub ?? "SKYLINE AIR"), "#162032", "#f5c518", "#38d6ff"), [0, 2.86, -1.2]));
    }
  } else if (setId === "audit-hq") {
    const wallMat = makePaintedMaterial({ color: "#141f36", pattern: "metal-panel", seed: "auditwall", roughness: 0.5, repeat: [4, 2] });
    const floorMat = makePaintedMaterial({ color: "#22304d", pattern: "tile", seed: "auditfl", roughness: 0.4, repeat: [4, 4] });
    g.add(boxMesh(8.4, 0.2, 8.4, floorMat, [0, -0.1, 0], [0, 0, 0], false, true));
    g.add(boxMesh(8.4, 4.8, 0.22, wallMat, [0, 2.4, -2.6], [0, 0, 0], false, true));
    g.add(boxMesh(0.22, 4.8, 8.4, wallMat, [-3.6, 2.4, 0], [0, 0, 0], false, true));
    g.add(boxMesh(0.22, 4.8, 8.4, wallMat, [3.6, 2.4, 0], [0, 0, 0], false, true));

    const mode = (opts.screenMode as "airline-loss" | "booking-audit") ?? "airline-loss";
    const scrTex = makeScreenTexture(mode, String(opts.screenLabel ?? "REVENUE INTEGRITY UNIT"), shotLocalTime);
    g.add(boxMesh(3.2, 1.95, 0.12, makePaintedMaterial({ color: "#0c1220", seed: "audscr" }), [0, 2.35, -2.42]));
    const scr = new THREE.Mesh(new THREE.PlaneGeometry(3.02, 1.78), new THREE.MeshBasicMaterial({ map: scrTex }));
    scr.position.set(0, 2.35, -2.35);
    g.add(scr);
    g.add(signPlane(2.4, 0.36, makeSignTexture(String(opts.signTitle ?? "REVENUE INTEGRITY"), String(opts.signSub ?? "INTERNAL AUDIT"), "#0b111e", "#ffffff", "#e63946"), [0, 3.62, -2.44]));
    g.add(buildProp({ type: "desk", pos: [0, 0, -0.95], color: "#2d3a52" }, shotLocalTime, frameIndex));
    if (!opts.hideBinders) {
      for (let b = 0; b < 5; b++) {
        g.add(boxMesh(0.32, 0.08, 0.24, makePaintedMaterial({ color: b % 2 ? "#e63946" : "#f8fafc", seed: `ab${b}` }), [-0.55, 0.84 + b * 0.082, -0.95]));
      }
    }
  } else if (setId === "courtroom") {
    const wood = makePaintedMaterial({ color: "#6e472b", pattern: "wood", seed: "courtwood", roughness: 0.58, repeat: [3, 2] });
    const floorMat = makePaintedMaterial({ color: "#9c7a54", pattern: "wood", seed: "courtfl", roughness: 0.5, repeat: [4, 4] });
    const brass = new THREE.MeshStandardMaterial({ color: "#f4b942", roughness: 0.25, metalness: 0.8 });

    g.add(boxMesh(8.4, 0.2, 8.4, floorMat, [0, -0.1, 0], [0, 0, 0], false, true));
    g.add(boxMesh(8.4, 4.8, 0.22, wood, [0, 2.4, -2.6], [0, 0, 0], false, true));
    g.add(boxMesh(0.22, 4.8, 8.4, wood, [-3.6, 2.4, 0], [0, 0, 0], false, true));
    g.add(boxMesh(0.22, 4.8, 8.4, wood, [3.6, 2.4, 0], [0, 0, 0], false, true));
    // Judge bench in front + tall leather judge chair behind + aligned sound block on bench
    const chairMat = makePaintedMaterial({ color: "#2d1f18", pattern: "solid", seed: "jchair", roughness: 0.6 });
    g.add(boxMesh(3.2, 1.04, 0.72, wood, [0, 0.52, -1.16]));
    g.add(boxMesh(0.92, 1.36, 0.14, chairMat, [0, 1.44, -1.94]));
    g.add(boxMesh(0.98, 0.12, 0.16, brass, [0, 2.12, -1.94]));
    const seal = new THREE.Mesh(
      new THREE.CylinderGeometry(0.32, 0.32, 0.06, 24),
      brass
    );
    seal.rotation.x = Math.PI / 2;
    seal.position.set(0, 2.75, -2.44);
    g.add(seal);
    g.add(signPlane(1.85, 0.4, makeSignTexture("FEDERAL COURT", "BREACH OF CONTRACT", "#1c2432", "#f4b942", "#f4b942"), [0, 3.3, -2.44]));
    const soundBlock = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.18, 0.06, 16), wood);
    soundBlock.position.set(0.68, 1.055, -1.38);
    g.add(soundBlock);
    if (!opts.noStaticGavel) {
      g.add(buildProp({ type: "gavel", pos: [0.68, 1.05, -1.38], heroOutline: true }, shotLocalTime, frameIndex));
    }
  }

  // Deterministic subtle dust/scuffs count reference to keep rng used
  void rng;
  return g;
}
