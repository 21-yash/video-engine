// explainer-shorts-studio 3D sets, cutaway mechanisms, props, lighting, and deterministic particles.
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import {
  assignInkIds,
  getBanknoteTexture,
  getBrickTexture,
  getPegboardTexture,
  getStripedTexture,
  getTileTexture,
  makeCelMat,
  makeGroundShadow,
  makeWorldTextTexture,
} from "./materials";
import {
  buildCalipersProp,
  buildCartridgeCutawayProp,
  buildCartridgeProp,
  buildCorkBottleProp,
  buildFootballProp,
  buildPistolCutawayProp,
  buildPressureGauge3D,
  buildRulerProp,
} from "./props_mech";
import {
  EXPLAINER_T,
  ExplainerParticleSpec,
  ExplainerPropSpec,
  ExplainerSetName,
  ExplainerTimeOfDay,
  mulberry32,
} from "./tokens";

const clamp01 = (v: number) => Math.max(0, Math.min(1, v));
const easeOutBack = (t: number) => {
  const x = clamp01(t);
  const c1 = 1.70158;
  const c3 = c1 + 1;
  return 1 + c3 * Math.pow(x - 1, 3) + c1 * Math.pow(x - 1, 2);
};

// ---------------------------------------------------------------------------
// Internal architectural & prop geometry helpers
// ---------------------------------------------------------------------------

/** Builds a multi-tier moulded shopfront panel: outer frame rails + stepped inner moulding + recessed centre field. */
function buildMouldedPanel(
  w: number,
  h: number,
  outerHex: string,
  innerHex: string,
  frameThick = 0.14
): THREE.Group {
  const panel = new THREE.Group();
  const outerMat = makeCelMat(outerHex);
  const stepMat = makeCelMat(innerHex);
  const fieldMat = makeCelMat(outerHex);

  const railD = 0.11;
  const innerInset = frameThick;
  const stepThick = 0.065;
  const stepD = 0.065;

  // Outer perimeter rails (4 separate bars -> crisp InkPass groove without z-fighting)
  const topR = new THREE.Mesh(new RoundedBoxGeometry(w, frameThick, railD, 2, 0.015), outerMat);
  topR.position.set(0, h / 2 - frameThick / 2, railD / 2);
  panel.add(topR);

  const botR = new THREE.Mesh(new RoundedBoxGeometry(w, frameThick, railD, 2, 0.015), outerMat);
  botR.position.set(0, -h / 2 + frameThick / 2, railD / 2);
  panel.add(botR);

  const leftR = new THREE.Mesh(
    new RoundedBoxGeometry(frameThick, h - frameThick * 2, railD, 2, 0.015),
    outerMat
  );
  leftR.position.set(-w / 2 + frameThick / 2, 0, railD / 2);
  panel.add(leftR);

  const rightR = new THREE.Mesh(
    new RoundedBoxGeometry(frameThick, h - frameThick * 2, railD, 2, 0.015),
    outerMat
  );
  rightR.position.set(w / 2 - frameThick / 2, 0, railD / 2);
  panel.add(rightR);

  // Inner stepped moulding tier
  const iw = w - innerInset * 2;
  const ih = h - innerInset * 2;
  const sTop = new THREE.Mesh(new THREE.BoxGeometry(iw, stepThick, stepD), stepMat);
  sTop.position.set(0, ih / 2 - stepThick / 2, stepD / 2);
  panel.add(sTop);

  const sBot = new THREE.Mesh(new THREE.BoxGeometry(iw, stepThick, stepD), stepMat);
  sBot.position.set(0, -ih / 2 + stepThick / 2, stepD / 2);
  panel.add(sBot);

  const sLeft = new THREE.Mesh(new THREE.BoxGeometry(stepThick, ih - stepThick * 2, stepD), stepMat);
  sLeft.position.set(-iw / 2 + stepThick / 2, 0, stepD / 2);
  panel.add(sLeft);

  const sRight = new THREE.Mesh(new THREE.BoxGeometry(stepThick, ih - stepThick * 2, stepD), stepMat);
  sRight.position.set(iw / 2 - stepThick / 2, 0, stepD / 2);
  panel.add(sRight);

  // Recessed central field
  const field = new THREE.Mesh(
    new THREE.BoxGeometry(iw - stepThick * 2, ih - stepThick * 2, 0.025),
    fieldMat
  );
  field.position.set(0, 0, 0.014);
  panel.add(field);

  return panel;
}

/** Builds a shopfront vertical pilaster with stone plinth base, shaft, collar, and stepped capital. */
function buildPilaster(
  height: number,
  width = 0.46,
  depth = 0.28,
  shaftHex: string,
  trimHex: string,
  plinthHex = "#5c646d"
): THREE.Group {
  const p = new THREE.Group();
  const plinthMat = makeCelMat(plinthHex);
  const shaftMat = makeCelMat(shaftHex);
  const trimMat = makeCelMat(trimHex);

  // Stepped stone plinth base
  const plinth = new THREE.Mesh(
    new RoundedBoxGeometry(width + 0.1, 0.48, depth + 0.08, 2, 0.02),
    plinthMat
  );
  plinth.position.set(0, 0.24, 0.03);
  p.add(plinth);

  const plinthCap = new THREE.Mesh(
    new RoundedBoxGeometry(width + 0.14, 0.09, depth + 0.11, 2, 0.015),
    makeCelMat("#4a515a")
  );
  plinthCap.position.set(0, 0.515, 0.04);
  p.add(plinthCap);

  // Main pilaster shaft + subtle inset vertical flute face
  const shaftH = Math.max(1.0, height - 0.92);
  const shaft = new THREE.Mesh(new THREE.BoxGeometry(width, shaftH, depth), shaftMat);
  shaft.position.set(0, 0.56 + shaftH / 2, 0);
  p.add(shaft);

  const inlay = new THREE.Mesh(
    new THREE.BoxGeometry(width * 0.56, shaftH - 0.28, 0.04),
    trimMat
  );
  inlay.position.set(0, 0.56 + shaftH / 2, depth / 2 + 0.015);
  p.add(inlay);

  // Necking collar + stepped capital
  const neckY = 0.56 + shaftH;
  const neck = new THREE.Mesh(
    new RoundedBoxGeometry(width + 0.08, 0.1, depth + 0.07, 2, 0.015),
    trimMat
  );
  neck.position.set(0, neckY + 0.05, 0.02);
  p.add(neck);

  const cap = new THREE.Mesh(
    new RoundedBoxGeometry(width + 0.18, 0.18, depth + 0.14, 2, 0.02),
    shaftMat
  );
  cap.position.set(0, neckY + 0.19, 0.04);
  p.add(cap);

  return p;
}

/** Builds a wrought-iron conical wall sconce lamp with glowing bulb. */
function buildWallSconce(isNight: boolean): THREE.Group {
  const s = new THREE.Group();
  const ironMat = makeCelMat("#242832", { gloss: true });

  const plate = new THREE.Mesh(new RoundedBoxGeometry(0.16, 0.26, 0.05, 2, 0.015), ironMat);
  plate.position.set(0, 0, 0.025);
  s.add(plate);

  const armCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0.02, 0.04),
    new THREE.Vector3(0, 0.14, 0.22),
    new THREE.Vector3(0, 0.05, 0.38),
  ]);
  const arm = new THREE.Mesh(new THREE.TubeGeometry(armCurve, 10, 0.022, 6, false), ironMat);
  s.add(arm);

  const shade = new THREE.Mesh(
    new THREE.ConeGeometry(0.24, 0.18, 16, 1, true),
    makeCelMat("#242832", { gloss: true, side: THREE.DoubleSide })
  );
  shade.position.set(0, -0.02, 0.38);
  s.add(shade);

  const shadeTop = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.065, 0.06, 12), ironMat);
  shadeTop.position.set(0, 0.08, 0.38);
  s.add(shadeTop);

  const bulb = new THREE.Mesh(
    new THREE.SphereGeometry(0.09, 12, 10),
    makeCelMat(isNight ? EXPLAINER_T.night.lamp : "#fff2c6", {
      emissive: EXPLAINER_T.night.lamp,
      emissiveIntensity: isNight ? 1.0 : 0.38,
    })
  );
  bulb.position.set(0, -0.09, 0.38);
  s.add(bulb);

  return s;
}

/** Builds a curved/sloped striped diner awning with individual ExtrudeGeometry stripe ribs and scalloped valance tabs. */
function buildStripedAwning(
  width: number,
  depth = 1.42,
  drop = 0.86,
  stripes = 14,
  colA: string = EXPLAINER_T.streetWorld.redAccent,
  colB: string = EXPLAINER_T.white
): THREE.Group {
  const g = new THREE.Group();

  // Side profile in local (x = forward +Z, y = height +Y); rotated -PI/2 around Y so extrusion runs along world X
  const canopyShape = new THREE.Shape();
  canopyShape.moveTo(0, 0);
  canopyShape.quadraticCurveTo(depth * 0.56, -drop * 0.28, depth, -drop);
  canopyShape.lineTo(depth, -drop - 0.065);
  canopyShape.quadraticCurveTo(depth * 0.54, -drop * 0.35, 0, -0.075);
  canopyShape.closePath();

  const ribW = width / stripes;
  const extrudeOpts: THREE.ExtrudeGeometryOptions = {
    depth: ribW,
    bevelEnabled: false,
    curveSegments: 10,
  };
  const ribGeo = new THREE.ExtrudeGeometry(canopyShape, extrudeOpts);
  ribGeo.rotateY(-Math.PI / 2);

  // Rounded U-shaped scallop valance tab hanging vertically from the front lip
  const tabH = 0.22;
  const tabW = ribW;
  const tabShape = new THREE.Shape();
  tabShape.moveTo(-tabW / 2, 0);
  tabShape.lineTo(tabW / 2, 0);
  tabShape.lineTo(tabW / 2, -tabH * 0.45);
  tabShape.absarc(0, -tabH * 0.45, tabW / 2, 0, Math.PI, true);
  tabShape.closePath();
  const tabGeo = new THREE.ExtrudeGeometry(tabShape, {
    depth: 0.045,
    bevelEnabled: false,
    curveSegments: 10,
  });

  const matA = makeCelMat(colA);
  const matB = makeCelMat(colB);

  for (let i = 0; i < stripes; i++) {
    const mat = i % 2 === 0 ? matA : matB;
    const xStart = -width / 2 + i * ribW + ribW;
    const rib = new THREE.Mesh(ribGeo, mat);
    rib.position.set(xStart, 0, 0);
    rib.castShadow = true;
    g.add(rib);

    const tab = new THREE.Mesh(tabGeo, mat);
    tab.position.set(-width / 2 + (i + 0.5) * ribW, -drop - 0.03, depth - 0.045);
    g.add(tab);
  }

  // Dark steel side end-brackets & wall ledger bar
  const frameMat = makeCelMat("#242934");
  const ledger = new THREE.Mesh(new THREE.BoxGeometry(width + 0.14, 0.11, 0.09), frameMat);
  ledger.position.set(0, -0.01, 0.04);
  g.add(ledger);

  for (const sx of [-width / 2 - 0.02, width / 2 + 0.02]) {
    const brace = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.055, depth * 0.95), frameMat);
    brace.position.set(sx, -drop * 0.54, depth * 0.48);
    brace.rotation.x = Math.atan2(drop, depth) * 0.92;
    g.add(brace);
  }

  return g;
}

/** Builds a framed upper brick-storey window with stone sill, lintel header, mullions, and optional night glow. */
function buildUpperWindow(w: number, h: number, isLit: boolean, isNight: boolean): THREE.Group {
  const win = new THREE.Group();
  const stoneMat = makeCelMat("#8c95a0");
  const frameMat = makeCelMat("#252a34");

  // Stone lintel header & sill
  const header = new THREE.Mesh(new RoundedBoxGeometry(w + 0.24, 0.22, 0.24, 2, 0.02), stoneMat);
  header.position.set(0, h / 2 + 0.11, 0.06);
  win.add(header);

  const sill = new THREE.Mesh(new RoundedBoxGeometry(w + 0.28, 0.16, 0.28, 2, 0.02), stoneMat);
  sill.position.set(0, -h / 2 - 0.08, 0.08);
  win.add(sill);

  // Outer dark casing
  const frame = new THREE.Mesh(new THREE.BoxGeometry(w, h, 0.12), frameMat);
  frame.position.set(0, 0, 0.01);
  win.add(frame);

  // Glass pane
  const paneHex = isLit
    ? EXPLAINER_T.night.windowGlow
    : isNight
      ? "#314254"
      : "#486075";
  const pane = new THREE.Mesh(
    new THREE.BoxGeometry(w - 0.18, h - 0.18, 0.08),
    makeCelMat(paneHex, {
      emissive: isLit ? EXPLAINER_T.night.windowGlow : "#000000",
      emissiveIntensity: isLit ? (isNight ? 0.95 : 0.25) : 0,
    })
  );
  pane.position.set(0, 0, 0.045);
  win.add(pane);

  // Meeting rail & center vertical mullion
  const hBar = new THREE.Mesh(new THREE.BoxGeometry(w - 0.12, 0.065, 0.09), frameMat);
  hBar.position.set(0, 0.06, 0.07);
  win.add(hBar);

  const vBar = new THREE.Mesh(new THREE.BoxGeometry(0.055, h - 0.12, 0.08), frameMat);
  vBar.position.set(0, 0, 0.068);
  win.add(vBar);

  return win;
}

/** Builds a hollow 5-wall open box (e.g. reject bin) with clean beveled lip. */
function buildHollowBin(w: number, h: number, d: number, wallT: number, colorHex: string): THREE.Group {
  const bin = new THREE.Group();
  const mat = makeCelMat(colorHex);

  const bottom = new THREE.Mesh(new THREE.BoxGeometry(w, wallT, d), mat);
  bottom.position.set(0, wallT / 2, 0);
  bin.add(bottom);

  const front = new THREE.Mesh(new THREE.BoxGeometry(w, h, wallT), mat);
  front.position.set(0, h / 2, d / 2 - wallT / 2);
  bin.add(front);

  const back = new THREE.Mesh(new THREE.BoxGeometry(w, h, wallT), mat);
  back.position.set(0, h / 2, -d / 2 + wallT / 2);
  bin.add(back);

  const left = new THREE.Mesh(new THREE.BoxGeometry(wallT, h, d - wallT * 2), mat);
  left.position.set(-w / 2 + wallT / 2, h / 2, 0);
  bin.add(left);

  const right = new THREE.Mesh(new THREE.BoxGeometry(wallT, h, d - wallT * 2), mat);
  right.position.set(w / 2 - wallT / 2, h / 2, 0);
  bin.add(right);

  return bin;
}

// ---------------------------------------------------------------------------
// Public API
// ---------------------------------------------------------------------------

/** Applies upper-left key light + cool fill + scene background matching 06_LOOK_AND_COLOUR. */
export function applyExplainerLighting(
  scene: THREE.Scene,
  setName: ExplainerSetName,
  tod: ExplainerTimeOfDay = "day"
): void {
  const isNight = tod === "night";
  const isDusk = tod === "dusk";

  if (setName === "diagram_wall") {
    scene.background = new THREE.Color(EXPLAINER_T.diagramWorld.wall[0]);
  } else if (setName === "room_enclosure") {
    scene.background = new THREE.Color(isNight ? EXPLAINER_T.night.sky : EXPLAINER_T.roomWorld.wallMint);
  } else {
    scene.background = new THREE.Color(
      isNight ? EXPLAINER_T.night.sky : isDusk ? "#8e7b88" : "#89b7d6"
    );
  }

  const keyColor = isNight ? "#9ab2dc" : isDusk ? "#ffd2a4" : "#fff2d8";
  const keyIntensity = isNight ? 1.15 : isDusk ? 1.95 : 2.35;
  const hemiSky = isNight ? "#4f648a" : "#dbe9fa";
  const hemiGround = isNight ? "#222938" : "#9c8d7a";
  const hemiIntensity = isNight ? 0.65 : 0.95;

  const amb = new THREE.AmbientLight(isNight ? "#5d7298" : "#d8deec", isNight ? 0.45 : 0.42);
  scene.add(amb);

  const hemi = new THREE.HemisphereLight(hemiSky, hemiGround, hemiIntensity);
  scene.add(hemi);

  // One consistent key light upper-left front -> shadows fall lower-right
  const key = new THREE.DirectionalLight(keyColor, keyIntensity);
  key.position.set(-7.5, 11.5, 8.5);
  key.castShadow = true;
  key.shadow.mapSize.set(2048, 2048);
  key.shadow.camera.left = -12;
  key.shadow.camera.right = 12;
  key.shadow.camera.top = 12;
  key.shadow.camera.bottom = -12;
  key.shadow.camera.near = 1;
  key.shadow.camera.far = 42;
  key.shadow.bias = -0.0005;
  key.shadow.normalBias = 0.03;
  scene.add(key);

  // Subtle fill from right so dark shadows stay lifted (never pure black)
  const fill = new THREE.DirectionalLight("#b8cce8", isNight ? 0.35 : 0.45);
  fill.position.set(8, 5, 6);
  scene.add(fill);
}

/** Builds Set 1 (Pegboard Diagram), Set 2/3 (Teal Street), or Set 4 (Room Corner). */
export function buildExplainerSet(
  setName: ExplainerSetName,
  tod: ExplainerTimeOfDay = "day",
  handle = "@studio"
): THREE.Group {
  const g = new THREE.Group();
  const isNight = tod === "night";

  if (setName === "diagram_wall") {
    // Back pegboard wall
    const wallMat = makeCelMat("#ffffff", { map: getPegboardTexture() });
    const wall = new THREE.Mesh(new THREE.PlaneGeometry(34, 22), wallMat);
    wall.position.set(0, 6.2, -3.5);
    wall.receiveShadow = true;
    g.add(wall);

    // Two-tier baseboard rail with top lip molding
    const rail = new THREE.Mesh(
      new THREE.BoxGeometry(34, 0.48, 0.18),
      makeCelMat(EXPLAINER_T.diagramWorld.wall[1])
    );
    rail.position.set(0, 0.24, -3.42);
    g.add(rail);

    const railCap = new THREE.Mesh(
      new THREE.BoxGeometry(34, 0.09, 0.24),
      makeCelMat("#a69577")
    );
    railCap.position.set(0, 0.52, -3.39);
    g.add(railCap);

    // Perspective tile floor
    const floor = new THREE.Mesh(
      new THREE.PlaneGeometry(34, 22),
      makeCelMat("#ffffff", {
        map: getTileTexture(EXPLAINER_T.diagramWorld.wall[3], EXPLAINER_T.diagramWorld.grout, 14, 9),
      })
    );
    floor.rotation.x = -Math.PI / 2;
    floor.position.set(0, 0, 2.5);
    floor.receiveShadow = true;
    g.add(floor);

    // Subtle transparent wall handle watermark so pegboard dots read through cleanly
    const wmTex = makeWorldTextTexture(handle, {
      bg: "transparent",
      fg: "#9f8e70",
      border: "",
      w: 512,
      h: 128,
      fontPx: 54,
    });
    const wm = new THREE.Mesh(
      new THREE.PlaneGeometry(3.2, 0.8),
      new THREE.MeshBasicMaterial({ map: wmTex, transparent: true, opacity: 0.42 })
    );
    wm.position.set(0, 5.1, -3.44);
    wm.userData.noInk = true;
    g.add(wm);

    assignInkIds(g, 10);
    return g;
  }

  if (setName === "room_enclosure") {
    // Tiled kitchen/room floor
    const floor = new THREE.Mesh(
      new THREE.PlaneGeometry(24, 24),
      makeCelMat("#ffffff", {
        map: getTileTexture(EXPLAINER_T.roomWorld.tileLight, EXPLAINER_T.roomWorld.tileDark, 10, 10),
      })
    );
    floor.rotation.x = -Math.PI / 2;
    floor.receiveShadow = true;
    g.add(floor);

    // Warm cream back kitchen wall & soft mint left wall
    const wallBack = new THREE.Mesh(
      new THREE.BoxGeometry(24, 12, 0.3),
      makeCelMat("#efe2ab", { grain: true })
    );
    wallBack.position.set(0, 6, -4.5);
    wallBack.receiveShadow = true;
    g.add(wallBack);

    const wallLeft = new THREE.Mesh(
      new THREE.BoxGeometry(0.3, 12, 24),
      makeCelMat(EXPLAINER_T.roomWorld.wallMint, { grain: true })
    );
    wallLeft.position.set(-7.5, 6, 0);
    wallLeft.receiveShadow = true;
    g.add(wallLeft);

    // Wood floor baseboard trim
    const baseBack = new THREE.Mesh(
      new THREE.BoxGeometry(24, 0.28, 0.12),
      makeCelMat("#ba854d")
    );
    baseBack.position.set(0, 0.14, -4.32);
    g.add(baseBack);

    const baseLeft = new THREE.Mesh(
      new THREE.BoxGeometry(0.12, 0.28, 24),
      makeCelMat("#ba854d")
    );
    baseLeft.position.set(-7.32, 0.14, 0);
    g.add(baseLeft);

    // Blue lower cabinet centered at x=0 (so flight_cage rests cleanly on top)
    const cab = new THREE.Mesh(
      new RoundedBoxGeometry(6.6, 2.2, 2.3, 2, 0.04),
      makeCelMat(EXPLAINER_T.roomWorld.cabinetBlue)
    );
    cab.position.set(0, 1.1, -3.2);
    cab.receiveShadow = true;
    g.add(cab);

    // Wood countertop with overhang & bullnose front apron trim
    const top = new THREE.Mesh(
      new RoundedBoxGeometry(6.92, 0.14, 2.58, 2, 0.03),
      makeCelMat(EXPLAINER_T.roomWorld.counterWood)
    );
    top.position.set(0, 2.29, -3.1);
    top.receiveShadow = true;
    top.castShadow = true;
    g.add(top);

    const topApron = new THREE.Mesh(
      new THREE.BoxGeometry(6.9, 0.07, 0.12),
      makeCelMat("#b27d46")
    );
    topApron.position.set(0, 2.19, -1.88);
    g.add(topApron);

    // 2 upper shallow drawers + 2 tall lower cabinet doors with brushed silver bar handles
    const handleMat = makeCelMat("#d8dee8", { gloss: true });
    const cabDoorMat = makeCelMat(EXPLAINER_T.roomWorld.cabinetBlue);
    for (const dx of [-1.62, 1.62]) {
      // Upper drawer
      const drawer = new THREE.Mesh(
        new RoundedBoxGeometry(3.06, 0.62, 0.1, 2, 0.02),
        cabDoorMat
      );
      drawer.position.set(dx, 1.78, -2.02);
      g.add(drawer);

      const dHandle = new THREE.Mesh(new RoundedBoxGeometry(0.68, 0.08, 0.09, 2, 0.015), handleMat);
      dHandle.position.set(dx, 1.85, -1.94);
      g.add(dHandle);

      // Lower cabinet door
      const door = new THREE.Mesh(
        new RoundedBoxGeometry(3.06, 1.24, 0.1, 2, 0.02),
        cabDoorMat
      );
      door.position.set(dx, 0.76, -2.02);
      g.add(door);

      const doorHandle = new THREE.Mesh(new RoundedBoxGeometry(0.68, 0.08, 0.09, 2, 0.015), handleMat);
      doorHandle.position.set(dx, 1.18, -1.94);
      g.add(doorHandle);
    }

    // Stove / oven silhouette on left of blue cabinet
    const stoveX = -4.65;
    const stoveBody = new THREE.Mesh(
      new RoundedBoxGeometry(2.2, 2.24, 2.28, 2, 0.04),
      makeCelMat("#cdd4dc", { gloss: true })
    );
    stoveBody.position.set(stoveX, 1.12, -3.22);
    g.add(stoveBody);

    const ovenDoor = new THREE.Mesh(
      new RoundedBoxGeometry(1.78, 1.05, 0.1, 2, 0.025),
      makeCelMat("#272c36")
    );
    ovenDoor.position.set(stoveX, 1.08, -2.06);
    g.add(ovenDoor);

    const ovenWindow = new THREE.Mesh(
      new THREE.BoxGeometry(1.36, 0.66, 0.04),
      makeCelMat("#1d222b", { gloss: true })
    );
    ovenWindow.position.set(stoveX, 1.08, -2.01);
    g.add(ovenWindow);

    const ovenHandle = new THREE.Mesh(new RoundedBoxGeometry(1.48, 0.07, 0.1, 2, 0.02), handleMat);
    ovenHandle.position.set(stoveX, 1.52, -1.95);
    g.add(ovenHandle);

    const stoveDeck = new THREE.Mesh(new THREE.BoxGeometry(2.14, 0.08, 2.2), makeCelMat("#2b303a"));
    stoveDeck.position.set(stoveX, 2.26, -3.22);
    g.add(stoveDeck);

    // 4 burner grates + front control knobs
    for (const bx of [-0.52, 0.52]) {
      for (const bz of [-0.52, 0.45]) {
        const grate = new THREE.Mesh(
          new THREE.CylinderGeometry(0.3, 0.34, 0.05, 12),
          makeCelMat("#1e2128")
        );
        grate.position.set(stoveX + bx, 2.32, -3.22 + bz);
        g.add(grate);
      }
    }
    for (let ki = -2; ki <= 2; ki++) {
      const knob = new THREE.Mesh(
        new THREE.CylinderGeometry(0.06, 0.06, 0.07, 12),
        makeCelMat("#2d323b")
      );
      knob.rotation.x = Math.PI / 2;
      knob.position.set(stoveX + ki * 0.36, 1.96, -2.03);
      g.add(knob);
    }

    // Mint-teal upper kitchen cabinets & range hood (framing top-left like refC_1)
    const upperCabMat = makeCelMat("#4da79d");
    const upperLeftCab = new THREE.Mesh(new RoundedBoxGeometry(2.1, 1.95, 1.2, 2, 0.03), upperCabMat);
    upperLeftCab.position.set(-2.95, 5.85, -3.75);
    g.add(upperLeftCab);

    const rangeHood = new THREE.Mesh(new THREE.CylinderGeometry(0.6, 1.15, 0.72, 4), makeCelMat("#c2cad3"));
    rangeHood.rotation.y = Math.PI / 4;
    rangeHood.position.set(stoveX, 5.15, -3.45);
    g.add(rangeHood);

    // Subway tile backsplash + top tile cap trim
    const splash = new THREE.Mesh(
      new THREE.PlaneGeometry(10.8, 2.45),
      makeCelMat("#ffffff", { map: getBrickTexture("#ebe7df", "#b8b0a3", 8, 5) })
    );
    splash.position.set(-1.1, 3.58, -4.32);
    splash.receiveShadow = true;
    g.add(splash);

    const splashCap = new THREE.Mesh(new THREE.BoxGeometry(10.9, 0.09, 0.08), makeCelMat("#d6d0c4"));
    splashCap.position.set(-1.1, 4.84, -4.3);
    g.add(splashCap);

    // Wall clock on right wall (with crisp hands!)
    const clockRim = new THREE.Mesh(
      new THREE.CylinderGeometry(0.65, 0.65, 0.1, 24),
      makeCelMat("#24222c")
    );
    clockRim.rotation.x = Math.PI / 2;
    clockRim.position.set(3.4, 5.4, -4.3);
    g.add(clockRim);

    const clockFace = new THREE.Mesh(
      new THREE.CylinderGeometry(0.55, 0.55, 0.12, 24),
      makeCelMat("#f4d87a")
    );
    clockFace.rotation.x = Math.PI / 2;
    clockFace.position.set(3.4, 5.4, -4.29);
    g.add(clockFace);

    const hourHand = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.28, 0.04), makeCelMat("#24222c"));
    hourHand.position.set(3.4, 5.52, -4.22);
    g.add(hourHand);

    const minHand = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.38, 0.04), makeCelMat("#24222c"));
    minHand.rotation.z = -0.78;
    minHand.position.set(3.52, 5.5, -4.21);
    g.add(minHand);

    assignInkIds(g, 20);
    return g;
  }

  // -------------------------------------------------------------------------
  // Set 2/3: Teal Panelled Street World (teal_street / machine_street)
  // -------------------------------------------------------------------------

  // Sidewalk with sharp concrete joints
  const sidewalk = new THREE.Mesh(
    new THREE.BoxGeometry(34, 0.25, 10.2),
    makeCelMat("#ffffff", {
      map: getTileTexture(EXPLAINER_T.streetWorld.sidewalk[0], "#7e7160", 18, 6, 77),
    })
  );
  sidewalk.position.set(0, -0.125, 0.5);
  sidewalk.receiveShadow = true;
  g.add(sidewalk);

  // Segmented bevelled concrete curb stones (visible expansion joints)
  const curbMat = makeCelMat(EXPLAINER_T.streetWorld.metal[1]);
  for (let cx = -15.3; cx <= 15.3; cx += 3.4) {
    const curbBlock = new THREE.Mesh(
      new RoundedBoxGeometry(3.38, 0.28, 0.44, 2, 0.045),
      curbMat
    );
    curbBlock.position.set(cx, -0.14, 5.7);
    curbBlock.receiveShadow = true;
    g.add(curbBlock);
  }

  // Asphalt road + double yellow centre lines
  const road = new THREE.Mesh(
    new THREE.PlaneGeometry(34, 14),
    makeCelMat(isNight ? EXPLAINER_T.night.street : "#464a54", { grain: true })
  );
  road.rotation.x = -Math.PI / 2;
  road.position.set(0, -0.26, 12.6);
  road.receiveShadow = true;
  g.add(road);

  for (const dz of [8.18, 8.5]) {
    const line = new THREE.Mesh(
      new THREE.PlaneGeometry(34, 0.14),
      makeCelMat("#f2b82a")
    );
    line.rotation.x = -Math.PI / 2;
    line.position.set(0, -0.25, dz);
    line.userData.noInk = true;
    g.add(line);
  }

  // Ground-floor teal storefront walls built modularly around the open doorway (x ∈ [-5.15, -2.85])
  const tealMainMat = makeCelMat(EXPLAINER_T.streetWorld.teal[0], { grain: true });
  const tealDarkMat = makeCelMat(EXPLAINER_T.streetWorld.teal[1], { grain: true });

  const wallLeftWing = new THREE.Mesh(new THREE.BoxGeometry(10.85, 4.85, 2.4), tealMainMat);
  wallLeftWing.position.set(-10.575, 2.425, -3.5);
  wallLeftWing.receiveShadow = true;
  g.add(wallLeftWing);

  const doorHeader = new THREE.Mesh(new THREE.BoxGeometry(2.3, 1.38, 2.4), tealMainMat);
  doorHeader.position.set(-4.0, 4.16, -3.5);
  g.add(doorHeader);

  const wallCenter = new THREE.Mesh(new THREE.BoxGeometry(5.5, 4.85, 2.4), tealMainMat);
  wallCenter.position.set(-0.1, 2.425, -3.5);
  wallCenter.receiveShadow = true;
  g.add(wallCenter);

  const dinerWall = new THREE.Mesh(new THREE.BoxGeometry(13.35, 4.85, 2.4), tealDarkMat);
  dinerWall.position.set(9.325, 2.425, -3.5);
  dinerWall.receiveShadow = true;
  g.add(dinerWall);

  // Continuous stone base wainscoting along shopfront sidewalk wall
  const wainscotMat = makeCelMat("#5a626b");
  const wainscotCapMat = makeCelMat("#464d55");
  for (const [wx, ww] of [
    [-10.575, 10.85],
    [-0.1, 5.5],
    [9.325, 13.35],
  ] as [number, number][]) {
    const stoneBase = new THREE.Mesh(new THREE.BoxGeometry(ww, 0.44, 0.14), wainscotMat);
    stoneBase.position.set(wx, 0.22, -2.26);
    g.add(stoneBase);
    const stoneLip = new THREE.Mesh(new THREE.BoxGeometry(ww, 0.08, 0.19), wainscotCapMat);
    stoneLip.position.set(wx, 0.46, -2.24);
    g.add(stoneLip);
  }

  // Deep recessed open doorway (x = -4.0) revealing warm beige interior + red conical pendant lamp
  const doorCasingMat = tealDarkMat;
  for (const jx of [-5.12, -2.88]) {
    const jamb = new THREE.Mesh(new THREE.BoxGeometry(0.16, 3.5, 0.36), doorCasingMat);
    jamb.position.set(jx, 1.75, -2.35);
    g.add(jamb);
  }
  const doorLintel = new THREE.Mesh(new THREE.BoxGeometry(2.44, 0.18, 0.38), doorCasingMat);
  doorLintel.position.set(-4.0, 3.52, -2.34);
  g.add(doorLintel);

  const roomMat = makeCelMat(isNight ? "#6a543f" : "#d9be9e", {
    emissive: isNight ? "#4b351e" : "#000000",
    emissiveIntensity: isNight ? 0.38 : 0,
  });
  const trimRoomMat = makeCelMat(isNight ? "#54402d" : "#c09d75");

  const inBack = new THREE.Mesh(new THREE.PlaneGeometry(3.5, 3.7), roomMat);
  inBack.position.set(-4.0, 1.85, -5.2);
  g.add(inBack);

  const inStripe = new THREE.Mesh(new THREE.BoxGeometry(3.5, 0.12, 0.04), trimRoomMat);
  inStripe.position.set(-4.0, 2.25, -5.18);
  g.add(inStripe);

  const inLeft = new THREE.Mesh(new THREE.PlaneGeometry(3.0, 3.7), roomMat);
  inLeft.rotation.y = Math.PI / 2;
  inLeft.position.set(-5.65, 1.85, -3.7);
  g.add(inLeft);

  const inRight = new THREE.Mesh(new THREE.PlaneGeometry(3.0, 3.7), roomMat);
  inRight.rotation.y = -Math.PI / 2;
  inRight.position.set(-2.35, 1.85, -3.7);
  g.add(inRight);

  const inFloor = new THREE.Mesh(new THREE.PlaneGeometry(3.5, 3.1), trimRoomMat);
  inFloor.rotation.x = -Math.PI / 2;
  inFloor.position.set(-4.0, 0.02, -3.7);
  g.add(inFloor);

  const inCeiling = new THREE.Mesh(new THREE.PlaneGeometry(3.5, 3.1), roomMat);
  inCeiling.rotation.x = Math.PI / 2;
  inCeiling.position.set(-4.0, 3.65, -3.7);
  g.add(inCeiling);

  // Interior counter & terminal silhouette inside doorway
  const inCounter = new THREE.Mesh(new RoundedBoxGeometry(1.5, 0.92, 0.85, 2, 0.03), makeCelMat("#b89167"));
  inCounter.position.set(-4.2, 0.46, -4.35);
  g.add(inCounter);
  const inRegister = new THREE.Mesh(new RoundedBoxGeometry(0.44, 0.3, 0.34, 2, 0.02), makeCelMat("#6e7682"));
  inRegister.position.set(-4.1, 1.07, -4.25);
  g.add(inRegister);

  // Red conical pendant lamp inside recessed doorway
  const lampCord = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.72, 6), makeCelMat("#23252c"));
  lampCord.position.set(-3.7, 3.3, -3.3);
  g.add(lampCord);

  const lampShade = new THREE.Mesh(
    new THREE.ConeGeometry(0.29, 0.22, 16),
    makeCelMat(EXPLAINER_T.streetWorld.redAccent)
  );
  lampShade.position.set(-3.7, 2.9, -3.3);
  g.add(lampShade);

  const lampBulb = new THREE.Mesh(
    new THREE.SphereGeometry(0.105, 12, 10),
    makeCelMat("#f5d77a", { emissive: "#f6b94e", emissiveIntensity: isNight ? 0.95 : 0.45 })
  );
  lampBulb.position.set(-3.7, 2.75, -3.3);
  g.add(lampBulb);

  // Architectural pilasters with stone plinths and capitals separating shop bays
  for (const px of [-5.32, -2.68, 0.16, 2.42, 8.38, 13.8]) {
    const pilaster = buildPilaster(
      4.78,
      0.46,
      0.26,
      EXPLAINER_T.streetWorld.teal[0],
      EXPLAINER_T.streetWorld.teal[1]
    );
    pilaster.position.set(px, 0, -2.26);
    g.add(pilaster);
  }

  // Multi-tier moulded panels between pilasters
  const sqPanel = buildMouldedPanel(2.12, 2.15, EXPLAINER_T.streetWorld.teal[0], EXPLAINER_T.streetWorld.teal[1]);
  sqPanel.position.set(-1.26, 2.98, -2.31);
  g.add(sqPanel);

  const leftPanel = buildMouldedPanel(2.15, 2.5, EXPLAINER_T.streetWorld.teal[0], EXPLAINER_T.streetWorld.teal[1]);
  leftPanel.position.set(-7.15, 2.8, -2.31);
  g.add(leftPanel);

  const tallPanel = buildMouldedPanel(
    1.16,
    2.96,
    EXPLAINER_T.streetWorld.teal[0],
    EXPLAINER_T.streetWorld.teal[1],
    0.11
  );
  tallPanel.position.set(1.29, 2.66, -2.31);
  g.add(tallPanel);

  const rightPanel = buildMouldedPanel(2.4, 2.4, EXPLAINER_T.streetWorld.teal[1], EXPLAINER_T.streetWorld.teal[0]);
  rightPanel.position.set(11.1, 2.8, -2.31);
  g.add(rightPanel);

  // Diner shopfront bay (x ∈ [2.65, 8.15]): glowing recessed window + mullions + sill + red door
  const dinerGlowMat = makeCelMat(isNight ? EXPLAINER_T.night.windowGlow : "#f4cf84", {
    emissive: EXPLAINER_T.night.windowGlow,
    emissiveIntensity: isNight ? 0.95 : 0.35,
  });
  const mullionMat = makeCelMat("#242934");

  const dinerBulkhead = new THREE.Mesh(
    new THREE.BoxGeometry(3.2, 0.9, 0.24),
    makeCelMat(EXPLAINER_T.streetWorld.teal[0])
  );
  dinerBulkhead.position.set(4.5, 0.45, -2.24);
  g.add(dinerBulkhead);

  const dinerSill = new THREE.Mesh(
    new RoundedBoxGeometry(3.32, 0.14, 0.34, 2, 0.02),
    makeCelMat("#7e8792")
  );
  dinerSill.position.set(4.5, 0.94, -2.18);
  g.add(dinerSill);

  const dinerWinGlass = new THREE.Mesh(new THREE.PlaneGeometry(3.05, 2.45), dinerGlowMat);
  dinerWinGlass.position.set(4.5, 2.22, -2.29);
  g.add(dinerWinGlass);

  // Subtle diner booth backrest silhouette behind window
  const boothBack = new THREE.Mesh(
    new THREE.BoxGeometry(2.6, 0.72, 0.06),
    makeCelMat("#c24132", { emissive: "#5e1c14", emissiveIntensity: 0.2 })
  );
  boothBack.position.set(4.45, 1.38, -2.25);
  g.add(boothBack);

  // Dark window frame + vertical mullions
  for (const mx of [2.98, 4.02, 5.04, 6.02]) {
    const vMullion = new THREE.Mesh(new THREE.BoxGeometry(0.09, 2.52, 0.14), mullionMat);
    vMullion.position.set(mx, 2.22, -2.22);
    g.add(vMullion);
  }
  for (const my of [1.02, 3.44]) {
    const hMullion = new THREE.Mesh(new THREE.BoxGeometry(3.16, 0.1, 0.14), mullionMat);
    hMullion.position.set(4.5, my, -2.22);
    g.add(hMullion);
  }

  // Diner red entry door (x = 6.95)
  const dinerDoor = new THREE.Mesh(
    new THREE.BoxGeometry(1.38, 3.42, 0.16),
    makeCelMat("#c64030")
  );
  dinerDoor.position.set(6.95, 1.71, -2.24);
  g.add(dinerDoor);

  const dinerDoorGlass = new THREE.Mesh(new THREE.PlaneGeometry(0.86, 1.72), dinerGlowMat);
  dinerDoorGlass.position.set(6.95, 2.28, -2.14);
  g.add(dinerDoorGlass);

  const doorHandle = new THREE.Mesh(
    new RoundedBoxGeometry(0.08, 0.48, 0.08, 2, 0.015),
    makeCelMat("#c8d0da", { gloss: true })
  );
  doorHandle.position.set(6.42, 1.48, -2.12);
  g.add(doorHandle);

  // Curved red-and-white striped diner awning + scalloped valance strips
  const awning = buildStripedAwning(4.95, 1.45, 0.88, 14);
  awning.position.set(5.38, 4.05, -2.22);
  g.add(awning);

  // Wrought-iron wall sconce brackets flanking diner awning
  for (const sx of [2.42, 8.38]) {
    const sconce = buildWallSconce(isNight);
    sconce.position.set(sx, 3.55, -2.12);
    g.add(sconce);
  }

  // Storefront entablature cornice ledge
  const corniceLower = new THREE.Mesh(
    new THREE.BoxGeometry(34, 0.24, 0.38),
    makeCelMat(EXPLAINER_T.streetWorld.teal[1])
  );
  corniceLower.position.set(0, 4.92, -2.18);
  g.add(corniceLower);

  const corniceCap = new THREE.Mesh(
    new THREE.BoxGeometry(34, 0.16, 0.48),
    makeCelMat("#23495c")
  );
  corniceCap.position.set(0, 5.12, -2.13);
  g.add(corniceCap);

  // Catenary string lights with smooth TubeGeometry wire + sockets + multicolored bulbs
  const wirePoints: THREE.Vector3[] = [];
  const anchors = [-11.5, -8.4, -5.32, -2.68, 0.16, 2.42, 5.38, 8.38, 11.4];
  for (let sIdx = 0; sIdx < anchors.length - 1; sIdx++) {
    const x0 = anchors[sIdx];
    const x1 = anchors[sIdx + 1];
    const steps = 6;
    for (let j = 0; j < steps; j++) {
      const t = j / steps;
      const x = THREE.MathUtils.lerp(x0, x1, t);
      const sag = Math.sin(t * Math.PI) * 0.34;
      wirePoints.push(new THREE.Vector3(x, 4.74 - sag, -1.94));
    }
  }
  wirePoints.push(new THREE.Vector3(anchors[anchors.length - 1], 4.74, -1.94));
  const wireCurve = new THREE.CatmullRomCurve3(wirePoints);
  const wireMesh = new THREE.Mesh(
    new THREE.TubeGeometry(wireCurve, 72, 0.02, 6, false),
    makeCelMat("#1e2028")
  );
  g.add(wireMesh);

  const bulbCols = ["#f6c744", "#ff7aa8", "#7ed957", "#3aa0e8", "#f58a1f"];
  const socketMat = makeCelMat("#23262e");
  const bulbCount = 26;
  for (let i = 0; i < bulbCount; i++) {
    const u = (i + 0.5) / bulbCount;
    const pt = wireCurve.getPointAt(u);

    const socket = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.032, 0.065, 8), socketMat);
    socket.position.set(pt.x, pt.y - 0.035, pt.z);
    g.add(socket);

    const col = bulbCols[i % bulbCols.length];
    const bulb = new THREE.Mesh(
      new THREE.SphereGeometry(0.095, 10, 8),
      makeCelMat(col, {
        emissive: isNight ? col : "#ffe6a8",
        emissiveIntensity: isNight ? 0.98 : 0.28,
      })
    );
    bulb.position.set(pt.x, pt.y - 0.115, pt.z);
    g.add(bulb);
  }

  // Upper brick storey + stone parapet cornice
  const upperBrick = new THREE.Mesh(
    new THREE.BoxGeometry(34, 4.85, 2.5),
    makeCelMat("#ffffff", {
      map: getBrickTexture(EXPLAINER_T.streetWorld.brick[0], EXPLAINER_T.streetWorld.brick[1], 11, 4),
    })
  );
  upperBrick.position.set(0, 7.62, -3.55);
  upperBrick.receiveShadow = true;
  g.add(upperBrick);

  const roofParapet = new THREE.Mesh(new THREE.BoxGeometry(34, 0.34, 0.45), makeCelMat("#7b8490"));
  roofParapet.position.set(0, 10.12, -2.26);
  g.add(roofParapet);

  // Framed upper brick-storey windows with sills, headers, and night glow
  for (const [wx, lit] of [
    [-7.2, false],
    [-4.1, false],
    [-1.2, false],
    [1.45, false],
    [4.15, true],
    [6.65, true],
    [9.6, false],
  ] as [number, boolean][]) {
    const win = buildUpperWindow(1.42, 1.92, lit, isNight);
    win.position.set(wx, 7.65, -2.31);
    g.add(win);
  }

  // Framed DINER marquee sign with lit perimeter border bulbs
  const marqueeGroup = new THREE.Group();
  marqueeGroup.position.set(5.38, 5.98, -2.02);

  const marqueeBox = new THREE.Mesh(
    new RoundedBoxGeometry(3.65, 1.24, 0.34, 2, 0.04),
    makeCelMat("#242a38")
  );
  marqueeGroup.add(marqueeBox);

  const marqueeFace = new THREE.Mesh(
    new THREE.PlaneGeometry(3.0, 0.78),
    makeCelMat("#ffffff", {
      map: makeWorldTextTexture("DINER", {
        bg: "#262d3d",
        fg: "#f6c744",
        border: "#f6c744",
        w: 512,
        h: 144,
        fontPx: 86,
      }),
      emissive: isNight ? "#f6b94e" : "#443616",
      emissiveIntensity: isNight ? 0.52 : 0.12,
    })
  );
  marqueeFace.position.set(0, 0, 0.175);
  marqueeGroup.add(marqueeFace);

  const mBulbMat = makeCelMat("#ffe58f", {
    emissive: "#f6c744",
    emissiveIntensity: isNight ? 0.98 : 0.42,
  });
  const mBulbGeo = new THREE.SphereGeometry(0.06, 8, 8);
  // Top & bottom border bulbs
  for (let bx = -1.62; bx <= 1.63; bx += 0.36) {
    for (const by of [-0.5, 0.5]) {
      const mb = new THREE.Mesh(mBulbGeo, mBulbMat);
      mb.position.set(bx, by, 0.18);
      marqueeGroup.add(mb);
    }
  }
  // Left & right border bulbs
  for (const by of [-0.25, 0, 0.25]) {
    for (const bx of [-1.62, 1.62]) {
      const mb = new THREE.Mesh(mBulbGeo, mBulbMat);
      mb.position.set(bx, by, 0.18);
      marqueeGroup.add(mb);
    }
  }
  g.add(marqueeGroup);

  // Street furniture (hydrant, lamp post, trash can)
  const hydrant = buildPropMesh({ id: "street_hydrant", kind: "hydrant", pos: [3.6, 0, 2.2] });
  g.add(hydrant);
  const lamp = buildPropMesh({ id: "street_lamp", kind: "lamp_post", pos: [5.4, 0, 2.3], glow: isNight });
  g.add(lamp);
  const trash = buildPropMesh({ id: "street_trash", kind: "trash_can", pos: [-5.5, 0, -1.35] });
  g.add(trash);

  assignInkIds(g, 30);
  return g;
}

/** Builds any prop or cutaway mechanism from ExplainerPropSpec. */
export function buildPropMesh(spec: ExplainerPropSpec, shotLocalSec = 0): THREE.Group {
  const g = new THREE.Group();
  const handle = spec.handleText ?? "@studio";
  const scaleBase = spec.scale ?? 1;

  // Pop-in animation on enter (if configured)
  let animScale = scaleBase;
  if (spec.popIn && spec.t0 !== undefined) {
    const age = shotLocalSec - spec.t0;
    if (age < 0) {
      g.visible = false;
      return g;
    }
    if (age < 0.28) {
      animScale = scaleBase * Math.max(0.01, easeOutBack(age / 0.24));
    }
  }
  if (spec.t1 !== undefined && shotLocalSec > spec.t1) {
    g.visible = false;
    return g;
  }

  g.position.set(...spec.pos);
  if (spec.rot) g.rotation.set(...spec.rot);
  g.scale.setScalar(animScale);

  const k = spec.kind;
  if (k === "pedestal") {
    const base = new THREE.Mesh(
      new RoundedBoxGeometry(1.15, 0.85, 1.05, 2, 0.04),
      makeCelMat(EXPLAINER_T.streetWorld.heroBlue)
    );
    base.position.y = 0.425;
    base.castShadow = true;
    g.add(base);

    const glassTop = new THREE.Mesh(
      new THREE.BoxGeometry(1.05, 0.12, 0.95),
      makeCelMat("#a8d6f0", { transparent: true, opacity: 0.72 })
    );
    glassTop.position.y = 0.91;
    g.add(glassTop);

    const wm = new THREE.Mesh(
      new THREE.PlaneGeometry(0.75, 0.22),
      new THREE.MeshBasicMaterial({
        map: makeWorldTextTexture(handle, {
          bg: EXPLAINER_T.streetWorld.heroBlue,
          fg: "#16295a",
          border: "",
          fontPx: 44,
        }),
      })
    );
    wm.position.set(0, 0.45, 0.53);
    wm.userData.noInk = true;
    g.add(wm);

    const sh = makeGroundShadow(1.5, 1.3, 0.3);
    sh.position.set(0.08, 0.01, 0.06);
    g.add(sh);
  } else if (k === "cash_box") {
    const box = new THREE.Mesh(
      new RoundedBoxGeometry(0.95, 0.56, 0.75, 2, 0.02),
      makeCelMat("#cfa575", { grain: true })
    );
    box.position.y = 0.28;
    box.castShadow = true;
    g.add(box);

    // Cash stacks inside
    for (let ix = -1; ix <= 1; ix++) {
      for (let iz = -1; iz <= 0; iz++) {
        const bill = new THREE.Mesh(
          new THREE.BoxGeometry(0.24, 0.14, 0.3),
          makeCelMat(EXPLAINER_T.streetWorld.money[0], { map: getBanknoteTexture("$20") })
        );
        bill.position.set(ix * 0.27, 0.54, iz * 0.32 + 0.16);
        bill.rotation.y = (ix + iz) * 0.08;
        g.add(bill);
      }
    }

    const wm = new THREE.Mesh(
      new THREE.PlaneGeometry(0.65, 0.2),
      new THREE.MeshBasicMaterial({
        map: makeWorldTextTexture(handle, { bg: "#cfa575", fg: "#6e4f2c", border: "", fontPx: 44 }),
      })
    );
    wm.position.set(0, 0.26, 0.382);
    wm.userData.noInk = true;
    g.add(wm);
  } else if (k === "steel_safe") {
    const body = new THREE.Mesh(
      new RoundedBoxGeometry(1.45, 1.95, 1.3, 2, 0.05),
      makeCelMat(EXPLAINER_T.streetWorld.metal[1])
    );
    body.position.y = 0.975;
    body.castShadow = true;
    g.add(body);

    const door = new THREE.Mesh(
      new RoundedBoxGeometry(1.18, 1.65, 0.12, 2, 0.03),
      makeCelMat(EXPLAINER_T.streetWorld.metal[0])
    );
    door.position.set(0, 0.975, 0.66);
    g.add(door);

    const dial = new THREE.Mesh(
      new THREE.CylinderGeometry(0.18, 0.18, 0.1, 20),
      makeCelMat("#2e333c", { gloss: true })
    );
    dial.rotation.x = Math.PI / 2;
    dial.position.set(0.22, 1.05, 0.74);
    g.add(dial);
  } else if (k === "atm_housing") {
    const cut = !!spec.cutaway;
    const steelMat = makeCelMat(EXPLAINER_T.streetWorld.metal[1]);
    const darkSteelMat = makeCelMat(EXPLAINER_T.streetWorld.metal[0]);
    const blueMat = makeCelMat(EXPLAINER_T.streetWorld.heroBlue);

    // Outer steel rear enclosure (x ∈ [-0.74, 0.74], y ∈ [0, 2.36], z ∈ [-0.84, 0.44])
    const back = new THREE.Mesh(new THREE.BoxGeometry(1.48, 2.34, 0.08), steelMat);
    back.position.set(0, 1.17, -0.82);
    back.castShadow = true;
    g.add(back);

    const rightWall = new THREE.Mesh(new THREE.BoxGeometry(0.08, 2.34, 1.28), steelMat);
    rightWall.position.set(0.7, 1.17, -0.2);
    rightWall.castShadow = true;
    g.add(rightWall);

    const bottomPlate = new THREE.Mesh(new THREE.BoxGeometry(1.48, 0.06, 1.28), steelMat);
    bottomPlate.position.set(0, 0.03, -0.2);
    g.add(bottomPlate);

    const topPlate = new THREE.Mesh(new THREE.BoxGeometry(1.48, 0.06, 1.28), steelMat);
    topPlate.position.set(0, 2.31, -0.2);
    g.add(topPlate);

    // Corner steel pillars along front cabinet frame
    for (const px of [-0.7, 0.7]) {
      const frontPillar = new THREE.Mesh(new THREE.BoxGeometry(0.08, 2.36, 0.08), steelMat);
      frontPillar.position.set(px, 1.18, 0.42);
      g.add(frontPillar);
    }

    if (!cut) {
      const leftWall = new THREE.Mesh(new THREE.BoxGeometry(0.08, 2.34, 1.28), steelMat);
      leftWall.position.set(-0.7, 1.17, -0.2);
      g.add(leftWall);
    } else {
      // Cutaway left side: back/top/bottom steel rails + optional clear glass framing
      const backLeftPillar = new THREE.Mesh(new THREE.BoxGeometry(0.08, 2.34, 0.08), steelMat);
      backLeftPillar.position.set(-0.7, 1.17, -0.8);
      g.add(backLeftPillar);

      const leftTopRail = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.07, 1.24), steelMat);
      leftTopRail.position.set(-0.7, 2.305, -0.2);
      g.add(leftTopRail);

      const leftBotRail = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.07, 1.24), steelMat);
      leftBotRail.position.set(-0.7, 0.035, -0.2);
      g.add(leftBotRail);

      const glassMat = makeCelMat("#b8dff5", {
        transparent: true,
        opacity: 0.16,
      });
      glassMat.depthWrite = false;
      const glass = new THREE.Mesh(new THREE.BoxGeometry(0.02, 2.18, 1.12), glassMat);
      glass.position.set(-0.7, 1.17, -0.2);
      glass.userData.noInk = true;
      g.add(glass);
    }

    // Front lower blue skirt (inset between steel front pillars)
    const baseSkirt = new THREE.Mesh(new RoundedBoxGeometry(1.34, 0.88, 0.36, 2, 0.03), blueMat);
    baseSkirt.position.set(0, 0.46, 0.56);
    baseSkirt.castShadow = true;
    g.add(baseSkirt);

    // Recessed ventilation louvers on bottom skirt
    const louverFrame = new THREE.Mesh(
      new THREE.BoxGeometry(0.96, 0.36, 0.025),
      makeCelMat("#1d3e88")
    );
    louverFrame.position.set(0, 0.29, 0.735);
    g.add(louverFrame);

    const slatMat = makeCelMat("#1e232c");
    for (let li = 0; li < 6; li++) {
      const slat = new THREE.Mesh(new THREE.BoxGeometry(0.88, 0.024, 0.03), slatMat);
      slat.position.set(0, 0.16 + li * 0.052, 0.746);
      slat.rotation.x = 0.25;
      g.add(slat);
    }

    // Subtle @studio watermark cleanly printed on front blue panel
    const wm = new THREE.Mesh(
      new THREE.PlaneGeometry(0.76, 0.2),
      new THREE.MeshBasicMaterial({
        map: makeWorldTextTexture(handle, {
          bg: "transparent",
          fg: "#132659",
          border: "",
          w: 384,
          h: 102,
          fontPx: 50,
        }),
        transparent: true,
        opacity: 0.65,
      })
    );
    wm.position.set(0, 0.63, 0.752);
    wm.rotation.z = 0.07;
    wm.userData.noInk = true;
    g.add(wm);

    // Angled keypad deck + sculpted bezel + 4x4 beveled keys
    const shelfGroup = new THREE.Group();
    shelfGroup.position.set(0, 0.96, 0.74);
    shelfGroup.rotation.x = 0.24;

    const shelf = new THREE.Mesh(new RoundedBoxGeometry(1.38, 0.1, 0.62, 2, 0.03), blueMat);
    shelf.castShadow = true;
    shelfGroup.add(shelf);

    const keypadBezel = new THREE.Mesh(
      new RoundedBoxGeometry(0.82, 0.05, 0.46, 2, 0.02),
      makeCelMat("#272c36")
    );
    keypadBezel.position.set(-0.04, 0.055, 0.03);
    shelfGroup.add(keypadBezel);

    const keyLabels = [
      ["1", "2", "3", ""],
      ["4", "5", "6", ""],
      ["7", "8", "9", ""],
      ["*", "0", "#", ""],
    ];
    for (let r = 0; r < 4; r++) {
      for (let c = 0; c < 4; c++) {
        const isAction = c === 3;
        if (isAction && r === 3) continue;
        const btnCol = isAction
          ? r === 0
            ? "#e03a2f"
            : r === 1
              ? "#f6c744"
              : "#57c27a"
          : "#e9eef4";
        const keyBtn = new THREE.Mesh(
          new RoundedBoxGeometry(0.125, 0.045, 0.082, 2, 0.012),
          makeCelMat(btnCol)
        );
        const kx = -0.29 + c * 0.165;
        const kz = -0.115 + r * 0.095;
        keyBtn.position.set(kx, 0.092, kz);
        shelfGroup.add(keyBtn);

        const lbl = keyLabels[r][c];
        if (lbl) {
          const cap = new THREE.Mesh(
            new THREE.PlaneGeometry(0.09, 0.06),
            new THREE.MeshBasicMaterial({
              map: makeWorldTextTexture(lbl, {
                bg: "transparent",
                fg: "#1e222b",
                border: "",
                w: 64,
                h: 64,
                fontPx: 42,
              }),
              transparent: true,
            })
          );
          cap.rotation.x = -Math.PI / 2;
          cap.position.set(kx, 0.117, kz);
          cap.userData.noInk = true;
          shelfGroup.add(cap);
        }
      }
    }
    g.add(shelfGroup);

    // Upper display fascia
    const upperFront = new THREE.Mesh(new RoundedBoxGeometry(1.36, 0.84, 0.36, 2, 0.03), blueMat);
    upperFront.position.set(0, 1.56, 0.56);
    g.add(upperFront);

    // Recessed dark bezel surrounding screen + buttons + card reader
    const screenHousing = new THREE.Mesh(
      new RoundedBoxGeometry(1.22, 0.64, 0.06, 2, 0.02),
      makeCelMat("#262b35")
    );
    screenHousing.position.set(0, 1.64, 0.725);
    g.add(screenHousing);

    // Recessed cash dispenser slot + chrome surround lip
    const cashLip = new THREE.Mesh(
      new RoundedBoxGeometry(0.84, 0.16, 0.06, 2, 0.015),
      makeCelMat("#b2beca", { gloss: true })
    );
    cashLip.position.set(-0.08, 1.18, 0.735);
    g.add(cashLip);

    const cashSlot = new THREE.Mesh(new THREE.BoxGeometry(0.74, 0.075, 0.065), makeCelMat("#171a22"));
    cashSlot.position.set(-0.08, 1.18, 0.745);
    g.add(cashSlot);

    // Recessed screen
    const screenTex = makeWorldTextTexture(spec.screenText ?? "$60", {
      sub: spec.screenSub,
      bg: spec.screenColor ?? "#155436",
      fg: "#fdf9f6",
      border: "#1c1a24",
      w: 320,
      h: 240,
      fontPx: (spec.screenText ?? "$60").length > 6 ? 40 : 72,
    });
    const screen = new THREE.Mesh(
      new THREE.PlaneGeometry(0.68, 0.5),
      new THREE.MeshBasicMaterial({ map: screenTex })
    );
    screen.position.set(-0.11, 1.64, 0.758);
    g.add(screen);

    // 4 physical grey function buttons on each side of the screen
    const fnMat = makeCelMat("#cfd6df");
    for (const bx of [-0.52, 0.3]) {
      for (let bi = 0; bi < 4; bi++) {
        const fnBtn = new THREE.Mesh(
          new RoundedBoxGeometry(0.095, 0.06, 0.045, 2, 0.01),
          fnMat
        );
        fnBtn.position.set(bx, 1.46 + bi * 0.118, 0.755);
        g.add(fnBtn);
      }
    }

    // Card reader section (sensor dot + CARD plate + green protruding throat with black slot)
    const cardPlate = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.5, 0.03), makeCelMat("#1e232c"));
    cardPlate.position.set(0.48, 1.62, 0.748);
    g.add(cardPlate);

    const camLens = new THREE.Mesh(
      new THREE.CylinderGeometry(0.032, 0.032, 0.03, 12),
      darkSteelMat
    );
    camLens.rotation.x = Math.PI / 2;
    camLens.position.set(0.48, 1.81, 0.76);
    g.add(camLens);

    const cardText = new THREE.Mesh(
      new THREE.PlaneGeometry(0.18, 0.075),
      new THREE.MeshBasicMaterial({
        map: makeWorldTextTexture("CARD", {
          bg: "#1e232c",
          fg: "#fdf9f6",
          border: "",
          w: 160,
          h: 64,
          fontPx: 38,
        }),
      })
    );
    cardText.position.set(0.48, 1.66, 0.766);
    cardText.userData.noInk = true;
    g.add(cardText);

    const cardThroat = new THREE.Mesh(
      new RoundedBoxGeometry(0.18, 0.13, 0.09, 2, 0.018),
      makeCelMat("#57c27a")
    );
    cardThroat.position.set(0.48, 1.5, 0.775);
    g.add(cardThroat);

    const cardSlotCut = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.026, 0.05), makeCelMat("#151820"));
    cardSlotCut.position.set(0.48, 1.5, 0.805);
    g.add(cardSlotCut);

    // Blue sun-visor ledge + bold yellow ATM header lightbox
    const visor = new THREE.Mesh(new RoundedBoxGeometry(1.44, 0.06, 0.34, 2, 0.02), blueMat);
    visor.position.set(0, 2.02, 0.68);
    g.add(visor);

    const header = new THREE.Mesh(new RoundedBoxGeometry(1.42, 0.42, 0.48, 2, 0.04), blueMat);
    header.position.set(0, 2.26, 0.56);
    g.add(header);

    const headerSign = new THREE.Mesh(
      new THREE.PlaneGeometry(1.22, 0.3),
      new THREE.MeshBasicMaterial({
        map: makeWorldTextTexture("ATM", {
          bg: EXPLAINER_T.streetWorld.heroHeader,
          fg: "#1b2848",
          border: "#1c1a24",
          w: 512,
          h: 128,
          fontPx: 88,
        }),
      })
    );
    headerSign.position.set(0, 2.26, 0.805);
    g.add(headerSign);
  } else if (k === "machine_innards") {
    // Full brushed-steel interior rack (fits cleanly inside atm_housing cutaway bay)
    const rackMat = makeCelMat(EXPLAINER_T.streetWorld.metal[1]);
    const steelShelfMat = makeCelMat(EXPLAINER_T.streetWorld.metal[0]);

    const backRack = new THREE.Mesh(new THREE.BoxGeometry(1.3, 2.18, 0.04), rackMat);
    backRack.position.set(0, 1.16, -0.75);
    g.add(backRack);

    // Mid-level brushed-steel equipment shelf + corner brackets
    const midShelf = new THREE.Mesh(new THREE.BoxGeometry(1.26, 0.05, 0.96), steelShelfMat);
    midShelf.position.set(0, 1.24, -0.3);
    g.add(midShelf);

    for (const bx of [-0.58, 0.58]) {
      const bracket = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.16, 0.22), rackMat);
      bracket.position.set(bx, 1.15, -0.62);
      g.add(bracket);
    }

    // 4 stacked brightly colored cash cassettes ($100 bottom .. $10 top)
    const denoms = ["$100", "$50", "$20", "$10"];
    const colors = [
      EXPLAINER_T.cutaway.cassettes[3],
      EXPLAINER_T.cutaway.cassettes[2],
      EXPLAINER_T.cutaway.cassettes[1],
      EXPLAINER_T.cutaway.cassettes[0],
    ];
    const rollerMat = makeCelMat(EXPLAINER_T.cutaway.rollers);
    const collarMat = makeCelMat("#f6c744");

    for (let i = 0; i < 4; i++) {
      const y = 0.2 + i * 0.26;
      const tray = new THREE.Mesh(
        new RoundedBoxGeometry(0.84, 0.22, 0.48, 2, 0.02),
        makeCelMat(colors[i])
      );
      tray.position.set(-0.14, y, -0.46);
      g.add(tray);

      // Visible stacked bill edges along top-right side of cassette
      const billStack = new THREE.Mesh(
        new THREE.BoxGeometry(0.56, 0.055, 0.36),
        makeCelMat("#ffffff", { map: getBanknoteTexture(denoms[i], "#78b578") })
      );
      billStack.position.set(-0.12, y + 0.095, -0.45);
      g.add(billStack);

      // Recessed handle pull cavity + denomination plate facing -X cutaway opening
      const handleRecess = new THREE.Mesh(
        new THREE.BoxGeometry(0.04, 0.14, 0.28),
        makeCelMat("#292e38")
      );
      handleRecess.position.set(-0.555, y, -0.46);
      g.add(handleRecess);

      const badge = new THREE.Mesh(
        new THREE.PlaneGeometry(0.24, 0.115),
        new THREE.MeshBasicMaterial({
          map: makeWorldTextTexture(denoms[i], {
            bg: "#fdf9f6",
            fg: "#1c1a24",
            border: "#1c1a24",
            w: 128,
            h: 64,
            fontPx: 38,
          }),
        })
      );
      badge.position.set(-0.58, y, -0.46);
      badge.rotation.y = -Math.PI / 2;
      g.add(badge);

      // Twin orange feed rollers + yellow drive collars
      for (const [ryOff, rzPos] of [
        [0.044, -0.12],
        [-0.044, -0.015],
      ] as [number, number][]) {
        const roller = new THREE.Mesh(
          new THREE.CylinderGeometry(0.052, 0.052, 0.78, 14),
          rollerMat
        );
        roller.rotation.z = Math.PI / 2;
        roller.position.set(-0.14, y + ryOff, rzPos);
        g.add(roller);

        for (const cx of [-0.51, 0.23]) {
          const collar = new THREE.Mesh(
            new THREE.CylinderGeometry(0.06, 0.06, 0.032, 14),
            collarMat
          );
          collar.rotation.z = Math.PI / 2;
          collar.position.set(cx, y + ryOff, rzPos);
          g.add(collar);
        }
      }
    }

    // Black/yellow hazard-striped vertical guide rails + silver tie rods
    const railMat = makeCelMat("#2c323d");
    const hazMat = makeCelMat("#f6c744");
    for (const rx of [-0.46, -0.12]) {
      for (const rz of [0.09, 0.23]) {
        const rail = new THREE.Mesh(new THREE.BoxGeometry(0.04, 1.16, 0.04), railMat);
        rail.position.set(rx, 0.65, rz);
        g.add(rail);

        for (const hy of [0.22, 0.44, 0.66, 0.88, 1.1]) {
          const band = new THREE.Mesh(new THREE.BoxGeometry(0.046, 0.044, 0.046), hazMat);
          band.position.set(rx, hy, rz);
          g.add(band);
        }
      }
    }
    for (const ty of [0.42, 0.76, 1.08]) {
      for (const rx of [-0.46, -0.12]) {
        const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.18, 10), steelShelfMat);
        rod.rotation.x = Math.PI / 2;
        rod.position.set(rx, ty, 0.16);
        g.add(rod);
      }
    }

    // Upper dark bill validator / PSU housing with vent louvers, port buttons & green LED
    const valHousing = new THREE.Mesh(
      new RoundedBoxGeometry(0.56, 0.34, 0.56, 2, 0.025),
      makeCelMat("#2e3440")
    );
    valHousing.position.set(-0.24, 1.44, -0.34);
    g.add(valHousing);

    for (let vi = 0; vi < 4; vi++) {
      const vent = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.022, 0.18), makeCelMat("#161a22"));
      vent.position.set(-0.52, 1.34 + vi * 0.04, -0.46);
      g.add(vent);
    }

    const valLed = new THREE.Mesh(
      new THREE.SphereGeometry(0.026, 8, 8),
      makeCelMat("#7ed957", { emissive: "#7ed957", emissiveIntensity: 0.95 })
    );
    valLed.position.set(-0.525, 1.54, -0.5);
    g.add(valLed);

    const portRed = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.028, 0.04, 10), makeCelMat("#e03a2f"));
    portRed.rotation.z = Math.PI / 2;
    portRed.position.set(-0.53, 1.38, -0.22);
    g.add(portRed);

    const portBlk = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.028, 0.04, 10), makeCelMat("#181b22"));
    portBlk.rotation.z = Math.PI / 2;
    portBlk.position.set(-0.53, 1.38, -0.3);
    g.add(portBlk);

    const upperConduit = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.065, 0.55, 14), rollerMat);
    upperConduit.rotation.x = Math.PI / 2;
    upperConduit.position.set(-0.24, 1.48, 0.08);
    g.add(upperConduit);

    // Purple thickness sensor module + green LED
    const sensor = new THREE.Mesh(
      new RoundedBoxGeometry(0.32, 0.22, 0.28, 2, 0.02),
      makeCelMat(EXPLAINER_T.cutaway.sensorPurple)
    );
    sensor.position.set(0.18, 1.42, 0.14);
    g.add(sensor);

    const sLed = new THREE.Mesh(
      new THREE.SphereGeometry(0.032, 8, 8),
      makeCelMat("#7ed957", { emissive: "#7ed957", emissiveIntensity: 0.9 })
    );
    sLed.position.set(0.02, 1.47, 0.27);
    g.add(sLed);

    // Green backup battery + dark top lid + thick curved red/black jumper cables (TubeGeometry)
    const batt = new THREE.Mesh(
      new RoundedBoxGeometry(0.42, 0.32, 0.44, 2, 0.025),
      makeCelMat(EXPLAINER_T.cutaway.batteryGreen)
    );
    batt.position.set(0.32, 1.43, -0.44);
    g.add(batt);

    const battLid = new THREE.Mesh(
      new RoundedBoxGeometry(0.44, 0.06, 0.46, 2, 0.015),
      makeCelMat("#242933")
    );
    battLid.position.set(0.32, 1.6, -0.44);
    g.add(battLid);

    const redCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0.24, 1.64, -0.54),
      new THREE.Vector3(0.16, 1.88, -0.5),
      new THREE.Vector3(-0.08, 1.84, -0.42),
      new THREE.Vector3(-0.18, 1.6, -0.38),
    ]);
    const redCable = new THREE.Mesh(
      new THREE.TubeGeometry(redCurve, 18, 0.022, 8, false),
      makeCelMat("#e03a2f")
    );
    g.add(redCable);

    const blkCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0.38, 1.64, -0.34),
      new THREE.Vector3(0.26, 1.86, -0.26),
      new THREE.Vector3(0.02, 1.8, -0.24),
      new THREE.Vector3(-0.1, 1.6, -0.24),
    ]);
    const blkCable = new THREE.Mesh(
      new THREE.TubeGeometry(blkCurve, 18, 0.022, 8, false),
      makeCelMat("#20242c")
    );
    g.add(blkCable);

    // Open red reject bin holding fallen bills
    const binGroup = buildHollowBin(0.38, 0.24, 0.34, 0.028, EXPLAINER_T.cutaway.rejectBin);
    binGroup.position.set(0.34, 0.065, 0.16);
    g.add(binGroup);

    const billMat = makeCelMat("#ffffff", { map: getBanknoteTexture("$20") });
    for (const [bx, by, bz, ry] of [
      [0.32, 0.11, 0.14, 0.24],
      [0.37, 0.135, 0.19, -0.32],
      [0.33, 0.16, 0.16, 0.55],
    ] as [number, number, number, number][]) {
      const fallen = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.015, 0.12), billMat);
      fallen.position.set(bx, by, bz);
      fallen.rotation.y = ry;
      g.add(fallen);
    }
  } else if (k === "cartridge") {
    g.add(spec.cutaway ? buildCartridgeCutawayProp(spec) : buildCartridgeProp(spec));
  } else if (k === "cartridge_cutaway") {
    g.add(buildCartridgeCutawayProp(spec));
  } else if (k === "pistol_cutaway") {
    g.add(buildPistolCutawayProp(spec));
  } else if (k === "pressure_gauge_3d") {
    g.add(buildPressureGauge3D(spec));
  } else if (k === "calipers") {
    g.add(buildCalipersProp(spec));
  } else if (k === "ruler") {
    g.add(buildRulerProp(spec));
  } else if (k === "cork_bottle") {
    g.add(buildCorkBottleProp(spec));
  } else if (k === "football") {
    g.add(buildFootballProp(spec));
  } else if (k === "forklift") {
    const orangeMat = makeCelMat("#f0881f");
    const cwMat = makeCelMat("#475866");
    const cageMat = makeCelMat("#272c36");

    // Sculpted lower orange body + footwell deck + rear counterweight
    const lowerDeck = new THREE.Mesh(new RoundedBoxGeometry(1.56, 0.42, 2.08, 2, 0.06), orangeMat);
    lowerDeck.position.set(0, 0.48, 0.02);
    lowerDeck.castShadow = true;
    g.add(lowerDeck);

    const hood = new THREE.Mesh(new RoundedBoxGeometry(1.42, 0.36, 0.72, 2, 0.05), orangeMat);
    hood.position.set(0, 0.78, -0.2);
    g.add(hood);

    const cw = new THREE.Mesh(new RoundedBoxGeometry(1.52, 0.82, 0.68, 2, 0.08), cwMat);
    cw.position.set(0, 0.74, -0.78);
    cw.castShadow = true;
    g.add(cw);

    // Hazard stripe plate + rear grille + taillights on counterweight
    const hazPlate = new THREE.Mesh(
      new THREE.PlaneGeometry(0.95, 0.16),
      makeCelMat("#ffffff", { map: getStripedTexture("#f2b82a", "#23262e", 10) })
    );
    hazPlate.rotation.y = Math.PI;
    hazPlate.position.set(0, 0.96, -1.125);
    g.add(hazPlate);

    const rearGrille = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.24, 0.04), cageMat);
    rearGrille.position.set(0, 0.62, -1.115);
    g.add(rearGrille);

    for (const lx of [-0.54, 0.54]) {
      const tail = new THREE.Mesh(new RoundedBoxGeometry(0.14, 0.18, 0.05, 1, 0.015), makeCelMat("#d63a30"));
      tail.position.set(lx, 0.62, -1.11);
      g.add(tail);
    }

    // Side watermark on orange body
    const wm = new THREE.Mesh(
      new THREE.PlaneGeometry(0.75, 0.18),
      new THREE.MeshBasicMaterial({
        map: makeWorldTextTexture(handle, {
          bg: "transparent",
          fg: "#1d222b",
          border: "",
          w: 320,
          h: 84,
          fontPx: 44,
        }),
        transparent: true,
        opacity: 0.75,
      })
    );
    wm.rotation.y = -Math.PI / 2;
    wm.position.set(-0.786, 0.5, 0.1);
    wm.userData.noInk = true;
    g.add(wm);

    // Horizontal silver propane tank on rear counterweight + straps + brass valve
    const tank = new THREE.Mesh(
      new THREE.CylinderGeometry(0.21, 0.21, 0.88, 16),
      makeCelMat("#c2cad3", { gloss: true })
    );
    tank.rotation.z = Math.PI / 2;
    tank.position.set(0, 1.32, -0.78);
    g.add(tank);

    for (const sx of [-0.26, 0.26]) {
      const strap = new THREE.Mesh(new THREE.CylinderGeometry(0.222, 0.222, 0.05, 16), cageMat);
      strap.rotation.z = Math.PI / 2;
      strap.position.set(sx, 1.32, -0.78);
      g.add(strap);
    }
    const valve = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.12, 10), makeCelMat("#f2b82a"));
    valve.rotation.z = Math.PI / 2;
    valve.position.set(-0.48, 1.32, -0.78);
    g.add(valve);

    // Seat + backrest + steering wheel
    const seat = new THREE.Mesh(new RoundedBoxGeometry(0.56, 0.14, 0.5, 2, 0.03), makeCelMat("#395c85"));
    seat.position.set(0, 1.0, -0.18);
    g.add(seat);
    const backRest = new THREE.Mesh(new RoundedBoxGeometry(0.54, 0.58, 0.14, 2, 0.03), makeCelMat("#395c85"));
    backRest.position.set(0, 1.32, -0.38);
    backRest.rotation.x = -0.12;
    g.add(backRest);

    const steerCol = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.045, 0.65, 10), cageMat);
    steerCol.position.set(0, 1.02, 0.48);
    steerCol.rotation.x = -0.35;
    g.add(steerCol);
    const steerWheel = new THREE.Mesh(new THREE.TorusGeometry(0.18, 0.03, 8, 16), cageMat);
    steerWheel.position.set(0, 1.3, 0.36);
    steerWheel.rotation.x = Math.PI / 2 - 0.35;
    g.add(steerWheel);

    // Overhead ROPS cage posts + slatted roof + amber beacon
    for (const px of [-0.62, 0.62]) {
      const frontP = new THREE.Mesh(new THREE.BoxGeometry(0.08, 1.52, 0.08), cageMat);
      frontP.position.set(px, 1.56, 0.58);
      frontP.rotation.x = -0.12;
      g.add(frontP);

      const rearP = new THREE.Mesh(new THREE.BoxGeometry(0.08, 1.24, 0.08), cageMat);
      rearP.position.set(px, 1.72, -0.56);
      rearP.rotation.x = 0.08;
      g.add(rearP);
    }

    // Slatted overhead guard roof
    for (const sx of [-0.62, 0.62]) {
      const sideR = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.07, 1.24), cageMat);
      sideR.position.set(sx, 2.32, 0);
      g.add(sideR);
    }
    for (let sz = -0.56; sz <= 0.58; sz += 0.19) {
      const slat = new THREE.Mesh(new THREE.BoxGeometry(1.32, 0.055, 0.065), cageMat);
      slat.position.set(0, 2.32, sz);
      g.add(slat);
    }

    const beacon = new THREE.Mesh(
      new THREE.CylinderGeometry(0.07, 0.085, 0.14, 12),
      makeCelMat("#f6c744", { emissive: "#f58a1f", emissiveIntensity: 0.45 })
    );
    beacon.position.set(0, 2.42, 0.12);
    g.add(beacon);

    // Mast channels + top orange crosshead + hydraulic cylinder + L-forks
    for (const mx of [-0.42, 0.42]) {
      const mast = new THREE.Mesh(new THREE.BoxGeometry(0.12, 2.52, 0.16), cageMat);
      mast.position.set(mx, 1.38, 1.12);
      g.add(mast);

      const forkVert = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.55, 0.06), makeCelMat("#767c84"));
      forkVert.position.set(mx, 0.46, 1.23);
      g.add(forkVert);

      const forkHoriz = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.065, 1.12), makeCelMat("#767c84"));
      forkHoriz.position.set(mx, 0.21, 1.76);
      g.add(forkHoriz);
    }
    const mastTop = new THREE.Mesh(new RoundedBoxGeometry(1.02, 0.16, 0.2, 2, 0.025), orangeMat);
    mastTop.position.set(0, 2.66, 1.12);
    g.add(mastTop);

    const hydRam = new THREE.Mesh(
      new THREE.CylinderGeometry(0.065, 0.065, 2.15, 12),
      makeCelMat("#9eaaab", { gloss: true })
    );
    hydRam.position.set(0, 1.28, 1.08);
    g.add(hydRam);

    // 4 wheels with black rubber tires & yellow rims
    const tireMat = makeCelMat("#24242b");
    const rimMat = makeCelMat("#f2b82a");
    for (const [wz, r] of [
      [-0.68, 0.28],
      [0.68, 0.36],
    ] as [number, number][]) {
      for (const wx of [-0.76, 0.76]) {
        const tire = new THREE.Mesh(new THREE.CylinderGeometry(r, r, 0.22, 16), tireMat);
        tire.rotation.z = Math.PI / 2;
        tire.position.set(wx, r, wz);
        g.add(tire);

        const rim = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.54, r * 0.54, 0.24, 14), rimMat);
        rim.rotation.z = Math.PI / 2;
        rim.position.set(wx, r, wz);
        g.add(rim);
      }
    }
  } else if (k === "hotdog_cart") {
    const steelMat = makeCelMat("#c8ced6", { gloss: true });
    const darkMat = makeCelMat("#272c36");

    // Stainless steel cart chassis + counter top
    const cart = new THREE.Mesh(new RoundedBoxGeometry(1.6, 0.92, 0.92, 2, 0.04), steelMat);
    cart.position.y = 0.76;
    cart.castShadow = true;
    g.add(cart);

    const counterLip = new THREE.Mesh(new RoundedBoxGeometry(1.7, 0.08, 1.02, 2, 0.02), steelMat);
    counterLip.position.y = 1.24;
    g.add(counterLip);

    // Front HOT DOGS banner + @studio footer
    const banner = new THREE.Mesh(
      new THREE.PlaneGeometry(1.36, 0.44),
      new THREE.MeshBasicMaterial({
        map: makeWorldTextTexture("HOT DOGS", {
          bg: "#d6402f",
          fg: "#f6c744",
          border: "#f6c744",
          w: 384,
          h: 128,
          fontPx: 62,
        }),
      })
    );
    banner.position.set(0, 0.86, 0.466);
    g.add(banner);

    const wm = new THREE.Mesh(
      new THREE.PlaneGeometry(0.75, 0.16),
      new THREE.MeshBasicMaterial({
        map: makeWorldTextTexture(handle, {
          bg: "transparent",
          fg: "#2a303c",
          border: "",
          w: 320,
          h: 72,
          fontPx: 40,
        }),
        transparent: true,
        opacity: 0.75,
      })
    );
    wm.position.set(0, 0.44, 0.466);
    wm.userData.noInk = true;
    g.add(wm);

    // Condiment trays & squeeze bottles (mustard + ketchup)
    const tray = new THREE.Mesh(new RoundedBoxGeometry(0.82, 0.1, 0.48, 2, 0.02), makeCelMat("#9eaaab"));
    tray.position.set(-0.22, 1.32, 0);
    g.add(tray);

    for (const [bx, col] of [
      [0.42, "#e03a2f"],
      [0.58, "#f6c744"],
    ] as [number, string][]) {
      const bBody = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 0.22, 10), makeCelMat(col));
      bBody.position.set(bx, 1.39, 0.18);
      g.add(bBody);
      const bTip = new THREE.Mesh(new THREE.ConeGeometry(0.03, 0.08, 10), makeCelMat(col));
      bTip.position.set(bx, 1.54, 0.18);
      g.add(bTip);
    }

    // Push bar handle on left
    const pushBar = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.028, 0.86, 10), darkMat);
    pushBar.rotation.x = Math.PI / 2;
    pushBar.position.set(-0.98, 1.12, 0);
    g.add(pushBar);

    // 2 spoked cart wheels + 2 support legs
    for (const wz of [-0.48, 0.48]) {
      const wheelRim = new THREE.Mesh(new THREE.TorusGeometry(0.28, 0.035, 8, 18), darkMat);
      wheelRim.position.set(0.45, 0.28, wz);
      g.add(wheelRim);

      const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.07, 10), steelMat);
      hub.rotation.x = Math.PI / 2;
      hub.position.set(0.45, 0.28, wz);
      g.add(hub);

      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.32, 8), darkMat);
      leg.position.set(-0.58, 0.16, wz * 0.82);
      g.add(leg);
    }

    // Pole + striped red/yellow umbrella + valance skirt
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 2.2, 8), makeCelMat("#767c84"));
    pole.position.set(0, 1.75, 0);
    g.add(pole);

    const umbrella = new THREE.Mesh(
      new THREE.ConeGeometry(1.36, 0.56, 14),
      makeCelMat("#ffffff", { map: getStripedTexture("#e03a2f", "#f6c744", 10) })
    );
    umbrella.position.set(0, 2.78, 0);
    g.add(umbrella);

    const valance = new THREE.Mesh(
      new THREE.CylinderGeometry(1.35, 1.35, 0.16, 14, 1, true),
      makeCelMat("#ffffff", {
        map: getStripedTexture("#e03a2f", "#f6c744", 10),
        side: THREE.DoubleSide,
      })
    );
    valance.position.set(0, 2.43, 0);
    g.add(valance);
  } else if (k === "hydrant") {
    const redMat = makeCelMat("#d6402f");
    const capMat = makeCelMat("#9eaaab", { gloss: true });

    const flange = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.32, 0.09, 14), redMat);
    flange.position.y = 0.045;
    g.add(flange);

    for (let bi = 0; bi < 6; bi++) {
      const ang = (bi / 6) * Math.PI * 2;
      const bolt = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.04, 6), capMat);
      bolt.position.set(Math.cos(ang) * 0.26, 0.1, Math.sin(ang) * 0.26);
      g.add(bolt);
    }

    const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.21, 0.24, 0.62, 14), redMat);
    barrel.position.y = 0.38;
    barrel.castShadow = true;
    g.add(barrel);

    const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.25, 0.07, 14), makeCelMat("#b53224"));
    collar.position.y = 0.69;
    g.add(collar);

    // Side hose nozzles + front pumper nozzle with hex caps
    for (const sx of [-0.23, 0.23]) {
      const nozzle = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.08, 0.14, 10), redMat);
      nozzle.rotation.z = Math.PI / 2;
      nozzle.position.set(sx, 0.5, 0);
      g.add(nozzle);

      const nCap = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.065, 0.06, 6), capMat);
      nCap.rotation.z = Math.PI / 2;
      nCap.position.set(sx + Math.sign(sx) * 0.08, 0.5, 0);
      g.add(nCap);
    }
    const frontNozzle = new THREE.Mesh(new THREE.CylinderGeometry(0.095, 0.1, 0.16, 12), redMat);
    frontNozzle.rotation.x = Math.PI / 2;
    frontNozzle.position.set(0, 0.45, 0.23);
    g.add(frontNozzle);

    const frontCap = new THREE.Mesh(new THREE.CylinderGeometry(0.082, 0.082, 0.06, 6), capMat);
    frontCap.rotation.x = Math.PI / 2;
    frontCap.position.set(0, 0.45, 0.31);
    g.add(frontCap);

    const dome = new THREE.Mesh(
      new THREE.SphereGeometry(0.22, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.5),
      redMat
    );
    dome.position.y = 0.72;
    g.add(dome);

    const topNut = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.07, 0.1, 5), capMat);
    topNut.position.y = 0.96;
    g.add(topNut);
  } else if (k === "lamp_post") {
    const ironMat = makeCelMat("#242832", { gloss: true });

    const plinth = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.24, 0.55, 8), ironMat);
    plinth.position.y = 0.275;
    plinth.castShadow = true;
    g.add(plinth);

    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.11, 2.95, 10), ironMat);
    post.position.y = 2.02;
    post.castShadow = true;
    g.add(post);

    const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 0.1, 10), ironMat);
    collar.position.y = 1.85;
    g.add(collar);

    // Lantern cage base + 4 corner struts + peaked cap + finial + warm bulb
    const cageBase = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.14, 0.1, 8), ironMat);
    cageBase.position.y = 3.5;
    g.add(cageBase);

    for (const [cx, cz] of [
      [-0.18, -0.18],
      [0.18, -0.18],
      [-0.18, 0.18],
      [0.18, 0.18],
    ]) {
      const strut = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.46, 6), ironMat);
      strut.position.set(cx, 3.76, cz);
      g.add(strut);
    }

    const cageCap = new THREE.Mesh(new THREE.ConeGeometry(0.32, 0.24, 4), ironMat);
    cageCap.rotation.y = Math.PI / 4;
    cageCap.position.y = 4.1;
    g.add(cageCap);

    const finial = new THREE.Mesh(new THREE.SphereGeometry(0.05, 8, 8), ironMat);
    finial.position.y = 4.25;
    g.add(finial);

    const bulb = new THREE.Mesh(
      new THREE.SphereGeometry(0.16, 12, 10),
      makeCelMat(spec.glow ? EXPLAINER_T.night.lamp : "#f5ebd6", {
        emissive: spec.glow ? EXPLAINER_T.night.lamp : "#fff2c6",
        emissiveIntensity: spec.glow ? 0.98 : 0.25,
      })
    );
    bulb.position.y = 3.76;
    g.add(bulb);
  } else if (k === "trash_can") {
    const rimMat = makeCelMat("#3a424c");
    const slatMat = makeCelMat("#5a6570");

    const baseRing = new THREE.Mesh(new THREE.CylinderGeometry(0.27, 0.28, 0.07, 14), rimMat);
    baseRing.position.y = 0.035;
    g.add(baseRing);

    const inner = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.23, 0.78, 12), makeCelMat("#22262e"));
    inner.position.y = 0.42;
    g.add(inner);

    for (let si = 0; si < 12; si++) {
      const ang = (si / 12) * Math.PI * 2;
      const slat = new THREE.Mesh(new THREE.BoxGeometry(0.065, 0.76, 0.03), slatMat);
      slat.position.set(Math.sin(ang) * 0.285, 0.43, Math.cos(ang) * 0.285);
      slat.rotation.y = ang;
      slat.castShadow = true;
      g.add(slat);
    }

    const topCollar = new THREE.Mesh(new THREE.TorusGeometry(0.29, 0.042, 8, 18), rimMat);
    topCollar.rotation.x = Math.PI / 2;
    topCollar.position.y = 0.83;
    g.add(topCollar);
  } else if (k === "rooftop_alien") {
    const greenMat = makeCelMat("#7ed957");
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.45, 16, 12), greenMat);
    head.scale.set(1.1, 0.85, 0.9);
    g.add(head);
    for (const ex of [-0.16, 0.16]) {
      const eye = new THREE.Mesh(new THREE.SphereGeometry(0.11, 10, 8), makeCelMat("#1c1a24"));
      eye.position.set(ex, 0.08, 0.35);
      g.add(eye);
    }
    const ant = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.035, 0.32, 8), greenMat);
    ant.position.set(0, 0.48, 0);
    g.add(ant);
    const antTip = new THREE.Mesh(new THREE.SphereGeometry(0.075, 10, 8), greenMat);
    antTip.position.set(0, 0.65, 0);
    g.add(antTip);
  } else if (k === "glass_tank" || k === "flight_cage") {
    const w = k === "flight_cage" ? 3.2 : 2.6;
    const h = k === "flight_cage" ? 1.9 : 1.35;
    const d = 1.45;

    const tray = new THREE.Mesh(
      new RoundedBoxGeometry(w, 0.34, d, 2, 0.035),
      makeCelMat(EXPLAINER_T.roomWorld.trayRed)
    );
    tray.position.y = 0.17;
    tray.castShadow = true;
    g.add(tray);

    // Light tan floor liner inside red tray
    const liner = new THREE.Mesh(
      new THREE.BoxGeometry(w - 0.14, 0.03, d - 0.14),
      makeCelMat("#dfcfaa")
    );
    liner.position.y = 0.345;
    liner.receiveShadow = true;
    g.add(liner);

    // Frame corner posts + top perimeter frame
    const frameMat = makeCelMat("#24242b");
    for (const px of [-w / 2 + 0.05, w / 2 - 0.05]) {
      for (const pz of [-d / 2 + 0.05, d / 2 - 0.05]) {
        const post = new THREE.Mesh(new THREE.BoxGeometry(0.065, h, 0.065), frameMat);
        post.position.set(px, 0.34 + h / 2, pz);
        g.add(post);
      }
    }
    for (const pz of [-d / 2 + 0.05, d / 2 - 0.05]) {
      const topRail = new THREE.Mesh(new THREE.BoxGeometry(w, 0.055, 0.055), frameMat);
      topRail.position.set(0, 0.34 + h, pz);
      g.add(topRail);
    }
    for (const px of [-w / 2 + 0.05, w / 2 - 0.05]) {
      const sideTop = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.055, d), frameMat);
      sideTop.position.set(px, 0.34 + h, 0);
      g.add(sideTop);
    }

    if (k === "glass_tank") {
      const glassMat = makeCelMat("#c2e2f2", { transparent: true, opacity: 0.25 });
      glassMat.depthWrite = false;
      const glass = new THREE.Mesh(new THREE.BoxGeometry(w - 0.12, h - 0.08, d - 0.12), glassMat);
      glass.position.y = 0.34 + h / 2;
      glass.userData.noInk = true;
      g.add(glass);
    } else {
      const wireMat = makeCelMat("#2c2d34");
      // Vertical cage bars across back & front faces
      for (let x = -w / 2 + 0.18; x <= w / 2 - 0.16; x += 0.14) {
        for (const bz of [-d / 2 + 0.06, d / 2 - 0.06]) {
          const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.011, 0.011, h, 6), wireMat);
          bar.position.set(x, 0.34 + h / 2, bz);
          g.add(bar);
        }
      }
      // Side panel vertical bars
      for (let z = -d / 2 + 0.16; z <= d / 2 - 0.14; z += 0.13) {
        for (const bx of [-w / 2 + 0.06, w / 2 - 0.06]) {
          const sBar = new THREE.Mesh(new THREE.CylinderGeometry(0.011, 0.011, h, 6), wireMat);
          sBar.position.set(bx, 0.34 + h / 2, z);
          g.add(sBar);
        }
      }
      // Horizontal reinforcement cross-wires
      for (const hy of [0.34 + h * 0.34, 0.34 + h * 0.68]) {
        const backCross = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, w - 0.1, 6), wireMat);
        backCross.rotation.z = Math.PI / 2;
        backCross.position.set(0, hy, -d / 2 + 0.06);
        g.add(backCross);

        for (const bx of [-w / 2 + 0.06, w / 2 - 0.06]) {
          const sideCross = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, d - 0.1, 6), wireMat);
          sideCross.rotation.x = Math.PI / 2;
          sideCross.position.set(bx, hy, 0);
          g.add(sideCross);
        }
      }

      // 3 wooden dowel perches inside cage
      const perchMat = makeCelMat("#d8be8f");
      const perchL = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, 0.68, 10), perchMat);
      perchL.rotation.z = Math.PI / 2;
      perchL.position.set(-1.18, 1.38, -0.18);
      g.add(perchL);

      const perchMid = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, 0.85, 10), perchMat);
      perchMid.rotation.x = Math.PI / 2;
      perchMid.position.set(-0.08, 0.94, 0.12);
      g.add(perchMid);

      const perchR = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, 0.72, 10), perchMat);
      perchR.rotation.z = Math.PI / 2;
      perchR.position.set(1.16, 1.46, -0.15);
      g.add(perchR);

      // Blue water dish inside bottom-right corner
      const dish = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.2, 0.13, 18), makeCelMat("#2a6fe0"));
      dish.position.set(1.06, 0.425, 0.34);
      g.add(dish);
      const water = new THREE.Mesh(new THREE.CylinderGeometry(0.21, 0.21, 0.03, 18), makeCelMat("#7ecbf2"));
      water.position.set(1.06, 0.48, 0.34);
      g.add(water);
    }
  } else if (k === "water_bowl") {
    const bowl = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.24, 0.16, 18), makeCelMat("#2a6fe0"));
    bowl.position.y = 0.08;
    g.add(bowl);
    const water = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 0.04, 18), makeCelMat("#7ecbf2"));
    water.position.y = 0.145;
    g.add(water);
  } else if (k === "heat_mat") {
    const pad = new THREE.Mesh(new RoundedBoxGeometry(0.95, 0.05, 0.72, 1, 0.01), makeCelMat("#32363e"));
    pad.position.y = 0.025;
    g.add(pad);
  } else if (k === "hide_dome") {
    const dome = new THREE.Mesh(
      new THREE.SphereGeometry(0.38, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.5),
      makeCelMat("#9e6e48")
    );
    g.add(dome);
  } else if (k === "branch_perch") {
    const branch = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.09, 1.5, 10), makeCelMat("#8c5e3a"));
    branch.rotation.z = Math.PI / 2 - 0.12;
    g.add(branch);
  }

  assignInkIds(
    g,
    500 + Math.abs(spec.id.split("").reduce((a, c) => a * 31 + c.charCodeAt(0), 7) % 400)
  );
  return g;
}

/** Deterministic particle bursts/streams (gas orbs, cash flood, ink splat, puff burst, powder pour, sparks). */
export function buildExplainerParticles(spec: ExplainerParticleSpec, absSec: number): THREE.Group {
  const g = new THREE.Group();
  if (absSec < spec.t0 || absSec > spec.t1) return g;

  const dur = Math.max(0.1, spec.t1 - spec.t0);
  const u = clamp01((absSec - spec.t0) / dur);
  const count = spec.count ?? 22;
  const spread = spec.spread ?? 1.4;
  const rnd = mulberry32(spec.seed ?? 307);
  const dir = spec.dir ?? [0, 1, 0];

  g.position.set(...spec.pos);

  if (spec.kind === "gas_orbs") {
    const cols = EXPLAINER_T.diagramWorld.gas;
    for (let i = 0; i < count; i++) {
      // Crisp varied small-to-medium radii (0.05..0.11) packed tightly like refA_2.png
      const r = 0.05 + rnd() * 0.06;
      const orb = new THREE.Mesh(
        new THREE.SphereGeometry(r, 12, 10),
        makeCelMat(cols[i % cols.length])
      );
      const px = (rnd() - 0.5) * spread * 0.65 + dir[0] * u * spread * 1.15;
      const py = (rnd() - 0.5) * spread * 0.42 + dir[1] * u * spread * 0.42;
      const pz = (rnd() - 0.5) * 0.24 + dir[2] * u * spread * 0.35;
      orb.position.set(px, py, pz);
      g.add(orb);
    }
  } else if (spec.kind === "puff_burst") {
    const mat = makeCelMat(EXPLAINER_T.white);
    for (let i = 0; i < count; i++) {
      const ang = (i / count) * Math.PI * 2 + rnd() * 0.4;
      const elev = (rnd() - 0.3) * 1.1;
      const dist = u * spread * (0.5 + rnd() * 0.8);
      const sc = Math.max(0.01, (1 - u) * (0.14 + rnd() * 0.14));
      const ball = new THREE.Mesh(new THREE.SphereGeometry(sc, 10, 8), mat);
      ball.position.set(Math.cos(ang) * dist, elev * dist * 0.6, Math.sin(ang) * dist);
      g.add(ball);
    }
  } else if (spec.kind === "cash_flood") {
    const mat = makeCelMat(EXPLAINER_T.streetWorld.money[0], {
      map: getBanknoteTexture("$20"),
      side: THREE.DoubleSide,
    });
    for (let i = 0; i < count; i++) {
      const bill = new THREE.Mesh(new THREE.PlaneGeometry(0.26, 0.13), mat);
      const speed = 0.6 + rnd() * 1.1;
      const px = (rnd() - 0.5) * spread * (0.5 + u * 1.6);
      const py = Math.max(-0.5, (rnd() * 0.9 + 0.3) * Math.sin(u * Math.PI) * speed);
      const pz = 0.2 + rnd() * spread * u * 1.5;
      bill.position.set(px, py, pz);
      bill.rotation.set(rnd() * 3 + u * 4, rnd() * 3, rnd() * 3);
      g.add(bill);
    }
  } else if (spec.kind === "ink_splat") {
    const mat = makeCelMat("#1f374f");
    for (let i = 0; i < count; i++) {
      const ang = rnd() * Math.PI * 2;
      const spd = 0.5 + rnd() * 1.5;
      const dist = u * spread * spd;
      const py = Math.max(-0.85, 0.8 * Math.sin(u * Math.PI) - u * 0.85);
      const blob = new THREE.Mesh(new THREE.SphereGeometry(0.08 + rnd() * 0.09, 10, 8), mat);
      blob.position.set(Math.cos(ang) * dist, py, Math.sin(ang) * dist);
      g.add(blob);
    }
  } else if (spec.kind === "powder_pour") {
    const mat = makeCelMat("#333840");
    for (let i = 0; i < count; i++) {
      const grain = new THREE.Mesh(new THREE.SphereGeometry(0.04 + rnd() * 0.03, 8, 6), mat);
      const px = (rnd() - 0.5) * spread * 0.35;
      const py = 0.6 - ((u * 1.5 + rnd()) % 1) * spread;
      const pz = (rnd() - 0.5) * 0.2;
      grain.position.set(px, py, pz);
      g.add(grain);
    }
  } else if (spec.kind === "sparks") {
    const mat = makeCelMat("#f6c744", { emissive: "#f58a1f", emissiveIntensity: 0.7 });
    for (let i = 0; i < count; i++) {
      const ang = (i / count) * Math.PI * 2;
      const dist = u * spread * (0.4 + rnd() * 0.7);
      const spark = new THREE.Mesh(new THREE.OctahedronGeometry(0.07 * (1 - u * 0.6), 0), mat);
      spark.position.set(Math.cos(ang) * dist, Math.sin(ang) * dist, (rnd() - 0.5) * 0.2);
      g.add(spark);
    }
  }

  assignInkIds(g, 900);
  return g;
}
