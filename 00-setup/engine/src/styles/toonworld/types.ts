// ToonWorld Studio Types — decouples the animated-shorts-kit engine from single-video @story webpack aliases.
import type React from "react";
import type * as THREE from "three";
import type { CutoutExpr, CutoutHairStyle, CutoutHatKind, CutoutOutfit, CutoutView } from "./chars/charparts";

export type V3 = [number, number, number];

export type Tod = "day" | "golden" | "workshop" | "indoor" | "night" | "space";

export type Size = "ECU" | "CU" | "MCU" | "MS" | "FS" | "WS" | "EWS";
export type Move = "arc" | "pullpush" | "pan" | "dolly" | "whip";

export type Setup = {
  at: number;
  sub: string[];
  size: Size;
  az: number;
  el: number;
  fov: number;
  push?: number;
  arc?: number;
  crane?: number;
  fov1?: number;
  roll?: number;
  roll1?: number;
  ease?: "io" | "lin" | "out" | "in";
  settle?: [number, number];
  sx?: number;
  sy?: number;
  pan?: boolean;
  ecu?: boolean;
  occOK?: boolean;
  dof?: number;
  track?: number;
  smooth?: number;
  why?: string;
  move?: Move;
  lead?: number;
  dur?: number;
  bump?: number;
  blur?: number;
};

export type Take = { name: string; keys: Setup[]; why?: string };
export type Kick = { t: number; a: number; z: number };
export type Whip = { t: number; s: number };
export type Flash = { t: number; a: number };
export type Props = Record<string, [V3, number | V3]>;

export type SolidBox = [number, number, number, number, number, number, string]; // x0, x1, y0, y1, z0, z1, name
export type GateWaiver = { key: string; kind: string; reason: string };

export type TimelineData = {
  FPS: number;
  OLD_TOTAL: number;
  WORDS: [string, number, number][];
  CAPS: [number, number][];
  SHOT_START: Record<string, number>;
  SHOT_REAL: Record<string, number>;
  WORDS_REAL: [string, number, number][];
  END_REAL: number;
  VOICE_END: number;
  WARP: [number, number][];
  warp: (t: number) => number;
};

export type ActorConfig = {
  id: string;
  height?: number;
  headColor?: string;
  shirtColor: string;
  pantsColor?: string;
  tieColor?: string;
  jacketColor?: string;
  apronColor?: string;
  hairStyle: CutoutHairStyle | "cap" | "hat";
  hairColor: string;
  hat?: CutoutHatKind;
  hatColor?: string;
  hatBandColor?: string;
  hatTilt?: number;
  outfit?: CutoutOutfit;
  secondColor?: string;
  accentColor?: string;
  shoeColor?: string;
  badge?: boolean;
  glasses?: boolean;
  sunglasses?: boolean;
  headset?: boolean;
  mustache?: boolean;
  bigArms?: boolean;
  headScale?: number;
  widthScale?: number;
  headJaw?: number;
  headSq?: number;
  headTilt?: number;
};

export type ActName =
  | "idle"
  | "walk"
  | "talk"
  | "push"
  | "point"
  | "cross"
  | "flex"
  | "shrug"
  | "slump"
  | "bounce"
  | "cheer"
  | "tired"
  | "tiredWalk"
  | "wink"
  | "lookSide"
  | "think"
  | "present"
  | "proud"
  | "eureka"
  | "pull"
  | "aim"
  | "wave";

export type PersonP = {
  who: string;
  p: V3;
  act?: ActName;
  expr?: CutoutExpr;
  from?: { act: ActName; expr?: CutoutExpr };
  k?: number;
  lf?: number;
  talk?: boolean;
  view?: CutoutView | "auto";
  dir?: 1 | -1;
  look?: number;
  turn?: number;
  pace?: number;
  seed?: number;
  basket?: boolean;
  sweat?: boolean;
  pointUp?: boolean;
  sit?: boolean;
  bg?: boolean;
  inCar?: boolean;
  hold?: { p: V3; ry: number; sc?: number; id?: number; k?: number };
  gaze?: V3 | "cam";
};

export type CarP = { p: V3; ry?: number; col?: string; spin?: number; driver?: string };
export type MeterP = { p: V3; flag?: number; ry?: number };
export type CartP = { p: V3; ry?: number; sc?: number; fill?: number };

export type StageData = {
  people: PersonP[];
  carts?: CartP[];
  cars?: CarP[];
  meters?: MeterP[];
  extra?: string[];
  clock?: number;
  /** Optional custom world state passed to SetBefore/SetAfter */
  scene?: Record<string, unknown>;
};

export type InteriorSpec = {
  shots: string[];
  centre: [number, number];
  pool: V3;
  lamp: V3;
  lampPt: V3;
  cool: V3;
  warm: V3;
};

export type ToonWorldStory = {
  id: string;
  cast: ActorConfig[];
  timeline: TimelineData;
  stage: (f: number) => StageData;
  takes: Take[];
  props: Props;
  kicks?: Kick[];
  whips?: Whip[];
  flashes?: Flash[];
  tod: [number, Tod][];
  interior?: InteriorSpec;
  mood?: (f: number) => number;
  solids: SolidBox[];
  logicSolids?: SolidBox[];
  waivers?: GateWaiver[];
  signs?: [V3, string][];
  audio?: { voice?: string | null; bed?: string | null };
  SetBefore: React.FC<{ f: number; rt: number; st: StageData; cam: THREE.Vector3; vel: (THREE.Vector3 | null)[]; tod: Tod }>;
  SetAfter?: React.FC<{ f: number; rt: number; st: StageData; cam: THREE.Vector3; vel: (THREE.Vector3 | null)[]; tod: Tod }>;
  Overlay2D?: React.FC<{ f: number; rt: number; st: StageData; width: number; height: number }>;
};
