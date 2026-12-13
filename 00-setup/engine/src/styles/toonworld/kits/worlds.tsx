// ToonWorld kits/worlds: 100% original procedural 3D worlds upgraded with architectural relief,
// scalloped striped awnings, recessed shopfronts, full vista closure, mergeGeometries, and patchToon materials.
import React, { useMemo } from "react";
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { NOINK } from "../look/ink";
import { LOOK_PREM, LOOK_SKY, lookToon } from "../look/look";
import type { SolidBox, Tod } from "../types";
import {
  createBlueprintScroll3D,
  createBriefcase3D,
  createCafeTable3D,
  createCheckSlip3D,
  createCRTConsole3D,
  createDetailedDesk3D,
  createGavel3D,
  createLaunchRocket3D,
  createMarsPlanet3D,
  createMarsProbe3D,
  createMissionConsole3D,
  createOpenBook3D,
  createParkingMeter3D,
  createParkTree3D,
  createRetroCar3D,
  createShoppingCart3D,
  createSirenBeacon3D,
  createSodaCan3D,
  createSodaSixPack3D,
  createStoreShelf3D,
  createStreetLamp3D,
  createTimberFence3D,
  createWallClock3D,
  createWheatPatch3D,
} from "./props";
import {
  texAsphaltRoad,
  texBrickWall,
  texCheckerTile,
  texCorrugatedIron,
  texOutbackDirt,
  texShelfGoods,
  texShopSign,
  texSidewalkPaving,
  texSkyDome,
  texStorefrontWindow,
  texStripedAwning,
  texTelemetryScreen,
  texUpperWindow,
  texWoodPlanks,
} from "./textures";

export type ToonWorldId =
  | "downtown-street"
  | "corner-store"
  | "executive-suite"
  | "courtroom"
  | "workshop-den"
  | "mars-space"
  | "aerospace-lab"
  | "mission-control"
  | "launchpad"
  | "wheat-paddock";

export type ToonWorldCustomText = {
  signA?: string;
  signSub?: string;
  tvHeadline?: string;
  tvSub?: string;
  deskPlate?: string;
  bpTitle?: string;
  bpSub?: string;
  teleMode?: "nominal" | "warn" | "crash";
  alarmRed?: boolean;
  bookLeft?: string;
  bookRight?: string;
  hidePromoSoda?: boolean;
};

const toonMat = (
  color: string,
  opts?: { map?: THREE.Texture; emissive?: string; emissiveIntensity?: number; gloss?: number }
): THREE.MeshToonMaterial =>
  lookToon({ color, map: opts?.map, emissive: opts?.emissive, emissiveIntensity: opts?.emissiveIntensity }, opts?.gloss ?? 0);

function tagWorldShadows(obj: THREE.Object3D) {
  obj.traverse((c) => {
    if ((c as THREE.Mesh).isMesh && c.layers.mask !== 1 << NOINK) {
      c.castShadow = true;
      c.receiveShadow = true;
    }
  });
}

function addSolid(
  solids: SolidBox[],
  id: string,
  cx: number,
  cy: number,
  cz: number,
  sx: number,
  sy: number,
  sz: number
) {
  solids.push([cx - sx * 0.5, cx + sx * 0.5, cy - sy * 0.5, cy + sy * 0.5, cz - sz * 0.5, cz + sz * 0.5, id]);
}

function createHydrant3D(scale = 1): THREE.Group {
  const g = new THREE.Group();
  const red = toonMat("#c8372d", { gloss: 0.55 });
  const cap = toonMat("#d8dde6", { gloss: 0.9 });
  const base = new THREE.Mesh(new THREE.CylinderGeometry(0.14 * scale, 0.17 * scale, 0.1 * scale, 12), red);
  base.position.y = 0.05 * scale;
  const body = new THREE.Mesh(new THREE.CylinderGeometry(0.11 * scale, 0.125 * scale, 0.52 * scale, 14), red);
  body.position.y = 0.34 * scale;
  const dome = new THREE.Mesh(new THREE.SphereGeometry(0.115 * scale, 12, 10), red);
  dome.position.y = 0.6 * scale;
  const nut = new THREE.Mesh(new THREE.CylinderGeometry(0.04 * scale, 0.04 * scale, 0.06 * scale, 6), cap);
  nut.position.y = 0.71 * scale;
  const sideNozzle = new THREE.Mesh(new THREE.CylinderGeometry(0.048 * scale, 0.048 * scale, 0.34 * scale, 10), cap);
  sideNozzle.rotation.z = Math.PI / 2;
  sideNozzle.position.y = 0.45 * scale;
  g.add(base, body, dome, nut, sideNozzle);
  tagWorldShadows(g);
  return g;
}

function createBench3D(scale = 1): THREE.Group {
  const g = new THREE.Group();
  const wood = toonMat("#9e6238", { gloss: 0.15 });
  const iron = toonMat("#2c323e", { gloss: 0.5 });
  const slatGeos: THREE.BufferGeometry[] = [];
  for (const [py, pz, rx] of [
    [0.42, 0.12, 0],
    [0.42, -0.06, 0],
    [0.64, -0.22, -0.18],
    [0.82, -0.25, -0.18],
  ] as [number, number, number][]) {
    const b = new THREE.BoxGeometry(1.42 * scale, 0.05 * scale, 0.14 * scale);
    b.rotateX(rx);
    b.translate(0, py * scale, pz * scale);
    slatGeos.push(b);
  }
  const mergedWood = mergeGeometries(slatGeos, false);
  if (mergedWood) g.add(new THREE.Mesh(mergedWood, wood));
  for (const sx of [-0.56, 0.56]) {
    const leg = new THREE.Mesh(new RoundedBoxGeometry(0.08 * scale, 0.44 * scale, 0.44 * scale, 2, 0.01), iron);
    leg.position.set(sx * scale, 0.22 * scale, 0);
    const backPost = new THREE.Mesh(new RoundedBoxGeometry(0.07 * scale, 0.48 * scale, 0.06 * scale, 2, 0.01), iron);
    backPost.position.set(sx * scale, 0.65 * scale, -0.22 * scale);
    backPost.rotation.x = -0.18;
    g.add(leg, backPost);
  }
  tagWorldShadows(g);
  return g;
}

function createSkyDomeGroup(tod: Tod): THREE.Group {
  const g = new THREE.Group();
  const skyTex = texSkyDome(tod);
  const cyl = new THREE.Mesh(
    new THREE.CylinderGeometry(135, 135, 110, 48, 1, true),
    new THREE.MeshBasicMaterial({ map: skyTex, side: THREE.BackSide, fog: false })
  );
  cyl.position.y = 40;
  cyl.layers.set(NOINK);
  const cap = new THREE.Mesh(
    new THREE.CircleGeometry(136, 48),
    new THREE.MeshBasicMaterial({ color: (LOOK_SKY[tod] ?? LOOK_SKY.day).cap, side: THREE.DoubleSide, fog: false })
  );
  cap.rotation.x = Math.PI / 2;
  cap.position.y = 95;
  cap.layers.set(NOINK);
  g.add(cyl, cap);
  return g;
}

function buildStorefrontBuilding(opts: {
  x: number;
  z: number;
  w: number;
  h: number;
  d: number;
  wallColor: string;
  brick?: boolean;
  trimColor: string;
  signTitle: string;
  signSub?: string;
  awningColor: string;
  seed: string;
  blade?: string;
}): THREE.Group {
  const g = new THREE.Group();
  g.position.set(opts.x, 0, opts.z);
  const wallTex = opts.brick ? texBrickWall(opts.wallColor, "#dfd4c6", opts.seed, [2, 2]) : undefined;
  const wallMat = toonMat(opts.brick ? "#ffffff" : opts.wallColor, { map: wallTex });
  const trimMat = toonMat(opts.trimColor);
  const darkTrim = toonMat("#2c3342", { gloss: 0.25 });
  const frontZ = opts.d * 0.5;

  // Main multi-story mass + plinth + stepped roof cornice
  const body = new THREE.Mesh(new THREE.BoxGeometry(opts.w, opts.h, opts.d), wallMat);
  body.position.y = opts.h * 0.5;
  const plinth = new THREE.Mesh(new THREE.BoxGeometry(opts.w + 0.14, 0.34, opts.d + 0.14), darkTrim);
  plinth.position.y = 0.17;
  const cornice = new THREE.Mesh(new RoundedBoxGeometry(opts.w + 0.42, 0.38, opts.d + 0.42, 2, 0.05), trimMat);
  cornice.position.y = opts.h + 0.16;
  const parapet = new THREE.Mesh(new THREE.BoxGeometry(opts.w + 0.22, 0.28, opts.d + 0.22), wallMat);
  parapet.position.y = opts.h + 0.48;
  g.add(body, plinth, cornice, parapet);

  // Side & center vertical pilasters for architectural relief
  const pilGeos: THREE.BufferGeometry[] = [];
  for (const px of [-opts.w * 0.46, opts.w * 0.08, opts.w * 0.46]) {
    const p = new THREE.BoxGeometry(0.28, opts.h - 0.3, 0.18);
    p.translate(px, opts.h * 0.5, frontZ + 0.06);
    pilGeos.push(p);
  }
  const mergedPil = mergeGeometries(pilGeos, false);
  if (mergedPil) g.add(new THREE.Mesh(mergedPil, trimMat));

  // Recessed shopfront display bay (interior painted goods + depth recess + mullion glass)
  const bayW = opts.w * 0.46;
  const bayX = -opts.w * 0.19;
  const interiorBack = new THREE.Mesh(
    new THREE.PlaneGeometry(bayW, 1.72),
    toonMat("#fff7e8", { map: texShelfGoods(opts.seed), emissive: "#ffd58a", emissiveIntensity: 0.28 })
  );
  interiorBack.position.set(bayX, 1.18, frontZ + 0.01);
  const winGlass = new THREE.Mesh(
    new THREE.BoxGeometry(bayW, 1.72, 0.05),
    toonMat("#ffffff", { map: texStorefrontWindow(opts.seed, opts.awningColor), emissive: "#ffe0a4", emissiveIntensity: 0.18, gloss: 0.9 })
  );
  winGlass.position.set(bayX, 1.18, frontZ + 0.11);
  const sill = new THREE.Mesh(new RoundedBoxGeometry(bayW + 0.18, 0.14, 0.26, 2, 0.02), trimMat);
  sill.position.set(bayX, 0.31, frontZ + 0.12);
  g.add(interiorBack, winGlass, sill);

  // Recessed doorway + threshold step + glass pane + brass handle
  const doorX = opts.w * 0.27;
  const door = new THREE.Mesh(new THREE.BoxGeometry(0.98, 2.08, 0.08), toonMat("#6c4328", { gloss: 0.3 }));
  door.position.set(doorX, 1.06, frontZ + 0.04);
  const doorWin = new THREE.Mesh(
    new THREE.PlaneGeometry(0.56, 0.88),
    toonMat("#ffecc0", { emissive: "#ffd578", emissiveIntensity: 0.35, gloss: 0.8 })
  );
  doorWin.position.set(doorX, 1.46, frontZ + 0.09);
  const knob = new THREE.Mesh(new THREE.SphereGeometry(0.055, 8, 8), toonMat("#eab308", { gloss: 1.1 }));
  knob.position.set(doorX - 0.34, 1.02, frontZ + 0.11);
  const step = new THREE.Mesh(new THREE.BoxGeometry(1.18, 0.1, 0.34), trimMat);
  step.position.set(doorX, 0.05, frontZ + 0.18);
  g.add(door, doorWin, knob, step);

  // Scalloped striped awning with rounded front valance
  const awnW = opts.w * 0.88;
  const awn = new THREE.Mesh(
    new RoundedBoxGeometry(awnW, 0.12, 0.94, 3, 0.03),
    toonMat("#ffffff", { map: texStripedAwning(opts.awningColor) })
  );
  awn.position.set(0, 2.42, frontZ + 0.44);
  awn.rotation.x = 0.28;
  g.add(awn);

  const valance = new THREE.Mesh(
    new RoundedBoxGeometry(awnW + 0.04, 0.17, 0.07, 2, 0.02),
    toonMat("#ffffff", { map: texStripedAwning(opts.awningColor) })
  );
  valance.position.set(0, 2.27, frontZ + 0.87);
  g.add(valance);

  // Fascia sign
  const sign = new THREE.Mesh(
    new THREE.BoxGeometry(opts.w * 0.74, 0.74, 0.14),
    toonMat("#ffffff", { map: texShopSign(opts.signTitle, opts.signSub ?? "", "#1b2845", "#fcf7ea", opts.awningColor) })
  );
  sign.position.set(0, 3.08, frontZ + 0.1);
  g.add(sign);

  // Optional projecting blade sign on bracket
  if (opts.blade) {
    const bracket = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.08, 0.75), darkTrim);
    bracket.position.set(-opts.w * 0.42, 3.15, frontZ + 0.4);
    const blade = new THREE.Mesh(
      new RoundedBoxGeometry(0.08, 0.62, 0.64, 2, 0.02),
      toonMat("#ffffff", { map: texShopSign(opts.blade, "", opts.awningColor, "#fcf7ea", "#f4c440") })
    );
    blade.position.set(-opts.w * 0.42, 2.86, frontZ + 0.52);
    g.add(bracket, blade);
  }

  // Varied upper-story apartment windows (curtains, blinds, warm glow + flower boxes)
  const floors = Math.floor((opts.h - 3.6) / 2.2);
  const variants: ("curtains" | "blinds" | "glow")[] = ["curtains", "blinds", "glow"];
  for (let fl = 0; fl < floors; fl++) {
    const wy = 4.55 + fl * 2.15;
    const cols = Math.max(2, Math.floor(opts.w / 2.15));
    for (let c = 0; c < cols; c++) {
      const wx = -opts.w * 0.32 + c * ((opts.w * 0.64) / Math.max(1, cols - 1));
      const v = variants[(fl + c + opts.seed.charCodeAt(0)) % 3];
      const frame = new THREE.Mesh(new THREE.BoxGeometry(0.96, 1.32, 0.14), trimMat);
      frame.position.set(wx, wy, frontZ + 0.04);
      const pane = new THREE.Mesh(
        new THREE.PlaneGeometry(0.78, 1.12),
        toonMat("#ffffff", { map: texUpperWindow(`${opts.seed}_${fl}_${c}`, v), emissive: v === "glow" ? "#ffd578" : "#000000", emissiveIntensity: 0.25, gloss: 0.7 })
      );
      pane.position.set(wx, wy, frontZ + 0.12);
      const sillW = new THREE.Mesh(new RoundedBoxGeometry(1.08, 0.11, 0.2, 2, 0.02), trimMat);
      sillW.position.set(wx, wy - 0.68, frontZ + 0.08);
      g.add(frame, pane, sillW);
      if ((fl + c) % 2 === 0) {
        const box = new THREE.Mesh(new RoundedBoxGeometry(0.86, 0.18, 0.22, 2, 0.02), toonMat("#6c4226"));
        box.position.set(wx, wy - 0.54, frontZ + 0.16);
        const bush = new THREE.Mesh(new THREE.SphereGeometry(0.14, 8, 8), toonMat("#4e9446"));
        bush.scale.set(2.4, 0.85, 0.9);
        bush.position.set(wx, wy - 0.42, frontZ + 0.16);
        g.add(box, bush);
      }
    }
  }
  tagWorldShadows(g);
  return g;
}

function buildDistantTowers(): THREE.Group {
  const g = new THREE.Group();
  const specs: [number, number, number, number, string][] = [
    [-34, -22, 6, 18, "#d6c2b6"],
    [-22, -26, 7, 23, "#b6c6da"],
    [-8, -28, 8, 26, "#c6d0dc"],
    [8, -26, 7, 21, "#c2b2ac"],
    [22, -25, 7, 24, "#a6b8cc"],
    [34, -21, 6, 17, "#d6c2b6"],
    [-36, 4, 7, 19, "#b6c6da"],
    [36, 4, 7, 20, "#c6d0dc"],
  ];
  for (const [x, z, w, h, col] of specs) {
    const tower = new THREE.Mesh(new THREE.BoxGeometry(w, h, w), toonMat(col));
    tower.position.set(x, h * 0.5 - 1, z);
    g.add(tower);
  }
  return g;
}

export function getWorldColliders(id: ToonWorldId): SolidBox[] {
  const s: SolidBox[] = [];
  if (id === "downtown-street") {
    for (const [tag, x] of [
      ["bldg_s0", -23],
      ["bldg_s1", -16],
      ["bldg_s2", -9.2],
      ["bldg_s3", -2.0],
      ["bldg_s4", 5.4],
      ["bldg_s5", 12.8],
      ["bldg_s6", 20.5],
    ] as [string, number][]) {
      addSolid(s, tag, x, 4.5, -11.6, 7.0, 9.0, 6.8);
    }
    for (const [tag, x] of [
      ["opp_o0", -20],
      ["opp_o1", -12],
      ["opp_o2", 0],
      ["opp_o3", 12],
      ["opp_o4", 21],
    ] as [string, number][]) {
      addSolid(s, tag, x, 5.0, 14.8, 8.2, 10.0, 6.2);
    }
    for (const lx of [-13.5, -4.5, 4.5, 13.5]) addSolid(s, `lamp_${lx}`, lx, 1.5, -3.5, 0.35, 3.0, 0.35);
    addSolid(s, "car1", -8.6, 0.8, -1.3, 3.4, 1.5, 1.7);
    addSolid(s, "car2", 6.2, 0.8, 5.2, 3.4, 1.5, 1.7);
  } else if (id === "corner-store") {
    addSolid(s, "backWall", 0, 2.2, -4.7, 11.6, 4.4, 0.4);
    addSolid(s, "leftWall", -5.7, 2.2, 0, 0.4, 4.4, 9.6);
    addSolid(s, "shelfBackL", -2.6, 0.9, -4.15, 2.8, 1.9, 0.6);
    addSolid(s, "shelfBackR", 1.8, 0.9, -4.15, 2.8, 1.9, 0.6);
    addSolid(s, "counter", 2.5, 0.6, -1.4, 1.8, 1.2, 1.0);
  } else if (id === "executive-suite") {
    addSolid(s, "wallL", -5.9, 2.3, 0, 0.4, 4.6, 10.2);
    addSolid(s, "wallR", 5.9, 2.3, 0, 0.4, 4.6, 10.2);
    addSolid(s, "backWall", 0, 2.3, -4.9, 11.8, 4.6, 0.4);
    addSolid(s, "exec_desk", 0, 0.5, -1.65, 1.9, 1.0, 1.1);
    addSolid(s, "crt_tv", -2.95, 0.6, -2.55, 1.1, 1.2, 0.8);
  } else if (id === "courtroom") {
    addSolid(s, "backWall", 0, 2.4, -5.1, 12.6, 4.8, 0.4);
    addSolid(s, "sideL", -6.15, 2.4, 0, 0.4, 4.8, 10.6);
    addSolid(s, "judge_bench", 0, 0.8, -3.25, 3.8, 1.6, 2.1);
    addSolid(s, "counselL", -2.1, 0.5, -0.3, 1.4, 1.0, 1.0);
    addSolid(s, "counselR", 2.1, 0.5, -0.3, 1.4, 1.0, 1.0);
  } else if (id === "aerospace-lab") {
    addSolid(s, "backWall", 0, 2.3, -4.9, 12.2, 4.6, 0.4);
    addSolid(s, "sideL", -5.95, 2.3, 0, 0.4, 4.6, 10.2);
    addSolid(s, "deskL", -1.35, 0.5, -1.9, 1.85, 1.0, 1.0);
    addSolid(s, "deskR", 1.35, 0.6, -1.85, 1.85, 1.2, 1.0);
  } else if (id === "mission-control") {
    addSolid(s, "backWall", 0, 2.4, -5.2, 13.0, 4.8, 0.4);
    addSolid(s, "sideL", -6.35, 2.4, 0, 0.4, 4.8, 11.0);
    addSolid(s, "consoleMain", 0, 0.6, -1.75, 1.9, 1.2, 1.0);
    addSolid(s, "consoleSide", -2.45, 0.6, -2.15, 1.8, 1.2, 1.0);
  } else if (id === "launchpad") {
    addSolid(s, "padDeck", 0, 1.0, -4.2, 7.0, 2.0, 7.0);
  } else if (id === "wheat-paddock") {
    addSolid(s, "farmShed", -7.2, 1.8, -12.6, 4.4, 3.6, 3.6);
    addSolid(s, "waterTank", -10.5, 1.4, -12.2, 2.2, 2.8, 2.2);
    addSolid(s, "windmill", 7.8, 3.2, -13.2, 1.6, 6.4, 1.6);
  } else if (id === "workshop-den") {
    addSolid(s, "backWall", 0, 2.1, -4.35, 10.8, 4.2, 0.4);
    addSolid(s, "sideL", -5.25, 2.1, 0, 0.4, 4.2, 9.0);
    addSolid(s, "workbench", 0.3, 0.5, -1.8, 1.9, 1.0, 1.0);
    addSolid(s, "tv", -2.4, 0.6, -2.5, 1.1, 1.2, 0.8);
  }
  return s;
}

export function buildToonWorld(id: ToonWorldId, tod: Tod, customText?: ToonWorldCustomText): THREE.Group {
  const group = new THREE.Group();
  group.name = `toonworld:${id}`;
  group.add(createSkyDomeGroup(tod));

  if (id === "downtown-street") {
    group.add(buildDistantTowers());

    const road = new THREE.Mesh(
      new THREE.PlaneGeometry(80, 11.5),
      toonMat(LOOK_PREM.asphalt, { map: texAsphaltRoad(true, [9, 1]) })
    );
    road.rotation.x = -Math.PI / 2;
    road.position.set(0, 0, 2.2);
    road.receiveShadow = true;
    group.add(road);

    const walkN = new THREE.Mesh(
      new THREE.BoxGeometry(80, 0.14, 5.6),
      toonMat(LOOK_PREM.sidewalk, { map: texSidewalkPaving([16, 2]) })
    );
    walkN.position.set(0, 0.06, -5.8);
    walkN.receiveShadow = true;

    const walkS = new THREE.Mesh(
      new THREE.BoxGeometry(80, 0.14, 4.6),
      toonMat(LOOK_PREM.sidewalk, { map: texSidewalkPaving([16, 2]) })
    );
    walkS.position.set(0, 0.06, 9.8);
    walkS.receiveShadow = true;
    group.add(walkN, walkS);

    // Granite curb strips
    const curbMat = toonMat("#b2aca2");
    const curbN = new THREE.Mesh(new THREE.BoxGeometry(80, 0.16, 0.22), curbMat);
    curbN.position.set(0, 0.07, -3.05);
    const curbS = new THREE.Mesh(new THREE.BoxGeometry(80, 0.16, 0.22), curbMat);
    curbS.position.set(0, 0.07, 7.55);
    group.add(curbN, curbS);

    const stores = [
      { x: -23.0, w: 6.8, h: 8.2, d: 6.4, wall: "#e39a6e", brick: false, trim: "#f2e7d8", sign: "TAILOR", sub: "FINE SUITS", awn: "#2f7f86", seed: "s0", blade: "SUITS" },
      { x: -16.0, w: 6.4, h: 8.8, d: 6.5, wall: "#b55b48", brick: true, trim: "#e7d8c5", sign: "BOOK SHOP", sub: "EST. 1934", awn: "#2d6a4f", seed: "s1", blade: "BOOKS" },
      { x: -9.2, w: 6.8, h: 7.6, d: 6.5, wall: "#e8c49a", brick: false, trim: "#7c4c2f", sign: (!customText?.hidePromoSoda ? customText?.signA : undefined) ?? "CITY MARKET", sub: "FRESH GOODS", awn: "#d9252d", seed: "s2", blade: "MARKET" },
      { x: -2.0, w: 7.2, h: 9.8, d: 6.8, wall: "#965043", brick: true, trim: "#f2e7d8", sign: (customText?.hidePromoSoda ? customText?.signA : undefined) ?? "METRO DINER", sub: customText?.signSub ?? (customText?.hidePromoSoda ? "EST. 1902" : "OPEN LATE"), awn: "#1d4ed8", seed: "s3", blade: customText?.hidePromoSoda ? "1902" : "DINER" },
      { x: 5.4, w: 7.0, h: 8.4, d: 6.4, wall: "#e8b040", brick: false, trim: "#f0e5d6", sign: "CORNER BANK", sub: "TRUST", awn: "#b45309", seed: "s4", blade: "BANK" },
      { x: 12.8, w: 7.2, h: 9.4, d: 6.8, wall: "#6fb0bc", brick: false, trim: "#e6decb", sign: "MAJESTIC", sub: "CINEMA", awn: "#e11d48", seed: "s5", blade: "SHOW" },
      { x: 20.5, w: 7.4, h: 8.6, d: 6.6, wall: "#a86b4c", brick: true, trim: "#f2e7d8", sign: "PHARMACY", sub: "REMEDIES", awn: "#2f6f9a", seed: "s6", blade: "RX" },
    ];
    for (const s of stores) {
      group.add(
        buildStorefrontBuilding({
          x: s.x,
          z: -11.6,
          w: s.w,
          h: s.h,
          d: s.d,
          wallColor: s.wall,
          brick: s.brick,
          trimColor: s.trim,
          signTitle: s.sign,
          signSub: s.sub,
          awningColor: s.awn,
          seed: s.seed,
          blade: s.blade,
        })
      );
    }

    const oppStores = [
      { x: -20.5, w: 7.5, h: 9.0, d: 6, wall: "#b55b48", brick: true, trim: "#ebe0cf", sign: "MUSIC", awn: "#2f7f86", seed: "o0" },
      { x: -12, w: 8, h: 9.8, d: 6, wall: "#7a5b53", brick: true, trim: "#d6cab8", sign: "HARDWARE", awn: "#b91c1c", seed: "o1" },
      { x: 0, w: 9, h: 11.2, d: 6, wall: "#687a8c", brick: false, trim: "#dfe4ea", sign: "DAILY NEWS", awn: "#0f766e", seed: "o2" },
      { x: 12, w: 8, h: 8.8, d: 6, wall: "#e39a6e", brick: false, trim: "#ebe0cf", sign: "BAKERY", awn: "#d97706", seed: "o3" },
      { x: 21, w: 7.6, h: 9.2, d: 6, wall: "#c4ccd4", brick: false, trim: "#f2e7d8", sign: "OPTICS", awn: "#1d4ed8", seed: "o4" },
    ];
    for (const o of oppStores) {
      const ob = buildStorefrontBuilding({
        x: o.x,
        z: 14.8,
        w: o.w,
        h: o.h,
        d: o.d,
        wallColor: o.wall,
        brick: o.brick,
        trimColor: o.trim,
        signTitle: o.sign,
        awningColor: o.awn,
        seed: o.seed,
      });
      ob.rotation.y = Math.PI;
      group.add(ob);
    }

    const isDark = tod === "night" || tod === "workshop";
    for (const lx of [-13.5, -4.5, 4.5, 13.5]) {
      const lamp = createStreetLamp3D(isDark);
      lamp.position.set(lx, 0.13, -3.5);
      group.add(lamp);
    }
    for (const px of [-4.1, 2.8, 8.8]) {
      const pm = createParkingMeter3D();
      pm.position.set(px, 0.13, -3.35);
      group.add(pm);
    }
    for (const hx of [-11.2, 6.4]) {
      const hy = createHydrant3D(1.0);
      hy.position.set(hx, 0.13, -3.38);
      group.add(hy);
    }
    for (const bx of [-10.5, 9.6]) {
      const bn = createBench3D(0.95);
      bn.position.set(bx, 0.13, -7.85);
      group.add(bn);
    }
    for (const [tx, th, lc] of [
      [-15.8, 4.4, "#589e4e"],
      [-6.5, 4.0, "#68ab54"],
      [4.2, 4.6, "#4d9146"],
      [10.8, 4.1, "#72b058"],
      [-21.2, 4.2, "#589e4e"],
      [18.2, 4.4, "#68ab54"],
    ] as [number, number, string][]) {
      const tree = createParkTree3D(th, lc);
      tree.position.set(tx, 0.13, -3.85);
      group.add(tree);
    }

    const car1 = createRetroCar3D("#3b75c4");
    car1.rotation.y = Math.PI / 2;
    car1.position.set(-8.6, 0, -1.3);
    const car2 = createRetroCar3D("#c83e37");
    car2.rotation.y = -Math.PI / 2;
    car2.position.set(6.2, 0, 5.2);
    group.add(car1, car2);

    if (!customText?.hidePromoSoda) {
      const table = createCafeTable3D({ scale: 0.96, canBrand: "FIZZ" });
      table.position.set(-2.2, 0.13, -6.1);
      const sixPack = createSodaSixPack3D({ brand: "FIZZ" });
      sixPack.position.set(-2.35, 0.9, -6.0);
      const cart = createShoppingCart3D(1.0);
      cart.position.set(-0.6, 0.13, -5.2);
      cart.rotation.y = 0.65;
      group.add(table, sixPack, cart);
    }
  } else if (id === "corner-store") {
    const street = new THREE.Mesh(
      new THREE.PlaneGeometry(36, 18),
      toonMat(LOOK_PREM.asphalt, { map: texAsphaltRoad(false, [5, 2]) })
    );
    street.rotation.x = -Math.PI / 2;
    street.position.set(0, -0.02, 8.8);
    street.receiveShadow = true;
    const carOut = createRetroCar3D("#2f6db8");
    carOut.rotation.y = Math.PI / 2;
    carOut.position.set(-2.4, 0, 7.6);
    const treeOut = createParkTree3D(4.2, "#5b9e4f");
    treeOut.position.set(4.5, 0, 6.2);
    group.add(street, carOut, treeOut);

    const floor = new THREE.Mesh(
      new THREE.BoxGeometry(11.6, 0.14, 9.6),
      toonMat("#ffffff", { map: texCheckerTile("#efe6d5", "#353f52", 6, [4, 4]) })
    );
    floor.position.set(0, -0.07, 0);
    floor.receiveShadow = true;
    group.add(floor);

    const wallMat = toonMat("#f0dec4", { map: texBrickWall("#d99a74", "#ebd8c3", "store", [3, 2]) });
    const wainscot = toonMat("#4d7564");
    const molding = toonMat("#f5ead8");
    const backWall = new THREE.Mesh(new THREE.BoxGeometry(11.6, 4.4, 0.28), wallMat);
    backWall.position.set(0, 2.2, -4.7);
    const backDado = new THREE.Mesh(new THREE.BoxGeometry(11.5, 1.25, 0.32), wainscot);
    backDado.position.set(0, 0.62, -4.68);
    const chairRail = new THREE.Mesh(new THREE.BoxGeometry(11.5, 0.1, 0.36), molding);
    chairRail.position.set(0, 1.28, -4.66);
    const leftWall = new THREE.Mesh(new THREE.BoxGeometry(0.28, 4.4, 9.6), wallMat);
    leftWall.position.set(-5.7, 2.2, 0);
    group.add(backWall, backDado, chairRail, leftWall);

    const shelfBackL = createStoreShelf3D(2.8);
    shelfBackL.position.set(-2.6, 0, -4.25);
    const shelfBackR = createStoreShelf3D(2.8);
    shelfBackR.position.set(1.8, 0, -4.25);
    const shelfAisle = createStoreShelf3D(3.2);
    shelfAisle.rotation.y = Math.PI / 2;
    shelfAisle.position.set(-4.35, 0, -1.0);
    group.add(shelfBackL, shelfBackR, shelfAisle);

    const counter = createDetailedDesk3D({ woodColor: "#9c6842", nameplate: customText?.deskPlate ?? "CASHIER", withLamp: false });
    counter.position.set(2.5, 0, -1.4);
    counter.rotation.y = -0.35;
    const promoSix = createSodaSixPack3D({ brand: "FIZZ", scale: 1.25 });
    promoSix.position.set(2.15, 0.8, -1.05);
    const promoCan = createSodaCan3D({ brand: "FIZZ", scale: 1.55 });
    promoCan.position.set(2.75, 0.8, -1.18);
    group.add(counter, promoSix, promoCan);

    const cart = createShoppingCart3D(1.0);
    cart.position.set(-0.75, 0, 0.4);
    cart.rotation.y = 0.55;
    group.add(cart);

    const clock = createWallClock3D(0.36);
    clock.position.set(-0.3, 3.05, -4.5);
    group.add(clock);
    tagWorldShadows(group);
  } else if (id === "executive-suite") {
    const floor = new THREE.Mesh(
      new THREE.BoxGeometry(12.2, 0.14, 15.6),
      toonMat("#ffffff", { map: texWoodPlanks("#b47d50", "#8e5c36", "exec", [3, 4]) })
    );
    floor.position.set(0, -0.07, 1.8);
    floor.receiveShadow = true;
    const rug = new THREE.Mesh(new RoundedBoxGeometry(5.6, 0.025, 4.2, 2, 0.01), toonMat("#a4424c"));
    rug.position.set(0, 0.01, -0.4);
    rug.receiveShadow = true;
    group.add(floor, rug);

    const wallMat = toonMat("#e8c49a");
    const mahogany = toonMat("#7a4a2c", { gloss: 0.25 });
    const trim = toonMat("#f5ead8");
    const wallL = new THREE.Mesh(new THREE.BoxGeometry(0.3, 4.6, 18.0), wallMat);
    wallL.position.set(-5.9, 2.3, 3.5);
    const wallR = wallL.clone();
    wallR.position.x = 5.9;
    const dadoL = new THREE.Mesh(new THREE.BoxGeometry(0.34, 1.05, 17.8), mahogany);
    dadoL.position.set(-5.88, 0.52, 3.5);
    const dadoR = dadoL.clone();
    dadoR.position.x = 5.88;
    const backPillarL = new THREE.Mesh(new THREE.BoxGeometry(3.2, 4.6, 0.3), wallMat);
    backPillarL.position.set(-4.3, 2.3, -4.9);
    const backPillarR = backPillarL.clone();
    backPillarR.position.x = 4.3;
    const backHeader = new THREE.Mesh(new THREE.BoxGeometry(11.8, 1.0, 0.3), wallMat);
    backHeader.position.set(0, 4.1, -4.9);
    const crown = new THREE.Mesh(new THREE.BoxGeometry(11.9, 0.18, 0.42), trim);
    crown.position.set(0, 4.5, -4.85);
    const backSill = new THREE.Mesh(new THREE.BoxGeometry(11.8, 0.98, 0.38), mahogany);
    backSill.position.set(0, 0.49, -4.9);
    // Enclosed plaster & coffered wood-beam ceiling extending past wide camera pull-backs
    const ceiling = new THREE.Mesh(new THREE.BoxGeometry(12.6, 0.22, 18.4), toonMat("#f4e8d6"));
    ceiling.position.set(0, 4.68, 3.5);
    group.add(ceiling);
    for (const bz of [-3.2, -0.8, 1.6, 4.0, 6.4, 8.8]) {
      const beam = new THREE.Mesh(new THREE.BoxGeometry(11.8, 0.16, 0.24), mahogany);
      beam.position.set(0, 4.52, bz);
      group.add(beam);
    }
    // Window mullions framing city skyline
    for (const mx of [-1.45, 0, 1.45]) {
      const mul = new THREE.Mesh(new THREE.BoxGeometry(0.1, 2.8, 0.14), trim);
      mul.position.set(mx, 2.35, -4.9);
      group.add(mul);
    }
    group.add(wallL, wallR, dadoL, dadoR, backPillarL, backPillarR, backHeader, crown, backSill);

    for (const [tx, tz, tw, th, tc] of [
      [-5.2, -14, 3.2, 12, "#8ca3c7"],
      [-0.6, -16, 3.6, 14, "#7992b8"],
      [4.2, -13, 3.0, 11, "#9cb2d4"],
    ] as [number, number, number, number, string][]) {
      const twr = new THREE.Mesh(new THREE.BoxGeometry(tw, th, tw), toonMat(tc, { emissive: tc, emissiveIntensity: 0.22 }));
      twr.position.set(tx, th * 0.5 - 1.5, tz);
      group.add(twr);
    }

    const desk = createDetailedDesk3D({ woodColor: "#9e633d", nameplate: customText?.deskPlate ?? "CHIEF EXEC", scale: 1.05 });
    desk.position.set(0, 0, -1.65);
    const catalog = createOpenBook3D({ leftTitle: customText?.bookLeft ?? "7M PTS", rightTitle: customText?.bookRight ?? "HARRIER JET", accent: "#e0312d", scale: 1.05 });
    catalog.position.set(-0.44, 0.84, -1.36);
    const brief = createBriefcase3D(1.0);
    brief.position.set(1.25, 0, -1.2);
    brief.rotation.y = -0.35;
    group.add(desk, catalog, brief);
    if (!customText?.hidePromoSoda) {
      const can = createSodaCan3D({ brand: "FIZZ", primaryColor: "#1352b5", accentColor: "#e12d39", scale: 1.45 });
      can.position.set(0.32, 0.84, -1.35);
      const check = createCheckSlip3D("JOHN L.", "\$700,000.00", 1.1);
      check.position.set(-0.02, 0.845, -1.14);
      group.add(can, check);
    }
    const tv = createCRTConsole3D({ headline: customText?.tvHeadline ?? "SPECIAL PRIZE", subline: customText?.tvSub ?? "COLLECT 7,000,000 PTS", scale: 1.05 });
    tv.position.set(-2.95, 0, -2.55);
    tv.rotation.y = 0.52;
    const shelf = createStoreShelf3D(2.2);
    shelf.position.set(3.4, 0, -4.35);
    const clock = createWallClock3D(0.38);
    clock.position.set(-4.2, 3.0, -4.7);
    group.add(tv, shelf, clock);
    tagWorldShadows(group);
  } else if (id === "courtroom") {
    const floor = new THREE.Mesh(
      new THREE.BoxGeometry(12.6, 0.14, 10.6),
      toonMat("#ffffff", { map: texWoodPlanks("#92603b", "#6f4427", "court", [3, 3]) })
    );
    floor.position.y = -0.07;
    floor.receiveShadow = true;
    group.add(floor);

    const panelMat = toonMat("#6c3e24", { gloss: 0.22 });
    const plaster = toonMat("#e8c49a");
    const trim = toonMat("#f5ead8");
    const backWall = new THREE.Mesh(new THREE.BoxGeometry(12.6, 4.8, 0.3), plaster);
    backWall.position.set(0, 2.4, -5.1);
    const woodBack = new THREE.Mesh(new THREE.BoxGeometry(12.4, 2.3, 0.34), panelMat);
    woodBack.position.set(0, 1.15, -5.06);
    const chairRail = new THREE.Mesh(new THREE.BoxGeometry(12.4, 0.12, 0.38), trim);
    chairRail.position.set(0, 2.32, -5.04);
    const sideL = new THREE.Mesh(new THREE.BoxGeometry(0.3, 4.8, 18.0), plaster);
    sideL.position.set(-6.15, 2.4, 3.5);
    const sideR = new THREE.Mesh(new THREE.BoxGeometry(0.3, 4.8, 18.0), plaster);
    sideR.position.set(6.15, 2.4, 3.5);
    const woodSideL = new THREE.Mesh(new THREE.BoxGeometry(0.34, 2.3, 17.8), panelMat);
    woodSideL.position.set(-6.11, 1.15, 3.5);
    const woodSideR = woodSideL.clone();
    woodSideR.position.x = 6.11;
    // Enclosed coffered Parliament ceiling + crown molding extending past wide camera pull-backs
    const ceiling = new THREE.Mesh(new THREE.BoxGeometry(13.0, 0.22, 18.6), toonMat("#f2e3cc"));
    ceiling.position.set(0, 4.85, 3.5);
    const crownBack = new THREE.Mesh(new THREE.BoxGeometry(12.5, 0.16, 0.42), trim);
    crownBack.position.set(0, 4.72, -4.98);
    group.add(sideR, woodSideL, woodSideR, ceiling, crownBack);
    for (const bz of [-3.4, -1.0, 1.4, 3.8, 6.2, 8.6]) {
      const beam = new THREE.Mesh(new THREE.BoxGeometry(12.2, 0.18, 0.28), panelMat);
      beam.position.set(0, 4.68, bz);
      group.add(beam);
    }
    const plaque = new THREE.Mesh(
      new RoundedBoxGeometry(2.35, 0.84, 0.12, 2, 0.03),
      toonMat("#ffffff", {
        map: texShopSign(
          customText?.signA ?? "HIGH COURT",
          customText?.signSub ?? "MUNICIPAL BENCH",
          "#1b2845",
          "#fcf7ea",
          "#eab308"
        ),
      })
    );
    plaque.position.set(0, 3.05, -4.92);
    group.add(backWall, woodBack, chairRail, sideL, plaque);

    const dais = new THREE.Mesh(new RoundedBoxGeometry(3.8, 0.36, 2.1, 2, 0.04), panelMat);
    dais.position.set(0, 0.18, -3.45);
    const bench = createDetailedDesk3D({ woodColor: "#5c331b", nameplate: customText?.deskPlate ?? "HONORABLE COURT", scale: 1.25 });
    bench.position.set(0, 0.36, -3.2);
    const gavel = createGavel3D(1.3);
    gavel.position.set(-0.48, 1.38, -2.9);
    group.add(dais, bench, gavel);

    const tblL = createCafeTable3D({ scale: 1.02, withChairs: false, canBrand: customText?.hidePromoSoda ? "" : "FIZZ" });
    tblL.position.set(-2.1, 0, -0.3);
    const bookL = createOpenBook3D({ leftTitle: customText?.bookLeft ?? "CASE BRIEF", rightTitle: customText?.bookRight ?? "EXHIBIT A", accent: "#2563eb" });
    bookL.position.set(-2.25, 0.77, -0.22);
    const briefL = createBriefcase3D(0.95);
    briefL.position.set(-2.95, 0, -0.2);

    const tblR = createCafeTable3D({ scale: 1.02, withChairs: false, canBrand: customText?.hidePromoSoda ? "" : "COLA" });
    tblR.position.set(2.1, 0, -0.3);
    group.add(tblL, bookL, briefL, tblR);
    if (!customText?.hidePromoSoda) {
      const checkR = createCheckSlip3D("CLAIMANT", "\$700,000.00", 1.2);
      checkR.position.set(1.95, 0.77, -0.2);
      group.add(checkR);
    }
    tagWorldShadows(group);
  } else if (id === "mars-space") {
    const planet = createMarsPlanet3D(5.8);
    planet.position.set(1.2, -3.9, -7.2);
    group.add(planet);

    const safeArc = new THREE.Mesh(
      new THREE.TorusGeometry(6.35, 0.032, 8, 64, Math.PI * 0.68),
      new THREE.MeshBasicMaterial({ color: "#38e89e", transparent: true, opacity: 0.72 })
    );
    safeArc.position.copy(planet.position);
    safeArc.rotation.z = Math.PI * 0.16;
    safeArc.layers.set(NOINK);
    const dangerArc = new THREE.Mesh(
      new THREE.TorusGeometry(6.02, 0.035, 8, 64, Math.PI * 0.68),
      new THREE.MeshBasicMaterial({ color: "#ff4d4f", transparent: true, opacity: 0.85 })
    );
    dangerArc.position.copy(planet.position);
    dangerArc.rotation.z = Math.PI * 0.16;
    dangerArc.layers.set(NOINK);
    const probe = createMarsProbe3D(1.12);
    probe.position.set(0, 1.25, -0.2);
    probe.rotation.set(0.18, -0.45, -0.22);
    group.add(safeArc, dangerArc, probe);
  } else if (id === "aerospace-lab") {
    const floor = new THREE.Mesh(
      new THREE.BoxGeometry(12.2, 0.14, 10.2),
      toonMat("#ffffff", { map: texCheckerTile("#dfe3e8", "#c2c9d4", 6, [4, 4]) })
    );
    floor.position.y = -0.07;
    floor.receiveShadow = true;
    group.add(floor);

    const wallMat = toonMat("#e8c49a");
    const dadoMat = toonMat("#4a668c");
    const backWallL = new THREE.Mesh(new THREE.BoxGeometry(4.0, 4.6, 0.3), wallMat);
    backWallL.position.set(-4.1, 2.3, -4.9);
    const backWallR = backWallL.clone();
    backWallR.position.x = 4.1;
    const backTop = new THREE.Mesh(new THREE.BoxGeometry(12.2, 1.0, 0.3), wallMat);
    backTop.position.set(0, 4.1, -4.9);
    const backSill = new THREE.Mesh(new THREE.BoxGeometry(12.2, 1.05, 0.34), dadoMat);
    backSill.position.set(0, 0.52, -4.9);
    const sideL = new THREE.Mesh(new THREE.BoxGeometry(0.3, 4.6, 10.2), wallMat);
    sideL.position.set(-5.95, 2.3, 0);
    group.add(backWallL, backWallR, backTop, backSill, sideL);

    const rocketOut = createLaunchRocket3D(0.85);
    rocketOut.position.set(0.2, -1.8, -11.5);
    group.add(rocketOut);

    const deskL = createDetailedDesk3D({ woodColor: "#a66c42", nameplate: customText?.deskPlate ?? "DENVER ENG", scale: 1.0 });
    deskL.position.set(-1.35, 0, -1.9);
    const deskR = createMissionConsole3D({ headline: customText?.tvHeadline ?? "POUND-SEC (lb-s)", subline: customText?.tvSub ?? "UNLABELED OUTPUT", mode: customText?.teleMode ?? "warn", scale: 0.96 });
    deskR.position.set(1.35, 0, -1.85);
    const bp = createBlueprintScroll3D(customText?.bpTitle ?? "SPEC: METRIC (N-s)", customText?.bpSub ?? "CONTRACT REQUIREMENT", 1.15);
    bp.position.set(-1.35, 0.81, -1.78);
    bp.rotation.y = 0.08;
    const probeModel = createMarsProbe3D(0.35);
    probeModel.position.set(-2.05, 1.05, -1.95);
    const shelf = createStoreShelf3D(2.2);
    shelf.position.set(-4.35, 0, -4.35);
    const clock = createWallClock3D(0.36);
    clock.position.set(-4.2, 3.1, -4.7);
    group.add(deskL, deskR, bp, probeModel, shelf, clock);
    tagWorldShadows(group);
  } else if (id === "mission-control") {
    const floor = new THREE.Mesh(
      new THREE.BoxGeometry(13.0, 0.14, 11.0),
      toonMat("#ffffff", { map: texCheckerTile("#3d475c", "#323b4d", 6, [4, 4]) })
    );
    floor.position.y = -0.07;
    floor.receiveShadow = true;
    group.add(floor);

    const wallMat = toonMat("#4d5972");
    const backWall = new THREE.Mesh(new THREE.BoxGeometry(13.0, 4.8, 0.3), wallMat);
    backWall.position.set(0, 2.4, -5.2);
    const sideL = new THREE.Mesh(new THREE.BoxGeometry(0.3, 4.8, 11.0), wallMat);
    sideL.position.set(-6.35, 2.4, 0);
    group.add(backWall, sideL);

    const boardFrame = new THREE.Mesh(new RoundedBoxGeometry(4.8, 2.35, 0.16, 3, 0.04), toonMat("#1b2232"));
    boardFrame.position.set(0, 2.85, -4.95);
    const boardScr = new THREE.Mesh(
      new THREE.PlaneGeometry(4.45, 2.0),
      new THREE.MeshBasicMaterial({ map: texTelemetryScreen(customText?.tvHeadline ?? "ORBIT: 226 KM", customText?.tvSub ?? "JPL NAVIGATION", customText?.teleMode ?? "nominal") })
    );
    boardScr.position.set(0, 2.85, -4.85);
    group.add(boardFrame, boardScr);

    const consoleMain = createMissionConsole3D({ headline: customText?.tvHeadline ?? "ORBIT: 226 KM", subline: customText?.tvSub ?? "NEWTON-SECONDS", mode: customText?.teleMode ?? "nominal", scale: 1.05 });
    consoleMain.position.set(0, 0, -1.75);
    const consoleSide = createMissionConsole3D({ headline: customText?.bpTitle ?? "THRUST TELEMETRY", subline: customText?.bpSub ?? "TRACKING", mode: customText?.teleMode ?? "nominal", scale: 0.92 });
    consoleSide.position.set(-2.45, 0, -2.15);
    consoleSide.rotation.y = 0.28;

    const siren = createSirenBeacon3D(!!customText?.alarmRed, 1.35);
    siren.position.set(0.75, 0.8, -1.55);
    const clock = createWallClock3D(0.38);
    clock.position.set(-4.2, 3.2, -4.98);
    group.add(consoleMain, consoleSide, siren, clock);
    tagWorldShadows(group);
  } else if (id === "launchpad") {
    const apron = new THREE.Mesh(
      new THREE.PlaneGeometry(58, 58),
      toonMat(LOOK_PREM.sidewalk, { map: texSidewalkPaving([12, 12]) })
    );
    apron.rotation.x = -Math.PI / 2;
    apron.receiveShadow = true;
    const padDeck = new THREE.Mesh(new RoundedBoxGeometry(6.8, 0.45, 6.8, 2, 0.08), toonMat("#8a929e"));
    padDeck.position.set(0, 0.22, -4.2);
    const tower = new THREE.Mesh(new RoundedBoxGeometry(1.5, 9.2, 1.5, 2, 0.06), toonMat("#c94332"));
    tower.position.set(-2.1, 4.6, -4.2);
    const arm = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.26, 0.36), toonMat("#c94332"));
    arm.position.set(-0.9, 6.2, -4.2);
    const rocket = createLaunchRocket3D(1.0);
    rocket.position.set(0.1, 0.45, -4.2);
    group.add(apron, padDeck, tower, arm, rocket);
    for (const [tx, tz] of [[-8.5, -9.0], [7.8, -8.5], [11.2, -4.0]]) {
      const tr = createParkTree3D(4.0, "#4f944a");
      tr.position.set(tx, 0, tz);
      group.add(tr);
    }
    tagWorldShadows(group);
  } else if (id === "wheat-paddock") {
    // Western Australian Wheatbelt Outback paddock: red-ochre dirt, distant mesas, corrugated shed, rainwater tank, windmill, eucalyptus & wheat rows
    const earth = new THREE.Mesh(
      new THREE.PlaneGeometry(110, 110),
      toonMat("#ffffff", { map: texOutbackDirt([18, 18], "wa_dirt") })
    );
    earth.rotation.x = -Math.PI / 2;
    earth.receiveShadow = true;
    group.add(earth);

    // Subtle worn wagon/truck track strip through central paddock
    const track = new THREE.Mesh(
      new THREE.PlaneGeometry(46, 4.2),
      toonMat("#b6723f", { map: texOutbackDirt([10, 2], "wa_track") })
    );
    track.rotation.x = -Math.PI / 2;
    track.position.set(0, 0.006, -1.5);
    track.receiveShadow = true;
    group.add(track);

    // Distant rolling ochre hills & Outback ridges closing the horizon
    for (const [mx, mz, rx, ry, rz, mc] of [
      [-32, -32, 16, 3.6, 8, "#cfa078"],
      [-12, -36, 20, 4.4, 9, "#c6926a"],
      [14, -34, 18, 4.0, 8, "#d4a47c"],
      [34, -30, 15, 3.2, 7, "#c9956e"],
      [-36, 20, 18, 3.6, 8, "#cca07a"],
      [36, 20, 18, 3.6, 8, "#cca07a"],
    ] as [number, number, number, number, number, string][]) {
      const hill = new THREE.Mesh(new THREE.SphereGeometry(1, 18, 12), toonMat(mc));
      hill.scale.set(rx, ry, rz);
      hill.position.set(mx, -0.4, mz);
      group.add(hill);
    }

    // Corrugated iron farm shed + pitched roof + CAMPION WHEATBELT sign
    const ironMat = toonMat("#ffffff", { map: texCorrugatedIron("#98a2ad", "shed", [3, 2]), gloss: 0.35 });
    const roofMat = toonMat("#ffffff", { map: texCorrugatedIron("#b0563c", "roof", [3, 2]), gloss: 0.3 });
    const timberMat = toonMat("#6f492c");
    const shedGroup = new THREE.Group();
    shedGroup.position.set(-7.2, 0, -12.6);
    const shedBody = new THREE.Mesh(new THREE.BoxGeometry(4.2, 2.7, 3.4), ironMat);
    shedBody.position.y = 1.35;
    const roofL = new THREE.Mesh(new THREE.BoxGeometry(4.6, 0.14, 2.1), roofMat);
    roofL.position.set(0, 3.02, -0.82);
    roofL.rotation.x = -0.34;
    const roofR = new THREE.Mesh(new THREE.BoxGeometry(4.6, 0.14, 2.1), roofMat);
    roofR.position.set(0, 3.02, 0.82);
    roofR.rotation.x = 0.34;
    const shedDoor = new THREE.Mesh(new RoundedBoxGeometry(1.3, 2.0, 0.12, 2, 0.02), timberMat);
    shedDoor.position.set(0, 1.0, 1.72);
    const shedSign = new THREE.Mesh(
      new RoundedBoxGeometry(2.6, 0.56, 0.08, 2, 0.02),
      toonMat("#ffffff", { map: texShopSign(customText?.signA ?? "CAMPION", customText?.signSub ?? "WHEATBELT 1932", "#4e331f", "#fcf6e8", "#eab308") })
    );
    shedSign.position.set(0, 2.38, 1.74);
    shedGroup.add(shedBody, roofL, roofR, shedDoor, shedSign);
    group.add(shedGroup);

    // Cylindrical corrugated rainwater tank beside shed
    const tank = new THREE.Mesh(
      new THREE.CylinderGeometry(1.02, 1.02, 2.35, 18),
      toonMat("#ffffff", { map: texCorrugatedIron("#a6b0ba", "tank", [4, 2]), gloss: 0.4 })
    );
    tank.position.set(-10.5, 1.18, -12.2);
    const tankCap = new THREE.Mesh(new THREE.ConeGeometry(1.08, 0.42, 18), roofMat);
    tankCap.position.set(-10.5, 2.55, -12.2);
    group.add(tank, tankCap);

    // Outback lattice farm windmill
    const wm = new THREE.Group();
    wm.position.set(7.8, 0, -13.2);
    const steelMat = toonMat("#555f6b", { gloss: 0.55 });
    for (const [lx, lz, rz, rx] of [
      [-0.45, -0.45, -0.07, 0.07],
      [0.45, -0.45, 0.07, 0.07],
      [-0.45, 0.45, -0.07, -0.07],
      [0.45, 0.45, 0.07, -0.07],
    ] as [number, number, number, number][]) {
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.07, 6.2, 6), steelMat);
      leg.position.set(lx, 3.05, lz);
      leg.rotation.set(rx, 0, rz);
      wm.add(leg);
    }
    const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, 0.35, 10), steelMat);
    hub.rotation.x = Math.PI / 2;
    hub.position.set(0, 6.05, 0.15);
    const rotorRing = new THREE.Mesh(new THREE.TorusGeometry(1.05, 0.04, 6, 18), steelMat);
    rotorRing.position.set(0, 6.05, 0.28);
    wm.add(hub, rotorRing);
    for (let b = 0; b < 8; b++) {
      const blade = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.92, 0.03), toonMat("#cad3de", { gloss: 0.6 }));
      const a = (b / 8) * Math.PI * 2;
      blade.position.set(Math.cos(a) * 0.56, 6.05 + Math.sin(a) * 0.56, 0.28);
      blade.rotation.z = a + 0.35;
      wm.add(blade);
    }
    group.add(wm);

    // Eucalyptus / gum trees framing outer paddock
    for (const [tx, tz, th, lc] of [
      [-13.8, -9.8, 5.2, "#6a8a4b"],
      [-2.2, -13.5, 4.6, "#5a7a42"],
      [11.8, -10.5, 5.0, "#709052"],
      [15.2, -3.5, 4.8, "#628246"],
      [-15.5, 2.5, 4.6, "#6b8b4d"],
      [14.5, 8.5, 4.5, "#5c7c44"],
    ] as [number, number, number, string][]) {
      const tree = createParkTree3D(th, lc);
      tree.position.set(tx, 0, tz);
      group.add(tree);
    }

    // Rear timber fence line & surrounding golden wheat field blocks
    for (const fx of [-6.8, -4.5, -2.2, 0.1, 2.4, 4.7, 7.0]) {
      const fnc = createTimberFence3D({ broken: fx === 0.1 || fx === 2.4, scale: 1.0 });
      fnc.position.set(fx, 0, -9.2);
      group.add(fnc);
    }
    for (const [wx, wz, tramp] of [
      [-6.8, -7.8, false],
      [-5.2, -7.2, false],
      [-3.4, -7.4, false],
      [-5.8, -5.8, false],
      [-3.8, -5.6, true],
      [-5.2, -4.0, true],
      [-3.6, -3.8, false],
      [-6.4, -2.4, false],
      [-4.6, -2.0, false],
      [3.4, -7.6, false],
      [5.2, -7.2, false],
      [6.8, -7.6, false],
      [3.8, -5.8, true],
      [5.6, -5.6, false],
      [4.2, -4.0, true],
      [5.9, -3.6, false],
      [4.4, -2.0, false],
      [6.4, -1.8, false],
      [-7.4, -4.6, false],
      [7.4, -4.8, false],
    ] as [number, number, boolean][]) {
      const wp = createWheatPatch3D({ trampled: tramp, scale: 1.45 });
      wp.position.set(wx, 0, wz);
      group.add(wp);
    }
    tagWorldShadows(group);
  } else {
    // workshop-den: cozy lamp-lit craftsman workshop with brick wall, wood wainscoting, street window & shelves
    const floor = new THREE.Mesh(
      new THREE.BoxGeometry(11.4, 0.14, 9.6),
      toonMat("#ffffff", { map: texCheckerTile("#8e7f74", "#6e625a", 5, [3, 3]) })
    );
    floor.position.y = -0.07;
    floor.receiveShadow = true;
    group.add(floor);

    const wallMat = toonMat("#ffffff", { map: texBrickWall("#8e5b49", "#c8b6a8", "ws", [3, 2]) });
    const dadoMat = toonMat("#5d3e2a", { gloss: 0.2 });
    const trim = toonMat("#e6d8c4");
    const backWallL = new THREE.Mesh(new THREE.BoxGeometry(3.8, 4.4, 0.28), wallMat);
    backWallL.position.set(-3.8, 2.2, -4.35);
    const backWallR = new THREE.Mesh(new THREE.BoxGeometry(3.8, 4.4, 0.28), wallMat);
    backWallR.position.set(3.8, 2.2, -4.35);
    const backTop = new THREE.Mesh(new THREE.BoxGeometry(11.4, 1.1, 0.28), wallMat);
    backTop.position.set(0, 3.85, -4.35);
    const backSill = new THREE.Mesh(new THREE.BoxGeometry(11.4, 1.05, 0.34), dadoMat);
    backSill.position.set(0, 0.52, -4.35);
    const rail = new THREE.Mesh(new THREE.BoxGeometry(11.4, 0.1, 0.38), trim);
    rail.position.set(0, 1.06, -4.33);
    const sideL = new THREE.Mesh(new THREE.BoxGeometry(0.28, 4.4, 9.6), wallMat);
    sideL.position.set(-5.55, 2.2, 0);
    const sideDado = new THREE.Mesh(new THREE.BoxGeometry(0.34, 1.05, 9.6), dadoMat);
    sideDado.position.set(-5.53, 0.52, 0);
    group.add(backWallL, backWallR, backTop, backSill, rail, sideL, sideDado);

    // Distant twilight city silhouette outside the workshop rear window
    for (const [tx, tz, tw, th, tc] of [[-2.4, -12, 2.6, 8, "#4b5a82"], [0.8, -14, 3.0, 10, "#3b4768"], [3.6, -11, 2.4, 7, "#52638f"]] as [number, number, number, number, string][]) {
      const twr = new THREE.Mesh(new THREE.BoxGeometry(tw, th, tw), toonMat(tc));
      twr.position.set(tx, th * 0.5 - 1.2, tz);
      group.add(twr);
    }

    const workbench = createDetailedDesk3D({ woodColor: "#8b5e3c", nameplate: customText?.deskPlate ?? "WORKBENCH", scale: 1.05 });
    workbench.position.set(0.3, 0, -1.8);
    const tv = createCRTConsole3D({ headline: customText?.tvHeadline ?? "LIVE AD", subline: customText?.tvSub ?? "WIN TODAY", scale: 0.92 });
    tv.position.set(-2.4, 0, -2.5);
    tv.rotation.y = 0.45;
    const openCatalog = createOpenBook3D({ leftTitle: customText?.bookLeft ?? "RULES", rightTitle: customText?.bookRight ?? "PRIZE", accent: "#d9252d" });
    openCatalog.position.set(0.62, 0.84, -1.48);
    const shelf = createStoreShelf3D(2.2);
    shelf.position.set(3.4, 0, -3.85);
    const clock = createWallClock3D(0.36);
    clock.position.set(-3.8, 2.9, -4.18);
    group.add(workbench, tv, openCatalog, shelf, clock);

    if (!customText?.hidePromoSoda) {
      const sixPack = createSodaSixPack3D({ brand: "FIZZ", scale: 1.15 });
      sixPack.position.set(0.05, 0.84, -1.45);
      group.add(sixPack);
    }
    tagWorldShadows(group);
  }

  return group;
}

export const ToonWorldEnvironment: React.FC<{
  world: ToonWorldId;
  tod: Tod;
  customText?: ToonWorldCustomText;
}> = ({ world, tod, customText }) => {
  const keyText = JSON.stringify(customText ?? {});
  const obj = useMemo(() => buildToonWorld(world, tod, customText), [world, tod, keyText]);
  return <primitive object={obj} />;
};
