// Diorama v2 Detailed Procedural 3D Props (combining stickman3d multi-part beveled/lathed craft with toon-ink world look)
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { mergeGeometries, toCreasedNormals } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { NOINK } from "../look/ink";
import { lookToon } from "../look/look";
import {
  texBlueprintSheet,
  texCheckSlip,
  texMarsSurface,
  texOpenBook,
  texScreenTV,
  texShelfGoods,
  texShopSign,
  texSodaCanLabel,
  texStencilLabel,
  texTelemetryScreen,
  texWallClockFace,
  texWoodPlanks,
} from "./textures";

function toonMat(color: string, opts?: { map?: THREE.Texture; emissive?: string; emissiveIntensity?: number; gloss?: number; side?: THREE.Side }): THREE.MeshToonMaterial {
  return lookToon({ color, map: opts?.map, emissive: opts?.emissive, emissiveIntensity: opts?.emissiveIntensity, side: opts?.side }, opts?.gloss ?? 0);
}

export type PropResult = {
  group: THREE.Group;
  size: [number, number, number];
};

function shadowTag(obj: THREE.Object3D, cast = true, receive = true) {
  obj.traverse((c) => {
    if ((c as THREE.Mesh).isMesh) {
      c.castShadow = cast;
      c.receiveShadow = receive;
    }
  });
}

/**
 * Detailed cylindrical soda can with tapered neck lathe profile, metallic aluminum rim, pull-tab top,
 * and full-wrap branded Canvas2D label. Zero cubes.
 */
export function createSodaCan3D(opts?: {
  brand?: string;
  primaryColor?: string;
  accentColor?: string;
  scale?: number;
}): THREE.Group {
  const s = opts?.scale ?? 1;
  const g = new THREE.Group();
  const labelTex = texSodaCanLabel(
    opts?.brand ?? "FIZZ",
    opts?.primaryColor ?? "#1352b5",
    opts?.accentColor ?? "#e12d39"
  );

  // Can body cylinder + tapered neck via LatheGeometry
  const r = 0.045 * s;
  const h = 0.155 * s;
  const pts = [
    new THREE.Vector2(0.001, 0),
    new THREE.Vector2(r * 0.86, 0),
    new THREE.Vector2(r, 0.014 * s),
    new THREE.Vector2(r, h - 0.024 * s),
    new THREE.Vector2(r * 0.88, h - 0.006 * s),
    new THREE.Vector2(r * 0.90, h),
    new THREE.Vector2(0.001, h),
  ];
  const bodyGeo = new THREE.LatheGeometry(pts, 24);
  const labelMat = toonMat("#ffffff", { map: labelTex, gloss: 0.72 });
  const bodyMesh = new THREE.Mesh(bodyGeo, labelMat);
  g.add(bodyMesh);

  // Brushed aluminum top & bottom rims + pull tab
  const aluMat = toonMat("#d9e0ea", { gloss: 1.05 });
  const topRim = new THREE.Mesh(new THREE.TorusGeometry(r * 0.87, 0.005 * s, 8, 24), aluMat);
  topRim.rotation.x = Math.PI / 2;
  topRim.position.y = h;
  const botRim = new THREE.Mesh(new THREE.TorusGeometry(r * 0.85, 0.005 * s, 8, 24), aluMat);
  botRim.rotation.x = Math.PI / 2;
  botRim.position.y = 0.004 * s;
  const pullTab = new THREE.Mesh(new RoundedBoxGeometry(0.024 * s, 0.004 * s, 0.015 * s, 2, 0.001 * s), aluMat);
  pullTab.position.set(0.006 * s, h + 0.003 * s, 0);
  g.add(topRim, botRim, pullTab);

  shadowTag(g);
  return g;
}

/** 6-pack cylindrical soda carrier with cardboard tray and handle */
export function createSodaSixPack3D(opts?: { brand?: string; color?: string; scale?: number }): THREE.Group {
  const s = opts?.scale ?? 1;
  const g = new THREE.Group();
  const carrier = new THREE.Mesh(
    new RoundedBoxGeometry(0.29 * s, 0.11 * s, 0.195 * s, 3, 0.01 * s),
    toonMat(opts?.color ?? "#1750a8", { map: texShopSign(opts?.brand ?? "FIZZ 6PK", "COLA", opts?.color ?? "#1750a8", "#ffffff", "#e12d39") })
  );
  carrier.position.y = 0.056 * s;
  const divider = new THREE.Mesh(
    new RoundedBoxGeometry(0.28 * s, 0.19 * s, 0.012 * s, 2, 0.004 * s),
    toonMat("#dce3ee")
  );
  divider.position.y = 0.095 * s;
  g.add(carrier, divider);

  for (let row = 0; row < 2; row++) {
    for (let col = 0; col < 3; col++) {
      const can = createSodaCan3D({ brand: opts?.brand ?? "FIZZ", primaryColor: opts?.color ?? "#1352b5", scale: s });
      can.position.set((col - 1) * 0.092 * s, 0.008 * s, (row === 0 ? -0.048 : 0.048) * s);
      g.add(can);
    }
  }
  shadowTag(g);
  return g;
}

/** Detailed executive wood desk with overhanging beveled desktop, pedestals, brass drawer pulls, lamp, nameplate, folders & ceramic mug */
export function createDetailedDesk3D(opts?: {
  woodColor?: string;
  nameplate?: string;
  scale?: number;
  withLamp?: boolean;
}): THREE.Group {
  const s = opts?.scale ?? 1;
  const g = new THREE.Group();
  const woodTex = texWoodPlanks(opts?.woodColor ?? "#9c623d", "#744426", "desk");
  const woodMat = toonMat("#ffffff", { map: woodTex, gloss: 0.28 });
  const darkWood = toonMat("#6c3e24", { gloss: 0.2 });
  const brass = toonMat("#e5b94c", { gloss: 1.1 });

  // Beveled overhanging desktop
  const top = new THREE.Mesh(new RoundedBoxGeometry(1.72 * s, 0.08 * s, 0.88 * s, 4, 0.018 * s), woodMat);
  top.position.y = 0.76 * s;
  g.add(top);

  // Dual drawer pedestals + 3 drawers per side + brass handles
  for (const side of [-1, 1]) {
    const ped = new THREE.Mesh(new RoundedBoxGeometry(0.46 * s, 0.70 * s, 0.78 * s, 3, 0.014 * s), darkWood);
    ped.position.set(side * 0.56 * s, 0.36 * s, 0);
    g.add(ped);
    for (let d = 0; d < 3; d++) {
      const dy = (0.16 + d * 0.21) * s;
      const drawer = new THREE.Mesh(new RoundedBoxGeometry(0.41 * s, 0.17 * s, 0.025 * s, 2, 0.006 * s), woodMat);
      drawer.position.set(side * 0.56 * s, dy, 0.395 * s);
      const pull = new THREE.Mesh(new RoundedBoxGeometry(0.11 * s, 0.022 * s, 0.022 * s, 2, 0.005 * s), brass);
      pull.position.set(side * 0.56 * s, dy, 0.415 * s);
      g.add(drawer, pull);
    }
  }

  // Carved front modesty panel
  const modesty = new THREE.Mesh(new RoundedBoxGeometry(0.76 * s, 0.54 * s, 0.06 * s, 2, 0.008 * s), darkWood);
  modesty.position.set(0, 0.44 * s, 0.28 * s);
  g.add(modesty);

  // Desk nameplate
  if (opts?.nameplate) {
    const base = new THREE.Mesh(new RoundedBoxGeometry(0.38 * s, 0.075 * s, 0.07 * s, 2, 0.008 * s), darkWood);
    base.position.set(0, 0.835 * s, 0.30 * s);
    const face = new THREE.Mesh(
      new THREE.PlaneGeometry(0.35 * s, 0.056 * s),
      new THREE.MeshBasicMaterial({ map: texShopSign(opts.nameplate, "", "#1e293b", "#f8d468", "#e5b94c") })
    );
    face.position.set(0, 0.838 * s, 0.337 * s);
    g.add(base, face);
  }

  // Folder stack + Ceramic Coffee Mug (LatheGeometry)
  const fColors = ["#e4decb", "#d9534f", "#3b82f6"];
  fColors.forEach((fc, idx) => {
    const fl = new THREE.Mesh(new RoundedBoxGeometry(0.28 * s, 0.028 * s, 0.22 * s, 2, 0.004 * s), toonMat(fc));
    fl.position.set(-0.52 * s, (0.815 + idx * 0.028) * s, 0.08 * s);
    fl.rotation.y = (idx - 1) * 0.08;
    g.add(fl);
  });

  const mugPts = [
    new THREE.Vector2(0.001, 0),
    new THREE.Vector2(0.042 * s, 0),
    new THREE.Vector2(0.046 * s, 0.095 * s),
    new THREE.Vector2(0.038 * s, 0.095 * s),
    new THREE.Vector2(0.036 * s, 0.015 * s),
    new THREE.Vector2(0.001, 0.015 * s),
  ];
  const mug = new THREE.Mesh(new THREE.LatheGeometry(mugPts, 16), toonMat("#f6f2ea", { gloss: 0.55 }));
  mug.position.set(0.36 * s, 0.80 * s, 0.18 * s);
  const mugEar = new THREE.Mesh(new THREE.TorusGeometry(0.024 * s, 0.006 * s, 8, 14), toonMat("#f6f2ea", { gloss: 0.55 }));
  mugEar.position.set(0.405 * s, 0.85 * s, 0.18 * s);
  g.add(mug, mugEar);

  // Brass banker / desk lamp
  if (opts?.withLamp !== false) {
    const lBase = new THREE.Mesh(new THREE.CylinderGeometry(0.075 * s, 0.09 * s, 0.03 * s, 16), brass);
    lBase.position.set(0.56 * s, 0.815 * s, -0.22 * s);
    const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.014 * s, 0.014 * s, 0.28 * s, 10), brass);
    stem.position.set(0.56 * s, 0.96 * s, -0.22 * s);
    const shade = new THREE.Mesh(
      new THREE.CylinderGeometry(0.055 * s, 0.11 * s, 0.08 * s, 16),
      toonMat("#1f7a4c", { gloss: 0.7, emissive: "#ffe49e", emissiveIntensity: 0.22 })
    );
    shade.position.set(0.53 * s, 1.09 * s, -0.18 * s);
    shade.rotation.z = 0.22;
    g.add(lBase, stem, shade);
  }

  shadowTag(g);
  return g;
}

/** Detailed CRT TV Cabinet with dynamic Canvas2D broadcast screen, rotary dials, speaker grille & rabbit ears */
export function createCRTConsole3D(opts?: {
  headline?: string;
  subline?: string;
  accent?: string;
  scale?: number;
}): THREE.Group {
  const s = opts?.scale ?? 1;
  const g = new THREE.Group();
  const cabMat = toonMat("#6c452c", { map: texWoodPlanks("#7c4f33", "#56341f", "tv"), gloss: 0.22 });
  const trimMat = toonMat("#262932", { gloss: 0.45 });
  const chrome = toonMat("#d7dde7", { gloss: 1.0 });

  // Outer cabinet on four angled splayed legs
  for (const sx of [-0.36, 0.36]) {
    for (const sz of [-0.22, 0.22]) {
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.025 * s, 0.016 * s, 0.26 * s, 10), cabMat);
      leg.position.set(sx * s, 0.13 * s, sz * s);
      g.add(leg);
    }
  }
  const box = new THREE.Mesh(new RoundedBoxGeometry(0.92 * s, 0.64 * s, 0.56 * s, 4, 0.025 * s), cabMat);
  box.position.y = 0.56 * s;
  g.add(box);

  // Recessed plastic bezel + glowing CRT picture tube
  const bezel = new THREE.Mesh(new RoundedBoxGeometry(0.64 * s, 0.48 * s, 0.05 * s, 4, 0.022 * s), trimMat);
  bezel.position.set(-0.08 * s, 0.57 * s, 0.275 * s);
  const screenTex = texScreenTV(opts?.headline ?? "SPECIAL OFFER", opts?.subline ?? "7 MILLION PTS", opts?.accent ?? "#e0312d");
  const screen = new THREE.Mesh(
    new THREE.PlaneGeometry(0.56 * s, 0.41 * s),
    new THREE.MeshBasicMaterial({ map: screenTex })
  );
  screen.position.set(-0.08 * s, 0.57 * s, 0.304 * s);
  g.add(bezel, screen);

  // Rotary dials + speaker grille on right panel
  for (const dy of [0.68, 0.56]) {
    const dial = new THREE.Mesh(new THREE.CylinderGeometry(0.038 * s, 0.042 * s, 0.03 * s, 14), chrome);
    dial.rotation.x = Math.PI / 2;
    dial.position.set(0.32 * s, dy * s, 0.29 * s);
    g.add(dial);
  }
  for (let row = 0; row < 4; row++) {
    const slat = new THREE.Mesh(new THREE.BoxGeometry(0.11 * s, 0.012 * s, 0.02 * s), trimMat);
    slat.position.set(0.32 * s, (0.37 + row * 0.028) * s, 0.285 * s);
    g.add(slat);
  }

  // Rabbit-ear antennas
  for (const dir of [-1, 1]) {
    const ant = new THREE.Mesh(new THREE.CylinderGeometry(0.006 * s, 0.008 * s, 0.42 * s, 8), chrome);
    ant.position.set(dir * 0.14 * s, 1.04 * s, 0);
    ant.rotation.z = -dir * 0.52;
    g.add(ant);
  }

  shadowTag(g);
  return g;
}

/** Open Catalog / Legal Tome with curved double-page spread and bookmark */
export function createOpenBook3D(opts?: { leftTitle?: string; rightTitle?: string; accent?: string; scale?: number }): THREE.Group {
  const s = opts?.scale ?? 1;
  const g = new THREE.Group();
  const cover = new THREE.Mesh(
    new RoundedBoxGeometry(0.42 * s, 0.024 * s, 0.29 * s, 2, 0.005 * s),
    toonMat("#223a63")
  );
  cover.position.y = 0.012 * s;
  const pages = new THREE.Mesh(
    new RoundedBoxGeometry(0.39 * s, 0.022 * s, 0.26 * s, 2, 0.004 * s),
    toonMat("#faf4e6")
  );
  pages.position.y = 0.032 * s;
  const spread = new THREE.Mesh(
    new THREE.PlaneGeometry(0.38 * s, 0.25 * s),
    new THREE.MeshBasicMaterial({ map: texOpenBook(opts?.leftTitle, opts?.rightTitle, opts?.accent) })
  );
  spread.rotation.x = -Math.PI / 2;
  spread.position.y = 0.045 * s;
  g.add(cover, pages, spread);
  shadowTag(g);
  return g;
}

/** Certified Check Slip prop */
export function createCheckSlip3D(payee = "JOHN", amount = "\$700,000.00", scale = 1): THREE.Group {
  const g = new THREE.Group();
  const slip = new THREE.Mesh(
    new THREE.BoxGeometry(0.28 * scale, 0.004 * scale, 0.13 * scale),
    toonMat("#ffffff", { map: texCheckSlip(payee, amount) })
  );
  slip.position.y = 0.003 * scale;
  g.add(slip);
  shadowTag(g);
  return g;
}

/** Leather Briefcase with brass latches & molded handle */
export function createBriefcase3D(scale = 1): THREE.Group {
  const g = new THREE.Group();
  const leather = toonMat("#4b2e22", { gloss: 0.35 });
  const brass = toonMat("#eab308", { gloss: 1.0 });
  const body = new THREE.Mesh(new RoundedBoxGeometry(0.44 * scale, 0.31 * scale, 0.13 * scale, 4, 0.02 * scale), leather);
  body.position.y = 0.16 * scale;
  const handle = new THREE.Mesh(new THREE.TorusGeometry(0.055 * scale, 0.014 * scale, 8, 14, Math.PI), leather);
  handle.position.y = 0.32 * scale;
  g.add(body, handle);
  for (const lx of [-0.12, 0.12]) {
    const latch = new THREE.Mesh(new RoundedBoxGeometry(0.038 * scale, 0.042 * scale, 0.145 * scale, 2, 0.004 * scale), brass);
    latch.position.set(lx * scale, 0.26 * scale, 0);
    g.add(latch);
  }
  shadowTag(g);
  return g;
}

/** Turned Wooden Judge's Gavel + Sounding Block */
export function createGavel3D(scale = 1): THREE.Group {
  const g = new THREE.Group();
  const wood = toonMat("#6c3b20", { gloss: 0.42 });
  const brass = toonMat("#e5b94c", { gloss: 1.05 });
  const block = new THREE.Mesh(new THREE.CylinderGeometry(0.095 * scale, 0.105 * scale, 0.035 * scale, 20), wood);
  block.position.y = 0.018 * scale;
  const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.014 * scale, 0.017 * scale, 0.26 * scale, 10), wood);
  handle.rotation.z = Math.PI / 2;
  handle.position.set(0.09 * scale, 0.068 * scale, 0);
  const head = new THREE.Mesh(new THREE.CylinderGeometry(0.038 * scale, 0.038 * scale, 0.13 * scale, 16), wood);
  head.rotation.x = Math.PI / 2;
  head.position.set(-0.04 * scale, 0.068 * scale, 0);
  const band = new THREE.Mesh(new THREE.CylinderGeometry(0.041 * scale, 0.041 * scale, 0.024 * scale, 16), brass);
  band.rotation.x = Math.PI / 2;
  band.position.copy(head.position);
  g.add(block, handle, head, band);
  shadowTag(g);
  return g;
}

/** Detailed Wood Cafe / Kitchen Table + Chairs + Cylindrical Cans */
export function createCafeTable3D(opts?: { scale?: number; withChairs?: boolean; canBrand?: string }): THREE.Group {
  const s = opts?.scale ?? 1;
  const g = new THREE.Group();
  const wood = toonMat("#ffffff", { map: texWoodPlanks("#a56c42", "#7d4f2d", "cafe"), gloss: 0.26 });
  const iron = toonMat("#2c303a", { gloss: 0.4 });
  const top = new THREE.Mesh(new RoundedBoxGeometry(1.18 * s, 0.06 * s, 0.78 * s, 3, 0.016 * s), wood);
  top.position.y = 0.73 * s;
  g.add(top);
  for (const sx of [-0.46, 0.46]) {
    for (const sz of [-0.28, 0.28]) {
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.028 * s, 0.02 * s, 0.72 * s, 10), iron);
      leg.position.set(sx * s, 0.36 * s, sz * s);
      g.add(leg);
    }
  }
  if (opts?.withChairs !== false) {
    for (const dir of [-1, 1]) {
      const ch = new THREE.Group();
      ch.position.set(dir * 0.72 * s, 0, 0);
      ch.rotation.y = dir === -1 ? Math.PI / 2 : -Math.PI / 2;
      const seat = new THREE.Mesh(new RoundedBoxGeometry(0.38 * s, 0.04 * s, 0.38 * s, 3, 0.012 * s), wood);
      seat.position.y = 0.44 * s;
      const back = new THREE.Mesh(new RoundedBoxGeometry(0.36 * s, 0.36 * s, 0.036 * s, 3, 0.01 * s), wood);
      back.position.set(0, 0.65 * s, -0.17 * s);
      ch.add(seat, back);
      for (const lx of [-0.15, 0.15]) {
        for (const lz of [-0.15, 0.15]) {
          const cl = new THREE.Mesh(new THREE.CylinderGeometry(0.018 * s, 0.014 * s, 0.43 * s, 8), iron);
          cl.position.set(lx * s, 0.215 * s, lz * s);
          ch.add(cl);
        }
      }
      g.add(ch);
    }
  }
  if (opts?.canBrand !== "") {
    const can = createSodaCan3D({ brand: opts?.canBrand ?? "FIZZ", scale: 1.08 * s });
    can.position.set(0.24 * s, 0.76 * s, 0.12 * s);
    g.add(can);
  }
  shadowTag(g);
  return g;
}

/** Detailed Shopping Cart loaded with cylindrical cans (no cubes!) */
export function createShoppingCart3D(scale = 1): THREE.Group {
  const g = new THREE.Group();
  const chrome = toonMat("#d6dde7", { gloss: 1.0 });
  const red = toonMat("#d9252d", { gloss: 0.45 });

  // Lower chassis rails + 4 caster wheels
  for (const wx of [-0.21, 0.21]) {
    for (const wz of [-0.30, 0.26]) {
      const wheel = new THREE.Mesh(new THREE.CylinderGeometry(0.052 * scale, 0.052 * scale, 0.028 * scale, 12), toonMat("#1f242c"));
      wheel.rotation.z = Math.PI / 2;
      wheel.position.set(wx * scale, 0.052 * scale, wz * scale);
      g.add(wheel);
    }
    const rail = new THREE.Mesh(new THREE.CylinderGeometry(0.014 * scale, 0.014 * scale, 0.66 * scale, 8), chrome);
    rail.rotation.x = Math.PI / 2;
    rail.position.set(wx * scale, 0.12 * scale, 0);
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.014 * scale, 0.014 * scale, 0.74 * scale, 8), chrome);
    post.position.set(wx * scale, 0.48 * scale, -0.28 * scale);
    post.rotation.x = -0.18;
    g.add(rail, post);
  }

  // Push handle grip
  const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.022 * scale, 0.022 * scale, 0.50 * scale, 12), red);
  handle.rotation.z = Math.PI / 2;
  handle.position.set(0, 0.88 * scale, -0.36 * scale);
  g.add(handle);

  // Basket floor + wire rim frame
  const basketFloor = new THREE.Mesh(new RoundedBoxGeometry(0.46 * scale, 0.025 * scale, 0.60 * scale, 2, 0.008 * scale), chrome);
  basketFloor.position.set(0, 0.46 * scale, 0.03 * scale);
  g.add(basketFloor);

  for (const yBar of [0.58, 0.74]) {
    const fBar = new THREE.Mesh(new THREE.BoxGeometry(0.48 * scale, 0.014 * scale, 0.014 * scale), chrome);
    fBar.position.set(0, yBar * scale, 0.34 * scale);
    const bBar = fBar.clone();
    bBar.position.z = -0.26 * scale;
    g.add(fBar, bBar);
    for (const sx of [-0.24, 0.24]) {
      const sBar = new THREE.Mesh(new THREE.BoxGeometry(0.014 * scale, 0.014 * scale, 0.60 * scale), chrome);
      sBar.position.set(sx * scale, yBar * scale, 0.04 * scale);
      g.add(sBar);
    }
  }

  // Assorted cylindrical cans inside the cart!
  const canColors: [string, string][] = [
    ["#1352b5", "#e12d39"],
    ["#d9252d", "#f4b740"],
    ["#108a58", "#f4b740"],
    ["#e67e22", "#ffffff"],
  ];
  canColors.forEach(([c1, c2], idx) => {
    const can = createSodaCan3D({ brand: "FIZZ", primaryColor: c1, accentColor: c2, scale: 1.55 * scale });
    can.position.set(((idx % 2) - 0.5) * 0.16 * scale, 0.47 * scale, (Math.floor(idx / 2) - 0.4) * 0.18 * scale);
    g.add(can);
  });

  shadowTag(g);
  return g;
}

/** Detailed 1930s Retro Coupe Car (rounded fenders, chrome bumper, grille, whitewall tires, headlights) */
export function createRetroCar3D(color = "#3b75c4", scale = 1): THREE.Group {
  const g = new THREE.Group();
  const paint = toonMat(color, { gloss: 0.78 });
  const darkMetal = toonMat("#262b36", { gloss: 0.4 });
  const chrome = toonMat("#dce3ed", { gloss: 1.15 });
  const glass = toonMat("#a4c8eb", { gloss: 0.95 });

  // Lower body & rounded engine hood
  const chassis = new THREE.Mesh(new RoundedBoxGeometry(1.56 * scale, 0.54 * scale, 3.35 * scale, 5, 0.12 * scale), paint);
  chassis.position.set(0, 0.54 * scale, 0);
  // Passenger cabin
  const cabin = new THREE.Mesh(new RoundedBoxGeometry(1.38 * scale, 0.58 * scale, 1.52 * scale, 5, 0.14 * scale), paint);
  cabin.position.set(0, 0.96 * scale, -0.22 * scale);
  // Windshield & rear window panes
  const wind = new THREE.Mesh(new RoundedBoxGeometry(1.24 * scale, 0.36 * scale, 1.56 * scale, 3, 0.04 * scale), glass);
  wind.position.set(0, 0.98 * scale, -0.22 * scale);
  g.add(chassis, cabin, wind);

  // Sculpted fenders & running boards
  for (const sx of [-0.74, 0.74]) {
    const rb = new THREE.Mesh(new RoundedBoxGeometry(0.18 * scale, 0.08 * scale, 1.5 * scale, 2, 0.02 * scale), darkMetal);
    rb.position.set(sx * scale, 0.25 * scale, -0.05 * scale);
    g.add(rb);
    for (const wz of [-1.06, 1.04]) {
      const wheel = new THREE.Mesh(new THREE.CylinderGeometry(0.32 * scale, 0.32 * scale, 0.18 * scale, 20), toonMat("#1b1f27"));
      wheel.rotation.z = Math.PI / 2;
      wheel.position.set(sx * scale, 0.32 * scale, wz * scale);
      const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.18 * scale, 0.18 * scale, 0.19 * scale, 16), chrome);
      hub.rotation.z = Math.PI / 2;
      hub.position.copy(wheel.position);
      g.add(wheel, hub);
    }
  }

  // Front grille + chrome bumpers + warm headlights
  const grille = new THREE.Mesh(new RoundedBoxGeometry(0.56 * scale, 0.42 * scale, 0.1 * scale, 3, 0.04 * scale), chrome);
  grille.position.set(0, 0.56 * scale, 1.68 * scale);
  const fBump = new THREE.Mesh(new RoundedBoxGeometry(1.62 * scale, 0.1 * scale, 0.12 * scale, 3, 0.03 * scale), chrome);
  fBump.position.set(0, 0.29 * scale, 1.74 * scale);
  const rBump = fBump.clone();
  rBump.position.z = -1.74 * scale;
  g.add(grille, fBump, rBump);

  for (const hx of [-0.52, 0.52]) {
    const lamp = new THREE.Mesh(
      new THREE.SphereGeometry(0.11 * scale, 12, 10),
      toonMat("#fff6c4", { emissive: "#ffe89e", emissiveIntensity: 0.45, gloss: 0.9 })
    );
    lamp.position.set(hx * scale, 0.62 * scale, 1.66 * scale);
    g.add(lamp);
  }

  shadowTag(g);
  return g;
}

/** Detailed wooden store shelving loaded with cylindrical cans & painted cartons */
export function createStoreShelf3D(width = 2.6, scale = 1): THREE.Group {
  const g = new THREE.Group();
  const wood = toonMat("#8a5836", { map: texWoodPlanks("#98633e", "#6d4227", "shelf") });
  const backing = new THREE.Mesh(new THREE.BoxGeometry(width * scale, 1.85 * scale, 0.08 * scale), wood);
  backing.position.y = 0.94 * scale;
  g.add(backing);

  const palettes: [string, string][] = [
    ["#1352b5", "#e12d39"],
    ["#d9252d", "#f4b740"],
    ["#148c5a", "#f4b740"],
    ["#e67e22", "#ffffff"],
  ];

  for (let row = 0; row < 4; row++) {
    const sy = (0.28 + row * 0.44) * scale;
    const shelf = new THREE.Mesh(new RoundedBoxGeometry(width * scale, 0.045 * scale, 0.46 * scale, 2, 0.008 * scale), wood);
    shelf.position.set(0, sy, 0.21 * scale);
    g.add(shelf);

    // Populate top 3 visible rows with alternating cylindrical cans & detailed goods boxes
    const cols = Math.floor(width / 0.26);
    for (let c = 0; c < cols; c++) {
      const cx = (-width * 0.42 + c * (width * 0.84 / Math.max(1, cols - 1))) * scale;
      if ((c + row) % 2 === 0) {
        const [pCol, aCol] = palettes[(c + row) % palettes.length];
        const can = createSodaCan3D({ brand: "FIZZ", primaryColor: pCol, accentColor: aCol, scale: 1.45 * scale });
        can.position.set(cx, sy + 0.022 * scale, 0.25 * scale);
        g.add(can);
      } else {
        const box = new THREE.Mesh(
          new RoundedBoxGeometry(0.14 * scale, 0.22 * scale, 0.10 * scale, 2, 0.008 * scale),
          toonMat(palettes[(c + row) % palettes.length][0], { map: texShelfGoods(`r${row}c${c}`) })
        );
        box.position.set(cx, sy + 0.13 * scale, 0.24 * scale);
        g.add(box);
      }
    }
  }

  shadowTag(g);
  return g;
}

/** Street Lamp Post with ornate base & glowing lantern globe */
export function createStreetLamp3D(lit = false, scale = 1): THREE.Group {
  const g = new THREE.Group();
  const iron = toonMat("#242936", { gloss: 0.45 });
  const base = new THREE.Mesh(new THREE.CylinderGeometry(0.09 * scale, 0.16 * scale, 0.45 * scale, 12), iron);
  base.position.y = 0.225 * scale;
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.045 * scale, 0.075 * scale, 3.1 * scale, 12), iron);
  pole.position.y = 1.9 * scale;
  const globe = new THREE.Mesh(
    new THREE.SphereGeometry(0.2 * scale, 14, 12),
    toonMat("#fff7db", { emissive: "#ffd57e", emissiveIntensity: lit ? 0.95 : 0.16, gloss: 0.8 })
  );
  globe.position.y = 3.55 * scale;
  const cap = new THREE.Mesh(new THREE.ConeGeometry(0.24 * scale, 0.12 * scale, 12), iron);
  cap.position.y = 3.74 * scale;
  g.add(base, pole, globe, cap);
  shadowTag(g);
  return g;
}

/** Parking Meter on sidewalk curb */
export function createParkingMeter3D(scale = 1): THREE.Group {
  const g = new THREE.Group();
  const metal = toonMat("#748094", { gloss: 0.65 });
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.032 * scale, 0.038 * scale, 0.96 * scale, 10), metal);
  pole.position.y = 0.48 * scale;
  const head = new THREE.Mesh(new RoundedBoxGeometry(0.15 * scale, 0.24 * scale, 0.10 * scale, 3, 0.03 * scale), metal);
  head.position.y = 1.05 * scale;
  const flag = new THREE.Mesh(new THREE.BoxGeometry(0.08 * scale, 0.05 * scale, 0.02 * scale), toonMat("#e0312d"));
  flag.position.set(0, 1.08 * scale, 0.055 * scale);
  g.add(pole, head, flag);
  shadowTag(g);
  return g;
}

/** Clustered Painted Stylized Street Tree */
export function createParkTree3D(height = 4.2, leafColor = "#589e4e", scale = 1): THREE.Group {
  const g = new THREE.Group();
  const trunk = new THREE.Mesh(
    new THREE.CylinderGeometry(0.14 * scale, 0.24 * scale, height * 0.44 * scale, 10),
    toonMat("#6f4931")
  );
  trunk.position.y = height * 0.22 * scale;
  g.add(trunk);

  const leafMat = toonMat(leafColor);
  const puffs: [number, number, number, number][] = [
    [0, height * 0.62, 0, height * 0.34],
    [-height * 0.2, height * 0.52, height * 0.1, height * 0.24],
    [height * 0.22, height * 0.54, -height * 0.08, height * 0.25],
    [0, height * 0.80, 0, height * 0.26],
  ];
  puffs.forEach(([x, y, z, r]) => {
    const m = new THREE.Mesh(new THREE.DodecahedronGeometry(r * scale, 1), leafMat);
    m.position.set(x * scale, y * scale, z * scale);
    g.add(m);
  });
  shadowTag(g);
  return g;
}

/** Wall Clock with painted dial & crisp hands */
export function createWallClock3D(radius = 0.34): THREE.Group {
  const g = new THREE.Group();
  const rim = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius, 0.07, 24), toonMat("#2b2633", { gloss: 0.4 }));
  rim.rotation.x = Math.PI / 2;
  const face = new THREE.Mesh(
    new THREE.CircleGeometry(radius * 0.9, 24),
    new THREE.MeshBasicMaterial({ map: texWallClockFace() })
  );
  face.position.z = 0.038;
  g.add(rim, face);
  shadowTag(g);
  return g;
}

/** Sleek Harrier Jump-Jet Miniaturized / Showcase Prop with Pepsi Livery */
export function createHarrierJet3D(scale = 1): THREE.Group {
  const g = new THREE.Group();
  const blue = toonMat("#15469e", { gloss: 0.72 });
  const red = toonMat("#e0312d", { gloss: 0.68 });
  const silver = toonMat("#d8e0eb", { gloss: 0.95 });
  const canopyMat = toonMat("#77b5f7", { gloss: 1.0 });

  const fuse = new THREE.Mesh(new THREE.CylinderGeometry(0.32 * scale, 0.42 * scale, 3.2 * scale, 16), blue);
  fuse.rotation.x = Math.PI / 2;
  fuse.position.y = 0.85 * scale;
  const nose = new THREE.Mesh(new THREE.ConeGeometry(0.32 * scale, 0.95 * scale, 16), red);
  nose.rotation.x = Math.PI / 2;
  nose.position.set(0, 0.85 * scale, 2.05 * scale);
  const canopy = new THREE.Mesh(new RoundedBoxGeometry(0.42 * scale, 0.34 * scale, 1.05 * scale, 4, 0.14 * scale), canopyMat);
  canopy.position.set(0, 1.18 * scale, 0.85 * scale);
  const wing = new THREE.Mesh(new RoundedBoxGeometry(2.85 * scale, 0.08 * scale, 0.95 * scale, 3, 0.03 * scale), silver);
  wing.position.set(0, 0.92 * scale, -0.1 * scale);
  const fin = new THREE.Mesh(new RoundedBoxGeometry(0.08 * scale, 0.82 * scale, 0.65 * scale, 3, 0.02 * scale), red);
  fin.position.set(0, 1.42 * scale, -1.25 * scale);
  g.add(fuse, nose, canopy, wing, fin);
  shadowTag(g);
  return g;
}

/** Detailed Mars Climate Orbiter Spacecraft (gold Kapton thermal bus, parabolic dish, solar wing, thruster bells + RCS flames) */
export function createMarsProbe3D(scale = 1): THREE.Group {
  const g = new THREE.Group();
  const goldFoil = toonMat("#eeb93a", { gloss: 0.92 });
  const silver = toonMat("#d8e0eb", { gloss: 0.95 });
  const darkMetal = toonMat("#2b3242", { gloss: 0.45 });
  const solarMat = toonMat("#1b499c", { gloss: 0.78 });

  // Main hexagonal/beveled spacecraft bus wrapped in gold foil
  const bus = new THREE.Mesh(new RoundedBoxGeometry(0.68 * scale, 0.62 * scale, 0.68 * scale, 4, 0.05 * scale), goldFoil);
  bus.name = "probe_bus";
  g.add(bus);

  // High-gain parabolic communications dish (LatheGeometry)
  const dishPts = [
    new THREE.Vector2(0.01, 0),
    new THREE.Vector2(0.18 * scale, 0.03 * scale),
    new THREE.Vector2(0.36 * scale, 0.12 * scale),
    new THREE.Vector2(0.45 * scale, 0.24 * scale),
  ];
  const dish = new THREE.Mesh(new THREE.LatheGeometry(dishPts, 24), toonMat("#f6f4ef", { gloss: 0.55, side: THREE.DoubleSide }));
  dish.position.set(0, 0.34 * scale, 0);
  const feedHorn = new THREE.Mesh(new THREE.CylinderGeometry(0.016 * scale, 0.03 * scale, 0.28 * scale, 10), silver);
  feedHorn.position.set(0, 0.50 * scale, 0);
  const feedTip = new THREE.Mesh(new THREE.SphereGeometry(0.042 * scale, 10, 10), darkMetal);
  feedTip.position.set(0, 0.64 * scale, 0);
  g.add(dish, feedHorn, feedTip);

  // Asymmetric Articulated Multi-Panel Solar Array Wing (+X side, matching authentic MCO layout!)
  const yoke = new THREE.Mesh(new THREE.CylinderGeometry(0.025 * scale, 0.025 * scale, 0.32 * scale, 8), silver);
  yoke.rotation.z = Math.PI / 2;
  yoke.position.set(0.46 * scale, 0, 0);
  g.add(yoke);
  for (let i = 0; i < 3; i++) {
    const panel = new THREE.Mesh(new RoundedBoxGeometry(0.56 * scale, 0.03 * scale, 0.76 * scale, 2, 0.008 * scale), solarMat);
    panel.position.set((0.86 + i * 0.60) * scale, 0, 0);
    const frame = new THREE.Mesh(new THREE.BoxGeometry(0.58 * scale, 0.02 * scale, 0.78 * scale), silver);
    frame.position.copy(panel.position);
    g.add(frame, panel);
  }

  // Opposite-side magnetometer boom & star-tracker optical camera housing
  const boom = new THREE.Mesh(new THREE.CylinderGeometry(0.015 * scale, 0.022 * scale, 0.95 * scale, 8), silver);
  boom.rotation.z = Math.PI / 2;
  boom.position.set(-0.78 * scale, -0.04 * scale, 0);
  const tracker = new THREE.Mesh(new THREE.CylinderGeometry(0.075 * scale, 0.095 * scale, 0.16 * scale, 12), silver);
  tracker.rotation.x = Math.PI / 2;
  tracker.position.set(0.18 * scale, -0.1 * scale, 0.38 * scale);
  g.add(boom, tracker);

  // Bottom Main Orbital Insertion Engine Bell + Optional Thruster Flame Plumes
  const bell = new THREE.Mesh(new THREE.CylinderGeometry(0.09 * scale, 0.20 * scale, 0.26 * scale, 18), darkMetal);
  bell.position.set(0, -0.44 * scale, 0);
  const flame = new THREE.Mesh(
    new THREE.ConeGeometry(0.16 * scale, 0.62 * scale, 14),
    new THREE.MeshBasicMaterial({ color: "#ff7e38", transparent: true, opacity: 0.88 })
  );
  flame.rotation.x = Math.PI;
  flame.position.set(0, -0.82 * scale, 0);
  flame.name = "probe_flame";
  flame.layers.set(NOINK);
  g.add(bell, flame);

  shadowTag(g, true, false);
  return g;
}

/** Stylized Toon Mars Planet with procedural craters/polar caps + soft orange atmospheric rim glow */
export function createMarsPlanet3D(radius = 3.2): THREE.Group {
  const g = new THREE.Group();
  const marsMat = toonMat("#ffffff", { map: texMarsSurface(), emissive: "#5c1b0e", emissiveIntensity: 0.18 });
  const sphere = new THREE.Mesh(new THREE.SphereGeometry(radius, 36, 26), marsMat);
  sphere.receiveShadow = true;
  // Soft atmospheric rim halo
  const atmo = new THREE.Mesh(
    new THREE.SphereGeometry(radius * 1.045, 32, 22),
    new THREE.MeshBasicMaterial({ color: "#ff8c5a", transparent: true, opacity: 0.16, side: THREE.BackSide, depthWrite: false })
  );
  atmo.layers.set(NOINK);
  g.add(sphere, atmo);
  return g;
}

/** Detailed Mission Control Engineering Desk Console with telemetry monitor, indicator lamps, throttle & coffee mug */
export function createMissionConsole3D(opts?: {
  headline?: string;
  subline?: string;
  mode?: "nominal" | "warn" | "crash";
  scale?: number;
}): THREE.Group {
  const s = opts?.scale ?? 1;
  const g = new THREE.Group();
  const steel = toonMat("#4d596e", { gloss: 0.45 });
  const trim = toonMat("#2b3342", { gloss: 0.55 });
  const bezel = toonMat("#1f2430", { gloss: 0.4 });

  // Lower console desk base & tilted instrument slope
  const base = new THREE.Mesh(new RoundedBoxGeometry(1.75 * s, 0.74 * s, 0.82 * s, 3, 0.025 * s), steel);
  base.position.y = 0.37 * s;
  const counter = new THREE.Mesh(new RoundedBoxGeometry(1.82 * s, 0.06 * s, 0.88 * s, 3, 0.015 * s), trim);
  counter.position.y = 0.76 * s;
  g.add(base, counter);

  // Sloped Telemetry Housing + Dual Monitor Screens
  const hood = new THREE.Mesh(new RoundedBoxGeometry(1.24 * s, 0.62 * s, 0.44 * s, 4, 0.03 * s), bezel);
  hood.position.set(0, 1.08 * s, -0.14 * s);
  const scrTex = texTelemetryScreen(opts?.headline ?? "ALT: 226 KM", opts?.subline ?? "NOMINAL ORBIT", opts?.mode ?? "nominal");
  const scr = new THREE.Mesh(new THREE.PlaneGeometry(1.08 * s, 0.48 * s), new THREE.MeshBasicMaterial({ map: scrTex }));
  scr.position.set(0, 1.08 * s, 0.085 * s);
  scr.name = "console_screen";
  g.add(hood, scr);

  // Illuminated Control Buttons + Mug
  const btnColors = ["#22c55e", "#f4b740", "#ef4444", "#38bdf8"];
  btnColors.forEach((bc, i) => {
    const b = new THREE.Mesh(
      new RoundedBoxGeometry(0.08 * s, 0.035 * s, 0.06 * s, 2, 0.006 * s),
      toonMat(bc, { emissive: bc, emissiveIntensity: 0.45 })
    );
    b.position.set((-0.42 + i * 0.14) * s, 0.805 * s, 0.24 * s);
    g.add(b);
  });

  const can = createSodaCan3D({ brand: "FIZZ", primaryColor: "#1352b5", scale: 1.25 * s });
  can.position.set(0.68 * s, 0.79 * s, 0.22 * s);
  g.add(can);

  shadowTag(g);
  return g;
}

/** Engineering Blueprint Sheet + Rolled Cylinder lying on a desk */
export function createBlueprintScroll3D(title = "SPEC: METRIC (N-s)", sub = "DENVER -> JPL", scale = 1): THREE.Group {
  const g = new THREE.Group();
  const sheet = new THREE.Mesh(
    new THREE.BoxGeometry(0.62 * scale, 0.006 * scale, 0.44 * scale),
    toonMat("#ffffff", { map: texBlueprintSheet(title, sub) })
  );
  sheet.position.y = 0.004 * scale;
  const roll = new THREE.Mesh(new THREE.CylinderGeometry(0.026 * scale, 0.026 * scale, 0.46 * scale, 14), toonMat("#d8e8fa"));
  roll.rotation.x = Math.PI / 2;
  roll.position.set(-0.30 * scale, 0.026 * scale, 0);
  g.add(sheet, roll);
  shadowTag(g);
  return g;
}

/** Multi-Stage Delta II Rocket Launcher + Exhaust Plume */
export function createLaunchRocket3D(scale = 1): THREE.Group {
  const g = new THREE.Group();
  const teal = toonMat("#3f94a6", { gloss: 0.55 });
  const white = toonMat("#f6f3ec", { gloss: 0.45 });
  const orange = toonMat("#d94826", { gloss: 0.5 });

  const body = new THREE.Mesh(new THREE.CylinderGeometry(0.46 * scale, 0.48 * scale, 4.8 * scale, 20), teal);
  body.position.y = 2.6 * scale;
  const upper = new THREE.Mesh(new THREE.CylinderGeometry(0.50 * scale, 0.46 * scale, 1.4 * scale, 20), white);
  upper.position.y = 5.6 * scale;
  const fairing = new THREE.Mesh(new THREE.ConeGeometry(0.50 * scale, 1.35 * scale, 20), white);
  fairing.position.y = 6.95 * scale;
  g.add(body, upper, fairing);

  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2 + Math.PI * 0.25;
    const srb = new THREE.Mesh(new THREE.CylinderGeometry(0.14 * scale, 0.14 * scale, 2.2 * scale, 12), white);
    srb.position.set(Math.cos(a) * 0.58 * scale, 1.3 * scale, Math.sin(a) * 0.58 * scale);
    const tip = new THREE.Mesh(new THREE.ConeGeometry(0.14 * scale, 0.36 * scale, 12), orange);
    tip.position.set(Math.cos(a) * 0.58 * scale, 2.58 * scale, Math.sin(a) * 0.58 * scale);
    g.add(srb, tip);
  }
  const exhaust = new THREE.Mesh(
    new THREE.ConeGeometry(0.52 * scale, 1.6 * scale, 14),
    new THREE.MeshBasicMaterial({ color: "#ff922b", transparent: true, opacity: 0.9 })
  );
  exhaust.rotation.x = Math.PI;
  exhaust.position.y = -0.55 * scale;
  exhaust.name = "rocket_exhaust";
  exhaust.layers.set(NOINK);
  g.add(exhaust);
  shadowTag(g);
  return g;
}

/** Warning Red Siren Dome Beacon */
export function createSirenBeacon3D(active = true, scale = 1): THREE.Group {
  const g = new THREE.Group();
  const base = new THREE.Mesh(new THREE.CylinderGeometry(0.14 * scale, 0.16 * scale, 0.08 * scale, 16), toonMat("#262b36"));
  base.position.y = 0.04 * scale;
  const dome = new THREE.Mesh(
    new THREE.CapsuleGeometry(0.10 * scale, 0.10 * scale, 8, 14),
    toonMat("#ef4444", { emissive: "#ff2a2a", emissiveIntensity: active ? 1.1 : 0.15, gloss: 0.95 })
  );
  dome.position.y = 0.16 * scale;
  dome.name = "siren_dome";
  g.add(base, dome);
  shadowTag(g);
  return g;
}

/**
 * Expressive 3D cartoon-ink rat with lathed plump body, pointed snout, round pink-lined ears,
 * whiskers, paws, and either a long curvy tail or a short bandaged stump (`hasTail = false`).
 */
export function createRat3D(opts?: {
  hasTail?: boolean;
  color?: string;
  scale?: number;
}): THREE.Group {
  const s = opts?.scale ?? 1;
  const hasTail = opts?.hasTail ?? true;
  const g = new THREE.Group();
  const fur = toonMat(opts?.color ?? "#7e7884", { gloss: 0.14 });
  const belly = toonMat("#b8b2be", { gloss: 0.12 });
  const pink = toonMat("#f09aa8", { gloss: 0.25 });
  const dark = toonMat("#1d1624", { gloss: 0.95 });
  const white = toonMat("#fdf9f6", { gloss: 0.35 });

  // Plump lathed torso + snout facing +Z
  const pts = [
    new THREE.Vector2(0.001, -0.18 * s),
    new THREE.Vector2(0.065 * s, -0.16 * s),
    new THREE.Vector2(0.095 * s, -0.05 * s),
    new THREE.Vector2(0.088 * s, 0.08 * s),
    new THREE.Vector2(0.056 * s, 0.18 * s),
    new THREE.Vector2(0.024 * s, 0.25 * s),
    new THREE.Vector2(0.001, 0.27 * s),
  ];
  const body = new THREE.Mesh(new THREE.LatheGeometry(pts, 18), fur);
  body.rotation.x = Math.PI / 2;
  body.position.y = 0.088 * s;
  g.add(body);

  // Soft pale belly patch
  const chest = new THREE.Mesh(new THREE.SphereGeometry(0.068 * s, 12, 10), belly);
  chest.scale.set(0.85, 0.65, 1.35);
  chest.position.set(0, 0.064 * s, 0.02 * s);
  g.add(chest);

  // Ears (left/right) with pink inner shells
  for (const side of [-1, 1]) {
    const ear = new THREE.Mesh(new THREE.CylinderGeometry(0.044 * s, 0.044 * s, 0.014 * s, 14), fur);
    ear.rotation.x = Math.PI / 2 - 0.22;
    ear.rotation.z = side * 0.26;
    ear.position.set(side * 0.055 * s, 0.155 * s, 0.12 * s);
    const inner = new THREE.Mesh(new THREE.CylinderGeometry(0.028 * s, 0.028 * s, 0.016 * s, 12), pink);
    inner.rotation.copy(ear.rotation);
    inner.position.set(side * 0.055 * s, 0.155 * s, 0.123 * s);
    g.add(ear, inner);
  }

  // Eyes + shiny catchlights + pink nose tip
  for (const side of [-1, 1]) {
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.015 * s, 10, 10), dark);
    eye.position.set(side * 0.028 * s, 0.122 * s, 0.195 * s);
    const glint = new THREE.Mesh(new THREE.SphereGeometry(0.005 * s, 6, 6), white);
    glint.position.set(side * 0.028 * s + 0.004 * s, 0.128 * s, 0.207 * s);
    glint.layers.set(NOINK);
    g.add(eye, glint);
  }
  const nose = new THREE.Mesh(new THREE.SphereGeometry(0.017 * s, 10, 10), pink);
  nose.position.set(0, 0.095 * s, 0.268 * s);
  g.add(nose);

  // Whiskers
  for (const side of [-1, 1]) {
    for (const wy of [0.092, 0.104]) {
      const w = new THREE.Mesh(new THREE.CylinderGeometry(0.002 * s, 0.002 * s, 0.08 * s, 5), dark);
      w.rotation.z = Math.PI / 2 + side * (wy > 0.1 ? -0.14 : 0.12);
      w.position.set(side * 0.055 * s, wy * s, 0.23 * s);
      g.add(w);
    }
  }

  // Four little paws anchored on ground y = 0
  for (const [px, pz] of [
    [-0.052, 0.11],
    [0.052, 0.11],
    [-0.062, -0.10],
    [0.062, -0.10],
  ]) {
    const paw = new THREE.Mesh(new RoundedBoxGeometry(0.032 * s, 0.022 * s, 0.048 * s, 2, 0.007 * s), pink);
    paw.position.set(px * s, 0.012 * s, pz * s);
    g.add(paw);
  }

  if (hasTail) {
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0.075 * s, -0.165 * s),
      new THREE.Vector3(0.045 * s, 0.048 * s, -0.27 * s),
      new THREE.Vector3(-0.03 * s, 0.032 * s, -0.37 * s),
      new THREE.Vector3(0.02 * s, 0.042 * s, -0.46 * s),
    ]);
    const tail = new THREE.Mesh(new THREE.TubeGeometry(curve, 16, 0.012 * s, 8, false), pink);
    tail.name = "rat_tail";
    g.add(tail);
  } else {
    // Bandaged white stub so tailless rats read instantly on screen!
    const bandage = new THREE.Mesh(new THREE.CylinderGeometry(0.026 * s, 0.024 * s, 0.036 * s, 12), white);
    bandage.rotation.x = Math.PI / 2;
    bandage.position.set(0, 0.076 * s, -0.175 * s);
    const tip = new THREE.Mesh(new THREE.SphereGeometry(0.016 * s, 8, 8), pink);
    tip.position.set(0, 0.076 * s, -0.195 * s);
    g.add(bandage, tip);
  }

  shadowTag(g);
  return g;
}

/** Cast-iron Hanoi street manhole frame with open tilted cover and dark sewer shaft */
export function createSewerManhole3D(opts?: { open?: boolean; scale?: number }): THREE.Group {
  const s = opts?.scale ?? 1;
  const open = opts?.open ?? true;
  const g = new THREE.Group();
  const iron = toonMat("#3f4552", { gloss: 0.45 });
  const darkShaft = new THREE.MeshBasicMaterial({ color: "#0b0912" });

  const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.56 * s, 0.60 * s, 0.07 * s, 24), iron);
  collar.position.y = 0.035 * s;
  const hole = new THREE.Mesh(new THREE.CircleGeometry(0.46 * s, 24), darkShaft);
  hole.rotation.x = -Math.PI / 2;
  hole.position.y = 0.072 * s;
  hole.layers.set(NOINK);
  g.add(collar, hole);

  const lid = new THREE.Group();
  const disc = new THREE.Mesh(new THREE.CylinderGeometry(0.47 * s, 0.47 * s, 0.045 * s, 22), iron);
  lid.add(disc);
  for (const ang of [0, Math.PI / 3, (2 * Math.PI) / 3]) {
    const bar = new THREE.Mesh(new RoundedBoxGeometry(0.82 * s, 0.056 * s, 0.055 * s, 2, 0.008 * s), iron);
    bar.rotation.y = ang;
    lid.add(bar);
  }
  if (open) {
    lid.position.set(-0.46 * s, 0.34 * s, -0.18 * s);
    lid.rotation.set(0.24, 0.3, 1.05);
  } else {
    lid.position.set(0, 0.074 * s, 0);
  }
  g.add(lid);
  shadowTag(g);
  return g;
}

/** Tied twine bundle of severed rat tails for bounty desk & exchange counter */
export function createRatTailBundle3D(opts?: { count?: number; scale?: number }): THREE.Group {
  const s = opts?.scale ?? 1;
  const count = opts?.count ?? 7;
  const g = new THREE.Group();
  const tailMat = toonMat("#d98b99", { gloss: 0.22 });
  const twineMat = toonMat("#c49a5c", { gloss: 0.1 });

  for (let i = 0; i < count; i++) {
    const a = ((i / Math.max(1, count - 1)) - 0.5) * 0.9;
    const yOff = (i % 3) * 0.016 * s;
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(Math.sin(a) * 0.05 * s, 0.02 * s + yOff, -0.16 * s),
      new THREE.Vector3(Math.sin(a) * 0.015 * s, 0.032 * s + yOff, 0),
      new THREE.Vector3(-Math.sin(a) * 0.06 * s, 0.018 * s + yOff, 0.18 * s),
    ]);
    const tail = new THREE.Mesh(new THREE.TubeGeometry(curve, 12, 0.012 * s, 7, false), tailMat);
    g.add(tail);
  }
  const tie = new THREE.Mesh(new THREE.TorusGeometry(0.048 * s, 0.011 * s, 8, 16), twineMat);
  tie.position.set(0, 0.035 * s, 0);
  g.add(tie);
  shadowTag(g);
  return g;
}

/** Stacked 1-cent brass/copper coins with stamped metallic rims */
export function createCoinStack3D(opts?: { stacks?: number; coinsPerStack?: number; scale?: number }): THREE.Group {
  const s = opts?.scale ?? 1;
  const stacks = opts?.stacks ?? 3;
  const baseCoins = opts?.coinsPerStack ?? 7;
  const g = new THREE.Group();
  const gold = toonMat("#e5b53d", { gloss: 1.05 });
  const copper = toonMat("#d1843b", { gloss: 0.95 });

  for (let st = 0; st < stacks; st++) {
    const cx = (st - (stacks - 1) * 0.5) * 0.105 * s;
    const cz = (st % 2 === 0 ? -0.025 : 0.03) * s;
    const n = Math.max(3, baseCoins - (st % 3) * 2);
    for (let i = 0; i < n; i++) {
      const coin = new THREE.Mesh(
        new THREE.CylinderGeometry(0.048 * s, 0.048 * s, 0.014 * s, 16),
        i % 2 === 0 ? gold : copper
      );
      coin.position.set(cx + Math.sin(i * 1.7 + st) * 0.004 * s, (0.008 + i * 0.015) * s, cz);
      g.add(coin);
    }
  }
  shadowTag(g);
  return g;
}

/** Slatted wooden backyard rat-breeding crate with small rats visible inside */
export function createRatCrate3D(opts?: { label?: string; scale?: number }): THREE.Group {
  const s = opts?.scale ?? 1;
  const g = new THREE.Group();
  const wood = toonMat("#ffffff", { map: texWoodPlanks("#a37146", "#7a512e", "crate") });
  const darkWood = toonMat("#5c3b20", { gloss: 0.18 });

  const base = new THREE.Mesh(new RoundedBoxGeometry(0.92 * s, 0.06 * s, 0.66 * s, 2, 0.01 * s), darkWood);
  base.position.y = 0.03 * s;
  const roof = new THREE.Mesh(new RoundedBoxGeometry(0.96 * s, 0.06 * s, 0.70 * s, 2, 0.01 * s), wood);
  roof.position.y = 0.62 * s;
  g.add(base, roof);

  for (const px of [-0.42, 0.42]) {
    for (const pz of [-0.29, 0.29]) {
      const post = new THREE.Mesh(new RoundedBoxGeometry(0.07 * s, 0.58 * s, 0.07 * s, 2, 0.01 * s), darkWood);
      post.position.set(px * s, 0.32 * s, pz * s);
      g.add(post);
    }
  }
  for (const sy of [0.16, 0.32, 0.48]) {
    const slatF = new THREE.Mesh(new RoundedBoxGeometry(0.86 * s, 0.07 * s, 0.025 * s, 2, 0.006 * s), wood);
    slatF.position.set(0, sy * s, 0.31 * s);
    const slatB = slatF.clone();
    slatB.position.z = -0.31 * s;
    g.add(slatF, slatB);
  }
  const stencil = new THREE.Mesh(
    new THREE.PlaneGeometry(0.56 * s, 0.16 * s),
    new THREE.MeshBasicMaterial({ map: texShopSign(opts?.label ?? "RAT FARM", "BREEDING CRATE", "#5c3b20", "#fcf7ea", "#d97706") })
  );
  stencil.position.set(0, 0.32 * s, 0.326 * s);
  g.add(stencil);

  // Two cozy rats inside crate
  const r1 = createRat3D({ hasTail: false, color: "#7f7986", scale: 0.85 * s });
  r1.position.set(-0.18 * s, 0.06 * s, 0.06 * s);
  r1.rotation.y = 0.35;
  const r2 = createRat3D({ hasTail: true, color: "#918a96", scale: 0.8 * s });
  r2.position.set(0.18 * s, 0.06 * s, -0.05 * s);
  r2.rotation.y = -0.45;
  g.add(r1, r2);

  shadowTag(g);
  return g;
}

/** Standing Colonial Notice / Bounty Board with optional red CANCELED stamp */
export function createBountySign3D(opts?: {
  title?: string;
  sub?: string;
  canceled?: boolean;
  scale?: number;
}): THREE.Group {
  const s = opts?.scale ?? 1;
  const g = new THREE.Group();
  const wood = toonMat("#6c4226", { gloss: 0.22 });
  const frameMat = toonMat("#4d2d18", { gloss: 0.25 });

  // Dual wooden stand posts + feet
  for (const sx of [-0.36, 0.36]) {
    const post = new THREE.Mesh(new RoundedBoxGeometry(0.065 * s, 1.48 * s, 0.065 * s, 2, 0.01 * s), wood);
    post.position.set(sx * s, 0.74 * s, 0);
    const foot = new THREE.Mesh(new RoundedBoxGeometry(0.11 * s, 0.05 * s, 0.36 * s, 2, 0.01 * s), frameMat);
    foot.position.set(sx * s, 0.025 * s, 0);
    g.add(post, foot);
  }

  const board = new THREE.Mesh(new RoundedBoxGeometry(0.92 * s, 0.68 * s, 0.07 * s, 3, 0.012 * s), frameMat);
  board.position.set(0, 1.12 * s, 0);
  g.add(board);

  // Canvas2D parchment poster with crisp notice & optional red CANCELED stamp
  const c = document.createElement("canvas");
  c.width = 512;
  c.height = 384;
  const ctx = c.getContext("2d")!;
  ctx.fillStyle = "#f7edd7";
  ctx.fillRect(0, 0, 512, 384);
  ctx.strokeStyle = "#3a2718";
  ctx.lineWidth = 10;
  ctx.strokeRect(16, 16, 480, 352);

  ctx.fillStyle = "#1f2430";
  ctx.font = "900 50px sans-serif";
  ctx.textAlign = "center";
  ctx.fillText(opts?.title ?? "BOUNTY: 1 CENT", 256, 130);

  ctx.fillStyle = "#9a3412";
  ctx.font = "800 36px sans-serif";
  ctx.fillText(opts?.sub ?? "PER RAT TAIL", 256, 200);

  ctx.fillStyle = "#4b5563";
  ctx.font = "700 24px sans-serif";
  ctx.fillText("HANOI MUNICIPAL OFFICE — 1902", 256, 295);

  if (opts?.canceled) {
    ctx.save();
    ctx.translate(256, 196);
    ctx.rotate(-0.26);
    ctx.strokeStyle = "#dc2626";
    ctx.lineWidth = 12;
    ctx.fillStyle = "rgba(254,242,242,0.94)";
    ctx.fillRect(-190, -54, 380, 108);
    ctx.strokeRect(-190, -54, 380, 108);
    ctx.fillStyle = "#dc2626";
    ctx.font = "900 64px sans-serif";
    ctx.fillText("CANCELED", 0, 22);
    ctx.restore();
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  const face = new THREE.Mesh(new THREE.PlaneGeometry(0.82 * s, 0.58 * s), new THREE.MeshBasicMaterial({ map: tex }));
  face.position.set(0, 1.12 * s, 0.038 * s);
  face.layers.set(NOINK);
  g.add(face);

  shadowTag(g);
  return g;
}

/**
 * Animated procedural 3D Emu (~1.55u tall): plump feathered torso, bustle tail,
 * long curved S-neck, wide comic amber eyes, beak, and pivoted legs (`userData.legL/legR/neck`).
 */
export function createEmu3D(opts?: { scale?: number; color?: string }): THREE.Group {
  const s = opts?.scale ?? 1;
  const g = new THREE.Group();
  const bodyCol = opts?.color ?? "#5b4837";
  const darkFeather = "#3d3024";
  const bodyMat = toonMat(bodyCol, { gloss: 0.12 });
  const tuftMat = toonMat(darkFeather, { gloss: 0.1 });
  const skinMat = toonMat("#7c736b", { gloss: 0.2 });
  const legMat = toonMat("#9a8b76", { gloss: 0.2 });
  const beakMat = toonMat("#2c2a29", { gloss: 0.35 });
  const eyeWhite = toonMat("#fffdf5", { gloss: 0.4 });
  const eyeAmber = toonMat("#f59e0b", { gloss: 0.5 });

  // Plump feathered egg body + bustle tail tufts
  const torso = new THREE.Mesh(new THREE.SphereGeometry(0.24 * s, 16, 14), bodyMat);
  torso.scale.set(0.92, 1.05, 1.48);
  torso.position.set(0, 0.86 * s, 0);
  g.add(torso);

  for (const [tx, ty, tz, rx] of [
    [0, 0.94, -0.34, -0.5],
    [-0.1, 0.88, -0.32, -0.35],
    [0.1, 0.88, -0.32, -0.35],
    [0, 0.78, -0.34, -0.2],
  ] as [number, number, number, number][]) {
    const tuft = new THREE.Mesh(new THREE.ConeGeometry(0.11 * s, 0.28 * s, 8), tuftMat);
    tuft.position.set(tx * s, ty * s, tz * s);
    tuft.rotation.x = rx;
    g.add(tuft);
  }

  // Articulated neck + head group (faces +Z)
  const neckPivot = new THREE.Group();
  neckPivot.position.set(0, 0.98 * s, 0.24 * s);
  const collar = new THREE.Mesh(new THREE.SphereGeometry(0.13 * s, 10, 10), tuftMat);
  collar.scale.set(0.95, 1.2, 1.0);
  const lowerNeck = new THREE.Mesh(new THREE.CylinderGeometry(0.055 * s, 0.08 * s, 0.32 * s, 10), bodyMat);
  lowerNeck.position.set(0, 0.14 * s, 0.06 * s);
  lowerNeck.rotation.x = 0.32;
  const upperNeck = new THREE.Mesh(new THREE.CylinderGeometry(0.045 * s, 0.055 * s, 0.30 * s, 10), skinMat);
  upperNeck.position.set(0, 0.38 * s, 0.10 * s);
  upperNeck.rotation.x = -0.14;
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.088 * s, 12, 10), tuftMat);
  head.scale.set(0.88, 0.92, 1.15);
  head.position.set(0, 0.54 * s, 0.12 * s);
  const crest = new THREE.Mesh(new THREE.ConeGeometry(0.038 * s, 0.11 * s, 6), tuftMat);
  crest.position.set(0, 0.62 * s, 0.08 * s);
  crest.rotation.x = -0.45;
  const beak = new THREE.Mesh(new THREE.ConeGeometry(0.042 * s, 0.16 * s, 8), beakMat);
  beak.rotation.x = Math.PI * 0.52;
  beak.position.set(0, 0.52 * s, 0.25 * s);
  neckPivot.add(collar, lowerNeck, upperNeck, head, crest, beak);

  for (const sx of [-1, 1]) {
    const ew = new THREE.Mesh(new THREE.SphereGeometry(0.026 * s, 8, 8), eyeWhite);
    ew.position.set(sx * 0.062 * s, 0.56 * s, 0.17 * s);
    const ea = new THREE.Mesh(new THREE.SphereGeometry(0.017 * s, 8, 8), eyeAmber);
    ea.position.set(sx * 0.072 * s, 0.56 * s, 0.185 * s);
    const ep = new THREE.Mesh(new THREE.SphereGeometry(0.01 * s, 6, 6), beakMat);
    ep.position.set(sx * 0.08 * s, 0.56 * s, 0.194 * s);
    neckPivot.add(ew, ea, ep);
  }
  g.add(neckPivot);

  // Pivoted long sprinting legs
  const buildLeg = (sx: number) => {
    const leg = new THREE.Group();
    leg.position.set(sx * 0.11 * s, 0.68 * s, 0);
    const thigh = new THREE.Mesh(new THREE.CylinderGeometry(0.058 * s, 0.042 * s, 0.24 * s, 8), tuftMat);
    thigh.position.y = -0.10 * s;
    const shin = new THREE.Mesh(new THREE.CylinderGeometry(0.024 * s, 0.02 * s, 0.48 * s, 8), legMat);
    shin.position.y = -0.44 * s;
    const foot = new THREE.Group();
    foot.position.set(0, -0.66 * s, 0.02 * s);
    for (const [fx, ry] of [[-0.035, -0.35], [0, 0], [0.035, 0.35]] as [number, number][]) {
      const toe = new THREE.Mesh(new RoundedBoxGeometry(0.022 * s, 0.022 * s, 0.14 * s, 2, 0.005 * s), legMat);
      toe.position.set(fx * s, 0, 0.05 * s);
      toe.rotation.y = ry;
      foot.add(toe);
    }
    leg.add(thigh, shin, foot);
    return leg;
  };
  const legL = buildLeg(-1);
  const legR = buildLeg(1);
  g.add(legL, legR);

  g.userData = { legL, legR, neck: neckPivot };
  shadowTag(g);
  return g;
}

/**
 * 1914 Lewis gun: fat cooling shroud with radiator fins in the open mouth, ribbed 47-round pan,
 * ring sight, shaped walnut stock, and a braced tripod. +Z is forward.
 * Static parts are merged per material to keep draw calls low.
 * userData: { body, flash, pan } (spin pan.rotation.y while firing).
 */
export function createLewisGun3D(opts?: { tripod?: boolean; scale?: number }): THREE.Group {
  type Pt3 = [number, number, number];
  const s = opts?.scale ?? 1;
  const hasTripod = opts?.tripod !== false;
  const gunMetal = toonMat("#3d4756", { gloss: 0.85 });
  const darkMetal = toonMat("#1f2630", { gloss: 0.72 });
  const brass = toonMat("#c0923f", { gloss: 0.9 });
  const wood = toonMat("#7a4a27", { gloss: 0.22 });

  const g = new THREE.Group();
  const pivotY = (hasTripod ? 0.72 : 0.14) * s;
  const body = new THREE.Group();
  body.position.y = pivotY;
  const pan = new THREE.Group();
  pan.position.set(0, 0.147 * s, 0.01 * s);

  type Batch = Map<THREE.Material, THREE.BufferGeometry[]>;
  const bodyParts: Batch = new Map();
  const panParts: Batch = new Map();
  const baseParts: Batch = new Map();

  const put = (b: Batch, m: THREE.Material, geo: THREE.BufferGeometry, pos: Pt3 = [0, 0, 0], rot: Pt3 = [0, 0, 0]) => {
    const out = geo.index ? geo.toNonIndexed() : geo;
    out.applyQuaternion(new THREE.Quaternion().setFromEuler(new THREE.Euler(...rot)));
    out.translate(...pos);
    out.scale(s, s, s);
    let list = b.get(m);
    if (!list) b.set(m, (list = []));
    list.push(out);
  };
  const flush = (b: Batch, parent: THREE.Group) => {
    b.forEach((list, m) => parent.add(new THREE.Mesh(mergeGeometries(list), m)));
  };

  const box = (w: number, h: number, d: number, r = 0) =>
    r ? new RoundedBoxGeometry(w, h, d, 2, r) : new THREE.BoxGeometry(w, h, d);
  const cyl = (r1: number, r2: number, h: number, seg = 12) => new THREE.CylinderGeometry(r1, r2, h, seg);
  const tube = (r1: number, r2: number, len: number, seg = 14) => cyl(r1, r2, len, seg).rotateX(Math.PI / 2);
  const ring = (r: number, t: number, seg = 24) => new THREE.TorusGeometry(r, t, 6, seg);
  const lathe = (pts: [number, number][], seg = 24) =>
    toCreasedNormals(new THREE.LatheGeometry(pts.map(([r, y]) => new THREE.Vector2(r, y)), seg), Math.PI / 5);
  const profile = (pts: [number, number][], width: number, bevel = 0.008) => {
    const shape = new THREE.Shape(pts.map(([z, y]) => new THREE.Vector2(z, y)));
    return new THREE.ExtrudeGeometry(shape, {
      depth: width - bevel * 2,
      bevelThickness: bevel,
      bevelSize: bevel,
      bevelOffset: -bevel,
      bevelSegments: 2,
    })
      .translate(0, 0, -(width / 2 - bevel))
      .rotateY(-Math.PI / 2);
  };
  const rod = (b: Batch, m: THREE.Material, a: THREE.Vector3, c: THREE.Vector3, r1: number, r2: number) => {
    const dir = c.clone().sub(a);
    const geo = cyl(r2, r1, dir.length(), 10);
    geo.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize()));
    put(b, m, geo, a.clone().add(c).multiplyScalar(0.5).toArray() as Pt3);
  };

  const AXIS = 0.04;

  // cooling shroud, fins, muzzle
  put(
    bodyParts,
    gunMetal,
    lathe([
      [0.045, 0.13],
      [0.07, 0.15],
      [0.07, 0.655],
      [0.061, 0.69],
      [0.052, 0.775],
      [0.056, 0.782],
      [0.056, 0.808],
      [0.045, 0.808],
      [0.042, 0.74],
    ]).rotateX(Math.PI / 2),
    [0, AXIS, 0]
  );
  put(bodyParts, darkMetal, new THREE.CircleGeometry(0.044, 20), [0, AXIS, 0.745]);
  for (const z of [0.168, 0.2, 0.645]) put(bodyParts, darkMetal, ring(0.07, 0.007), [0, AXIS, z]);
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    put(bodyParts, gunMetal, box(0.025, 0.005, 0.05).translate(0.031, 0, 0), [0, AXIS, 0.772], [0, 0, a]);
  }
  put(bodyParts, darkMetal, tube(0.019, 0.021, 0.1), [0, AXIS, 0.795]);
  put(bodyParts, gunMetal, tube(0.028, 0.022, 0.032), [0, AXIS, 0.838]);
  put(bodyParts, darkMetal, ring(0.019, 0.006, 14), [0, AXIS, 0.854]);

  // gas cylinder + regulator slung under the shroud
  put(bodyParts, darkMetal, tube(0.022, 0.022, 0.46), [0, -0.038, 0.35]);
  put(bodyParts, brass, tube(0.027, 0.027, 0.035), [0, -0.038, 0.58]);
  put(bodyParts, gunMetal, box(0.03, 0.04, 0.03, 0.005), [0, -0.025, 0.54]);

  // front sight blade between two guard ears
  put(bodyParts, darkMetal, box(0.05, 0.016, 0.04, 0.004), [0, AXIS + 0.075, 0.645]);
  put(bodyParts, darkMetal, box(0.007, 0.045, 0.014), [0, AXIS + 0.1, 0.645]);
  for (const x of [-0.019, 0.019]) {
    put(bodyParts, darkMetal, box(0.006, 0.038, 0.024), [x, AXIS + 0.095, 0.645], [0, 0, -x * 14]);
  }

  // receiver
  put(bodyParts, darkMetal, box(0.1, 0.125, 0.39, 0.016), [0, 0.027, -0.055]);
  put(bodyParts, gunMetal, box(0.07, 0.022, 0.34, 0.006), [0, 0.09, -0.065]);
  for (const x of [-0.052, 0.052]) {
    put(bodyParts, gunMetal, box(0.008, 0.075, 0.27, 0.003), [x, 0.028, -0.05]);
    for (const z of [-0.165, -0.075, 0.015, 0.065]) {
      put(bodyParts, brass, cyl(0.007, 0.007, 0.008, 8), [x * 1.09, 0.052, z], [0, 0, Math.PI / 2]);
    }
  }
  put(bodyParts, darkMetal, box(0.006, 0.012, 0.13), [-0.058, 0.012, -0.045]);
  put(bodyParts, brass, cyl(0.011, 0.011, 0.05, 10), [-0.075, 0.012, -0.1], [0, 0, Math.PI / 2]);
  put(bodyParts, brass, new THREE.SphereGeometry(0.017, 10, 8), [-0.103, 0.012, -0.1]);
  put(bodyParts, gunMetal, cyl(0.046, 0.046, 0.088, 18), [0, -0.042, 0.025], [0, 0, Math.PI / 2]);
  put(bodyParts, brass, cyl(0.018, 0.018, 0.102, 12), [0, -0.042, 0.025], [0, 0, Math.PI / 2]);

  // rear ring sight
  put(bodyParts, darkMetal, box(0.034, 0.016, 0.04, 0.004), [0, 0.108, -0.215]);
  put(bodyParts, darkMetal, box(0.01, 0.04, 0.012), [0, 0.128, -0.215]);
  put(bodyParts, darkMetal, ring(0.032, 0.006, 20), [0, 0.178, -0.215]);
  put(bodyParts, darkMetal, box(0.064, 0.003, 0.003), [0, 0.178, -0.215]);
  put(bodyParts, darkMetal, box(0.003, 0.064, 0.003), [0, 0.178, -0.215]);

  // stock, grip, trigger
  put(
    bodyParts,
    wood,
    profile(
      [
        [-0.245, 0.075],
        [-0.3, 0.047],
        [-0.34, 0.043],
        [-0.43, 0.062],
        [-0.575, 0.058],
        [-0.575, -0.112],
        [-0.52, -0.102],
        [-0.36, -0.035],
        [-0.31, -0.022],
        [-0.245, -0.03],
      ],
      0.066,
      0.016
    )
  );
  put(bodyParts, brass, profile([[-0.57, 0.061], [-0.592, 0.056], [-0.592, -0.112], [-0.57, -0.116]], 0.072, 0.005));
  put(bodyParts, darkMetal, box(0.078, 0.092, 0.028, 0.006), [0, 0.025, -0.252]);
  put(
    bodyParts,
    wood,
    profile(
      [
        [-0.15, -0.028],
        [-0.205, -0.028],
        [-0.255, -0.15],
        [-0.23, -0.166],
        [-0.198, -0.158],
      ],
      0.05,
      0.014
    )
  );
  put(bodyParts, darkMetal, new THREE.TorusGeometry(0.038, 0.006, 6, 16, Math.PI), [0, -0.035, -0.12], [Math.PI, Math.PI / 2, 0]);
  put(bodyParts, brass, box(0.01, 0.038, 0.01, 0.003), [0, -0.048, -0.125], [0.3, 0, 0]);

  // pan magazine (own group so it can rotate)
  put(bodyParts, darkMetal, cyl(0.032, 0.038, 0.035, 14), [0, 0.107, 0.01]);
  put(
    panParts,
    gunMetal,
    lathe(
      [
        [0, -0.018],
        [0.158, -0.018],
        [0.178, -0.006],
        [0.178, 0.018],
        [0.168, 0.028],
        [0.145, 0.028],
        [0.136, 0.018],
        [0.064, 0.018],
        [0.056, 0.028],
        [0, 0.028],
      ],
      40
    )
  );
  put(panParts, darkMetal, ring(0.174, 0.007, 40), [0, 0.021, 0], [Math.PI / 2, 0, 0]);
  for (let i = 0; i < 24; i++) {
    const a = (i / 24) * Math.PI * 2;
    put(panParts, gunMetal, box(0.07, 0.012, 0.013, 0.004).translate(0.1, 0, 0), [0, 0.022, 0], [0, a, 0]);
  }
  for (let i = 0; i < 32; i++) {
    const a = (i / 32) * Math.PI * 2;
    put(panParts, brass, cyl(0.0095, 0.0095, 0.045, 8).rotateZ(Math.PI / 2).translate(0.154, 0, 0), [0, -0.019, 0], [0, a, 0]);
  }
  put(panParts, brass, cyl(0.044, 0.048, 0.022, 18), [0, 0.036, 0]);
  put(panParts, darkMetal, box(0.085, 0.012, 0.022, 0.004), [0, 0.05, 0]);
  put(panParts, darkMetal, cyl(0.012, 0.012, 0.018, 10), [0, 0.056, 0]);

  // muzzle flash (toggled via userData.flash.visible)
  const spike = (r: number, len: number, yaw: number, pitch: number) =>
    new THREE.ConeGeometry(r, len, 6)
      .translate(0, len / 2, 0)
      .rotateX(Math.PI / 2)
      .rotateX(pitch)
      .rotateY(yaw)
      .translate(0, 0, -0.19);
  const flashGeo = mergeGeometries([
    spike(0.075, 0.38, 0, 0),
    spike(0.035, 0.22, 0.75, 0),
    spike(0.035, 0.22, -0.75, 0),
    spike(0.03, 0.18, 0, 0.75),
    spike(0.03, 0.18, 0, -0.75),
  ]).scale(s, s, s);
  const flash = new THREE.Mesh(flashGeo, new THREE.MeshBasicMaterial({ color: "#fbbf24" }));
  flash.position.set(0, AXIS * s, 1.05 * s);
  flash.layers.set(NOINK);
  flash.visible = false;

  flush(bodyParts, body);
  flush(panParts, pan);
  body.add(pan, flash);
  g.add(body);

  if (hasTripod) {
    const P = 0.72;
    for (const x of [-0.062, 0.062]) put(baseParts, gunMetal, box(0.02, 0.11, 0.09, 0.007), [x, P - 0.045, -0.04]);
    put(baseParts, brass, cyl(0.017, 0.017, 0.168, 12), [0, P - 0.012, -0.04], [0, 0, Math.PI / 2]);
    put(baseParts, gunMetal, box(0.145, 0.028, 0.095, 0.008), [0, P - 0.1, -0.04]);
    put(baseParts, brass, cyl(0.045, 0.045, 0.026, 16), [0, P - 0.123, -0.025]);
    put(baseParts, darkMetal, cyl(0.07, 0.078, 0.065, 16), [0, P - 0.165, -0.02]);

    const hubC = new THREE.Vector3(0, P - 0.17, -0.02);
    const feet = [new THREE.Vector3(-0.36, 0.02, 0.32), new THREE.Vector3(0.36, 0.02, 0.32), new THREE.Vector3(0, 0.02, -0.55)];
    for (const foot of feet) {
      const out = new THREE.Vector3(foot.x - hubC.x, 0, foot.z - hubC.z).normalize();
      const top = hubC.clone().addScaledVector(out, 0.052);
      const knee = top.clone().lerp(foot, 0.55);
      rod(baseParts, gunMetal, top, knee, 0.027, 0.025);
      rod(baseParts, darkMetal, knee, foot, 0.018, 0.015);
      rod(baseParts, brass, top.clone().lerp(foot, 0.52), top.clone().lerp(foot, 0.59), 0.033, 0.033);
      rod(baseParts, darkMetal, hubC.clone().setY(P - 0.46), top.clone().lerp(foot, 0.55), 0.008, 0.008);
      put(baseParts, darkMetal, cyl(0.034, 0.048, 0.022, 10), [foot.x, 0.011, foot.z]);
    }
    rod(baseParts, darkMetal, hubC, hubC.clone().setY(P - 0.49), 0.014, 0.014);
    flush(baseParts, g);
  }

  g.userData = { body, flash, pan };
  shadowTag(g);
  return g;
}

/** Classic 1930s Outback bolt-action hunting rifle (for dedicated hunter identity) */
export function createHuntingRifle3D(opts?: { scale?: number }): THREE.Group {
  const s = opts?.scale ?? 1;
  const g = new THREE.Group();
  const wood = toonMat("#6f4425", { gloss: 0.25 });
  const steel = toonMat("#2b323c", { gloss: 0.8 });
  const brass = toonMat("#d4a038", { gloss: 0.9 });

  const stock = new THREE.Mesh(new RoundedBoxGeometry(0.055 * s, 0.095 * s, 0.62 * s, 2, 0.014 * s), wood);
  stock.position.set(0, 0.56 * s, 0);
  const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.014 * s, 0.018 * s, 0.68 * s, 10), steel);
  barrel.rotation.x = Math.PI / 2;
  barrel.position.set(0, 0.60 * s, 0.46 * s);
  const bolt = new THREE.Mesh(new THREE.SphereGeometry(0.018 * s, 8, 8), brass);
  bolt.position.set(0.04 * s, 0.60 * s, 0.06 * s);
  const strap = new THREE.Mesh(new THREE.BoxGeometry(0.02 * s, 0.018 * s, 0.44 * s), toonMat("#4a2d18"));
  strap.position.set(0, 0.50 * s, 0.12 * s);
  g.add(stock, barrel, bolt, strap);
  shadowTag(g);
  return g;
}

/** 1930s dusty khaki flatbed army truck with animated wheels and mounted bed Lewis gun */
export function createArmyTruck3D(opts?: { color?: string; scale?: number }): THREE.Group {
  const s = opts?.scale ?? 1;
  const g = new THREE.Group();
  const chassis = new THREE.Group();
  const olive = toonMat(opts?.color ?? "#5b6242", { gloss: 0.25 });
  const darkOlive = toonMat("#41472f", { gloss: 0.2 });
  const glass = toonMat("#9cc4d8", { gloss: 0.85 });
  const tireMat = toonMat("#242830", { gloss: 0.15 });
  const rimMat = toonMat("#a39c7c", { gloss: 0.4 });
  const woodMat = toonMat("#ffffff", { map: texWoodPlanks("#8f6239", "#694524", "truck") });
  const lampMat = toonMat("#fff6c4", { emissive: "#ffe484", emissiveIntensity: 0.45 });

  // Chassis frame + open-top vintage field cab + hood + flatbed
  const frame = new THREE.Mesh(new RoundedBoxGeometry(1.42 * s, 0.22 * s, 3.65 * s, 2, 0.04 * s), darkOlive);
  frame.position.set(0, 0.46 * s, 0);
  const hood = new THREE.Mesh(new RoundedBoxGeometry(1.22 * s, 0.56 * s, 1.05 * s, 3, 0.06 * s), olive);
  hood.position.set(0, 0.82 * s, 1.15 * s);
  const cabFloor = new THREE.Mesh(new RoundedBoxGeometry(1.36 * s, 0.42 * s, 1.05 * s, 2, 0.04 * s), olive);
  cabFloor.position.set(0, 0.72 * s, 0.25 * s);
  const dash = new THREE.Mesh(new RoundedBoxGeometry(1.26 * s, 0.34 * s, 0.18 * s, 2, 0.03 * s), darkOlive);
  dash.position.set(0, 0.96 * s, 0.68 * s);
  const windFrame = new THREE.Mesh(new RoundedBoxGeometry(1.22 * s, 0.46 * s, 0.06 * s, 2, 0.02 * s), darkOlive);
  windFrame.position.set(0, 1.32 * s, 0.72 * s);
  const wind = new THREE.Mesh(new THREE.BoxGeometry(1.08 * s, 0.36 * s, 0.08 * s), glass);
  wind.position.set(0, 1.32 * s, 0.72 * s);
  const bed = new THREE.Mesh(new RoundedBoxGeometry(1.48 * s, 0.16 * s, 1.72 * s, 2, 0.03 * s), woodMat);
  bed.position.set(0, 0.64 * s, -0.96 * s);

  for (const sx of [-0.71, 0.71]) {
    const door = new THREE.Mesh(new RoundedBoxGeometry(0.1 * s, 0.38 * s, 0.98 * s, 2, 0.02 * s), olive);
    door.position.set(sx * 0.92 * s, 0.96 * s, 0.25 * s);
    const rail = new THREE.Mesh(new RoundedBoxGeometry(0.08 * s, 0.36 * s, 1.7 * s, 2, 0.02 * s), woodMat);
    rail.position.set(sx * s, 0.88 * s, -0.96 * s);
    const hl = new THREE.Mesh(new THREE.CylinderGeometry(0.1 * s, 0.1 * s, 0.08 * s, 12), lampMat);
    hl.rotation.x = Math.PI / 2;
    hl.position.set(sx * 0.66 * s, 0.78 * s, 1.69 * s);
    chassis.add(door, rail, hl);
  }
  const backRail = new THREE.Mesh(new RoundedBoxGeometry(1.46 * s, 0.34 * s, 0.08 * s, 2, 0.02 * s), woodMat);
  backRail.position.set(0, 0.87 * s, -1.78 * s);

  // Elevated pintle post & swivel yoke + solid wooden gunner platform step on rear-left bed
  const gunnerStep = new THREE.Mesh(new RoundedBoxGeometry(0.68 * s, 0.34 * s, 0.62 * s, 2, 0.02 * s), woodMat);
  gunnerStep.position.set(-0.30 * s, 0.88 * s, -1.06 * s);
  const mountPlate = new THREE.Mesh(new RoundedBoxGeometry(0.28 * s, 0.06 * s, 0.28 * s, 2, 0.01 * s), darkOlive);
  mountPlate.position.set(-0.30 * s, 0.74 * s, -0.45 * s);
  const post = new THREE.Mesh(new THREE.CylinderGeometry(0.05 * s, 0.062 * s, 1.08 * s, 10), darkOlive);
  post.position.set(-0.30 * s, 1.28 * s, -0.45 * s);
  const yoke = new THREE.Mesh(new RoundedBoxGeometry(0.14 * s, 0.11 * s, 0.12 * s, 2, 0.012 * s), toonMat("#2c333d"));
  yoke.position.set(-0.30 * s, 1.81 * s, -0.45 * s);
  const bedGun = createLewisGun3D({ tripod: false, scale: 1.04 * s });
  bedGun.position.set(-0.30 * s, 1.72 * s, -0.45 * s);
  bedGun.rotation.y = 0.42;
  chassis.add(frame, hood, cabFloor, dash, windFrame, wind, bed, backRail, gunnerStep, mountPlate, post, yoke, bedGun);
  g.add(chassis);

  const wheels: THREE.Group[] = [];
  for (const [wx, wz] of [[-0.72, 1.12], [0.72, 1.12], [-0.72, -1.08], [0.72, -1.08]] as [number, number][]) {
    const wg = new THREE.Group();
    wg.position.set(wx * s, 0.38 * s, wz * s);
    const tire = new THREE.Mesh(new THREE.CylinderGeometry(0.38 * s, 0.38 * s, 0.2 * s, 18), tireMat);
    tire.rotation.z = Math.PI / 2;
    const rim = new THREE.Mesh(new THREE.CylinderGeometry(0.21 * s, 0.21 * s, 0.22 * s, 12), rimMat);
    rim.rotation.z = Math.PI / 2;
    wg.add(tire, rim);
    g.add(wg);
    wheels.push(wg);
  }

  g.userData = { chassis, wheels, gun: bedGun };
  shadowTag(g);
  return g;
}

/** Golden Outback wheat cluster with clustered plump grain heads (never arrow/spear cones!) */
export function createWheatPatch3D(opts?: { trampled?: boolean; scale?: number }): THREE.Group {
  const s = opts?.scale ?? 1;
  const g = new THREE.Group();
  const stalkMat = toonMat("#c9983a", { gloss: 0.08 });
  const grainMat = toonMat("#ecc558", { gloss: 0.14 });
  const leafMat = toonMat("#b88c34", { gloss: 0.06 });
  const count = 13;
  for (let i = 0; i < count; i++) {
    const ang = (i / count) * Math.PI * 2 + (i % 2) * 0.2;
    const rad = (0.04 + (i % 4) * 0.075) * s;
    const h = (0.52 + (i % 4) * 0.09) * s;
    const stalk = new THREE.Group();
    stalk.position.set(Math.cos(ang) * rad, 0, Math.sin(ang) * rad);

    // Lower stalk + gentle drooping top curve + clustered plump wheat kernels
    const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.011 * s, 0.015 * s, h, 6), stalkMat);
    stem.position.y = h * 0.5;
    const leaf = new THREE.Mesh(new THREE.BoxGeometry(0.018 * s, 0.16 * s, 0.008 * s), leafMat);
    leaf.position.set(0.025 * s, h * 0.38, 0);
    leaf.rotation.z = -0.55;

    const headGroup = new THREE.Group();
    headGroup.position.set(0, h, 0);
    headGroup.rotation.z = 0.24 + (i % 3) * 0.08;
    for (let k = 0; k < 6; k++) {
      const side = k % 2 === 0 ? -1 : 1;
      const grain = new THREE.Mesh(new THREE.SphereGeometry(0.022 * s, 7, 6), grainMat);
      grain.scale.set(0.75, 1.35, 0.75);
      grain.position.set(side * 0.014 * s, (0.02 + k * 0.026) * s, 0);
      grain.rotation.z = -side * 0.35;
      headGroup.add(grain);
    }
    const topGrain = new THREE.Mesh(new THREE.SphereGeometry(0.02 * s, 7, 6), grainMat);
    topGrain.scale.set(0.7, 1.4, 0.7);
    topGrain.position.set(0, 0.18 * s, 0);
    headGroup.add(topGrain);

    stalk.add(stem, leaf, headGroup);
    if (opts?.trampled) {
      stalk.rotation.z = (i % 2 === 0 ? 1 : -1) * (1.12 + (i % 3) * 0.14);
      stalk.rotation.x = 0.42 + (i % 2) * 0.25;
      stalk.position.y = 0.04 * s;
    } else {
      stalk.rotation.z = Math.sin(i * 2.1) * 0.11;
      stalk.rotation.x = Math.cos(i * 1.7) * 0.08;
    }
    g.add(stalk);
  }
  shadowTag(g);
  return g;
}

/** Outback timber post-and-rail paddock fence (intact or smashed by migrating emus) */
export function createTimberFence3D(opts?: { broken?: boolean; scale?: number }): THREE.Group {
  const s = opts?.scale ?? 1;
  const g = new THREE.Group();
  const wood = toonMat("#7c5334", { gloss: 0.12 });
  const splitWood = toonMat("#9b6e4a", { gloss: 0.12 });

  for (const [px, tilt] of [[-1.1, 0], [0, opts?.broken ? 0.18 : 0], [1.1, 0]] as [number, number][]) {
    const post = new THREE.Mesh(new RoundedBoxGeometry(0.12 * s, 1.05 * s, 0.12 * s, 2, 0.02 * s), wood);
    post.position.set(px * s, 0.5 * s, 0);
    post.rotation.z = tilt;
    g.add(post);
  }
  for (const ry of [0.36, 0.74]) {
    if (opts?.broken && ry > 0.5) {
      const rL = new THREE.Mesh(new RoundedBoxGeometry(1.12 * s, 0.08 * s, 0.06 * s, 2, 0.01 * s), splitWood);
      rL.position.set(-0.56 * s, 0.46 * s, 0.06 * s);
      rL.rotation.z = -0.38;
      const rR = new THREE.Mesh(new RoundedBoxGeometry(1.06 * s, 0.08 * s, 0.06 * s, 2, 0.01 * s), splitWood);
      rR.position.set(0.58 * s, 0.44 * s, -0.05 * s);
      rR.rotation.z = 0.42;
      g.add(rL, rR);
    } else {
      const rail = new THREE.Mesh(new RoundedBoxGeometry(2.3 * s, 0.08 * s, 0.06 * s, 2, 0.01 * s), wood);
      rail.position.set(0, ry * s, 0);
      g.add(rail);
    }
  }
  shadowTag(g);
  return g;
}

/** Military wooden .303 ammo crate with stencil & spilled brass shells */
export function createAmmoCrate3D(opts?: { label?: string; sub?: string; scale?: number }): THREE.Group {
  const s = opts?.scale ?? 1;
  const g = new THREE.Group();
  const oliveWood = toonMat("#666b46", { gloss: 0.18 });
  const iron = toonMat("#2c3138", { gloss: 0.6 });
  const brass = toonMat("#eab308", { gloss: 0.95 });

  const box = new THREE.Mesh(new RoundedBoxGeometry(0.72 * s, 0.42 * s, 0.44 * s, 2, 0.018 * s), oliveWood);
  box.position.y = 0.21 * s;
  const lid = new THREE.Mesh(new RoundedBoxGeometry(0.76 * s, 0.06 * s, 0.48 * s, 2, 0.012 * s), oliveWood);
  lid.position.y = 0.43 * s;
  g.add(box, lid);

  for (const sx of [-0.32, 0.32]) {
    const strap = new THREE.Mesh(new THREE.BoxGeometry(0.04 * s, 0.45 * s, 0.46 * s), iron);
    strap.position.set(sx * s, 0.23 * s, 0);
    g.add(strap);
  }
  const labelTex = texStencilLabel(
    opts?.label ?? "10,000 RDS",
    opts?.sub ?? ".303 LEWIS",
    "",
    "#555a39",
    "#fef3c7",
    "#fde047"
  );
  const face = new THREE.Mesh(new THREE.PlaneGeometry(0.54 * s, 0.26 * s), new THREE.MeshBasicMaterial({ map: labelTex }));
  face.position.set(0, 0.22 * s, 0.224 * s);
  face.layers.set(NOINK);
  g.add(face);

  for (let i = 0; i < 6; i++) {
    const shell = new THREE.Mesh(new THREE.CylinderGeometry(0.014 * s, 0.014 * s, 0.09 * s, 8), brass);
    shell.rotation.z = Math.PI / 2;
    shell.rotation.y = i * 0.45;
    shell.position.set((-0.2 + i * 0.08) * s, 0.015 * s, 0.32 * s);
    g.add(shell);
  }
  shadowTag(g);
  return g;
}

/** Open velvet presentation box holding a shiny gold "EMU MEDAL" */
export function createMedalBox3D(opts?: { scale?: number }): THREE.Group {
  const s = opts?.scale ?? 1;
  const g = new THREE.Group();
  const velvet = toonMat("#7f1d1d", { gloss: 0.15 });
  const caseWood = toonMat("#3b2316", { gloss: 0.3 });
  const gold = toonMat("#f59e0b", { gloss: 1.05 });
  const ribbon = toonMat("#2563eb", { gloss: 0.25 });

  const base = new THREE.Mesh(new RoundedBoxGeometry(0.38 * s, 0.08 * s, 0.32 * s, 2, 0.015 * s), caseWood);
  base.position.y = 0.04 * s;
  const pad = new THREE.Mesh(new RoundedBoxGeometry(0.32 * s, 0.02 * s, 0.26 * s, 2, 0.008 * s), velvet);
  pad.position.y = 0.082 * s;
  const lid = new THREE.Mesh(new RoundedBoxGeometry(0.38 * s, 0.04 * s, 0.32 * s, 2, 0.012 * s), caseWood);
  lid.position.set(0, 0.21 * s, -0.15 * s);
  lid.rotation.x = -1.25;
  const rib = new THREE.Mesh(new THREE.BoxGeometry(0.09 * s, 0.015 * s, 0.14 * s), ribbon);
  rib.position.set(0, 0.098 * s, -0.04 * s);
  const medal = new THREE.Mesh(new THREE.CylinderGeometry(0.068 * s, 0.068 * s, 0.018 * s, 18), gold);
  medal.position.set(0, 0.102 * s, 0.05 * s);
  g.add(base, pad, lid, rib, medal);

  shadowTag(g);
  return g;
}

/** Standing Outback wooden tally / bounty noticeboard using texStencilLabel */
export function createTallyBoard3D(opts?: {
  title?: string;
  line1?: string;
  line2?: string;
  stamp?: string;
  scale?: number;
}): THREE.Group {
  const s = opts?.scale ?? 1;
  const g = new THREE.Group();
  const wood = toonMat("#6c4226", { gloss: 0.2 });
  const frameMat = toonMat("#4a2b16", { gloss: 0.22 });

  for (const sx of [-0.42, 0.42]) {
    const post = new THREE.Mesh(new RoundedBoxGeometry(0.075 * s, 1.62 * s, 0.075 * s, 2, 0.012 * s), wood);
    post.position.set(sx * s, 0.81 * s, 0);
    const foot = new THREE.Mesh(new RoundedBoxGeometry(0.12 * s, 0.05 * s, 0.38 * s, 2, 0.01 * s), frameMat);
    foot.position.set(sx * s, 0.025 * s, 0);
    g.add(post, foot);
  }
  const board = new THREE.Mesh(new RoundedBoxGeometry(1.04 * s, 0.78 * s, 0.08 * s, 3, 0.014 * s), frameMat);
  board.position.set(0, 1.2 * s, 0);
  g.add(board);

  const tex = texStencilLabel(
    opts?.title ?? "FINAL TALLY",
    opts?.line1 ?? "9,860 ROUNDS",
    opts?.line2 ?? "986 EMUS",
    "#f7edd7",
    "#1f2430",
    "#b91c1c",
    opts?.stamp
  );
  const face = new THREE.Mesh(new THREE.PlaneGeometry(0.94 * s, 0.68 * s), new THREE.MeshBasicMaterial({ map: tex }));
  face.position.set(0, 1.2 * s, 0.044 * s);
  face.layers.set(NOINK);
  g.add(face);

  shadowTag(g);
  return g;
}
