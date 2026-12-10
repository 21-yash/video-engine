// blocky-story-studio design tokens, deterministic PRNG, presets, and film schema.
import "@fontsource/poppins/700.css";
import "@fontsource/poppins/800.css";
import "@fontsource/poppins/900.css";

export const BLOCKY_T = {
  color: {
    skin: "#D6C8B8",
    skinBaby: "#E8D9C8",
    hair: "#2B2D30",
    pantsDark: "#22262E",
    authorityNavy: "#2F4A8A",
    captionBox: "rgba(20, 22, 25, 0.92)",
    captionWhite: "#FCFFFF",
    captionYellow: "#F8F30C",
    captionDanger: "#E1335D",
    captionSuccess: "#4CD964",
    skyTop: "#4C8CB2",
    skyHorizon: "#8FAFBD",
    asphalt: "#2E3440",
    grass: "#49BA4D",
    pathGrey: "#C3CED7",
    clinicWall: "#AFBABC",
    tunnelDeep: "#4B0015",
    tunnelRing: "#C8284F",
    goalCream: "#DFD4A7",
    statBg: "rgba(20, 26, 40, 0.88)",
    statBorder: "#E1335D",
  },
  font: {
    caption: "'Segoe UI', 'Poppins', 'Noto Sans', 'Open Sans', sans-serif",
    sign: "'Poppins', 'Segoe UI', Arial, sans-serif",
    mono: "'Courier Prime', 'Consolas', monospace",
  },
  grade: {
    standard: 0.82,
    highKey: 0.95,
  },
  timing: {
    maxHookSec: 2.2,
    maxTwistRatio: 0.82,
    maxShotSec: 4.5,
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

export type BlockyFaceName =
  | "neutral"
  | "smile"
  | "grin"
  | "wink"
  | "angry_shout"
  | "stern"
  | "worried"
  | "shocked"
  | "o_mouth"
  | "sweat_shock"
  | "smug"
  | "blink"
  | "baby_happy";

export type BlockyPoseName =
  | "idle"
  | "walk"
  | "run"
  | "chant_pump"
  | "wave"
  | "point"
  | "point_jab"
  | "talk_gesture"
  | "argue_lean"
  | "shrug"
  | "nod_agree"
  | "gasp_recoil"
  | "think_chin"
  | "paint_brush"
  | "hold_hands"
  | "drag_victim"
  | "drag_puller"
  | "arms_up"
  | "clipboard_hold"
  | "baby_hold";

export type BlockyHairStyle =
  | "spiky"
  | "flat"
  | "flattop"
  | "quiff"
  | "curls"
  | "ponytail"
  | "bun"
  | "cap"
  | "beanie"
  | "fedora"
  | "bob"
  | "parted"
  | "baby_curl"
  | "none";

export type BlockyTopStyle =
  | "hoodie"
  | "jacket"
  | "uniform"
  | "coat"
  | "tee"
  | "suit"
  | "sweater"
  | "vest"
  | "overalls"
  | "apron";

export type BlockyBodyBuild = "standard" | "stocky" | "slim" | "kid";

export type BlockyLightPreset = "DAY" | "GOLDEN" | "NIGHT" | "TUNNEL" | "CLINIC";

export type BlockySetName =
  | "town_road"
  | "grass_field"
  | "secret_spot"
  | "suburban_house"
  | "ribbed_tunnel"
  | "hospital_room";

export type BlockyShotCode =
  | "HOME_WIDE"
  | "CHANT_MCU"
  | "FACEOFF_2SHOT"
  | "LOW_GAG"
  | "NIGHT_SIGN"
  | "INTRO_CU"
  | "SECRET_SPOT"
  | "AUTHORITY_FULL"
  | "ARMIES_MARCH"
  | "CROWD_CHANT"
  | "HEROES_CENTRE"
  | "SIGN_CHANGE"
  | "TWIST_ECU"
  | "TUNNEL_FPV"
  | "REVEAL_ROOM";

export type BlockyTransitionType = "cut" | "glitch" | "impact_bw" | "flash_color" | "flash_white";

export type BlockyTeamSpec = {
  name: string;
  color: string;
  chant: string;
  chantColor: string;
};

export type BlockyCastSpec = {
  team?: "A" | "B";
  shirt?: string;
  secondaryColor?: string;
  pants?: string;
  shoes?: string;
  skin?: string;
  hair: BlockyHairStyle;
  hairColor?: string;
  top: BlockyTopStyle;
  build?: BlockyBodyBuild;
  glasses?: boolean;
  headphones?: boolean;
  backpack?: boolean | string;
  scarf?: string;
  satchel?: string;
  freckles?: boolean;
  blush?: boolean;
  mustache?: boolean;
  watch?: boolean | string;
  scale?: number;
};

export type BlockyActorInShot = {
  id: string;
  pos: [number, number, number];
  rotY?: number;
  pose?: BlockyPoseName;
  poses?: { at: number; pose: BlockyPoseName }[];
  face?: BlockyFaceName;
  faces?: { at: number; face: BlockyFaceName }[];
  /** Optional normalized eye-look target [lookX, lookY] in [-1..1] */
  lookDir?: [number, number];
  /** Adds organic conversational head-nod & gesture beats */
  speaking?: boolean;
  /** Brush color when pose === "paint_brush" */
  paintColor?: string;
  /** For hold_hands: -1 for left partner reaching right, +1 for right partner reaching left */
  handSide?: -1 | 1;
  /** Walk-to target; automatically eases into walk gait on departure and target pose on arrival */
  moveTo?: [number, number, number];
  /** Seconds to complete moveTo (defaults to min(1.6, shotDur * 0.85)) */
  moveDur?: number;
  /** Optional baby prop in arms (for hospital reveal) */
  babyHairColor?: string;
  /** Optional clipboard text lines (for hospital reveal) */
  clipboardLines?: string[];
  clipboardTitle?: string;
};

export type BlockyPropSpec = {
  type:
    | "dog"
    | "picket_fence"
    | "spiky_hazard"
    | "green_bubble"
    | "glow_goal"
    | "racer_blob"
    | "crayon_wall"
    | "hospital_bed"
    | "clipboard"
    | "paint_bucket"
    | "bench"
    | "crate_stack"
    | "scooter";
  pos: [number, number, number];
  rotY?: number;
  color?: string;
  accentColor?: string;
  scale?: number;
  ringColor?: string;
  face?: BlockyFaceName;
  label?: string;
};

export type BlockySetOpts = {
  signTop?: string;
  signBottom?: string;
  signColor?: string;
  signCrossedOut?: string;
  signSecondTop?: string;
  signSecondColor?: string;
  shopALabel?: string;
  shopBLabel?: string;
  groundGlow?: boolean;
  doorClosed?: boolean;
  racerCount?: number;
  heroRacerZ?: number;
  tunnelSpeed?: number;
};

export type BlockyShotSpec = {
  id: string;
  t0: number;
  t1: number;
  code: BlockyShotCode;
  set: BlockySetName;
  light: BlockyLightPreset;
  setOpts?: BlockySetOpts;
  actors?: BlockyActorInShot[];
  crowd?: {
    A: number;
    B: number;
    pose?: BlockyPoseName;
    face?: BlockyFaceName;
    centerGap?: number;
    marchIn?: boolean;
    varied?: boolean;
  };
  props?: BlockyPropSpec[];
  dof?: boolean;
  shake?: boolean;
  grade?: number;
  transitionIn?: BlockyTransitionType;
  flashColor?: string;
  camera?: {
    from?: [number, number, number];
    to?: [number, number, number];
    lookAt?: [number, number, number];
    toLookAt?: [number, number, number];
    fov?: number;
    rollDeg?: number;
  };
  /** Chant override caption (rendered in ALL CAPS team colour, e.g. "chant:A" | "chant:B" | "chant:B?") */
  chantCaption?: { team: "A" | "B"; text: string };
};

export type BlockyOverlaySpec =
  | { type: "cta_card"; t0: number; t1: number }
  | {
      type: "stat_card";
      t0: number;
      t1: number;
      badge: string;
      subtitle: string;
      name: string;
      rank: string;
      odds: string;
    }
  | { type: "countdown"; t0: number; t1: number; items: { t: number; dur: number; text: string }[] }
  | { type: "goal_swallow"; t0: number; t1: number; color?: string };

export type BlockyFilmSpec = {
  slug: string;
  format: "FEUD" | "FACT_GAME" | "POV";
  teams: { A: BlockyTeamSpec; B: BlockyTeamSpec };
  cast: Record<string, BlockyCastSpec>;
  shots: BlockyShotSpec[];
  overlays?: BlockyOverlaySpec[];
  emphasisWords?: { danger?: string[]; success?: string[]; teamA?: string[]; teamB?: string[] };
  silenceBeats?: { t0: number; t1: number }[];
};
