// Upgraded layered blocky 3D sets, street furniture, nature, architecture,
// distant horizon skylines, props, and varied lively crowds.
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { buildBlockyActor, buildBlockyDog, buildTunnelRacer } from "./characters";
import {
  getAsphaltTexture,
  getAwningTexture,
  getBrickTexture,
  getChalkboardMenuTexture,
  getClipboardTexture,
  getCrayonWallTexture,
  getGrassTexture,
  getMonitorECGTexture,
  getShopSignTexture,
  getShopWindowTexture,
  getTileTexture,
  getTownSignTexture,
} from "./textures";
import {
  BLOCKY_T,
  BlockyBodyBuild,
  BlockyHairStyle,
  BlockyLightPreset,
  BlockyPoseName,
  BlockyPropSpec,
  BlockySetName,
  BlockySetOpts,
  BlockyShotSpec,
  BlockyTeamSpec,
  BlockyTopStyle,
  mulberry32,
} from "./tokens";

function addShadowFlags(obj: THREE.Object3D, cast = true, receive = true) {
  obj.traverse((c) => {
    if ((c as THREE.Mesh).isMesh) {
      c.castShadow = cast;
      c.receiveShadow = receive;
    }
  });
}

function buildPuffyCloud(seed: number, night = false): THREE.Group {
  const g = new THREE.Group();
  const rng = mulberry32(seed);
  const mat = new THREE.MeshStandardMaterial({
    color: night ? "#39445C" : "#F3F6FA",
    roughness: 0.92,
    metalness: 0,
  });
  const blobs: [number, number, number, number][] = [
    [0, 0, 0, 1.35],
    [-1.1, -0.15, 0.1, 1.0],
    [1.15, -0.12, -0.1, 1.05],
    [-0.55, 0.35, 0.15, 0.95],
    [0.55, 0.3, -0.1, 0.9],
  ];
  for (const [bx, by, bz, r] of blobs) {
    const m = new THREE.Mesh(new THREE.SphereGeometry(r * (0.92 + rng() * 0.15), 14, 12), mat);
    m.scale.set(1.2, 0.62, 0.85);
    m.position.set(bx, by, bz);
    g.add(m);
  }
  return g;
}

function buildSkyClouds(t: number, light: BlockyLightPreset): THREE.Group {
  const grp = new THREE.Group();
  const isNight = light === "NIGHT";
  const baseClouds: [number, number, number, number][] = [
    [-11, 13.0, -28, 1.35],
    [0, 15.2, -32, 1.6],
    [10.5, 12.6, -29, 1.3],
    [-18, 14.5, -36, 1.5],
    [18, 14.0, -35, 1.45],
    [-4, 17.0, -42, 1.8],
  ];
  baseClouds.forEach(([cx, cy, cz, sc], idx) => {
    const c = buildPuffyCloud(100 + idx * 31, isNight);
    c.position.set(cx + t * 0.08 * (idx % 2 === 0 ? 1 : -1), cy, cz);
    c.scale.setScalar(sc);
    grp.add(c);
  });
  return grp;
}

function buildBlobTree(seed: number, t = 0, blossom?: string): THREE.Group {
  const g = new THREE.Group();
  const rng = mulberry32(seed);
  const trunk = new THREE.Mesh(
    new RoundedBoxGeometry(0.92, 3.6, 0.92, 2, 0.08),
    new THREE.MeshStandardMaterial({ color: "#5C351E", roughness: 0.88 })
  );
  trunk.position.y = 1.8;
  g.add(trunk);

  // Small forked branch detail
  const branch = new THREE.Mesh(
    new RoundedBoxGeometry(0.38, 1.1, 0.38, 2, 0.05),
    new THREE.MeshStandardMaterial({ color: "#5C351E", roughness: 0.88 })
  );
  branch.position.set(0.45, 2.75, 0);
  branch.rotation.z = -0.6;
  g.add(branch);

  const leafColors = blossom
    ? [blossom, "#F5B8C8", "#E68BA4"]
    : ["#309E38", "#3BB844", "#278730", "#45C24D"];
  const crown = new THREE.Group();
  crown.rotation.z = Math.sin(t * 1.35 + seed) * 0.018;
  const puffs: [number, number, number, number][] = [
    [0, 4.4, 0, 1.75],
    [-1.12, 3.7, 0.42, 1.35],
    [1.12, 3.8, -0.32, 1.38],
    [0.2, 5.25, 0.2, 1.32],
  ];
  puffs.forEach(([x, y, z, r], i) => {
    const leaf = new THREE.Mesh(
      new THREE.SphereGeometry(r * (0.95 + rng() * 0.1), 14, 12),
      new THREE.MeshStandardMaterial({ color: leafColors[i % leafColors.length], roughness: 0.85 })
    );
    leaf.position.set(x, y, z);
    crown.add(leaf);
  });
  g.add(crown);
  addShadowFlags(g, true, true);
  return g;
}

function buildPineTree(seed: number, t = 0): THREE.Group {
  const g = new THREE.Group();
  const trunk = new THREE.Mesh(
    new THREE.CylinderGeometry(0.32, 0.42, 2.0, 8),
    new THREE.MeshStandardMaterial({ color: "#5A3620", roughness: 0.88 })
  );
  trunk.position.y = 1.0;
  g.add(trunk);

  const foliage = new THREE.Group();
  foliage.rotation.z = Math.sin(t * 1.4 + seed) * 0.016;
  const tiers: [number, number, number, string][] = [
    [2.5, 1.9, 2.2, "#247A36"],
    [3.8, 1.5, 1.9, "#2B8C3F"],
    [4.95, 1.1, 1.5, "#34A149"],
  ];
  for (const [cy, rad, h, col] of tiers) {
    const cone = new THREE.Mesh(
      new THREE.ConeGeometry(rad, h, 8),
      new THREE.MeshStandardMaterial({ color: col, roughness: 0.84 })
    );
    cone.position.y = cy;
    foliage.add(cone);
  }
  g.add(foliage);
  addShadowFlags(g, true, true);
  return g;
}

function buildFlowerPlanter(colorA = "#E85D75", colorB = "#F5D042"): THREE.Group {
  const g = new THREE.Group();
  const box = new THREE.Mesh(
    new RoundedBoxGeometry(2.1, 0.65, 0.95, 2, 0.06),
    new THREE.MeshStandardMaterial({ color: "#B8845A", roughness: 0.8 })
  );
  box.position.y = 0.325;
  g.add(box);
  const rim = new THREE.Mesh(
    new RoundedBoxGeometry(2.24, 0.14, 1.08, 2, 0.03),
    new THREE.MeshStandardMaterial({ color: "#D6DCE2", roughness: 0.72 })
  );
  rim.position.y = 0.64;
  g.add(rim);
  const shrub = new THREE.Mesh(
    new RoundedBoxGeometry(1.9, 0.42, 0.76, 2, 0.12),
    new THREE.MeshStandardMaterial({ color: "#34A13E", roughness: 0.85 })
  );
  shrub.position.y = 0.78;
  g.add(shrub);
  for (let i = -2; i <= 2; i++) {
    const f = new THREE.Mesh(
      new THREE.SphereGeometry(0.14, 8, 8),
      new THREE.MeshStandardMaterial({ color: i % 2 === 0 ? colorA : colorB, roughness: 0.55 })
    );
    f.position.set(i * 0.36, 1.02, (i % 2 === 0 ? 1 : -1) * 0.14);
    g.add(f);
  }
  addShadowFlags(g, true, true);
  return g;
}

function buildStreetLamp(night = false, golden = false): THREE.Group {
  const g = new THREE.Group();
  const ironMat = new THREE.MeshStandardMaterial({ color: "#28303B", roughness: 0.5, metalness: 0.3 });
  const base = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.36, 0.5, 8), ironMat);
  base.position.y = 0.25;
  g.add(base);
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.15, 5.4, 8), ironMat);
  pole.position.y = 2.9;
  g.add(pole);
  const arm = new THREE.Mesh(new RoundedBoxGeometry(1.1, 0.12, 0.12, 2, 0.03), ironMat);
  arm.position.set(0.45, 5.45, 0);
  g.add(arm);

  const warmGlow = night || golden;
  const bulb = new THREE.Mesh(
    new THREE.SphereGeometry(0.28, 12, 10),
    new THREE.MeshStandardMaterial({
      color: warmGlow ? "#FFE594" : "#E8F0F5",
      emissive: warmGlow ? "#FFBD4A" : "#000000",
      emissiveIntensity: night ? 1.8 : golden ? 0.9 : 0,
      roughness: 0.25,
    })
  );
  bulb.position.set(0.92, 5.2, 0);
  g.add(bulb);

  const cap = new THREE.Mesh(new THREE.ConeGeometry(0.36, 0.25, 8), ironMat);
  cap.position.set(0.92, 5.48, 0);
  g.add(cap);

  addShadowFlags(g, true, true);
  return g;
}

function buildParkBench(): THREE.Group {
  const g = new THREE.Group();
  const woodMat = new THREE.MeshStandardMaterial({ color: "#9C5E34", roughness: 0.76 });
  const ironMat = new THREE.MeshStandardMaterial({ color: "#252B34", roughness: 0.55, metalness: 0.25 });

  for (const lx of [-1.05, 1.05]) {
    const leg = new THREE.Mesh(new RoundedBoxGeometry(0.16, 0.72, 0.85, 2, 0.03), ironMat);
    leg.position.set(lx, 0.36, 0);
    g.add(leg);
  }
  const seat = new THREE.Mesh(new RoundedBoxGeometry(2.55, 0.14, 0.85, 2, 0.03), woodMat);
  seat.position.set(0, 0.72, 0);
  g.add(seat);
  const back = new THREE.Mesh(new RoundedBoxGeometry(2.55, 0.65, 0.14, 2, 0.03), woodMat);
  back.position.set(0, 1.15, -0.38);
  back.rotation.x = -0.14;
  g.add(back);

  addShadowFlags(g, true, true);
  return g;
}

function buildFireHydrant(): THREE.Group {
  const g = new THREE.Group();
  const redMat = new THREE.MeshStandardMaterial({ color: "#D63B32", roughness: 0.45 });
  const capMat = new THREE.MeshStandardMaterial({ color: "#CED5DC", roughness: 0.4, metalness: 0.3 });
  const body = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.28, 0.88, 12), redMat);
  body.position.y = 0.44;
  g.add(body);
  const dome = new THREE.Mesh(new THREE.SphereGeometry(0.24, 10, 8), redMat);
  dome.position.y = 0.88;
  g.add(dome);
  const nozzle = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.66, 8), capMat);
  nozzle.rotation.z = Math.PI / 2;
  nozzle.position.y = 0.66;
  g.add(nozzle);
  addShadowFlags(g, true, true);
  return g;
}

function buildCafeTableSet(umbrellaColor: string): THREE.Group {
  const g = new THREE.Group();
  const poleMat = new THREE.MeshStandardMaterial({ color: "#363D48", roughness: 0.5 });
  const woodMat = new THREE.MeshStandardMaterial({ color: "#D9C3A3", roughness: 0.72 });

  const post = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.12, 1.05, 8), poleMat);
  post.position.y = 0.525;
  g.add(post);
  const top = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 0.95, 0.1, 14), woodMat);
  top.position.y = 1.05;
  g.add(top);

  const cup = new THREE.Mesh(
    new THREE.CylinderGeometry(0.11, 0.08, 0.22, 8),
    new THREE.MeshStandardMaterial({ color: umbrellaColor, roughness: 0.4 })
  );
  cup.position.set(0.25, 1.2, 0.15);
  g.add(cup);

  const umbPole = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 2.2, 8), poleMat);
  umbPole.position.y = 2.15;
  g.add(umbPole);

  const umbrella = new THREE.Mesh(
    new THREE.ConeGeometry(1.75, 0.62, 8),
    new THREE.MeshStandardMaterial({ color: umbrellaColor, roughness: 0.68 })
  );
  umbrella.position.y = 3.25;
  g.add(umbrella);

  addShadowFlags(g, true, true);
  return g;
}

function buildTownSign(opts: BlockySetOpts, teams: { A: BlockyTeamSpec; B: BlockyTeamSpec }): THREE.Group {
  const g = new THREE.Group();
  const poleMat = new THREE.MeshStandardMaterial({ color: "#B8C0C8", roughness: 0.55 });
  for (const px of [-3.1, 3.1]) {
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 3.4, 12), poleMat);
    pole.position.set(px, 1.7, 0);
    g.add(pole);
  }

  const board = new THREE.Mesh(
    new RoundedBoxGeometry(9.2, 4.4, 0.34, 3, 0.1),
    new THREE.MeshStandardMaterial({ color: "#DCE1E6", roughness: 0.7 })
  );
  board.position.set(0, 4.55, 0);
  g.add(board);

  const signTex = getTownSignTexture({
    top: opts.signTop ?? teams.B.name,
    bottom: opts.signBottom ?? "VALLEY",
    topColor: opts.signColor ?? teams.B.color,
    crossedOut: opts.signCrossedOut,
    secondTop: opts.signSecondTop,
    secondColor: opts.signSecondColor,
  });
  const face = new THREE.Mesh(
    new THREE.PlaneGeometry(8.9, 4.15),
    new THREE.MeshStandardMaterial({ map: signTex, roughness: 0.65 })
  );
  face.position.set(0, 4.55, 0.175);
  g.add(face);

  // Decorative brick base planters under sign poles
  for (const bx of [-3.9, 3.9]) {
    const planter = buildFlowerPlanter(teams.A.color, teams.B.color);
    planter.scale.setScalar(0.85);
    planter.position.set(bx, 0, 0.65);
    g.add(planter);
  }

  addShadowFlags(g, true, true);
  return g;
}

function buildShopStall(
  label: string,
  color: string,
  wallColor: string,
  side: -1 | 1,
  night = false,
  withCafeSet = false
): THREE.Group {
  const g = new THREE.Group();
  const inDir = -side; // points toward road center (x=0)

  // Detailed 2-story shop building
  const bldg = new THREE.Mesh(
    new RoundedBoxGeometry(4.6, 8.6, 5.6, 3, 0.12),
    new THREE.MeshStandardMaterial({ color: wallColor, roughness: 0.82 })
  );
  bldg.position.set(side * 2.5, 4.3, 0);
  g.add(bldg);

  // Stone base plinth
  const plinth = new THREE.Mesh(
    new RoundedBoxGeometry(4.78, 0.85, 5.76, 2, 0.06),
    new THREE.MeshStandardMaterial({ color: "#8B95A1", roughness: 0.85 })
  );
  plinth.position.set(side * 2.5, 0.425, 0);
  g.add(plinth);

  // Colored roof parapet trim + pitched gable cap
  const roof = new THREE.Mesh(
    new RoundedBoxGeometry(4.95, 0.6, 5.95, 2, 0.08),
    new THREE.MeshStandardMaterial({ color, roughness: 0.68 })
  );
  roof.position.set(side * 2.5, 8.75, 0);
  g.add(roof);

  const upperTrim = new THREE.Mesh(
    new RoundedBoxGeometry(4.2, 0.9, 5.1, 2, 0.08),
    new THREE.MeshStandardMaterial({ color: "#7B8794", roughness: 0.78 })
  );
  upperTrim.position.set(side * 2.5, 9.45, 0);
  g.add(upperTrim);

  // Shop sign facing inward toward road
  const signPlate = new THREE.Mesh(
    new THREE.PlaneGeometry(3.8, 1.4),
    new THREE.MeshStandardMaterial({
      map: getShopSignTexture(label, color),
      roughness: 0.55,
      emissive: night ? "#443B2E" : "#000000",
      emissiveIntensity: night ? 0.55 : 0,
    })
  );
  signPlate.position.set(side * 0.16, 6.2, 0);
  signPlate.rotation.y = side < 0 ? Math.PI / 2 : -Math.PI / 2;
  g.add(signPlate);

  // Glowing / reflective windows (ground storefront + upper story)
  const winTex = getShopWindowTexture("#FFD98E", night);
  const winMat = new THREE.MeshStandardMaterial({
    map: winTex,
    roughness: 0.35,
    emissive: night ? "#FFB84D" : "#000000",
    emissiveIntensity: night ? 0.75 : 0,
  });
  for (const wz of [-1.45, 1.45]) {
    const upperWin = new THREE.Mesh(new THREE.PlaneGeometry(1.45, 1.45), winMat);
    upperWin.position.set(side * 0.18, 7.55, wz);
    upperWin.rotation.y = side < 0 ? Math.PI / 2 : -Math.PI / 2;
    g.add(upperWin);

    // Flower box under upper window
    const fBox = new THREE.Mesh(
      new RoundedBoxGeometry(0.32, 0.28, 1.4, 2, 0.03),
      new THREE.MeshStandardMaterial({ color: "#8C522E", roughness: 0.8 })
    );
    fBox.position.set(side * 0.08, 6.72, wz);
    g.add(fBox);
  }
  const bigShopWin = new THREE.Mesh(new THREE.PlaneGeometry(2.3, 1.9), winMat);
  bigShopWin.position.set(side * 0.18, 2.3, -1.35);
  bigShopWin.rotation.y = side < 0 ? Math.PI / 2 : -Math.PI / 2;
  g.add(bigShopWin);

  // Wooden counter stall + striped awning + stacked crates
  const counter = new THREE.Mesh(
    new RoundedBoxGeometry(1.5, 1.65, 2.8, 2, 0.06),
    new THREE.MeshStandardMaterial({ color: "#8B4A23", roughness: 0.78 })
  );
  counter.position.set(inDir * 0.55, 0.825, 0.55);
  g.add(counter);

  for (const pz of [-0.7, 1.8]) {
    const post = new THREE.Mesh(
      new RoundedBoxGeometry(0.16, 2.25, 0.16, 2, 0.03),
      new THREE.MeshStandardMaterial({ color: "#733A19", roughness: 0.78 })
    );
    post.position.set(inDir * 0.55, 2.5, pz);
    g.add(post);
  }

  const awning = new THREE.Mesh(
    new RoundedBoxGeometry(2.35, 0.2, 3.15, 2, 0.04),
    new THREE.MeshStandardMaterial({ map: getAwningTexture(color), roughness: 0.75 })
  );
  awning.position.set(inDir * 0.82, 3.68, 0.55);
  awning.rotation.z = side * 0.28;
  g.add(awning);

  // Menu chalkboard sign outside shop
  const menuBoard = new THREE.Mesh(
    new THREE.BoxGeometry(0.12, 1.35, 1.0),
    new THREE.MeshStandardMaterial({ map: getChalkboardMenuTexture(label, color), roughness: 0.7 })
  );
  menuBoard.position.set(inDir * 1.1, 0.72, -1.6);
  menuBoard.rotation.y = side * 0.25;
  g.add(menuBoard);

  if (withCafeSet) {
    const cafe = buildCafeTableSet(color);
    cafe.scale.setScalar(0.85);
    cafe.position.set(inDir * 0.9, 0, -3.1);
    g.add(cafe);
  }

  addShadowFlags(g, true, true);
  return g;
}

/** Distant town rooftop silhouette & rolling backdrop hills placed cleanly behind z = -38. */
function buildDistantHorizon(grassMat: THREE.Material, light: BlockyLightPreset): THREE.Group {
  const g = new THREE.Group();
  const isNight = light === "NIGHT";

  // Rolling hills starting strictly behind z = -34 (zero intrusion onto playable town/sign!)
  const hills: [number, number, number, number, number][] = [
    [-22, -52, 24, 0.24, 0.55],
    [0, -56, 26, 0.28, 0.5],
    [24, -50, 22, 0.22, 0.55],
  ];
  for (const [hx, hz, rad, sy, sz] of hills) {
    const hill = new THREE.Mesh(
      new THREE.SphereGeometry(rad, 22, 12, 0, Math.PI * 2, 0, Math.PI / 2),
      grassMat
    );
    hill.scale.set(1.35, sy, sz);
    hill.position.set(hx, -0.4, hz);
    hill.receiveShadow = true;
    g.add(hill);
  }

  // Low-poly neighborhood silhouettes along the distant ridge
  const rng = mulberry32(7201);
  const bColors = ["#C7D0D8", "#D6C5B3", "#B8C7D6", "#D2B8BA", "#C2D1C6"];
  for (let i = -5; i <= 5; i++) {
    if (Math.abs(i) <= 1) continue; // keep center skyline open behind sign
    const w = 3.2 + rng() * 2.4;
    const h = 4.2 + rng() * 4.8;
    const d = 3.4 + rng() * 1.5;
    const bMat = new THREE.MeshStandardMaterial({
      color: isNight ? "#243045" : bColors[Math.floor(rng() * bColors.length)],
      roughness: 0.85,
    });
    const bx = i * 4.6 + (rng() - 0.5) * 1.2;
    const bz = -36 - rng() * 9;
    const house = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), bMat);
    house.position.set(bx, h / 2, bz);
    g.add(house);

    const roof = new THREE.Mesh(
      new THREE.ConeGeometry(w * 0.78, 1.9, 4),
      new THREE.MeshStandardMaterial({ color: isNight ? "#1B2233" : "#A64B42", roughness: 0.8 })
    );
    roof.rotation.y = Math.PI / 4;
    roof.position.set(bx, h + 0.9, bz);
    g.add(roof);
  }

  return g;
}

/** Stylized boxy sedan for driveway/street dressing. */
function buildToyCar(color = "#3E7CB8"): THREE.Group {
  const g = new THREE.Group();
  const bodyMat = new THREE.MeshStandardMaterial({ color, roughness: 0.42 });
  const glassMat = new THREE.MeshStandardMaterial({ color: "#88B6D6", roughness: 0.25 });
  const wheelMat = new THREE.MeshStandardMaterial({ color: "#1E232A", roughness: 0.8 });

  const chassis = new THREE.Mesh(new RoundedBoxGeometry(2.6, 1.05, 5.2, 2, 0.14), bodyMat);
  chassis.position.y = 0.82;
  g.add(chassis);
  const cabin = new THREE.Mesh(new RoundedBoxGeometry(2.3, 0.95, 2.7, 2, 0.14), glassMat);
  cabin.position.set(0, 1.65, -0.2);
  g.add(cabin);
  for (const [wx, wz] of [
    [-1.25, 1.55],
    [1.25, 1.55],
    [-1.25, -1.55],
    [1.25, -1.55],
  ] as [number, number][]) {
    const w = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.46, 0.34, 14), wheelMat);
    w.rotation.z = Math.PI / 2;
    w.position.set(wx, 0.46, wz);
    g.add(w);
  }
  addShadowFlags(g, true, true);
  return g;
}

/** Builds the 3D world environment set for a given shot. */
export function buildBlockySet(
  setName: BlockySetName,
  opts: BlockySetOpts,
  teams: { A: BlockyTeamSpec; B: BlockyTeamSpec },
  light: BlockyLightPreset,
  t: number
): THREE.Group {
  const root = new THREE.Group();
  const isNight = light === "NIGHT";
  const isGolden = light === "GOLDEN";

  if (setName === "town_road") {
    root.add(buildSkyClouds(t, light));

    const grassMat = new THREE.MeshStandardMaterial({ map: getGrassTexture(), roughness: 0.9 });
    const grass = new THREE.Mesh(new THREE.PlaneGeometry(130, 110), grassMat);
    grass.rotation.x = -Math.PI / 2;
    grass.position.set(0, -0.02, -16);
    grass.receiveShadow = true;
    root.add(grass);

    // Horizon backdrop far behind z = -34 (never buries actors or sign!)
    root.add(buildDistantHorizon(grassMat, light));

    // Asphalt road + crosswalks
    const road = new THREE.Mesh(
      new THREE.PlaneGeometry(10.8, 52),
      new THREE.MeshStandardMaterial({ map: getAsphaltTexture(), roughness: 0.88 })
    );
    road.rotation.x = -Math.PI / 2;
    road.position.set(0, 0, -4);
    road.receiveShadow = true;
    root.add(road);

    const stripeMat = new THREE.MeshStandardMaterial({ color: "#E2E8EE", roughness: 0.78 });
    for (const cwZ of [4.2, -11.8]) {
      for (let sx = -3.8; sx <= 3.8; sx += 1.52) {
        const bar = new THREE.Mesh(new THREE.PlaneGeometry(0.76, 2.0), stripeMat);
        bar.rotation.x = -Math.PI / 2;
        bar.position.set(sx, 0.012, cwZ);
        bar.receiveShadow = true;
        root.add(bar);
      }
    }

    // Raised concrete sidewalks & curbs flanking road
    const sidewalkMat = new THREE.MeshStandardMaterial({
      map: getTileTexture("#CFD6DD", "#B0B8C2", 8),
      roughness: 0.85,
    });
    const curbMat = new THREE.MeshStandardMaterial({ color: "#B8C0C8", roughness: 0.78 });
    for (const side of [-1, 1] as (-1 | 1)[]) {
      const walk = new THREE.Mesh(new THREE.BoxGeometry(10, 0.18, 48), sidewalkMat);
      walk.position.set(side * 10.4, 0.08, -4);
      walk.receiveShadow = true;
      root.add(walk);

      const curb = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.22, 48), curbMat);
      curb.position.set(side * 5.45, 0.1, -4);
      curb.receiveShadow = true;
      root.add(curb);
    }

    // Town sign cleanly grounded at z = -20
    const sign = buildTownSign(opts, teams);
    sign.position.set(0, 0, -20);
    root.add(sign);

    // Park benches facing road before sign edge + paint bucket if night repaint
    for (const [bx, bz, ry] of [
      [-5.9, -15.8, Math.PI / 2],
      [5.9, -15.8, -Math.PI / 2],
    ] as [number, number, number][]) {
      const bench = buildParkBench();
      bench.position.set(bx, 0.17, bz);
      bench.rotation.y = ry;
      root.add(bench);
    }

    // Team paint splats on asphalt
    const rng = mulberry32(551);
    for (let i = 0; i < 6; i++) {
      const sz = 0.5 + rng() * 0.65;
      const splatA = new THREE.Mesh(
        new THREE.CircleGeometry(sz, 12),
        new THREE.MeshStandardMaterial({ color: teams.A.color, roughness: 0.75 })
      );
      splatA.rotation.x = -Math.PI / 2;
      splatA.position.set(-2.0 - rng() * 2.4, 0.015, 5.5 - i * 3.6);
      splatA.receiveShadow = true;
      root.add(splatA);

      const splatB = new THREE.Mesh(
        new THREE.CircleGeometry(0.45 + rng() * 0.6, 12),
        new THREE.MeshStandardMaterial({ color: teams.B.color, roughness: 0.75 })
      );
      splatB.rotation.x = -Math.PI / 2;
      splatB.position.set(2.0 + rng() * 2.4, 0.015, 5.0 - i * 3.5);
      splatB.receiveShadow = true;
      root.add(splatB);
    }

    // Multi-row staggered storefronts on left & right sidewalks
    const leftShops: [string, string, number, boolean][] = [
      [opts.shopALabel ?? `${teams.A.name} MART`, "#D9E0E7", -4.5, true],
      [`${teams.A.name} CAFE`, "#E2D5C8", -11.5, false],
      [`${teams.A.name} GEAR`, "#C8D5E2", 2.5, false],
    ];
    for (const [lbl, wallCol, sz, cafe] of leftShops) {
      const st = buildShopStall(lbl, teams.A.color, wallCol, -1, isNight, cafe);
      st.position.set(-6.4, 0.17, sz);
      root.add(st);
    }

    const rightShops: [string, string, number, boolean][] = [
      [opts.shopBLabel ?? `${teams.B.name} FOODS`, "#DDE2E6", -4.5, true],
      [`${teams.B.name} GRILL`, "#D5DFD8", -11.5, false],
      [`${teams.B.name} CLUB`, "#DFD2C8", 2.5, false],
    ];
    for (const [lbl, wallCol, sz, cafe] of rightShops) {
      const st = buildShopStall(lbl, teams.B.color, wallCol, 1, isNight, cafe);
      st.position.set(6.4, 0.17, sz);
      root.add(st);
    }

    // Ornate streetlamps & planters along curbs
    for (const lz of [1.5, -8.2, -17.5]) {
      const lL = buildStreetLamp(isNight, isGolden);
      lL.position.set(-5.8, 0.17, lz);
      root.add(lL);

      const lR = buildStreetLamp(isNight, isGolden);
      lR.position.set(5.8, 0.17, lz);
      lR.rotation.y = Math.PI;
      root.add(lR);
    }

    const hydrant = buildFireHydrant();
    hydrant.position.set(-5.6, 0.17, -0.8);
    root.add(hydrant);

    const fpL = buildFlowerPlanter(teams.A.color, "#FFFFFF");
    fpL.position.set(-5.95, 0.17, -14.2);
    fpL.rotation.y = Math.PI / 2;
    root.add(fpL);

    const fpR = buildFlowerPlanter(teams.B.color, "#F6D13B");
    fpR.position.set(5.95, 0.17, -14.2);
    fpR.rotation.y = -Math.PI / 2;
    root.add(fpR);

    // Rich mixed broadleaf + pine perimeter trees
    for (const [tx, tz, sc, sd, pine] of [
      [-8.4, -18.5, 1.15, 11, false],
      [8.4, -18.5, 1.1, 22, false],
      [-12.5, -24.5, 1.3, 33, true],
      [12.5, -24.5, 1.25, 44, true],
      [-7.2, -26.5, 1.0, 55, false],
      [7.2, -26.5, 1.05, 66, false],
    ] as [number, number, number, number, boolean][]) {
      const tree = pine ? buildPineTree(sd, t) : buildBlobTree(sd, t);
      tree.position.set(tx, 0, tz);
      tree.scale.setScalar(sc);
      root.add(tree);
    }
  } else if (setName === "grass_field") {
    root.add(buildSkyClouds(t, light));
    const grassMat = new THREE.MeshStandardMaterial({ map: getGrassTexture(), roughness: 0.9 });
    const grass = new THREE.Mesh(new THREE.PlaneGeometry(130, 110), grassMat);
    grass.rotation.x = -Math.PI / 2;
    grass.position.set(0, 0, -16);
    grass.receiveShadow = true;
    root.add(grass);

    root.add(buildDistantHorizon(grassMat, light));

    // Brick-trimmed light stone park walkway up to town sign
    const path = new THREE.Mesh(
      new THREE.PlaneGeometry(4.4, 34),
      new THREE.MeshStandardMaterial({ map: getTileTexture("#CBD5DD", "#A8B5C0", 8), roughness: 0.85 })
    );
    path.rotation.x = -Math.PI / 2;
    path.position.set(0, 0.01, -4);
    path.receiveShadow = true;
    root.add(path);

    const sign = buildTownSign(opts, teams);
    sign.position.set(0, 0, -20);
    root.add(sign);

    // Wooden park fencing + flower planters + benches + lampposts along perimeter
    for (const side of [-1, 1] as (-1 | 1)[]) {
      const fence = buildPicketFence(16, Math.PI / 2);
      fence.position.set(side * 9.5, 0, -9.5);
      root.add(fence);

      const bench = buildParkBench();
      bench.position.set(side * 5.2, 0, -10.5);
      bench.rotation.y = side < 0 ? Math.PI * 0.42 : -Math.PI * 0.42;
      root.add(bench);

      const lamp = buildStreetLamp(isNight, isGolden);
      lamp.position.set(side * 3.4, 0, -13.5);
      lamp.rotation.y = side < 0 ? 0 : Math.PI;
      root.add(lamp);

      const fp = buildFlowerPlanter(teams.A.chantColor, teams.B.chantColor);
      fp.position.set(side * 4.2, 0, -16.8);
      fp.rotation.y = side < 0 ? Math.PI / 2 : -Math.PI / 2;
      root.add(fp);
    }

    // Lush mixed broadleaf, pine & flowering shrub border wrapping the park
    for (const [tx, tz, sc, sd, mode] of [
      [-7.8, -17.5, 1.15, 12, "blob"],
      [7.8, -17.5, 1.15, 24, "blob"],
      [-11.8, -14.0, 1.25, 36, "pine"],
      [11.8, -14.0, 1.25, 48, "pine"],
      [-9.5, -24.5, 1.15, 60, "blossom"],
      [9.5, -24.5, 1.15, 72, "blossom"],
      [-12.0, -5.5, 1.1, 84, "blob"],
      [12.0, -5.5, 1.1, 96, "blob"],
    ] as [number, number, number, number, string][]) {
      const tree =
        mode === "pine"
          ? buildPineTree(sd, t)
          : buildBlobTree(sd, t, mode === "blossom" ? "#F49EB6" : undefined);
      tree.position.set(tx, 0, tz);
      tree.scale.setScalar(sc);
      root.add(tree);
    }

    for (const [bx, bz, r] of [
      [-6.5, -18, 1.4],
      [6.8, -18, 1.35],
      [-6.8, -13.5, 1.05],
      [6.8, -13.5, 1.1],
    ] as [number, number, number][]) {
      const bush = new THREE.Mesh(
        new THREE.SphereGeometry(r, 12, 10),
        new THREE.MeshStandardMaterial({ color: "#2FA138", roughness: 0.88 })
      );
      bush.scale.set(1.3, 0.78, 1.1);
      bush.position.set(bx, r * 0.42, bz);
      bush.castShadow = true;
      bush.receiveShadow = true;
      root.add(bush);
    }

    // Dual-team glowing ground pools on climax
    if (opts.groundGlow) {
      const grow = Math.min(1, 0.4 + t * 0.45);
      for (const [gx, col] of [
        [-2.3, teams.A.chantColor],
        [2.3, teams.B.chantColor],
      ] as [number, string][]) {
        const pool = new THREE.Mesh(
          new THREE.CircleGeometry(4.2 * grow, 32),
          new THREE.MeshBasicMaterial({
            color: col,
            transparent: true,
            opacity: 0.42,
            depthWrite: false,
            polygonOffset: true,
            polygonOffsetFactor: -2,
          })
        );
        pool.rotation.x = -Math.PI / 2;
        pool.position.set(gx, 0.05, -1.5);
        root.add(pool);
      }
    }
  } else if (setName === "secret_spot") {
    const brickTex = getBrickTexture();
    const brickMat = new THREE.MeshStandardMaterial({ map: brickTex, roughness: 0.85 });
    const trimMat = new THREE.MeshStandardMaterial({ color: "#7B848E", roughness: 0.78 });
    const tileMat = new THREE.MeshStandardMaterial({ map: getTileTexture("#D5DBE0", "#B4BCC4", 6), roughness: 0.82 });

    const floor = new THREE.Mesh(new THREE.PlaneGeometry(24, 28), tileMat);
    floor.rotation.x = -Math.PI / 2;
    floor.receiveShadow = true;
    root.add(floor);

    const wall = new THREE.Mesh(new THREE.BoxGeometry(0.6, 9, 26), brickMat);
    wall.position.set(-4.8, 4.5, -2);
    wall.receiveShadow = true;
    wall.castShadow = true;
    root.add(wall);

    // Concrete structural buttress pillars & ceiling beam ribs
    for (const pz of [2.5, -4.5, -11.5]) {
      const pilaster = new THREE.Mesh(new RoundedBoxGeometry(0.85, 8.8, 0.9, 2, 0.05), trimMat);
      pilaster.position.set(-4.4, 4.4, pz);
      root.add(pilaster);

      const beam = new THREE.Mesh(new THREE.BoxGeometry(16, 0.65, 0.8), trimMat);
      beam.position.set(2.5, 8.35, pz);
      root.add(beam);
    }

    const ceil = new THREE.Mesh(new THREE.BoxGeometry(16, 0.7, 22), brickMat);
    ceil.position.set(2.5, 8.8, -1);
    ceil.castShadow = true;
    root.add(ceil);

    // Hanging warm Edison bulbs inside underpass
    for (const bz of [1.0, -5.0]) {
      const cord = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 1.3, 6), trimMat);
      cord.position.set(0.5, 7.75, bz);
      root.add(cord);
      const bulb = new THREE.Mesh(
        new THREE.SphereGeometry(0.22, 10, 8),
        new THREE.MeshStandardMaterial({
          color: "#FFE39A",
          emissive: "#FFB845",
          emissiveIntensity: 1.2,
          roughness: 0.3,
        })
      );
      bulb.position.set(0.5, 7.05, bz);
      root.add(bulb);
    }

    // Crates & skateboard hideout props against left wall
    const crates = buildCrateStack();
    crates.position.set(-3.7, 0, -6.8);
    root.add(crates);

    // Crayon drawings on left brick wall
    const crayon = new THREE.Mesh(
      new THREE.PlaneGeometry(2.6, 2.6),
      new THREE.MeshBasicMaterial({
        map: getCrayonWallTexture(teams.A.chantColor, teams.B.chantColor),
        transparent: true,
      })
    );
    crayon.position.set(-4.48, 3.6, -1.0);
    crayon.rotation.y = Math.PI / 2;
    root.add(crayon);

    // Lush trees & park outside underpass
    const grass = new THREE.Mesh(
      new THREE.PlaneGeometry(70, 50),
      new THREE.MeshStandardMaterial({ map: getGrassTexture(), roughness: 0.9 })
    );
    grass.rotation.x = -Math.PI / 2;
    grass.position.set(2, -0.02, -26);
    root.add(grass);

    for (const [tx, tz] of [
      [-3, -18],
      [4, -19],
      [9, -17],
      [-7, -23],
      [10, -24],
    ] as [number, number][]) {
      const tree = buildBlobTree(tx * 17 + 100, t);
      tree.position.set(tx, 0, tz);
      root.add(tree);
    }
    addShadowFlags(root, true, true);
  } else if (setName === "suburban_house") {
    root.add(buildSkyClouds(t, light));
    const grassMat = new THREE.MeshStandardMaterial({ map: getGrassTexture(), roughness: 0.9 });
    const grass = new THREE.Mesh(new THREE.PlaneGeometry(110, 90), grassMat);
    grass.rotation.x = -Math.PI / 2;
    grass.receiveShadow = true;
    root.add(grass);

    const sidewalk = new THREE.Mesh(
      new THREE.PlaneGeometry(70, 3.8),
      new THREE.MeshStandardMaterial({ map: getTileTexture("#D5DCE2", "#B8C0C8", 12), roughness: 0.82 })
    );
    sidewalk.rotation.x = -Math.PI / 2;
    sidewalk.position.set(0, 0.01, 2.2);
    sidewalk.receiveShadow = true;
    root.add(sidewalk);

    const path = new THREE.Mesh(
      new THREE.PlaneGeometry(3.2, 12),
      new THREE.MeshStandardMaterial({ map: getTileTexture("#B8CBD8", "#90A5B5", 4), roughness: 0.8 })
    );
    path.rotation.x = -Math.PI / 2;
    path.position.set(0, 0.015, -3.5);
    path.receiveShadow = true;
    root.add(path);

    // Asphalt driveway on right with parked stylized car
    const drive = new THREE.Mesh(
      new THREE.PlaneGeometry(4.2, 14),
      new THREE.MeshStandardMaterial({ map: getAsphaltTexture(), roughness: 0.88 })
    );
    drive.rotation.x = -Math.PI / 2;
    drive.position.set(6.8, 0.012, -3.8);
    drive.receiveShadow = true;
    root.add(drive);

    const car = buildToyCar(teams.A.color);
    car.position.set(6.8, 0, -6.2);
    root.add(car);

    // Main mint-grey house + porch steps & lantern
    const body = new THREE.Mesh(
      new RoundedBoxGeometry(11, 7.2, 8, 3, 0.12),
      new THREE.MeshStandardMaterial({ color: "#C8D5CF", roughness: 0.82 })
    );
    body.position.set(0, 3.6, -11.5);
    root.add(body);

    const roof = new THREE.Mesh(
      new THREE.ConeGeometry(8.6, 3.8, 4),
      new THREE.MeshStandardMaterial({ color: "#B83B33", roughness: 0.78 })
    );
    roof.rotation.y = Math.PI / 4;
    roof.position.set(0, 9.0, -11.5);
    root.add(roof);

    const chimney = new THREE.Mesh(
      new RoundedBoxGeometry(1.1, 2.4, 1.1, 2, 0.06),
      new THREE.MeshStandardMaterial({ color: "#8C3B34", roughness: 0.8 })
    );
    chimney.position.set(2.8, 9.6, -12.0);
    root.add(chimney);

    const doorMat = new THREE.MeshStandardMaterial({ color: "#79A7C4", roughness: 0.65 });
    const door = new THREE.Mesh(new RoundedBoxGeometry(2.1, 4.1, 0.25, 2, 0.04), doorMat);
    door.position.set(0, 2.05, -7.45);
    root.add(door);

    const winTex = getShopWindowTexture("#FFE09C", isNight);
    const winMat = new THREE.MeshStandardMaterial({ map: winTex, roughness: 0.45 });
    for (const wx of [-3.4, 3.4]) {
      const win = new THREE.Mesh(new THREE.PlaneGeometry(1.85, 1.85), winMat);
      win.position.set(wx, 4.4, -7.43);
      root.add(win);
    }

    // Mailbox at sidewalk curb
    const mbPost = new THREE.Mesh(
      new RoundedBoxGeometry(0.18, 1.4, 0.18, 2, 0.02),
      new THREE.MeshStandardMaterial({ color: "#5C351E", roughness: 0.8 })
    );
    mbPost.position.set(-2.2, 0.7, 0.4);
    root.add(mbPost);
    const mbBox = new THREE.Mesh(
      new RoundedBoxGeometry(0.55, 0.42, 0.85, 2, 0.1),
      new THREE.MeshStandardMaterial({ color: "#344A6E", roughness: 0.55 })
    );
    mbBox.position.set(-2.2, 1.5, 0.4);
    root.add(mbBox);

    // Picket fence + neighbor houses & trees
    const fence = buildPicketFence(18, 0);
    fence.position.set(0, 0, -5.8);
    root.add(fence);

    for (const [tx, tz, sd] of [
      [-9.5, -9.0, 21],
      [11.5, -10.5, 34],
      [-14, -18, 45],
      [14, -18, 56],
    ] as [number, number, number][]) {
      const tr = buildBlobTree(sd, t);
      tr.position.set(tx, 0, tz);
      root.add(tr);
    }

    const streetLamp = buildStreetLamp(isNight, isGolden);
    streetLamp.position.set(-5.8, 0, 0.3);
    root.add(streetLamp);

    addShadowFlags(root, true, true);
  } else if (setName === "ribbed_tunnel") {
    const shell = new THREE.Mesh(
      new THREE.CylinderGeometry(10.5, 10.5, 80, 28, 1, true),
      new THREE.MeshStandardMaterial({
        color: BLOCKY_T.color.tunnelDeep,
        roughness: 0.65,
        side: THREE.BackSide,
      })
    );
    shell.rotation.x = Math.PI / 2;
    shell.position.set(0, 0, -28);
    root.add(shell);

    const speed = opts.tunnelSpeed ?? 12;
    const spacing = 3.2;
    const offset = (t * speed) % spacing;
    const ringMat = new THREE.MeshStandardMaterial({
      color: BLOCKY_T.color.tunnelRing,
      roughness: 0.45,
      emissive: "#480618",
      emissiveIntensity: 0.5,
    });
    for (let i = 0; i < 22; i++) {
      const ring = new THREE.Mesh(new THREE.TorusGeometry(9.6, 0.36, 10, 32), ringMat);
      ring.position.set(0, 0, 8 - i * spacing + offset);
      root.add(ring);
    }

    const beamMat = new THREE.MeshBasicMaterial({ color: "#F7A6B8" });
    for (let i = 0; i < 6; i++) {
      const z = -2 - i * 8 + ((t * speed * 0.8) % 8);
      const beam = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 22, 8), beamMat);
      beam.position.set(0, (i % 2 === 0 ? 1 : -1) * 1.4, z);
      beam.rotation.z = (i % 2 === 0 ? 1 : -1) * 1.25;
      root.add(beam);
    }

    const speckMat = new THREE.MeshBasicMaterial({ color: "#FFFFFF" });
    const rng = mulberry32(808);
    for (let i = 0; i < 24; i++) {
      const sp = new THREE.Mesh(new THREE.SphereGeometry(0.11, 8, 8), speckMat);
      const sz = ((rng() * 50 - t * speed * 1.2) % 50) - 5;
      sp.position.set((rng() - 0.5) * 13, (rng() - 0.5) * 13, sz > 4 ? sz - 50 : sz);
      root.add(sp);
    }

    const count = opts.racerCount ?? 18;
    for (let i = 0; i < count; i++) {
      const r = buildTunnelRacer({ t, phase: i * 1.7 });
      const ang = rng() * Math.PI * 2;
      const rad = 2.2 + rng() * 5.2;
      const rz = -4 - rng() * 34;
      r.position.set(Math.cos(ang) * rad, Math.sin(ang) * rad, rz);
      r.scale.setScalar(0.85);
      root.add(r);
    }
  } else if (setName === "hospital_room") {
    const wallMat = new THREE.MeshStandardMaterial({ color: BLOCKY_T.color.clinicWall, roughness: 0.78 });
    const trimMat = new THREE.MeshStandardMaterial({ color: "#4BA0C4", roughness: 0.7 });
    const floor = new THREE.Mesh(
      new THREE.PlaneGeometry(30, 30),
      new THREE.MeshStandardMaterial({ map: getTileTexture("#D9DFE3", "#BCC6CE", 6), roughness: 0.72 })
    );
    floor.rotation.x = -Math.PI / 2;
    floor.receiveShadow = true;
    root.add(floor);

    const backWall = new THREE.Mesh(new THREE.PlaneGeometry(30, 16), wallMat);
    backWall.position.set(0, 8, -10);
    backWall.receiveShadow = true;
    root.add(backWall);

    const wainscot = new THREE.Mesh(new THREE.BoxGeometry(30, 2.2, 0.15), trimMat);
    wainscot.position.set(0, 1.1, -9.9);
    root.add(wainscot);

    const sideWall = new THREE.Mesh(new THREE.PlaneGeometry(24, 16), wallMat);
    sideWall.position.set(-10, 8, 0);
    sideWall.rotation.y = Math.PI / 2;
    root.add(sideWall);

    // Bed + medical cart with live animated ECG monitor + IV stand
    const bed = buildHospitalBed();
    bed.position.set(-4.2, 0, -6.5);
    root.add(bed);

    const stand = new THREE.Mesh(
      new RoundedBoxGeometry(1.4, 2.2, 1.2, 2, 0.06),
      new THREE.MeshStandardMaterial({ color: "#D5DDE4", roughness: 0.5 })
    );
    stand.position.set(-1.3, 1.1, -7.6);
    root.add(stand);

    const screen = new THREE.Mesh(
      new THREE.PlaneGeometry(1.15, 0.85),
      new THREE.MeshStandardMaterial({
        map: getMonitorECGTexture(Math.floor(t * 6)),
        emissive: "#1C5A34",
        emissiveIntensity: 0.45,
      })
    );
    screen.position.set(-1.3, 2.65, -7.55);
    root.add(screen);

    const frame = new THREE.Mesh(
      new RoundedBoxGeometry(1.35, 1.02, 0.25, 2, 0.05),
      new THREE.MeshStandardMaterial({ color: "#2D3642", roughness: 0.5 })
    );
    frame.position.set(-1.3, 2.65, -7.7);
    root.add(frame);

    // Wall chart poster & clinic window
    const poster = new THREE.Mesh(
      new THREE.PlaneGeometry(2.2, 2.8),
      new THREE.MeshStandardMaterial({
        map: getClipboardTexture("BABY CARE UNIT", ["PULSE: NORMAL", "WARD: #04"]),
        roughness: 0.65,
      })
    );
    poster.position.set(3.2, 5.4, -9.85);
    root.add(poster);

    const clinicWin = new THREE.Mesh(
      new THREE.PlaneGeometry(3.4, 3.2),
      new THREE.MeshStandardMaterial({ map: getShopWindowTexture("#E8F6FF", false), roughness: 0.3 })
    );
    clinicWin.position.set(-9.9, 5.4, -4.5);
    clinicWin.rotation.y = Math.PI / 2;
    root.add(clinicWin);
  }

  return root;
}

function buildPicketFence(length: number, rotY: number): THREE.Group {
  const g = new THREE.Group();
  const mat = new THREE.MeshStandardMaterial({ color: "#ECEFF3", roughness: 0.65 });
  const rail1 = new THREE.Mesh(new RoundedBoxGeometry(length, 0.16, 0.12, 2, 0.02), mat);
  rail1.position.y = 0.55;
  const rail2 = new THREE.Mesh(new RoundedBoxGeometry(length, 0.16, 0.12, 2, 0.02), mat);
  rail2.position.y = 1.25;
  g.add(rail1, rail2);

  const count = Math.floor(length / 0.55);
  for (let i = 0; i <= count; i++) {
    const x = -length / 2 + i * 0.55;
    const picket = new THREE.Mesh(new RoundedBoxGeometry(0.24, 1.65, 0.12, 2, 0.03), mat);
    picket.position.set(x, 0.82, 0);
    g.add(picket);
  }
  g.rotation.y = rotY;
  addShadowFlags(g, true, true);
  return g;
}

function buildHospitalBed(): THREE.Group {
  const g = new THREE.Group();
  const frame = new THREE.Mesh(
    new RoundedBoxGeometry(3.6, 0.9, 6.0, 2, 0.08),
    new THREE.MeshStandardMaterial({ color: "#E2E8ED", roughness: 0.55 })
  );
  frame.position.y = 0.7;
  g.add(frame);

  const blanket = new THREE.Mesh(
    new RoundedBoxGeometry(3.7, 0.45, 4.3, 2, 0.08),
    new THREE.MeshStandardMaterial({ color: "#3D92BA", roughness: 0.78 })
  );
  blanket.position.set(0, 1.15, 0.8);
  g.add(blanket);

  const pillow = new THREE.Mesh(
    new RoundedBoxGeometry(2.2, 0.4, 1.2, 2, 0.1),
    new THREE.MeshStandardMaterial({ color: "#F4F6F9", roughness: 0.75 })
  );
  pillow.position.set(0, 1.32, -2.1);
  g.add(pillow);

  addShadowFlags(g, true, true);
  return g;
}

function buildCrateStack(): THREE.Group {
  const g = new THREE.Group();
  const wood = new THREE.MeshStandardMaterial({ color: "#A86C3B", roughness: 0.82 });
  const c1 = new THREE.Mesh(new RoundedBoxGeometry(1.3, 1.1, 1.3, 2, 0.04), wood);
  c1.position.set(0, 0.55, 0);
  const c2 = new THREE.Mesh(new RoundedBoxGeometry(1.1, 1.0, 1.1, 2, 0.04), wood);
  c2.position.set(0.15, 1.6, -0.05);
  c2.rotation.y = 0.25;
  g.add(c1, c2);
  addShadowFlags(g, true, true);
  return g;
}

function buildPaintBucket(color: string): THREE.Group {
  const g = new THREE.Group();
  const metalMat = new THREE.MeshStandardMaterial({ color: "#D6DCE2", roughness: 0.45, metalness: 0.2 });
  const paintMat = new THREE.MeshStandardMaterial({ color, roughness: 0.35 });
  const bucket = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.36, 0.82, 14), metalMat);
  bucket.position.y = 0.41;
  g.add(bucket);
  const paint = new THREE.Mesh(new THREE.CylinderGeometry(0.39, 0.39, 0.06, 14), paintMat);
  paint.position.y = 0.8;
  g.add(paint);
  const drip = new THREE.Mesh(new RoundedBoxGeometry(0.12, 0.36, 0.06, 2, 0.02), paintMat);
  drip.position.set(0.1, 0.62, 0.38);
  g.add(drip);
  addShadowFlags(g, true, true);
  return g;
}

/** Builds standalone props for shots. */
export function buildBlockyProp(prop: BlockyPropSpec, t: number): THREE.Group {
  let grp = new THREE.Group();
  if (prop.type === "dog") {
    grp = buildBlockyDog(prop.color ?? "#C69D76", prop.accentColor ?? "#1D79D9", t);
  } else if (prop.type === "picket_fence") {
    grp = buildPicketFence(12, Math.PI / 2);
  } else if (prop.type === "paint_bucket") {
    grp = buildPaintBucket(prop.color ?? "#1D79D9");
  } else if (prop.type === "bench") {
    grp = buildParkBench();
  } else if (prop.type === "crate_stack") {
    grp = buildCrateStack();
  } else if (prop.type === "spiky_hazard") {
    const mat = new THREE.MeshStandardMaterial({ color: "#7A828C", roughness: 0.3, metalness: 0.2 });
    const core = new THREE.Mesh(new THREE.SphereGeometry(1.15, 18, 16), mat);
    grp.add(core);
    const dirs = [
      [1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1],
      [0.7, 0.7, 0], [-0.7, 0.7, 0], [0.7, -0.7, 0], [-0.7, -0.7, 0],
      [0, 0.7, 0.7], [0, -0.7, 0.7], [0, 0.7, -0.7], [0, -0.7, -0.7],
    ];
    for (const [dx, dy, dz] of dirs) {
      const spike = new THREE.Mesh(new THREE.ConeGeometry(0.26, 0.75, 10), mat);
      spike.position.set(dx * 1.28, dy * 1.28, dz * 1.28);
      spike.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(dx, dy, dz).normalize());
      grp.add(spike);
    }
    grp.rotation.y = t * 1.6;
  } else if (prop.type === "green_bubble") {
    const bub = new THREE.Mesh(
      new THREE.SphereGeometry(1.4, 24, 20),
      new THREE.MeshStandardMaterial({
        color: prop.color ?? "#49E664",
        emissive: "#22A83B",
        emissiveIntensity: 0.35,
        roughness: 0.18,
        transparent: true,
        opacity: 0.85,
      })
    );
    grp.add(bub);
  } else if (prop.type === "glow_goal") {
    const goal = new THREE.Mesh(
      new THREE.SphereGeometry(2.8, 28, 24),
      new THREE.MeshStandardMaterial({
        color: BLOCKY_T.color.goalCream,
        emissive: "#F5E29C",
        emissiveIntensity: 0.7,
        roughness: 0.3,
      })
    );
    grp.add(goal);
  } else if (prop.type === "racer_blob") {
    grp = buildTunnelRacer({ ringColor: prop.ringColor, face: prop.face, t });
  } else if (prop.type === "clipboard") {
    const paper = new THREE.Mesh(
      new THREE.PlaneGeometry(1.6, 2.1),
      new THREE.MeshStandardMaterial({
        map: getClipboardTexture(prop.label ?? "CHART", ["DAD HAIR: BLACK", "MOM HAIR: BLACK"]),
      })
    );
    grp.add(paper);
  }

  grp.position.set(prop.pos[0], prop.pos[1], prop.pos[2]);
  if (prop.rotY !== undefined) grp.rotation.y = prop.rotY;
  if (prop.scale !== undefined) grp.scale.setScalar(prop.scale);
  addShadowFlags(grp, true, true);
  return grp;
}

/** Varied, naturally posed & animated town crowds (never rigid clones). */
export function buildBlockyCrowd(
  crowd: NonNullable<BlockyShotSpec["crowd"]>,
  teams: { A: BlockyTeamSpec; B: BlockyTeamSpec },
  t: number
): THREE.Group {
  const grp = new THREE.Group();
  const rng = mulberry32(3301);
  const hairs: BlockyHairStyle[] = ["spiky", "quiff", "curls", "beanie", "ponytail", "flat", "flattop", "parted", "bun", "bob"];
  const tops: BlockyTopStyle[] = ["hoodie", "jacket", "sweater", "vest", "tee"];
  const builds: BlockyBodyBuild[] = ["standard", "standard", "slim", "stocky"];
  const livelyPoses: BlockyPoseName[] = ["talk_gesture", "nod_agree", "idle", "argue_lean", "idle"];
  const skins = [BLOCKY_T.color.skin, "#DFCEBC", "#C7AC92", "#EADACB"];
  const hairColors = ["#2B2D30", "#4A3122", "#8C522E", "#1A1B1F"];

  const spawnSide = (count: number, teamKey: "A" | "B", side: -1 | 1) => {
    const team = teams[teamKey];
    for (let i = 0; i < count; i++) {
      const lane = i % 3;
      const rank = Math.floor(i / 3);
      const gap = crowd.centerGap ?? 2.9;
      const marchPull = crowd.marchIn ? Math.min(1.2, t * 0.45) : 0;
      const x = side * (gap + lane * 1.05 + rank * 1.15 - marchPull);
      const z = 3.6 - lane * 3.9 - rank * 4.5 - (rng() - 0.5) * 0.5;

      const hair = hairs[Math.floor(rng() * hairs.length)];
      const top = tops[Math.floor(rng() * tops.length)];
      const build = builds[Math.floor(rng() * builds.length)];
      const skin = skins[Math.floor(rng() * skins.length)];
      const hairColor = hairColors[Math.floor(rng() * hairColors.length)];
      const hasBag = rng() > 0.58;
      const hasScarf = rng() > 0.72;
      const hasGlasses = rng() > 0.78;
      const varied = crowd.varied ?? true;

      let chosenPose: BlockyPoseName = crowd.pose ?? "idle";
      if (varied && (!crowd.pose || crowd.pose === "idle")) {
        chosenPose = livelyPoses[i % livelyPoses.length];
      }
      const chosenFace =
        crowd.face ??
        (chosenPose === "chant_pump" ? "angry_shout" : chosenPose === "talk_gesture" ? "smile" : "neutral");

      const actor = buildBlockyActor(
        `crowd_${teamKey}_${i}`,
        {
          team: teamKey,
          hair,
          hairColor,
          skin,
          top,
          build,
          shirt: team.color,
          backpack: hasBag ? "#283344" : false,
          scarf: hasScarf ? team.chantColor : undefined,
          glasses: hasGlasses,
        },
        {
          id: `crowd_${teamKey}_${i}`,
          pos: [x, 0, z],
          rotY: crowd.marchIn ? -side * 0.35 : -side * (0.24 + (i % 2) * 0.14),
          pose: chosenPose,
          face: chosenFace,
          lookDir: [-side, 0],
        },
        teams,
        t + rng() * 0.65,
        i * 19
      );
      grp.add(actor);
    }
  };

  spawnSide(crowd.A, "A", -1);
  spawnSide(crowd.B, "B", 1);
  return grp;
}
