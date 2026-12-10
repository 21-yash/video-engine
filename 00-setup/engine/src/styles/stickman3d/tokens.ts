// stickman-3d-studio design tokens, deterministic PRNG, palettes, lighting presets, and film schema.
import "@fontsource/poppins/700.css";
import "@fontsource/poppins/800.css";
import "@fontsource/poppins/900.css";

export const T = {
  color: {
    ink: "#231a17",
    headFill: "#fbfbf9",
    headShadow: "#d8d9e2",
    captionWhite: "#ffffff",
    captionEmphasis: "#ffd84a",
    captionStroke: "#000000",
    // Saturated, slightly warm character outfits
    outfit: {
      orange: "#f28a2e",
      yellow: "#f5c518",
      red: "#d9342b",
      purple: "#7d4fc9",
      teal: "#2fb5a6",
      blue: "#2f5fd0",
      greyUniform: "#9aa0a8",
      brownSuit: "#6b4a2e",
      pink: "#ef8fb3",
      green: "#4caf50",
      whiteCoat: "#eef0f3",
    },
    // Storytelling cue accents
    story: {
      danger: "#e63946",
      ok: "#2ec4b6",
      gold: "#f4b942",
      cyan: "#38d6ff",
    },
  },
  font: {
    caption: "'Poppins', 'Segoe UI', 'Arial Black', sans-serif",
    sign: "'Poppins', 'Segoe UI', Arial, sans-serif",
    mono: "'Courier Prime', 'Consolas', monospace",
  },
  character: {
    baseOutlinePx: 7,
    minOutlinePx: 5,
    maxOutlinePx: 9,
    limbPx: 6,
    headAspect: 0.92, // 1.0 W x 0.92 H
  },
  motion: {
    poseSnapFrames: 4, // 3-5 frames pose-to-pose easeOutBack
    holdPunchFrames: 12, // 10-15 frames hold on punchline
    captionPopFrames: 4, // 0.6 -> 1.08 -> 1.0
    maxShotSec: 3.5,
  },
} as const;

export type LightingPresetId =
  | "day-interior-window"
  | "night-cell-moon"
  | "vault-gold"
  | "canteen-spotlight"
  | "fluorescent-institutional"
  | "space-sun"
  | "control-room-blue"
  | "night-sleep-blue"
  | "exterior-sunny";

export type LightingPresetSpec = {
  bg: string;
  fogColor?: string;
  fogDensity?: number;
  keyColor: string;
  keyIntensity: number;
  keyPos: [number, number, number];
  hemiSky: string;
  hemiGround: string;
  hemiIntensity: number;
  ambientTint: string;
  ambientStrength: number;
  bloomStrength: number;
  bloomThreshold: number;
  vignette: number;
  godRays?: { pos: [number, number, number]; dir: [number, number, number]; color: string; opacity: number; radius: number; length: number };
  practical?: { pos: [number, number, number]; color: string; intensity: number; distance: number; rimColor?: string };
  spotlight?: { pos: [number, number, number]; target: [number, number, number]; color: string; intensity: number; angle: number; coneOpacity?: number };
  grade: { contrast: number; saturation: number; warmLift: [number, number, number] };
};

export const LIGHTING_PRESETS: Record<LightingPresetId, LightingPresetSpec> = {
  "day-interior-window": {
    bg: "#8fa8c2",
    keyColor: "#fff1dc",
    keyIntensity: 2.8,
    keyPos: [4.2, 5.4, 3.6],
    hemiSky: "#cfe0ff",
    hemiGround: "#5a3a40",
    hemiIntensity: 0.95,
    ambientTint: "#f2eee9",
    ambientStrength: 0.92,
    bloomStrength: 0.25,
    bloomThreshold: 0.99,
    vignette: 0.28,
    godRays: { pos: [2.5, 3.2, -1.6], dir: [-0.52, -0.78, 0.35], color: "#fff3d6", opacity: 0.28, radius: 1.05, length: 6.2 },
    grade: { contrast: 1.05, saturation: 1.05, warmLift: [0.02, 0.01, -0.01] },
  },
  "night-cell-moon": {
    bg: "#0e1230",
    fogColor: "#14193d",
    fogDensity: 0.028,
    keyColor: "#6f86ff",
    keyIntensity: 1.35,
    keyPos: [3.6, 4.8, 2.2],
    hemiSky: "#2a3575",
    hemiGround: "#1b1f4a",
    hemiIntensity: 0.65,
    ambientTint: "#8896d6",
    ambientStrength: 0.78,
    bloomStrength: 0.4,
    bloomThreshold: 0.99,
    vignette: 0.38,
    godRays: { pos: [2.2, 3.2, -1.4], dir: [-0.4, -0.82, 0.3], color: "#7892ff", opacity: 0.24, radius: 0.85, length: 5.8 },
    practical: { pos: [0.4, 0.25, 0.2], color: "#ffb347", intensity: 14, distance: 4.5, rimColor: "#ffb347" },
    grade: { contrast: 1.12, saturation: 1.12, warmLift: [-0.02, -0.01, 0.04] },
  },
  "vault-gold": {
    bg: "#1d1814",
    keyColor: "#ffe2a8",
    keyIntensity: 2.6,
    keyPos: [1.5, 5.2, 3.4],
    hemiSky: "#ffe6b3",
    hemiGround: "#4a3820",
    hemiIntensity: 0.85,
    ambientTint: "#fae4bc",
    ambientStrength: 0.95,
    bloomStrength: 0.35,
    bloomThreshold: 0.99,
    vignette: 0.3,
    grade: { contrast: 1.08, saturation: 1.15, warmLift: [0.03, 0.02, -0.02] },
  },
  "canteen-spotlight": {
    bg: "#151922",
    fogColor: "#151922",
    fogDensity: 0.024,
    keyColor: "#fff0d2",
    keyIntensity: 0.78,
    keyPos: [0.5, 5.0, 2.5],
    hemiSky: "#3e485c",
    hemiGround: "#1c202a",
    hemiIntensity: 0.38,
    ambientTint: "#b2bccf",
    ambientStrength: 0.78,
    bloomStrength: 0.14,
    bloomThreshold: 0.99,
    vignette: 0.38,
    spotlight: { pos: [0, 4.4, 0.2], target: [0, 0, 0], color: "#fff1cf", intensity: 10, angle: 0.5, coneOpacity: 0.04 },
    grade: { contrast: 1.08, saturation: 1.02, warmLift: [0.0, 0.0, 0.0] },
  },
  "fluorescent-institutional": {
    bg: "#c8d4dc",
    keyColor: "#eef4ff",
    keyIntensity: 2.3,
    keyPos: [2.2, 5.5, 4.2],
    hemiSky: "#f4f8ff",
    hemiGround: "#6c7684",
    hemiIntensity: 1.1,
    ambientTint: "#eef4fc",
    ambientStrength: 0.96,
    bloomStrength: 0.25,
    bloomThreshold: 0.99,
    vignette: 0.24,
    grade: { contrast: 1.04, saturation: 1.0, warmLift: [-0.01, 0.0, 0.01] },
  },
  "space-sun": {
    bg: "#04060d",
    keyColor: "#ffffff",
    keyIntensity: 3.4,
    keyPos: [6.0, 3.2, 4.5],
    hemiSky: "#2a3b68",
    hemiGround: "#05060c",
    hemiIntensity: 0.42,
    ambientTint: "#c4d0ea",
    ambientStrength: 0.82,
    bloomStrength: 0.45,
    bloomThreshold: 0.99,
    vignette: 0.32,
    grade: { contrast: 1.15, saturation: 1.1, warmLift: [0.0, 0.0, 0.02] },
  },
  "control-room-blue": {
    bg: "#091026",
    fogColor: "#0c1534",
    fogDensity: 0.022,
    keyColor: "#7bb6ff",
    keyIntensity: 1.5,
    keyPos: [0.0, 4.5, 3.8],
    hemiSky: "#274799",
    hemiGround: "#101730",
    hemiIntensity: 0.75,
    ambientTint: "#a2bbf2",
    ambientStrength: 0.86,
    bloomStrength: 0.38,
    bloomThreshold: 0.99,
    vignette: 0.35,
    practical: { pos: [0, 1.8, -1.5], color: "#38d6ff", intensity: 10, distance: 6.5, rimColor: "#38d6ff" },
    grade: { contrast: 1.1, saturation: 1.12, warmLift: [-0.02, 0.0, 0.04] },
  },
  "night-sleep-blue": {
    bg: "#090d20",
    keyColor: "#5368b8",
    keyIntensity: 1.0,
    keyPos: [2.5, 4.0, 2.0],
    hemiSky: "#1f2a56",
    hemiGround: "#0e1228",
    hemiIntensity: 0.52,
    ambientTint: "#7988bf",
    ambientStrength: 0.72,
    bloomStrength: 0.32,
    bloomThreshold: 0.99,
    vignette: 0.4,
    practical: { pos: [-1.2, 1.3, -1.2], color: "#ffbe6b", intensity: 5, distance: 3.5, rimColor: "#ffbe6b" },
    grade: { contrast: 1.06, saturation: 0.85, warmLift: [-0.02, -0.01, 0.03] },
  },
  "exterior-sunny": {
    bg: "#9ac7f0",
    fogColor: "#b8d7f4",
    fogDensity: 0.014,
    keyColor: "#ffe9c4",
    keyIntensity: 3.1,
    keyPos: [5.0, 7.0, 4.5],
    hemiSky: "#b8dcff",
    hemiGround: "#6f6254",
    hemiIntensity: 1.0,
    ambientTint: "#faf5ec",
    ambientStrength: 0.98,
    bloomStrength: 0.25,
    bloomThreshold: 0.99,
    vignette: 0.22,
    grade: { contrast: 1.04, saturation: 1.08, warmLift: [0.02, 0.01, -0.01] },
  },
};

export type BodyShape = "bean" | "capsule" | "tall" | "pear" | "stocky";
export type HairStyle =
  | "tuft"
  | "side-part"
  | "bun"
  | "buzz"
  | "slick"
  | "spiky"
  | "bob"
  | "bald"
  | "quiff"
  | "executive-part"
  | "slick-pomp"
  | "messy-crop"
  | "wavy-bob"
  | "top-knot"
  | "buzz-fade"
  | "spiky-layered"
  | "curly-top"
  | "bald-shine";
export type HatStyle = "none" | "police-cap" | "captain-cap" | "beanie" | "hard-hat" | "crown" | "headset" | "headlamp";
export type EyeStyle = "dot" | "smug" | "wide" | "happy" | "squint" | "side" | "sleep";
export type BrowStyle = "flat" | "raised" | "angry" | "worried" | "one-up";
export type MouthStyle = "line" | "smirk" | "o" | "open-shout" | "grin-teeth" | "grimace" | "talk-a" | "talk-e" | "talk-o" | "talk-closed";
export type FaceExtra =
  | "sweat-drop"
  | "blush"
  | "stress-lines"
  | "sunglasses"
  | "sunglasses-sunset"
  | "mustache"
  | "beard"
  | "stubble"
  | "bandit-mask"
  | "pencil-in-mouth"
  | "glasses";

export type PoseId =
  | "stand"
  | "hand-on-hip"
  | "arms-crossed"
  | "point"
  | "shrug"
  | "wave"
  | "facepalm"
  | "lean-on-object"
  | "sit"
  | "sit-on-edge"
  | "crawl"
  | "dig"
  | "carry-bag"
  | "hold-phone"
  | "drink"
  | "sleep-float"
  | "jump-out-of-hole"
  | "dive-into-hole"
  | "shout-with-fist-up"
  | "slam"
  | "sit-raise"
  | "sit-slam"
  | "peek-from-behind"
  | "sneak";

export type SetId =
  | "prison-cell"
  | "vault"
  | "control-room"
  | "space-bathroom"
  | "space-galley"
  | "space-exterior"
  | "exterior-street"
  | "cross-section"
  | "screening-hall"
  | "office-room"
  | "executive-boardroom"
  | "airport-gate"
  | "airplane-cabin"
  | "skyline-exterior"
  | "audit-hq"
  | "courtroom";

export type CameraMoveType =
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

export type TransitionType = "cut" | "dissolve" | "flashCut" | "whipPan" | "wipeByForeground" | "screenReveal" | "throughWindow";

export type CastMemberSpec = {
  id: string;
  body?: BodyShape;
  bodyH?: number; // 0.75..1.3
  bodyW?: number; // 0.82..1.05
  color: string;
  hair?: HairStyle;
  hairColor?: string;
  hat?: HatStyle;
  nametag?: string;
  outfitDetails?: Array<"collar" | "buttons" | "pocket" | "tie" | "badge" | "belt" | "gold-chain" | "stitches">;
  defaultExtras?: FaceExtra[];
};

export type FaceCue = {
  at: number; // local seconds inside shot (or absolute? shot-relative or absolute: we support shot-local)
  eyes?: EyeStyle;
  brows?: BrowStyle;
  mouth?: MouthStyle;
  extras?: FaceExtra[];
};

export type PoseCue = {
  at: number; // shot-local seconds
  pose: PoseId;
  squash?: number;
};

export type HeldPropType =
  | "briefcase"
  | "gavel"
  | "golden-pass"
  | "boarding-pass"
  | "termination-letter"
  | "contract"
  | "mug"
  | "phone-pov"
  | "shovel";

export type HeldPropSpec = {
  hand?: "left" | "right";
  type: HeldPropType;
  label?: string;
  color?: string;
  scale?: number;
  slamAt?: number; // shot-local seconds when gavel/prop slams downward
};

export type ActorInShot = {
  id: string;
  pos: [number, number, number];
  toPos?: [number, number, number];
  scale?: number;
  pose?: PoseId;
  poses?: PoseCue[];
  faces?: FaceCue[];
  walkCycle?: boolean;
  zeroG?: boolean;
  talkRanges?: Array<[number, number]>; // shot-local [start, end]
  punchHoldAt?: number; // shot-local sec for 12-frame extreme pose freeze
  flipX?: boolean;
  heldProp?: HeldPropSpec;
};

export type PropInShot = {
  type:
    | "toilet"
    | "hole"
    | "shovel"
    | "lunchbox"
    | "money-bag"
    | "money-stack"
    | "screen-tv"
    | "desk"
    | "table"
    | "bunk"
    | "crate"
    | "mug"
    | "donut"
    | "button-pedestal"
    | "sign-board"
    | "phone-pov"
    | "mattress-split"
    | "golden-pass"
    | "briefcase"
    | "contract"
    | "boarding-pass"
    | "termination-letter"
    | "gavel"
    | "london-lunch"
    | "first-class-seat"
    | "blueprint"
    | "mars-probe"
    | "siren-beacon"
    | "harrier-jet"
    | "soda-pack"
    | "bike-rack"
    | "check-slip"
    | "catalog-book"
    | "buffet-counter"
    | "noodle-bowl"
    | "security-arch"
    | "calendar-flip"
    | "logbook-stack";
  pos: [number, number, number];
  rot?: [number, number, number];
  scale?: number;
  label?: string;
  color?: string;
  heroOutline?: boolean;
  anim?: Array<{ at: number; do: string }>;
};

export type FxInShot = {
  type: "dust" | "sparkles" | "debris" | "cracks" | "money" | "ice" | "smoke" | "leaves" | "impact-lines" | "alarm-sweep";
  count?: number;
  pos?: [number, number, number];
  color?: string;
  at?: number;
};

export type ShotSpec = {
  id: string;
  t0: number;
  t1: number;
  set: SetId;
  setOpts?: Record<string, string | number | boolean>;
  lighting: LightingPresetId;
  godRays?: boolean; // opt-in volumetric light shaft (only enable on sets with matching windows)
  lightingCue?: { at: number; color: string; intensity?: number }; // in-shot lighting shift (alarm/door/glow)
  transitionIn?: TransitionType;
  camera: {
    move: CameraMoveType;
    from: [number, number, number];
    to: [number, number, number];
    lookAt: [number, number, number];
    toLookAt?: [number, number, number];
    lens?: number; // focal length in mm (28..85)
    dof?: boolean;
  };
  actors?: ActorInShot[];
  props?: PropInShot[];
  fx?: FxInShot[];
  explodedToilet?: { pos: [number, number, number]; at: number };
};

export type FilmSpec = {
  slug: string;
  cast: Record<string, Omit<CastMemberSpec, "id">>;
  shots: ShotSpec[];
  endIrisAt?: number; // seconds: 6-frame hold + ink-circle iris close (1-of-1 touch)
  endIrisTarget?: [number, number]; // normalized screen coords [0..1, 0..1], default [0.5, 0.45]
};

/** Deterministic string hash (FNV-1a). */
export function hashStr(str: string): number {
  let h = 2166136261 >>> 0;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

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
