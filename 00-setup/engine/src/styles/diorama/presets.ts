import * as THREE from "three";
import { Easing, interpolate } from "remotion";
import {
  animateCharacter2D,
  Character2DConfig,
  Character2DRig,
  createCharacter2D,
  Face2DState,
} from "./character2D";
import {
  animateCharacter3D,
  Character3DRig,
  createBookshelf3D,
  createCalligraphyScroll3D,
  createCardboardBox3D,
  createCharacter3D,
  createDesk3D,
  createDoorway3D,
  createLightShaft3D,
  createLuckyCat3D,
  createOfficeChair3D,
  createPrinterStand3D,
  createRoom3D,
  createStudyDeskClutter3D,
  createWallClock3D,
  createWallSconce3D,
  RoomMood3D,
} from "./threeObjects";

const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
const easeInOut = Easing.bezier(0.65, 0, 0.35, 1);
const easeOut = Easing.bezier(0.22, 1, 0.36, 1);

export type RoomGradePreset = {
  fov: number;
  vignette: number;
  exposure: number;
  roomDims: [number, number, number];
  captionDefaultBottom: number;
  captionChunkSize: number;
};

export const DIORAMA_ROOM_GRADES: Record<RoomMood3D, RoomGradePreset> = {
  study: {
    fov: 42,
    vignette: 0.18,
    exposure: 1.06,
    roomDims: [10, 6.2, 10],
    captionDefaultBottom: 560,
    captionChunkSize: 2,
  },
  isolation: {
    fov: 42,
    vignette: 0.16,
    exposure: 1.06,
    roomDims: [10, 6.0, 10],
    captionDefaultBottom: 440,
    captionChunkSize: 2,
  },
  hallway: {
    fov: 42,
    vignette: 0.14,
    exposure: 1.06,
    roomDims: [10, 6.2, 10],
    captionDefaultBottom: 520,
    captionChunkSize: 2,
  },
  office: {
    fov: 42,
    vignette: 0.14,
    exposure: 1.08,
    roomDims: [10, 6.2, 10],
    captionDefaultBottom: 560,
    captionChunkSize: 2,
  },
};

export const PROP_DEFAULTS = {
  keyScale: 1.48,
  alarmButtonScale: 0.62,
  alarmButtonChairDeskPos: new THREE.Vector3(0.24, 0.94, 0.24),
  alarmButtonRotY: -0.14,
  foregroundMaxAreaFrac: 0.20,
  minRackFocusAperture: 0.019,
  minRackFocusMaxBlur: 0.028,
};

export type CastRole = "boss" | "worker" | "workerChill" | "workerBob";

export const DIORAMA_CAST_PRESETS: Record<
  CastRole,
  { skin: string; shirt: string; tie: string; suit?: boolean; hairStyle: "parted" | "slick" | "bob" | "spiky"; hairColor: string; badge?: boolean }
> = {
  boss: { suit: true, shirt: "#253d6e", tie: "#e0312d", hairStyle: "slick", hairColor: "#64748b", skin: "#f5ead8" },
  worker: { shirt: "#3b92d8", tie: "#1e4b8f", badge: true, hairStyle: "parted", hairColor: "#242936", skin: "#f5ead8" },
  workerChill: { shirt: "#0f8c7a", tie: "", hairStyle: "parted", hairColor: "#242936", skin: "#f5ead8" },
  workerBob: { shirt: "#93c5fd", tie: "#1e4b8f", hairStyle: "bob", hairColor: "#242936", skin: "#f5ead8" },
};

export function createCharacterPreset(role: CastRole, overrides?: Partial<typeof DIORAMA_CAST_PRESETS.boss>): Character3DRig {
  return createCharacter3D({ ...DIORAMA_CAST_PRESETS[role], ...overrides });
}

export const DIORAMA_CAST_PRESETS_2D: Record<CastRole, Character2DConfig> = {
  boss: {
    H: 0.70,
    bodyShape: "capsule",
    bodyW: 0.94,
    bodyH: 1.05,
    outfitColor: "#253d6e",
    tieColor: "#e0312d",
    collar: true,
    buttons: 2,
    pocket: true,
    nameTag: "BOSS",
    badge: false,
    belt: false,
    hairStyle: "side-part",
    hairColor: "#5c6678",
  },
  worker: {
    H: 0.68,
    bodyShape: "bean",
    bodyW: 0.90,
    bodyH: 0.96,
    outfitColor: "#2680b8",
    tieColor: "#1b3460",
    collar: true,
    buttons: 3,
    pocket: true,
    nameTag: "STAFF",
    badge: true,
    belt: false,
    hairStyle: "cowlick",
    hairColor: "#5c3d28",
  },
  workerChill: {
    H: 0.68,
    bodyShape: "bean",
    bodyW: 0.92,
    bodyH: 0.94,
    outfitColor: "#169484",
    tieColor: "",
    collar: true,
    buttons: 2,
    pocket: true,
    nameTag: "",
    badge: false,
    belt: true,
    hairStyle: "tuft",
    hairColor: "#7a5234",
  },
  workerBob: {
    H: 0.68,
    bodyShape: "egg",
    bodyW: 0.88,
    bodyH: 0.94,
    outfitColor: "#488cd4",
    tieColor: "#1e4b8f",
    collar: true,
    buttons: 3,
    pocket: false,
    nameTag: "TEMP",
    badge: true,
    belt: false,
    hairStyle: "buzz",
    hairColor: "#3b2f2a",
  },
};

export function createCharacterPreset2D(role: CastRole, overrides?: Character2DConfig): Character2DRig {
  return createCharacter2D({ ...DIORAMA_CAST_PRESETS_2D[role], ...overrides });
}

/** Mood-calibrated dual-tone 3D lighting rig (high-key cool fill + warm directional key & rim). */
export function createRoomLighting3D(mood: RoomMood3D): THREE.Group {
  const g = new THREE.Group();
  if (mood === "study") {
    const amb = new THREE.AmbientLight(0xe4ecf8, 1.02);
    const hemi = new THREE.HemisphereLight(0xf3f7fc, 0x8aa0c4, 0.82);
    const key = new THREE.SpotLight(0xfff2e0, 12.0, 16, 0.65, 0.55);
    key.position.set(-2.2, 4.1, 2.0);
    key.target.position.set(-0.2, 1.3, -1.6);
    key.castShadow = true;
    const fill = new THREE.DirectionalLight(0xc7dcf8, 0.72);
    fill.position.set(3.0, 2.6, 3.0);
    const rim = new THREE.SpotLight(0xffcf78, 18, 9, 0.7, 0.45);
    rim.position.set(-1.4, 2.8, -3.2);
    rim.target.position.set(-0.34, 1.45, -1.75);
    g.add(amb, hemi, key, key.target, fill, rim, rim.target);
  } else if (mood === "isolation") {
    const amb = new THREE.AmbientLight(0xe2eee7, 0.96);
    const hemi = new THREE.HemisphereLight(0xf6fbf0, 0x7a96a8, 0.82);
    const sun = new THREE.SpotLight(0xffe89e, 14.5, 18, 0.68, 0.58);
    sun.position.set(-3.8, 4.5, -0.6);
    sun.target.position.set(0.3, 0.8, -2.8);
    sun.castShadow = true;
    const fill = new THREE.DirectionalLight(0xd2e7f5, 0.58);
    fill.position.set(2.8, 3.2, 2.6);
    const rim = new THREE.SpotLight(0xffefad, 11, 10, 0.75, 0.5);
    rim.position.set(-2.2, 3.4, -4.2);
    rim.target.position.set(-0.4, 1.4, -2.6);
    g.add(amb, hemi, sun, sun.target, fill, rim, rim.target);
  } else if (mood === "hallway") {
    const amb = new THREE.AmbientLight(0xe4eeff, 1.05);
    const hemi = new THREE.HemisphereLight(0xf8fafc, 0x6482b8, 0.90);
    const key = new THREE.SpotLight(0xffe9c2, 9.0, 16, 0.72, 0.55);
    key.position.set(-1.8, 4.2, 1.8);
    key.target.position.set(0.0, 1.6, -3.2);
    const fill = new THREE.DirectionalLight(0xdbeafe, 0.88);
    fill.position.set(2.4, 3.2, 2.8);
    g.add(amb, hemi, key, key.target, fill);
  } else {
    const amb = new THREE.AmbientLight(0xf1f5f9, 1.05);
    const hemi = new THREE.HemisphereLight(0xffffff, 0x94a3b8, 0.85);
    const key = new THREE.DirectionalLight(0xfffbeb, 0.95);
    key.position.set(-2.5, 4.5, 2.5);
    key.castShadow = true;
    g.add(amb, hemi, key);
  }
  return g;
}

export type ProtectedTarget3D = {
  obj: THREE.Object3D;
  kind: "face" | "sign" | "prop";
  label?: string;
  isFocusProp?: boolean;
};

export type SeatAnchor = {
  pos: [number, number, number];
  yaw: number;
};

/** Computes a collision-free world-space seat anchor behind a desk. */
export function getDeskSeatAnchor(desk: THREE.Object3D, distBehind = 0.92): SeatAnchor {
  desk.updateMatrixWorld(true);
  const deskDepth = typeof desk.userData.deskDepth === "number" ? desk.userData.deskDepth : 1.45;
  const safeDist = Math.max(distBehind, deskDepth * 0.5 + 0.34);
  const localSeat = new THREE.Vector3(0, 0, -safeDist);
  const worldSeat = localSeat.applyMatrix4(desk.matrixWorld);
  return {
    pos: [worldSeat.x, 0, worldSeat.z],
    yaw: desk.rotation.y,
  };
}

/**
 * Computes a collision-free world-space standing anchor around a desk/counter so characters
 * never stand inside the table slab or clip into its legs.
 */
export function getDeskStandAnchor(
  desk: THREE.Object3D,
  side: "behind" | "front" | "left" | "right" = "behind",
  clearance = 0.42,
  lateralOffset = 0
): SeatAnchor {
  desk.updateMatrixWorld(true);
  const w = typeof desk.userData.deskWidth === "number" ? desk.userData.deskWidth : 2.6;
  const d = typeof desk.userData.deskDepth === "number" ? desk.userData.deskDepth : 1.45;
  let lx = lateralOffset;
  let lz = 0;
  let yaw = desk.rotation.y;
  if (side === "behind") {
    lz = -(d * 0.5 + clearance);
  } else if (side === "front") {
    lz = d * 0.5 + clearance;
    yaw = desk.rotation.y + Math.PI;
  } else if (side === "left") {
    lx = -(w * 0.5 + clearance);
    lz = lateralOffset;
    yaw = desk.rotation.y + Math.PI / 2;
  } else {
    lx = w * 0.5 + clearance;
    lz = lateralOffset;
    yaw = desk.rotation.y - Math.PI / 2;
  }
  const worldPos = new THREE.Vector3(lx, 0, lz).applyMatrix4(desk.matrixWorld);
  return { pos: [worldPos.x, 0, worldPos.z], yaw };
}

/**
 * Grounds a prop cleanly on top of a surface object (desk, counter, box, pedestal) in world space,
 * respecting surface rotation and bottom ink-outline padding so the prop never sinks inside the table.
 */
export function placeOnSurface(
  prop: THREE.Object3D,
  surfaceObj: THREE.Object3D,
  localX = 0,
  localZ = 0,
  extraY = 0
) {
  surfaceObj.updateMatrixWorld(true);
  let surfaceLocalY: number;
  if (typeof surfaceObj.userData.surfaceY === "number") {
    surfaceLocalY = surfaceObj.userData.surfaceY;
  } else {
    const sBox = new THREE.Box3().setFromObject(surfaceObj);
    const inv = new THREE.Matrix4().copy(surfaceObj.matrixWorld).invert();
    const topWorld = new THREE.Vector3(surfaceObj.position.x, sBox.max.y, surfaceObj.position.z);
    surfaceLocalY = topWorld.applyMatrix4(inv).y;
  }

  let propBaseOffset = 0;
  if (typeof prop.userData.baseY === "number") {
    // Account for ~0.012 bottom outline hull so outline sits flush on top of surface
    propBaseOffset = 0.012 - prop.userData.baseY;
  } else {
    const savedPos = prop.position.clone();
    prop.position.set(0, 0, 0);
    prop.updateMatrixWorld(true);
    const pBox = new THREE.Box3().setFromObject(prop);
    prop.position.copy(savedPos);
    propBaseOffset = Number.isFinite(pBox.min.y) ? -pBox.min.y : 0;
  }

  const worldPos = new THREE.Vector3(localX, surfaceLocalY + propBaseOffset + extraY, localZ).applyMatrix4(surfaceObj.matrixWorld);
  prop.position.copy(worldPos);
  prop.updateMatrixWorld(true);
}

/**
 * Resolves XZ footprint collisions between a standing/walking character root and scene obstacles
 * (desks, counters, lockers, boxes) so characters never stand or walk through furniture.
 */
export function ensureCharacterClearance(
  charRoot: THREE.Object3D,
  obstacles: THREE.Object3D[],
  minClearance = 0.28
) {
  const cx = charRoot.position.x;
  const cz = charRoot.position.z;
  for (const obs of obstacles) {
    obs.updateMatrixWorld(true);
    const box = new THREE.Box3().setFromObject(obs);
    if (box.isEmpty()) continue;
    const x0 = box.min.x - minClearance;
    const x1 = box.max.x + minClearance;
    const z0 = box.min.z - minClearance;
    const z1 = box.max.z + minClearance;
    if (cx > x0 && cx < x1 && cz > z0 && cz < z1) {
      const dLeft = cx - x0;
      const dRight = x1 - cx;
      const dBack = cz - z0;
      const dFront = z1 - cz;
      const m = Math.min(dLeft, dRight, dBack, dFront);
      if (m === dBack) charRoot.position.z = z0;
      else if (m === dFront) charRoot.position.z = z1;
      else if (m === dLeft) charRoot.position.x = x0;
      else charRoot.position.x = x1;
    }
  }
}

/**
 * Checks an array of 3D props for bounding-box intersections (useful for wall-mounted props
 * such as monitors, clocks, signs, breaker panels, and framed art).
 */
export function assertNoPropOverlap(
  props: THREE.Object3D[],
  minGap = 0.06
): { a: THREE.Object3D; b: THREE.Object3D; overlapX: number; overlapY: number }[] {
  const hits: { a: THREE.Object3D; b: THREE.Object3D; overlapX: number; overlapY: number }[] = [];
  const boxes = props.map((p) => {
    p.updateMatrixWorld(true);
    return new THREE.Box3().setFromObject(p);
  });
  for (let i = 0; i < props.length; i++) {
    for (let j = i + 1; j < props.length; j++) {
      const a = boxes[i];
      const b = boxes[j];
      if (a.isEmpty() || b.isEmpty()) continue;
      const ox = Math.min(a.max.x, b.max.x) - Math.max(a.min.x, b.min.x) + minGap;
      const oy = Math.min(a.max.y, b.max.y) - Math.max(a.min.y, b.min.y) + minGap;
      const oz = Math.min(a.max.z, b.max.z) - Math.max(a.min.z, b.min.z) + minGap;
      if (ox > 0 && oy > 0 && oz > 0) {
        hits.push({ a: props[i], b: props[j], overlapX: ox, overlapY: oy });
      }
    }
  }
  return hits;
}

/**
 * Automatically separates overlapping wall-mounted props (monitor vs clock, sign vs sconce, etc.)
 * horizontally along X so they never intersect in 3D space.
 */
export function resolveWallPropOverlap(props: THREE.Object3D[], minGap = 0.14) {
  for (let pass = 0; pass < 4; pass++) {
    const hits = assertNoPropOverlap(props, minGap);
    if (!hits.length) break;
    for (const { a, b, overlapX } of hits) {
      const dir = b.position.x >= a.position.x ? 1 : -1;
      a.position.x -= dir * overlapX * 0.5;
      b.position.x += dir * overlapX * 0.5;
      a.updateMatrixWorld(true);
      b.updateMatrixWorld(true);
    }
  }
}

export type StudyRoomSet3D = {
  mood: "study";
  group: THREE.Group;
  chair: THREE.Group;
  desk: THREE.Group;
  scroll: THREE.Mesh;
  shelf: THREE.Group;
  cat: THREE.Group;
  sconce: ReturnType<typeof createWallSconce3D>;
  clutter: THREE.Group;
  protectedTargets: ProtectedTarget3D[];
};

export type IsolationRoomSet3D = {
  mood: "isolation";
  group: THREE.Group;
  doorway: ReturnType<typeof createDoorway3D>;
  clock: ReturnType<typeof createWallClock3D>;
  desk: THREE.Group;
  chair: THREE.Group;
  seatAnchor: SeatAnchor;
  printer: THREE.Group;
  box: THREE.Group;
  beam: THREE.Group;
  protectedTargets: ProtectedTarget3D[];
};

/** Builds a complete mood-calibrated 3D room set with 5+ grounded props, obstacle tags, and seat anchors. */
export function createRoomSet3D(mood: "study", opts?: { scrollChar?: string; doorLines?: [string, string, string] }): StudyRoomSet3D;
export function createRoomSet3D(mood: "isolation", opts?: { scrollChar?: string; doorLines?: [string, string, string] }): IsolationRoomSet3D;
export function createRoomSet3D(
  mood: "study" | "isolation",
  opts?: { scrollChar?: string; doorLines?: [string, string, string] }
): StudyRoomSet3D | IsolationRoomSet3D {
  const grade = DIORAMA_ROOM_GRADES[mood];
  const [w, h, d] = grade.roomDims;
  const group = new THREE.Group();
  group.add(
    createRoom3D(
      mood,
      w,
      h,
      d,
      mood === "isolation" ? { doorOpening: { x: -1.65, w: 1.45, h: 2.95 } } : undefined
    )
  );
  group.add(createRoomLighting3D(mood));

  const protectedTargets: ProtectedTarget3D[] = [];

  if (mood === "study") {
    const beam = createLightShaft3D();
    beam.position.set(-2.5, 3.1, -4.92);
    beam.scale.set(0.62, 0.62, 1);
    group.add(beam);

    const scroll = createCalligraphyScroll3D(opts?.scrollChar ?? "誠");
    scroll.position.set(-0.55, 2.88, -4.84);
    group.add(scroll);
    protectedTargets.push({ obj: scroll, kind: "sign", label: "scroll", isFocusProp: false });

    const sconce = createWallSconce3D();
    sconce.light.intensity = 3.2;
    sconce.group.position.set(-2.4, 3.15, -4.82);
    group.add(sconce.group);

    const shelf = createBookshelf3D();
    shelf.position.set(1.02, 0, -4.35);
    shelf.rotation.y = -0.35;
    shelf.scale.set(0.88, 0.82, 0.88);
    shelf.userData.qaType = "obstacle";
    shelf.userData.qaName = "bookshelf";
    group.add(shelf);

    const cat = createLuckyCat3D();
    cat.position.set(0.88, 1.68, -4.22);
    cat.rotation.y = -0.28;
    cat.scale.setScalar(1.15);
    group.add(cat);

    const chair = createOfficeChair3D(0x9e2a2b, { highBack: true, armrests: true });
    chair.position.set(-0.34, 0, -1.86);
    chair.rotation.y = 0.16;
    group.add(chair);

    const desk = createDesk3D("study");
    desk.position.set(-0.08, 0, -0.35);
    desk.rotation.y = -0.06;
    const clutter = createStudyDeskClutter3D();
    clutter.position.set(0, 0.925, 0);
    desk.add(clutter);
    group.add(desk);

    return {
      mood,
      group,
      chair,
      desk,
      scroll,
      shelf,
      cat,
      sconce,
      clutter,
      protectedTargets,
    };
  }

  // "isolation" mood set: real doorway portal + deep lit outer corridor + wall beam clear of door + clock + curved-cord empty desk + chair + printer + box
  const outerBack = new THREE.Mesh(new THREE.PlaneGeometry(4.2, 4.2), new THREE.MeshBasicMaterial({ color: 0x60a5fa }));
  outerBack.position.set(-1.65, 2.0, -6.75);
  const outerWall = new THREE.Mesh(new THREE.PlaneGeometry(4.2, 3.6), new THREE.MeshBasicMaterial({ color: 0xeef4fb }));
  outerWall.position.set(-1.65, 1.8, -6.55);
  group.add(outerBack, outerWall);

  const beam = createLightShaft3D();
  beam.position.set(0.55, 2.75, -4.75);
  beam.scale.set(0.75, 0.75, 1);
  beam.traverse((o) => {
    const m = (o as THREE.Mesh).material as THREE.MeshBasicMaterial | undefined;
    if (m && "opacity" in m) m.opacity = 0.36;
  });
  group.add(beam);

  const doorway = createDoorway3D(opts?.doorLines ?? ["CAREER", "DEVELOPMENT", "ROOM"]);
  doorway.group.position.set(-1.65, 0, -4.96);
  doorway.doorPivot.userData.qaType = "obstacle";
  doorway.doorPivot.userData.qaName = "doorLeaf";
  group.add(doorway.group);
  protectedTargets.push({ obj: doorway.sign, kind: "sign", label: "doorSign", isFocusProp: false });

  const clock = createWallClock3D();
  clock.group.position.set(0.32, 2.86, -4.76);
  group.add(clock.group);
  protectedTargets.push({ obj: clock.group, kind: "prop", label: "clock", isFocusProp: true });

  const desk = createDesk3D("emptyRoom");
  desk.position.set(0.24, 0, -2.18);
  desk.rotation.y = -0.14;
  group.add(desk);

  const seatAnchor = getDeskSeatAnchor(desk, 1.05);
  const chair = createOfficeChair3D(0x334155);
  chair.position.set(seatAnchor.pos[0], 0, seatAnchor.pos[2] - 0.08);
  chair.rotation.y = seatAnchor.yaw;
  group.add(chair);

  const printer = createPrinterStand3D();
  printer.position.set(1.18, 0, -4.28);
  printer.rotation.y = -0.26;
  printer.userData.qaType = "obstacle";
  printer.userData.qaName = "printer";
  group.add(printer);
  if (printer.userData.sign) {
    protectedTargets.push({ obj: printer.userData.sign as THREE.Object3D, kind: "sign", label: "OUT OF ORDER", isFocusProp: true });
  }

  const box = createCardboardBox3D();
  box.position.set(-2.85, 0, -4.15);
  box.userData.qaType = "obstacle";
  box.userData.qaName = "box";
  group.add(box);

  return {
    mood,
    group,
    doorway,
    clock,
    desk,
    chair,
    seatAnchor,
    printer,
    box,
    beam,
    protectedTargets,
  };
}

export type ScreenBoxPx = { x0: number; y0: number; x1: number; y1: number; areaFrac: number };

/** Projects an Object3D's world Box3 into pixel coordinates [0..width, 0..height]. */
export function projectScreenBox(
  camera: THREE.Camera,
  obj: THREE.Object3D,
  width: number,
  height: number
): ScreenBoxPx | null {
  obj.updateWorldMatrix(true, true);
  const box = new THREE.Box3().setFromObject(obj);
  if (box.isEmpty()) return null;
  const pts = [
    new THREE.Vector3(box.min.x, box.min.y, box.min.z),
    new THREE.Vector3(box.min.x, box.min.y, box.max.z),
    new THREE.Vector3(box.min.x, box.max.y, box.min.z),
    new THREE.Vector3(box.min.x, box.max.y, box.max.z),
    new THREE.Vector3(box.max.x, box.min.y, box.min.z),
    new THREE.Vector3(box.max.x, box.min.y, box.max.z),
    new THREE.Vector3(box.max.x, box.max.y, box.min.z),
    new THREE.Vector3(box.max.x, box.max.y, box.max.z),
  ];
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
  let anyInFront = false;
  for (const p of pts) {
    p.project(camera);
    if (p.z <= 1) anyInFront = true;
    const sx = (p.x * 0.5 + 0.5) * width;
    const sy = (-p.y * 0.5 + 0.5) * height;
    x0 = Math.min(x0, sx);
    y0 = Math.min(y0, sy);
    x1 = Math.max(x1, sx);
    y1 = Math.max(y1, sy);
  }
  if (!anyInFront) return null;
  const cx0 = Math.max(0, Math.min(width, x0));
  const cy0 = Math.max(0, Math.min(height, y0));
  const cx1 = Math.max(0, Math.min(width, x1));
  const cy1 = Math.max(0, Math.min(height, y1));
  const areaFrac = (Math.max(0, cx1 - cx0) * Math.max(0, cy1 - cy0)) / (width * height);
  return { x0: cx0, y0: cy0, x1: cx1, y1: cy1, areaFrac };
}

/**
 * Engine Rule 1 (Setup-Only):
 * Runs ONCE at shot setup across the full camera path (`sampleTimes`), picking a single steady scale & anchor
 * so the foreground prop covers <= 20% of the frame and never hides the subject's chest, head, or hands.
 * World objects never change scale mid-shot.
 */
export function placeForegroundPropOnce(
  fgObj: THREE.Object3D,
  subject: Character3DRig | Character2DRig,
  sampleCamFn: (u: number) => THREE.PerspectiveCamera,
  opts?: { name?: string; maxAreaFrac?: number; width?: number; height?: number }
) {
  const width = opts?.width ?? 1080;
  const height = opts?.height ?? 1920;
  const maxAreaFrac = opts?.maxAreaFrac ?? PROP_DEFAULTS.foregroundMaxAreaFrac;
  fgObj.userData.qaTrackProp = opts?.name ?? "fgProp";

  const handLObj = "tip" in subject.armL ? subject.armL.tip : subject.armL.endCap;
  const handRObj = "tip" in subject.armR ? subject.armR.tip : subject.armR.endCap;

  const checkAllSamples = () => {
    let maxArea = 0;
    let hides = false;
    for (const u of [0, 0.25, 0.5, 0.75, 1.0]) {
      const cam = sampleCamFn(u);
      cam.updateMatrixWorld(true);
      const fgBox = projectScreenBox(cam, fgObj, width, height);
      const headBox = projectScreenBox(cam, subject.headPivot, width, height);
      const handLBox = projectScreenBox(cam, handLObj, width, height);
      const handRBox = projectScreenBox(cam, handRObj, width, height);
      const torsoBox = projectScreenBox(cam, subject.torsoPivot, width, height);
      const chestBox = torsoBox ? { ...torsoBox, y1: torsoBox.y0 + (torsoBox.y1 - torsoBox.y0) * 0.55 } : null;
      if (!fgBox) continue;
      maxArea = Math.max(maxArea, fgBox.areaFrac);
      const overlaps = (b: ScreenBoxPx | null) => {
        if (!b) return false;
        const ix = Math.max(0, Math.min(fgBox.x1, b.x1) - Math.max(fgBox.x0, b.x0));
        const iy = Math.max(0, Math.min(fgBox.y1, b.y1) - Math.max(fgBox.y0, b.y0));
        return ix > 14 && iy > 14;
      };
      if (overlaps(headBox) || overlaps(chestBox) || overlaps(handLBox) || overlaps(handRBox)) {
        hides = true;
      }
    }
    return { ok: maxArea <= maxAreaFrac && !hides, maxAreaFrac: maxArea, hides };
  };

  for (let iter = 0; iter < 8; iter++) {
    const res = checkAllSamples();
    if (res.ok) return res;
    if (res.maxAreaFrac > maxAreaFrac) {
      fgObj.scale.multiplyScalar(0.93);
    }
    if (res.hides) {
      fgObj.scale.multiplyScalar(0.94);
      fgObj.position.z += 0.03;
    }
  }
  return checkAllSamples();
}

/**
 * Engine Rule 2 (One Constant Position Per Shot):
 * Computes ONE steady caption `bottom` offset for the entire shot across its camera path,
 * avoiding faces, focus signs, and focus props with zero mid-shot jumping.
 */
export function computeShotCaptionBottom(
  sampleCamFn: (u: number) => THREE.PerspectiveCamera,
  targets: ProtectedTarget3D[],
  width = 1080,
  height = 1920,
  preferredBottom = 560
): number {
  const capH = 98;
  const capX0 = width * 0.34;
  const capX1 = width * 0.66;
  const minBottom = Math.round(height * 0.14);
  const maxBottom = Math.round(height * 0.31);

  const sampledBoxes: { kind: "face" | "sign" | "prop"; box: ScreenBoxPx }[] = [];
  for (let i = 0; i <= 20; i++) {
    const u = i / 20;
    const cam = sampleCamFn(u);
    cam.updateMatrixWorld(true);
    for (const t of targets) {
      if (!t.obj.visible) continue;
      if (t.kind === "sign" && t.isFocusProp === false) continue; // minor background signs don't push captions away
      const b = projectScreenBox(cam, t.obj, width, height);
      if (b) sampledBoxes.push({ kind: t.kind, box: b });
    }
  }

  let bestBot = Math.min(maxBottom, Math.max(minBottom, preferredBottom));
  let bestScore = Infinity;
  for (let bot = minBottom; bot <= maxBottom; bot += 12) {
    const cy1 = height - bot + 8;
    const cy0 = height - bot - capH - 8;
    let penalty = Math.abs(bot - preferredBottom) * 0.05;
    for (const { kind, box } of sampledBoxes) {
      const ix = Math.max(0, Math.min(capX1, box.x1) - Math.max(capX0, box.x0));
      const iy = Math.max(0, Math.min(cy1, box.y1) - Math.max(cy0, box.y0));
      if (ix > 4 && iy > 4) {
        const w = kind === "face" ? 2000 : kind === "sign" ? 1500 : 1200;
        penalty += w + iy * 8;
      }
    }
    if (penalty < bestScore) {
      bestScore = penalty;
      bestBot = bot;
    }
  }
  return bestBot;
}

export type CameraPresetName =
  | "bossMediumPush"
  | "entryInsertToClock"
  | "slowPush"
  | "snapPushIn"
  | "pullReveal"
  | "followWalk"
  | "staticHold";

/** Applies a reusable shot-director camera move preset cleanly. */
export function applyCameraPreset(
  camera: THREE.PerspectiveCamera,
  opts: {
    preset: CameraPresetName;
    s: number;
    t0: number;
    t1: number;
    fov?: number;
    fromPos?: [number, number, number];
    toPos?: [number, number, number];
    fromLook?: [number, number, number];
    toLook?: [number, number, number];
  }
) {
  const { preset, s, t0, t1 } = opts;
  camera.fov = opts.fov ?? 42;
  camera.updateProjectionMatrix();

  if (preset === "bossMediumPush") {
    const u = interpolate(s, [t0, t1], [0, 1], { ...clamp, easing: easeInOut });
    camera.position.set(0.56 - u * 0.28, 2.34 - u * 0.28, 3.48 - u * 1.02);
    camera.lookAt(-0.10 + u * 0.08, 1.40 - u * 0.18, -1.10 - u * 0.20);
    return;
  }

  if (preset === "entryInsertToClock") {
    // Beat A (0..27%): Wide establishing as door opens cleanly & worker walks around desk into chair
    // Beat B (27..61%): HARD CUT -> macro close-up insert filling frame with desk, thin curved cable + slack/plug & cobwebbed TO DO tray ("no computer / no work")
    // Beat C (61..100%): HARD CUT -> tight push-in on ticking clock, fully in frame & sharp (character 100% out of frame)
    const dur = Math.max(0.01, t1 - t0);
    const tInsert = t0 + dur * 0.27;
    const tClock = t0 + dur * 0.61;
    if (s < tInsert) {
      camera.fov = opts.fov ?? 44;
      camera.updateProjectionMatrix();
      const u = interpolate(s, [t0, tInsert], [0, 1], { ...clamp, easing: easeOut });
      camera.position.set(-0.26 + u * 0.18, 2.15 - u * 0.17, 4.35 - u * 1.00);
      camera.lookAt(-0.18 + u * 0.30, 1.28 - u * 0.04, -3.10 + u * 0.35);
      return;
    }
    if (s < tClock) {
      camera.fov = 46;
      camera.updateProjectionMatrix();
      const u = interpolate(s, [tInsert, tClock], [0, 1], { ...clamp, easing: easeInOut });
      camera.position.set(0.32 + u * 0.04, 2.65 - u * 0.06, -0.35 - u * 0.12);
      camera.lookAt(0.34 + u * 0.02, 0.62, -1.78);
      return;
    }
    camera.fov = 34;
    camera.updateProjectionMatrix();
    const u = interpolate(s, [tClock, t1], [0, 1], { ...clamp, easing: easeInOut });
    camera.position.set(0.32, 2.86, -1.32 - u * 0.42);
    camera.lookAt(0.32, 2.86, -4.76);
    return;
  }

  const easing = preset === "snapPushIn" ? easeOut : easeInOut;
  const u = preset === "staticHold" ? 0 : interpolate(s, [t0, t1], [0, 1], { ...clamp, easing });
  const fp = opts.fromPos ?? [0, 2.0, 3.5];
  const tp = opts.toPos ?? [0, 1.9, 2.4];
  const fl = opts.fromLook ?? [0, 1.4, -1.5];
  const tl = opts.toLook ?? [0, 1.4, -1.5];
  camera.position.set(fp[0] + (tp[0] - fp[0]) * u, fp[1] + (tp[1] - fp[1]) * u, fp[2] + (tp[2] - fp[2]) * u);
  camera.lookAt(fl[0] + (tl[0] - fl[0]) * u, fl[1] + (tl[1] - fl[1]) * u, fl[2] + (tl[2] - fl[2]) * u);
}

/**
 * Engine Rule 3:
 * Rack-focus preset guaranteeing focus tracks exact camera view-space Z (`-viewZ`) of active target
 * along the entire camera move, and old subject blurs cleanly (`aperture >= 0.019`, `maxBlur >= 0.028`).
 */
export function rackFocusPreset(
  camera: THREE.Camera,
  fromTarget: THREE.Object3D | THREE.Vector3,
  toTarget: THREE.Object3D | THREE.Vector3,
  s: number,
  t0: number,
  t1: number,
  opts?: { startAperture?: number; endAperture?: number; maxBlur?: number }
) {
  const getPos = (t: THREE.Object3D | THREE.Vector3) => {
    if (t instanceof THREE.Vector3) return t.clone();
    const v = new THREE.Vector3();
    t.updateWorldMatrix(true, true);
    t.getWorldPosition(v);
    return v;
  };
  camera.updateMatrixWorld(true);
  const camWorld = new THREE.Vector3();
  const camFwd = new THREE.Vector3(0, 0, -1);
  camera.getWorldPosition(camWorld);
  camFwd.applyQuaternion(camera.quaternion).normalize();
  const viewDepth = (p: THREE.Vector3) => Math.max(0.2, p.sub(camWorld).dot(camFwd));

  const dFrom = viewDepth(getPos(fromTarget));
  const dTo = viewDepth(getPos(toTarget));
  const rack = interpolate(s, [t0, t1], [0, 1], { ...clamp, easing: easeInOut });
  const focusDist = dFrom * (1 - rack) + dTo * rack;
  const startAp = opts?.startAperture ?? 0.0020;
  const endAp = Math.max(PROP_DEFAULTS.minRackFocusAperture, opts?.endAperture ?? 0.019);
  const aperture = startAp + (endAp - startAp) * rack;
  const maxBlur = Math.max(PROP_DEFAULTS.minRackFocusMaxBlur, opts?.maxBlur ?? 0.028);
  return { focusDist, aperture, maxBlur, rackOldTargetDist: dFrom, focusTarget: rack >= 0.999 ? toTarget : rack <= 0.001 ? fromTarget : undefined };
}

/** Smooth collision-free waypoint path sampler returning [x, y, z, yaw]. */
export function sampleWalkPath(waypoints: [number, number, number][], u: number): { pos: [number, number, number]; yaw: number } {
  const pts = waypoints.map((p) => new THREE.Vector3(p[0], p[1], p[2]));
  const curve = new THREE.CatmullRomCurve3(pts, false, "centripetal");
  const t = Math.max(0, Math.min(1, u));
  const p = curve.getPoint(t);
  const tan = curve.getTangent(Math.min(0.99, t));
  const yaw = Math.atan2(tan.x, tan.z);
  return { pos: [p.x, p.y, p.z], yaw };
}

export type ActingBeatSpec =
  | {
      preset: "smugKeyOffer";
      s: number;
      tStart: number;
      tOffer?: number;
      tLean?: number;
      tGlint?: number;
      tBrow?: number;
    }
  | {
      preset: "enterAndInspect";
      s: number;
      tStart: number;
      tWalkEnd: number;
      waypoints: [number, number, number][];
      seatAnchor: SeatAnchor;
    };

/** Reusable procedural acting beat sequencer (never lip-syncs character mouths to narration). */
export function playActingBeat(char: Character3DRig, spec: ActingBeatSpec) {
  const { s } = spec;
  if (spec.preset === "smugKeyOffer") {
    const tOffer = spec.tOffer ?? spec.tStart + 0.77;
    const tLean = spec.tLean ?? spec.tStart + 1.2;
    const tGlint = spec.tGlint ?? spec.tStart + 1.73;
    const tBrow = spec.tBrow ?? spec.tStart + 2.0;

    const raise = interpolate(s, [tOffer, tOffer + 0.36, tOffer + 0.56], [0, 1.14, 1.0], { ...clamp, easing: easeInOut });
    const squash = interpolate(s, [tOffer + 0.03, tOffer + 0.09, tOffer + 0.18], [0, 0.075, 0], clamp);
    const glint = interpolate(s, [tGlint, tGlint + 0.16, tGlint + 0.46], [0, 1.2, 0], clamp);
    const leanProg = interpolate(s, [tLean, tLean + 0.30, tLean + 0.70, tLean + 1.10], [0, 1, 0.85, 0.35], { ...clamp, easing: easeInOut });
    const browLift = interpolate(s, [tBrow, tBrow + 0.11, tBrow + 0.53, tBrow + 0.69], [0, 1.0, 0.9, 0], clamp);
    const blink = (s >= spec.tStart + 0.31 && s <= spec.tStart + 0.43) || (s >= spec.tStart + 2.37 && s <= spec.tStart + 2.49);

    animateCharacter3D(char, {
      s,
      mode: raise > 0.05 ? "holdKey" : "sit",
      seated: true,
      gesture: raise,
      talkOpen: 0,
      mood: s >= tOffer + 0.10 ? "smugGrin" : "smug",
      blink,
      browLift,
      leanX: 0.02 + leanProg * 0.2,
      leanZ: leanProg * 0.1,
      headYaw: 0.08 + Math.sin(s * 1.4) * 0.05,
      headTilt: s >= tOffer + 0.10 ? -0.05 : 0.03,
      keyScale: PROP_DEFAULTS.keyScale,
      keyGlint: glint,
      squash,
    });
    return;
  }

  // "enterAndInspect": walks collision-free path through open door around desk, then sits neatly at seatAnchor
  const walkProg = interpolate(s, [spec.tStart, spec.tWalkEnd], [0, 1], { ...clamp, easing: easeInOut });
  const blink = (s >= spec.tStart + 0.7 && s <= spec.tStart + 0.82) || (s >= spec.tWalkEnd + 0.4 && s <= spec.tWalkEnd + 0.52);

  if (walkProg < 0.98) {
    const wp = sampleWalkPath(spec.waypoints, walkProg);
    char.root.position.set(wp.pos[0], wp.pos[1], wp.pos[2]);
    char.root.rotation.y = wp.yaw;
    animateCharacter3D(char, {
      s,
      mode: "walk",
      mood: "deadpan",
      talkOpen: 0,
      blink,
      lookX: Math.sin(s * 3.0) * 0.38,
      headYaw: Math.sin(s * 2.0) * 0.18,
    });
  } else {
    char.root.position.set(spec.seatAnchor.pos[0], spec.seatAnchor.pos[1], spec.seatAnchor.pos[2]);
    char.root.rotation.y = spec.seatAnchor.yaw;
    animateCharacter3D(char, {
      s,
      mode: "sit",
      seated: true,
      mood: "deadpan",
      talkOpen: 0,
      blink,
      lookX: Math.sin(s * 2.6) * 0.42,
      headYaw: Math.sin(s * 1.6) * 0.22,
    });
  }
}

export type ActingBeat2DSpec = {
  preset: "enterAndInspect";
  s: number;
  tStart: number;
  tWalkEnd: number;
  waypoints: [number, number, number][];
  seatAnchor: SeatAnchor;
  camera: THREE.PerspectiveCamera;
  keyLightPos?: THREE.Vector3;
  sceneAmbientTint?: THREE.ColorRepresentation;
  faceCue?: (s: number) => Face2DState;
};

/** 2D ink character equivalent of enterAndInspect: walks path facing travel direction, then sits cleanly at seatAnchor with keyword-timed expression swaps. */
export function playActingBeat2D(char: Character2DRig, spec: ActingBeat2DSpec) {
  const { s, camera } = spec;
  const walkProg = interpolate(s, [spec.tStart, spec.tWalkEnd], [0, 1], { ...clamp, easing: easeInOut });
  const face: Face2DState = spec.faceCue
    ? spec.faceCue(s)
    : s < spec.tStart + 0.17
    ? { eyes: "side", brows: "raised", mouth: "line" }
    : s < spec.tStart + 0.42
    ? { eyes: "wide", brows: "raised", mouth: "o" }
    : s < spec.tWalkEnd
    ? { eyes: "side", brows: "one-up", mouth: "grimace", extras: ["sweat-drop"] }
    : { eyes: "squint", brows: "worried", mouth: "grimace", extras: ["sweat-drop"] };

  if (walkProg < 0.98) {
    const wp = sampleWalkPath(spec.waypoints, walkProg);
    char.root.position.set(wp.pos[0], wp.pos[1], wp.pos[2]);
    char.root.rotation.y = wp.yaw;
    animateCharacter2D(char, camera, {
      s,
      pose: "walk",
      walkPhase: s - spec.tStart,
      facing: Math.sin(wp.yaw) >= -0.15 ? 1 : -1,
      face,
      keyLightPos: spec.keyLightPos,
      sceneAmbientTint: spec.sceneAmbientTint,
      rimStrength: 0.36,
    });
  } else {
    const sitAge = Math.max(0, s - spec.tWalkEnd);
    const sitProg = Math.min(1, sitAge / 0.14); // 4-frame snap settle
    const squash = sitAge < 0.12 ? interpolate(sitAge, [0, 0.05, 0.12], [-0.14, 0.05, 0], clamp) : 0;
    char.root.position.set(spec.seatAnchor.pos[0], spec.seatAnchor.pos[1], spec.seatAnchor.pos[2]);
    char.root.rotation.y = spec.seatAnchor.yaw;
    animateCharacter2D(char, camera, {
      s,
      pose: "sit",
      poseProgress: sitProg,
      seatedY: 0.625,
      facing: 0,
      squash,
      face,
      keyLightPos: spec.keyLightPos,
      sceneAmbientTint: spec.sceneAmbientTint,
      rimStrength: 0.36,
    });
  }
}

// ================= PDF §7 CAMERA MOVES & TRANSITIONS =================

const easeInOutSine = (t: number) => -(Math.cos(Math.PI * Math.max(0, Math.min(1, t))) - 1) / 2;
const easeOutExpo = (t: number) => (t >= 1 ? 1 : 1 - Math.pow(2, -10 * Math.max(0, t)));

/** Converts 35mm-equivalent focal length (28-35mm wide, 40-50mm medium, 85mm+ macro) to vertical FOV. */
export function lensToFov(focalMm: number, aspect = 1080 / 1920): number {
  const sensorW = aspect < 1 ? 24 : 36;
  const sensorH = sensorW / Math.max(0.25, aspect);
  return THREE.MathUtils.radToDeg(2 * Math.atan(sensorH / (2 * Math.max(12, focalMm))));
}

export type CameraMoveName =
  | "pushIn"
  | "pullOut"
  | "arcLeft"
  | "arcRight"
  | "craneUp"
  | "craneDown"
  | "trackWith"
  | "followObject"
  | "revealPullback"
  | "whipPan"
  | "snapZoom"
  | "handheld";

export type CameraMoveSpec = {
  move: CameraMoveName;
  s: number;
  t0: number;
  t1: number;
  subjectPos: [number, number, number];
  lookAt?: [number, number, number];
  distance?: number; // initial camera distance from subjectPos (default 3.2)
  height?: number; // initial camera height (default subjectPos[1] + 0.15)
  lensMm?: number; // 28..100mm equivalent (overrides fov if set)
  fov?: number;
  aspect?: number;
  dollyFrac?: number; // default 0.06 (3-8% push/pull)
  arcDeg?: number; // default 2 deg
  handheldDeg?: number; // 0.3-0.8 deg
  panToLook?: [number, number, number]; // target lookAt for whipPan
  trackOffset?: [number, number, number]; // offset for trackWith / followObject
};

/** Continuous camera move driver implementing PDF §7.1 moves (never static; easeInOutSine drifts, easeOutExpo whips/snaps). */
export function applyCameraMove(camera: THREE.PerspectiveCamera, spec: CameraMoveSpec) {
  const { move, s, t0, t1, subjectPos } = spec;
  const dur = Math.max(0.05, t1 - t0);
  const rawU = Math.max(0, Math.min(1, (s - t0) / dur));
  const u = move === "whipPan" || move === "snapZoom" ? easeOutExpo(rawU) : easeInOutSine(rawU);

  const fov = spec.lensMm ? lensToFov(spec.lensMm, spec.aspect ?? 1080 / 1920) : spec.fov ?? 42;
  camera.fov = fov;
  camera.updateProjectionMatrix();

  const dist0 = spec.distance ?? 3.2;
  const look0 = spec.lookAt ?? [subjectPos[0], subjectPos[1] + 0.12, subjectPos[2]];
  const camY0 = spec.height ?? subjectPos[1] + 0.15;
  const dollyFrac = spec.dollyFrac ?? 0.065;
  const baseArcRad = THREE.MathUtils.degToRad(spec.arcDeg ?? 2.2);

  let dist = dist0;
  let yaw = 0;
  let dy = 0;
  let lookTarget: [number, number, number] = [...look0];

  if (move === "pushIn") {
    dist = dist0 * (1 - dollyFrac * u);
    yaw = baseArcRad * (u - 0.5);
  } else if (move === "pullOut") {
    dist = dist0 * (1 + dollyFrac * 1.4 * u);
    yaw = -baseArcRad * (u - 0.5);
  } else if (move === "revealPullback") {
    dist = dist0 * (0.45 + 1.35 * u);
    dy = 0.45 * u;
    yaw = THREE.MathUtils.degToRad(5) * u;
  } else if (move === "arcLeft") {
    yaw = -THREE.MathUtils.degToRad(spec.arcDeg ?? 14) * u;
    dist = dist0 * (1 - 0.03 * u);
  } else if (move === "arcRight") {
    yaw = THREE.MathUtils.degToRad(spec.arcDeg ?? 14) * u;
    dist = dist0 * (1 - 0.03 * u);
  } else if (move === "craneUp") {
    dy = 0.85 * u;
    dist = dist0 * (1 + 0.04 * u);
  } else if (move === "craneDown") {
    dy = -0.65 * u;
    dist = dist0 * (1 - 0.04 * u);
  } else if (move === "trackWith" || move === "followObject") {
    const off = spec.trackOffset ?? [0, 0.25, dist0];
    camera.position.set(subjectPos[0] + off[0], subjectPos[1] + off[1], subjectPos[2] + off[2]);
    camera.lookAt(lookTarget[0], lookTarget[1], lookTarget[2]);
    return;
  } else if (move === "whipPan") {
    const toL = spec.panToLook ?? [look0[0] + 2.5, look0[1], look0[2]];
    lookTarget = [
      look0[0] + (toL[0] - look0[0]) * u,
      look0[1] + (toL[1] - look0[1]) * u,
      look0[2] + (toL[2] - look0[2]) * u,
    ];
    dist = dist0 * (1 - 0.03 * rawU);
  } else if (move === "snapZoom") {
    dist = dist0 * (1 - 0.36 * u);
    yaw = baseArcRad * 0.4 * rawU;
  } else if (move === "handheld") {
    dist = dist0 * (1 - 0.04 * rawU);
    const amp = THREE.MathUtils.degToRad(spec.handheldDeg ?? 0.55);
    const sx = Math.sin(s * 7.3) * 0.6 + Math.sin(s * 13.1) * 0.4;
    const sy = Math.cos(s * 6.1) * 0.6 + Math.cos(s * 11.7) * 0.4;
    yaw = sx * amp;
    dy = sy * amp * dist0 * 0.4;
  }

  const px = look0[0] + Math.sin(yaw) * dist;
  const pz = look0[2] + Math.cos(yaw) * dist;
  const py = camY0 + dy;
  camera.position.set(px, py, pz);
  camera.lookAt(lookTarget[0], lookTarget[1], lookTarget[2]);
}

export type TransitionName =
  | "cut"
  | "dissolve"
  | "screenReveal"
  | "throughWindow"
  | "followObject"
  | "whipPan"
  | "flashCut"
  | "wipeByForeground";

/** Computes deterministic frame-synced transition values at shot boundary `tEdge`. */
export function computeTransitionState(kind: TransitionName, s: number, tEdge: number, durFrames = 10, fps = 30) {
  const dur = durFrames / fps;
  if (kind === "dissolve") {
    const u = Math.max(0, Math.min(1, (s - tEdge) / Math.max(0.01, dur)));
    return { active: s >= tEdge && s <= tEdge + dur, dissolveAlpha: easeInOutSine(u), flashOpacity: 0, wipeFrac: 0 };
  }
  if (kind === "flashCut") {
    const fDur = 2 / fps;
    const active = s >= tEdge && s <= tEdge + fDur;
    const flashOpacity = active ? 1 - (s - tEdge) / fDur : 0;
    return { active, dissolveAlpha: s >= tEdge ? 1 : 0, flashOpacity, wipeFrac: 0 };
  }
  if (kind === "wipeByForeground") {
    const u = Math.max(0, Math.min(1, (s - tEdge) / Math.max(0.01, dur)));
    return { active: s >= tEdge && s <= tEdge + dur, dissolveAlpha: u >= 0.5 ? 1 : 0, flashOpacity: 0, wipeFrac: u };
  }
  return { active: false, dissolveAlpha: s >= tEdge ? 1 : 0, flashOpacity: 0, wipeFrac: 0 };
}
