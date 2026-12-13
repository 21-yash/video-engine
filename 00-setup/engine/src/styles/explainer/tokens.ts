// explainer-shorts-studio design tokens, deterministic PRNG, palette, UI rules, and film schema.
// Reverse-engineered from explainer-shorts-kit & coded-3d-shorts-with-claude.
import "@fontsource/poppins/600.css";
import "@fontsource/poppins/700.css";
import "@fontsource/fredoka/700.css";
import "@fontsource/lilita-one/400.css";

export const EXPLAINER_T = {
  ink: ["#1c1a24", "#241726"] as const,
  inkHex: "#1c1a24",
  outlineDark: "#2a1a1a",
  white: "#fdf9f6",
  captionWhite: "#ffffff",

  diagramWorld: {
    wall: ["#cab89a", "#b7a689", "#bfb29b", "#d2c2a5"] as const,
    wallDots: ["#9f8e70", "#85623d"] as const,
    grout: "#a8977a",
    brass: ["#c7a874", "#f2c94c"] as const,
    copper: ["#e0662c", "#c4501f"] as const,
    steel: ["#a7b8c8", "#6b7d92", "#4a5d73"] as const,
    pistolGreen: "#7c9a62",
    gas: ["#d43d2a", "#f08a24", "#f7c52b"] as const,
    forceArrows: ["#e03a2f", "#f58a1f", "#f6c744"] as const,
  },

  streetWorld: {
    teal: ["#3c8189", "#275f7b"] as const,
    navy: ["#1f374f", "#475866"] as const,
    sidewalk: ["#ccbba0", "#c5af90"] as const,
    brick: ["#b78b62", "#8d5c54"] as const,
    metal: ["#767c84", "#9eaaab"] as const,
    heroBlue: "#2a6fe0",
    heroHeader: "#f2b82a",
    redAccent: "#d6402f",
    money: ["#6aa86a", "#a77bd0", "#ee7fa0", "#f0a23a"] as const,
  },

  roomWorld: {
    wallMint: "#c8dfd3",
    wallCream: "#efe8d4",
    cabinetBlue: "#3b73b8",
    counterWood: "#c9965b",
    tileLight: "#e4e0d4",
    tileDark: "#9ec4a3",
    trayRed: "#d8574b",
  },

  night: {
    sky: "#293b4b",
    street: "#3e404c",
    building: "#596666",
    windowGlow: "#f6b94e",
    lamp: "#ffe08a",
  },

  cutaway: {
    backWall: "#2d5577",
    backWarm: "#b09276",
    cassettes: ["#e98aa8", "#a77bd0", "#f0a23a", "#6fb25f"] as const,
    rollers: "#f0881f",
    rejectBin: "#d63a30",
    batteryGreen: "#57c27a",
    sensorPurple: "#8e62c8",
  },

  categories: {
    object: "#f6c744",
    process: "#f58a1f",
    danger: "#e03a2f",
    safety: "#7ed957",
    tech: "#3aa0e8",
    special: "#ff7aa8",
  },

  icons: {
    redX: "#e03a2f",
    question: "#e03a2f",
    arrowYellow: "#f6c744",
    arrowOrange: "#f58a1f",
    arrowRed: "#e03a2f",
    stopwatchRing: "#e6b53a",
    stopwatchFace: "#fdf9f6",
    rewind: "#ffffff",
    starburstCore: "#f58a1f",
    starburstTips: "#f6c744",
    eyesIris: "#2c6fc9",
    eyesBrow: "#8a5a3a",
    checkGreen: "#64d36a",
  },

  font: {
    caption: '"Poppins", "Segoe UI", sans-serif',
    label: '"Fredoka", "Lilita One", "Poppins", sans-serif',
    displayAlt: '"Lilita One", "Fredoka", "Poppins", sans-serif',
  },

  timing: {
    targetWps: 2.9,
    minWords: 215,
    maxWords: 260,
    minDurationS: 75,
    maxDurationS: 90,
    maxHardCuts: 3,
    hardCutMinRatio: 0.85,
    minLabelGapS: 2.5,
    labelPopInS: 8 / 60,
    labelFadeOutS: 6 / 60,
    counterStepS: 6 / 60,
    counterHoldS: 0.6,
    redXDrawS: 6 / 60,
  },
} as const;

/** Deterministic seeded PRNG (mulberry32). Never use Math.random(). */
export function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function hashStr(str: string): number {
  let h = 2166136261 >>> 0;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

export type ExplainerStructure = "A" | "B" | "C";
export type ExplainerRung = "L0" | "L1" | "L2" | "L3";
export type ExplainerMoveType =
  | "hold"
  | "push-in"
  | "pull-back"
  | "travel"
  | "dive-through"
  | "tilt"
  | "follow"
  | "hard-cut";
export type ExplainerTimeOfDay = "day" | "dusk" | "night";
export type ExplainerLabelCategory = keyof typeof EXPLAINER_T.categories;
export type ExplainerSetName =
  | "diagram_wall"
  | "teal_street"
  | "machine_street"
  | "room_enclosure"
  | "custom";

export type ExplainerPoseName =
  | "idle"
  | "walk"
  | "carry_box"
  | "point"
  | "arms_up"
  | "squat_pickup"
  | "type_keypad"
  | "hold_cash"
  | "pry_open"
  | "slump"
  | "wave_cash";

export type ExplainerCastSpec = {
  role: string;
  top: string;
  bottom: string;
  hair: string;
  skin: string;
  shoes?: string;
  hat?: "none" | "cap" | "hardhat" | "hood" | "balaclava" | "vendor_cap";
  hatColor?: string;
  plaid?: boolean;
  heightHeads?: number;
  scale?: number;
};

export type ExplainerActorInShot = {
  id: string;
  pos: [number, number, number];
  rotY?: number;
  moveTo?: [number, number, number];
  moveT0?: number;
  moveT1?: number;
  pose?: ExplainerPoseName;
  poses?: { at: number; pose: ExplainerPoseName }[];
  carryProp?: "cash_box" | "cash_fan" | "stained_cash" | "card" | "crowbar" | null;
  inkStained?: boolean;
};

export type ExplainerPropKind =
  | "pedestal"
  | "cash_box"
  | "steel_safe"
  | "atm_housing"
  | "machine_innards"
  | "cartridge"
  | "cartridge_cutaway"
  | "pistol_cutaway"
  | "pressure_gauge_3d"
  | "calipers"
  | "ruler"
  | "cork_bottle"
  | "football"
  | "forklift"
  | "hotdog_cart"
  | "lamp_post"
  | "hydrant"
  | "trash_can"
  | "rooftop_alien"
  | "glass_tank"
  | "flight_cage"
  | "heat_mat"
  | "water_bowl"
  | "hide_dome"
  | "branch_perch"
  | "custom_mesh";

export type ExplainerPropSpec = {
  id: string;
  kind: ExplainerPropKind;
  pos: [number, number, number];
  rot?: [number, number, number];
  scale?: number;
  t0?: number;
  t1?: number;
  popIn?: boolean;
  puffOnEnter?: boolean;
  screenText?: string;
  screenSub?: string;
  screenColor?: string;
  cutaway?: boolean;
  glow?: boolean;
  splitAmt?: number;
  gaugeNorm?: number;
  slideBack?: number;
  handleText?: string;
  color?: string;
  accentColor?: string;
  labelBadge?: string;
};

export type ExplainerParticleSpec = {
  id: string;
  kind: "gas_orbs" | "cash_flood" | "ink_splat" | "puff_burst" | "powder_pour" | "sparks";
  pos: [number, number, number];
  t0: number;
  t1: number;
  count?: number;
  spread?: number;
  dir?: [number, number, number];
  seed?: number;
};

export type ExplainerCameraKeyframe = {
  fromPos: [number, number, number];
  toPos: [number, number, number];
  fromLook: [number, number, number];
  toLook: [number, number, number];
  fov?: number;
  toFov?: number;
  ease?: "inOutCubic" | "inOutSine" | "outCubic" | "linear";
  shake?: number;
};

export type ExplainerShotSpec = {
  id: string;
  t0: number;
  t1: number;
  rung: ExplainerRung;
  move: ExplainerMoveType;
  speedPctS?: number;
  hardCut?: boolean;
  set: ExplainerSetName;
  timeOfDay?: ExplainerTimeOfDay;
  camera: ExplainerCameraKeyframe;
  actors?: ExplainerActorInShot[];
  props?: ExplainerPropSpec[];
  particles?: ExplainerParticleSpec[];
  /** Optional internal beat declaration for holds > 4.5s */
  beatNote?: string;
  /** Optional tape-glitch pulse at start of shot for time jumps */
  tapeGlitch?: boolean;
};

export type ExplainerLabelSpec = {
  id?: string;
  text: string;
  category: ExplainerLabelCategory;
  t0: number;
  t1: number;
  /** Screen position in percentage [x%, y%] within safe area (default [50, 26]) */
  posPct?: [number, number];
  /** Optional pointing arrow direction below/beside label */
  arrow?: "down" | "up" | "left" | "right";
  /** Animate red X crossing out this label */
  crossOutAt?: number;
  /** Typewriter letter-by-letter reveal (e.g. GUNPOWDER) */
  typewriter?: boolean;
  /** Optional measurement sub-text directly under label (e.g. "19 mm") */
  subText?: string;
  /** Sparkle accent ticks around label */
  sparkles?: boolean;
};

export type ExplainerCounterSpec = {
  id?: string;
  steps: { t: number; value: string; color?: string }[];
  t1: number;
  unit: string;
  posPct?: [number, number];
  /** Optional 4-digit PIN tiles row beneath/instead of counter */
  pinTiles?: { t: number; digits: string[]; states: ("neutral" | "ok" | "bad" | "hidden")[] }[];
};

export type ExplainerGaugeSpec = {
  id?: string;
  t0: number;
  t1: number;
  posPct?: [number, number];
  scale?: number;
  /** Needle angle 0..1 across green-yellow-red arc */
  needleKeys: { t: number; value: number }[];
  handleText?: string;
};

export type ExplainerIconSpec = {
  id?: string;
  type:
    | "red_x"
    | "question"
    | "arrow"
    | "stopwatch"
    | "rewind"
    | "starburst"
    | "sparkles"
    | "eyes"
    | "thought_bubble"
    | "check"
    | "time_badge";
  t0: number;
  t1: number;
  posPct: [number, number];
  scale?: number;
  color?: string;
  rotDeg?: number;
  text?: string;
  glyph?: "burrow" | "heat" | "water" | "map" | "spark";
};

export type ExplainerFilmSpec = {
  slug: string;
  title: string;
  structure: ExplainerStructure;
  aspect: "9:16" | "16:9";
  handle?: string;
  loop?: boolean;
  cast: Record<string, ExplainerCastSpec>;
  shots: ExplainerShotSpec[];
  labels?: ExplainerLabelSpec[];
  counters?: ExplainerCounterSpec[];
  gauges?: ExplainerGaugeSpec[];
  icons?: ExplainerIconSpec[];
  /** Custom Three.js world builder callback for bespoke mechanism/cutaway scenes */
  customWorldBuilder?: (s: number, shot: ExplainerShotSpec, group: import("three").Group) => void;
};
