// Design tokens, 10 lighting/mood presets (from xikhar/papercraft lights.json + harness.js),
// and declarative FilmSpec contracts for papercraft-studio.

export type PapercraftMood =
  | "day"
  | "golden-hour"
  | "dusk"
  | "night"
  | "hard-noon"
  | "snow-bright"
  | "soft-spring"
  | "mist"
  | "aquatic"
  | "overcast";

export type PapercraftLightConfig = {
  key: string;
  ki: number;
  dir: [number, number, number];
  fill: string;
  fi: number;
  sky: string;
  skyG: string;
  si: number;
  leak: string;
  wrap: number;
  trans: number;
  transTint: string;
  glow: number;
  lamp: number;
  post: {
    exposure: number;
    tint: [number, number, number];
    saturation: number;
    shadowLift: number;
    shadowTint: string;
    aoTint: string;
    haze: string;
    hazeStart: number;
    hazeEnd: number;
    hazeAmount: number;
    vignette: number;
    vignetteColor: string;
  };
};

export const PAPERCRAFT_LIGHT_PRESETS: Record<PapercraftMood, PapercraftLightConfig> = {
  day: {
    key: "#ffdcb2",
    ki: 3.0,
    dir: [-0.8, 0.95, 0.55],
    fill: "#f2dcc2",
    fi: 0.85,
    sky: "#fff0da",
    skyG: "#b39a78",
    si: 0.42,
    leak: "#a0602c",
    wrap: 0.3,
    trans: 0.3,
    transTint: "#ffb070",
    glow: 0.35,
    lamp: 0,
    post: {
      exposure: 1.0,
      tint: [1.02, 0.99, 0.95],
      saturation: 1.04,
      shadowLift: 0.0,
      shadowTint: "#291b07",
      aoTint: "#5a3214",
      haze: "#d8bf8e",
      hazeStart: 30,
      hazeEnd: 92,
      hazeAmount: 0.25,
      vignette: 0.09,
      vignetteColor: "#2a1b0d",
    },
  },
  "golden-hour": {
    key: "#ffc890",
    ki: 3.4,
    dir: [-0.85, 0.52, 0.5],
    fill: "#b9bcd8",
    fi: 0.8,
    sky: "#ffe6c8",
    skyG: "#8a7a70",
    si: 0.4,
    leak: "#8f5034",
    wrap: 0.32,
    trans: 0.35,
    transTint: "#ffb070",
    glow: 0.5,
    lamp: 1.5,
    post: {
      exposure: 0.86,
      tint: [1.02, 0.99, 0.98],
      saturation: 1.0,
      shadowLift: 0.0,
      shadowTint: "#291b07",
      aoTint: "#5a3214",
      haze: "#e6c08a",
      hazeStart: 26,
      hazeEnd: 84,
      hazeAmount: 0.32,
      vignette: 0.1,
      vignetteColor: "#2e1a0c",
    },
  },
  dusk: {
    key: "#ffb38a",
    ki: 3.2,
    dir: [-0.866, 0.45, 0.5],
    fill: "#6f63a8",
    fi: 1.3,
    sky: "#a898d0",
    skyG: "#5a4a78",
    si: 1.0,
    leak: "#6a4a8a",
    wrap: 0.35,
    trans: 0.24,
    transTint: "#ff9b70",
    glow: 1.1,
    lamp: 6,
    post: {
      exposure: 1.0,
      tint: [1.02, 0.97, 1.0],
      saturation: 0.95,
      shadowLift: 0.01,
      shadowTint: "#1e2050",
      aoTint: "#3a2954",
      haze: "#c98fa0",
      hazeStart: 24,
      hazeEnd: 80,
      hazeAmount: 0.4,
      vignette: 0.12,
      vignetteColor: "#1a1430",
    },
  },
  night: {
    key: "#c8d6ff",
    ki: 1.6,
    dir: [-0.75, 0.9, 0.55],
    fill: "#7890d0",
    fi: 0.7,
    sky: "#3a56b0",
    skyG: "#22243a",
    si: 0.85,
    leak: "#26368a",
    wrap: 0.4,
    trans: 0.12,
    transTint: "#9bb8ff",
    glow: 1.4,
    lamp: 4.5,
    post: {
      exposure: 0.95,
      tint: [0.98, 0.98, 1.03],
      saturation: 1.12,
      shadowLift: 0.04,
      shadowTint: "#141c48",
      aoTint: "#141c48",
      haze: "#0e1a44",
      hazeStart: 14,
      hazeEnd: 55,
      hazeAmount: 0.9,
      vignette: 0.12,
      vignetteColor: "#0a0c24",
    },
  },
  "hard-noon": {
    key: "#fff0d2",
    ki: 3.3,
    dir: [-0.55, 1.15, 0.45],
    fill: "#d8b0b4",
    fi: 0.85,
    sky: "#fff5e4",
    skyG: "#c49a74",
    si: 0.45,
    leak: "#8c6470",
    wrap: 0.28,
    trans: 0.3,
    transTint: "#ffc48a",
    glow: 0.25,
    lamp: 0,
    post: {
      exposure: 0.96,
      tint: [1.03, 0.99, 0.95],
      saturation: 1.0,
      shadowLift: 0.0,
      shadowTint: "#3a231c",
      aoTint: "#5a3228",
      haze: "#c0905c",
      hazeStart: 28,
      hazeEnd: 88,
      hazeAmount: 0.28,
      vignette: 0.08,
      vignetteColor: "#2a1b0e",
    },
  },
  "snow-bright": {
    key: "#fbf0e0",
    ki: 2.9,
    dir: [-0.78, 0.88, 0.55],
    fill: "#a4bbe0",
    fi: 1.05,
    sky: "#eef4ff",
    skyG: "#9cb0d0",
    si: 0.65,
    leak: "#6c84b0",
    wrap: 0.36,
    trans: 0.2,
    transTint: "#d6e4ff",
    glow: 0.8,
    lamp: 2.0,
    post: {
      exposure: 0.94,
      tint: [0.99, 1.0, 1.03],
      saturation: 0.96,
      shadowLift: 0.02,
      shadowTint: "#28385c",
      aoTint: "#4a5c84",
      haze: "#aab4c8",
      hazeStart: 24,
      hazeEnd: 82,
      hazeAmount: 0.35,
      vignette: 0.09,
      vignetteColor: "#212b44",
    },
  },
  "soft-spring": {
    key: "#ffe6cc",
    ki: 2.9,
    dir: [-0.8, 0.9, 0.55],
    fill: "#c9b9da",
    fi: 0.95,
    sky: "#fff2eb",
    skyG: "#b0969e",
    si: 0.52,
    leak: "#8c6c88",
    wrap: 0.34,
    trans: 0.3,
    transTint: "#ffc4a8",
    glow: 0.35,
    lamp: 0,
    post: {
      exposure: 0.98,
      tint: [1.01, 0.99, 1.0],
      saturation: 1.02,
      shadowLift: 0.01,
      shadowTint: "#3a2838",
      aoTint: "#5a3c52",
      haze: "#bc9ea4",
      hazeStart: 28,
      hazeEnd: 88,
      hazeAmount: 0.28,
      vignette: 0.09,
      vignetteColor: "#2c1e2a",
    },
  },
  mist: {
    key: "#f8e2b6",
    ki: 2.4,
    dir: [-0.72, 0.92, 0.52],
    fill: "#62857f",
    fi: 1.05,
    sky: "#cbd8d0",
    skyG: "#587068",
    si: 0.72,
    leak: "#44685c",
    wrap: 0.38,
    trans: 0.2,
    transTint: "#b8dcd0",
    glow: 0.65,
    lamp: 2.2,
    post: {
      exposure: 0.95,
      tint: [0.98, 1.01, 0.99],
      saturation: 0.92,
      shadowLift: 0.03,
      shadowTint: "#1a302a",
      aoTint: "#28443c",
      haze: "#788e84",
      hazeStart: 16,
      hazeEnd: 60,
      hazeAmount: 0.65,
      vignette: 0.11,
      vignetteColor: "#142620",
    },
  },
  aquatic: {
    key: "#f6f0dc",
    ki: 2.6,
    dir: [-0.65, 1.05, 0.5],
    fill: "#7fb3c2",
    fi: 1.1,
    sky: "#bce4ec",
    skyG: "#4c7f8e",
    si: 0.75,
    leak: "#3d6a78",
    wrap: 0.36,
    trans: 0.25,
    transTint: "#9ee8f2",
    glow: 0.75,
    lamp: 1.5,
    post: {
      exposure: 0.96,
      tint: [0.97, 1.01, 1.03],
      saturation: 1.04,
      shadowLift: 0.02,
      shadowTint: "#143542",
      aoTint: "#1f4d5c",
      haze: "#6fa3a6",
      hazeStart: 18,
      hazeEnd: 68,
      hazeAmount: 0.52,
      vignette: 0.1,
      vignetteColor: "#0e2833",
    },
  },
  overcast: {
    key: "#f3e6cf",
    ki: 2.4,
    dir: [-0.7, 0.98, 0.52],
    fill: "#9fb3c4",
    fi: 1.15,
    sky: "#dbe2e8",
    skyG: "#7b8792",
    si: 0.75,
    leak: "#6b665c",
    wrap: 0.38,
    trans: 0.2,
    transTint: "#e2dacb",
    glow: 0.6,
    lamp: 1.2,
    post: {
      exposure: 0.96,
      tint: [0.99, 1.0, 1.01],
      saturation: 0.92,
      shadowLift: 0.02,
      shadowTint: "#242a32",
      aoTint: "#3c424c",
      haze: "#9aa3a8",
      hazeStart: 22,
      hazeEnd: 78,
      hazeAmount: 0.42,
      vignette: 0.09,
      vignetteColor: "#1b2026",
    },
  },
};

export const PAPERCRAFT_T = {
  heroHeight: 3.6,
  cardThickness: 0.08,
  edgeWidth: 0.06,
  ink: "#3a291c",
  stock: "#f7f0e2",
  coldStock: "#eef1f6",
  safeBottomPx: 360,
  safeRightPx: 130,
  captionBottomPx: 470,
  fontDisplay: "'Libre Baskerville', Georgia, serif",
  fontSans: "'Poppins', system-ui, sans-serif",
  fontMono: "'Courier Prime', monospace",
} as const;

export type PapercraftGroundRegion = {
  type: "patch" | "band" | "river" | "road";
  points: [number, number][]; // world (x, z)
  color: string;
  width?: number;
  torn?: boolean;
  seed?: number;
};

export type PapercraftWorldPalette = {
  ground: string;
  stock?: string;
  ink?: string;
  primary: string;
  secondary: string;
  accent: string;
  foliageA: string;
  foliageB: string;
  roofA: string;
  roofB: string;
  wallA: string;
  wallB: string;
  stone: string;
  water?: string;
  path?: string;
  haze?: string;
};

export type PapercraftPieceKind =
  | "tree_round"
  | "tree_pine"
  | "tree_palm"
  | "bush_cluster"
  | "rock_cluster"
  | "house_box"
  | "tower_prism"
  | "market_stall"
  | "platform_deck"
  | "bridge"
  | "lamp_post"
  | "layered_emblem"
  | "hill_card"
  | "ship_cutout"
  | "cutout_image";

export type PapercraftPieceSpec = {
  id: string;
  kind: PapercraftPieceKind;
  pos: [number, number, number]; // x, y, z
  yaw?: number; // radians; omit on single/cross cards to auto-face camera
  scale?: number;
  seed?: number;
  colors?: { main?: string; accent?: string; roof?: string; wall?: string; trunk?: string };
  size?: [number, number, number]; // optional w, h, d overrides
  hingeDelay?: number; // seconds after shot start for pop-up rise (0 = instant / already open if preOpened)
  hingeDuration?: number;
  preOpened?: boolean;
  swayAmp?: number;
  lamp?: boolean; // adds practical warm point light (used in dusk/night/mist)
  imageSrc?: string; // for kind === "cutout_image", path under public/ (e.g. "my-video/cutouts/ship.png")
  imageCross?: boolean;
};

export type PapercraftActorExpression = "neutral" | "happy" | "shocked" | "worried" | "determined";
export type PapercraftActorPose = "idle" | "walk" | "wave" | "point" | "shock" | "cheer";

export type PapercraftActorSpec = {
  id: string;
  pos: [number, number, number];
  moveTo?: [number, number, number]; // deterministic walk from pos -> moveTo over shot
  moveT0?: number; // local sec
  moveT1?: number;
  yaw?: number;
  scale?: number;
  height?: number; // default 3.6
  tunicColor?: string;
  cloakColor?: string;
  hairColor?: string;
  skinColor?: string;
  hat?: "none" | "cap" | "crown" | "helmet" | "hood";
  pose?: PapercraftActorPose;
  expression?: PapercraftActorExpression;
  hingeDelay?: number;
  preOpened?: boolean;
  cutoutSrc?: string; // optional laminated imageCard actor from extracted cutout sheet
};

export type PapercraftCameraSpec = {
  target: [number, number, number];
  targetEnd?: [number, number, number];
  azimDeg?: number; // 0 = +Z looking toward -Z
  azimEndDeg?: number;
  pitchDeg?: number; // 40-55 deg typical
  pitchEndDeg?: number;
  dist?: number; // ~42-68
  distEnd?: number;
  fov?: number; // default 26
  drift?: number; // subtle tripod breathing, default 0.08
  focus?: [number, number, number]; // tilt-shift sharp band anchor
  focusEnd?: [number, number, number];
  focusBand?: number; // ~0.24
  closer916?: number; // default 1.33
};

export type PapercraftLifeSpec = {
  kind: "leaves" | "petals" | "snow" | "embers" | "sparkles" | "ash";
  colors?: string[];
  count?: number;
  speed?: number;
};

export type PapercraftShotSpec = {
  id: string;
  t0: number;
  t1: number;
  mood: PapercraftMood;
  worldId?: string; // shots sharing worldId reuse the built diorama geometry & prints!
  palette: PapercraftWorldPalette;
  regions?: PapercraftGroundRegion[];
  pieces: PapercraftPieceSpec[];
  actors?: PapercraftActorSpec[];
  camera: PapercraftCameraSpec;
  life?: PapercraftLifeSpec;
  transitionIn?: "cut" | "dissolve" | "page_rise";
};

export type PapercraftOverlaySpec = {
  id: string;
  t0: number;
  t1: number;
  title: string;
  subtitle?: string;
  badge?: string;
  pos?: "top-left" | "top-center" | "top-right";
};

export type PapercraftFilmSpec = {
  slug: string;
  title: string;
  aspect: "16:9" | "9:16";
  shots: PapercraftShotSpec[];
  overlays?: PapercraftOverlaySpec[];
  emphasisWords?: { warm?: string[]; alert?: string[] };
};
