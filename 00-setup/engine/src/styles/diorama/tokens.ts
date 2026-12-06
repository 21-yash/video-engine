// story-diorama-studio design tokens — 2.5D Cinematic Stick-Character Diorama aesthetic.
import "@fontsource/courier-prime/400.css";
import "@fontsource/courier-prime/700.css";

export type DioramaMoodId =
  | "officeDay"
  | "isolationRoom"
  | "noirHallway"
  | "twilightCity"
  | "warmStudy";

export type DioramaMood = {
  bg: string;
  wallTop: string;
  wallBottom: string;
  wallLine: string;
  ceiling: string;
  ceilingLine: string;
  floorTop: string;
  floorBottom: string;
  floorLine: string;
  trim: string;
  lightColor: string;
  ambientWash: string;
};

export const DIORAMA_MOODS: Record<DioramaMoodId, DioramaMood> = {
  officeDay: {
    bg: "#dce6f5",
    wallTop: "#f4f7fb",
    wallBottom: "#dde6f3",
    wallLine: "rgba(35, 55, 90, 0.14)",
    ceiling: "#eef2f7",
    ceilingLine: "rgba(35, 55, 90, 0.16)",
    floorTop: "#1a4fd6",
    floorBottom: "#103299",
    floorLine: "rgba(255, 255, 255, 0.10)",
    trim: "#88a4c8",
    lightColor: "#fff4d6",
    ambientWash: "rgba(255, 255, 255, 0.0)",
  },
  isolationRoom: {
    bg: "#3f6a46",
    wallTop: "#83c17e",
    wallBottom: "#5b965d",
    wallLine: "rgba(20, 46, 28, 0.28)",
    ceiling: "#d6e0e6",
    ceilingLine: "rgba(40, 60, 75, 0.22)",
    floorTop: "#657d96",
    floorBottom: "#465b73",
    floorLine: "rgba(18, 28, 42, 0.24)",
    trim: "#3d6a49",
    lightColor: "#ffd24c",
    ambientWash: "rgba(24, 48, 36, 0.14)",
  },
  noirHallway: {
    bg: "#081747",
    wallTop: "#1f47b8",
    wallBottom: "#0e246e",
    wallLine: "rgba(7, 16, 48, 0.35)",
    ceiling: "#163594",
    ceilingLine: "rgba(6, 14, 44, 0.32)",
    floorTop: "#0f2e8f",
    floorBottom: "#07164c",
    floorLine: "rgba(120, 170, 255, 0.10)",
    trim: "#4cc9a4",
    lightColor: "#ffb85c",
    ambientWash: "rgba(10, 24, 78, 0.28)",
  },
  twilightCity: {
    bg: "#07143b",
    wallTop: "#102863",
    wallBottom: "#08163e",
    wallLine: "rgba(120, 170, 255, 0.18)",
    ceiling: "#091844",
    ceilingLine: "rgba(120, 170, 255, 0.12)",
    floorTop: "#0a1c4d",
    floorBottom: "#050f2e",
    floorLine: "rgba(120, 170, 255, 0.14)",
    trim: "#264fa3",
    lightColor: "#ffca58",
    ambientWash: "rgba(8, 18, 52, 0.22)",
  },
  warmStudy: {
    bg: "#2d170d",
    wallTop: "#804324",
    wallBottom: "#542914",
    wallLine: "rgba(24, 10, 4, 0.38)",
    ceiling: "#c8bcae",
    ceilingLine: "rgba(40, 25, 18, 0.2)",
    floorTop: "#145b44",
    floorBottom: "#0b3a2b",
    floorLine: "rgba(255, 220, 160, 0.12)",
    trim: "#c9833a",
    lightColor: "#ffbe55",
    ambientWash: "rgba(22, 12, 8, 0.18)",
  },
};

export const T = {
  ink: "#11141a",
  inkSoft: "#1d222c",
  stroke: {
    hero: 4.5,
    prop: 3.5,
    detail: 2,
    limb: 6.5,
  },
  skin: {
    fair: "#f7f3eb",
    warm: "#e7b98a",
    tan: "#d9a06c",
    shadow: "rgba(45, 32, 22, 0.16)",
  },
  outfit: {
    bossSuit: "#1b2845",
    bossTie: "#e0312d",
    workerShirt: "#3b92d8",
    workerTie: "#1e4b8f",
    casualTeal: "#0f8c7a",
    coworkerPurple: "#7249b8",
    coworkerAmber: "#e8a317",
    pants: "#161c26",
  },
  alert: {
    red: "#e63946",
    amber: "#ffb703",
    green: "#2ecc71",
    tape: "#f2df9f",
    paper: "#f8f9fa",
  },
  font: {
    sans: "'Montserrat', 'Segoe UI', 'Inter', 'Helvetica Neue', Arial, sans-serif",
    mono: "'Courier Prime', 'Consolas', monospace",
    sign: "'Segoe UI', 'Arial Black', Impact, sans-serif",
  },
  motion: {
    pop: { damping: 13, stiffness: 260, mass: 0.65 },
    snappy: { damping: 17, stiffness: 320, mass: 0.5 },
    slam: { damping: 11, stiffness: 380, mass: 0.7 },
    easeSettle: { damping: 20, stiffness: 150, mass: 0.9 },
  },
};
