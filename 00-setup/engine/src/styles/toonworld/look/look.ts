// ToonWorld Look: premium light, colour, toon ramp, sky, fog, and grade presets (ported from animated-shorts-kit)
import * as THREE from "three";
import { getInputProps } from "remotion";
import type { GradeParams } from "./ink";
import { patchToon, type ColourOpts } from "./premium";
import type { Tod } from "../types";

const _exp = (() => {
  try {
    if (typeof window === "undefined") return "";
    return String((getInputProps() as Record<string, unknown>)?.exp ?? "");
  } catch {
    return "";
  }
})().split("+");
export const X = (k: string) => _exp.includes(k);
export const XV = (k: string, def: number) => {
  const e = _exp.find((s) => s.startsWith(k + "="));
  return e ? +e.slice(k.length + 1) : def;
};

export const V4 = X("v4");
export const V5 = V4 || X("v5");

export const LOOK_RAMP = (() => {
  const d = new Uint8Array([
    74, 76, 102, 255,
    128, 128, 150, 255,
    198, 196, 204, 255,
    240, 238, 238, 255,
    255, 255, 255, 255,
  ]);
  const t = new THREE.DataTexture(d, 5, 1, THREE.RGBAFormat);
  t.minFilter = t.magFilter = THREE.LinearFilter;
  t.needsUpdate = true;
  return t;
})();

const DAY_V4 = {
  sun: "#fff0da", sunI: 4.6, sunOff: [8, 9, 7] as [number, number, number],
  skyFill: "#9dbef2", groundFill: "#c9a983", hemiI: 0.8,
  amb: "#c9cfe6", ambI: 0.12,
  rim: "#d8e8ff", rimI: 0.9,
  bounce: "#ffc890", bounceI: 0.28,
  shadowRadius: XV("shr", 12),
};

const DAY_PREM = {
  sun: "#fff0da", sunI: 6.4, sunOff: [8, 8.2, 7.8] as [number, number, number],
  skyFill: "#c2bcc8", groundFill: "#d6aa8a", hemiI: 1.57,
  amb: "#c9c2cf", ambI: 0.235,
  rim: "#e4e2ee", rimI: 0.9,
  bounce: "#ffc890", bounceI: 0.39,
  shadowRadius: XV("shr", 12),
};

const DAY_C2 = {
  sun: "#fff3e2", sunI: 6.4 * XV("sun2", 0.88), sunOff: [8, 8.2, 7.8] as [number, number, number],
  skyFill: "#b4b8dc", groundFill: "#c8ae9a", hemiI: 1.57,
  amb: "#c0c2dc", ambI: 0.235,
  rim: "#e4e6f4", rimI: 0.9,
  bounce: "#ffd8b0", bounceI: 0.3,
  shadowRadius: XV("shr", 12),
};

const GOLDEN_V4 = {
  sun: "#ffc27a", sunI: 3.6, sunOff: [12, 4.5, -6] as [number, number, number],
  skyFill: "#8f9ee0", groundFill: "#d49a6a", hemiI: 1.15,
  amb: "#b8a8d8", ambI: 0.14,
  rim: "#ffd0a0", rimI: 1.3,
  bounce: "#ffb070", bounceI: 0.35,
  shadowRadius: XV("shr", 12),
};

const GOLDEN_C2 = {
  sun: "#ffb46c", sunI: 6.0, sunOff: [12, 5, 4.5] as [number, number, number],
  skyFill: "#9a9ccc", groundFill: "#c89478", hemiI: 1.35,
  amb: "#b8a6cc", ambI: 0.18,
  rim: "#ffd6b0", rimI: 0.8,
  bounce: "#ffb880", bounceI: 0.34,
  shadowRadius: XV("shr", 12),
};

const NIGHT_C2 = {
  sun: "#7f9cff", sunI: 2.4, sunOff: [9, 12, 7] as [number, number, number],
  skyFill: "#3a4c8a", groundFill: "#1a2244", hemiI: 0.95,
  amb: "#4a5ea0", ambI: 0.42,
  rim: "#9db8ff", rimI: 1.15,
  bounce: "#4d64a8", bounceI: 0.18,
  shadowRadius: XV("shr", 10),
};

const SPACE_C2 = {
  sun: "#fff8ee", sunI: 4.2, sunOff: [15, 11, 13] as [number, number, number],
  skyFill: "#647ba8", groundFill: "#332a46", hemiI: 0.72,
  amb: "#556898", ambI: 0.25,
  rim: "#b4ceff", rimI: 1.35,
  bounce: "#d4795b", bounceI: 0.24,
  shadowRadius: XV("shr", 8),
};

export const LOOK_LIGHT: Record<Tod, typeof DAY_C2> = {
  day: V4 ? DAY_V4 : V5 ? DAY_PREM : DAY_C2,
  golden: V5 ? GOLDEN_V4 : GOLDEN_C2,
  indoor: V4 ? DAY_V4 : V5 ? DAY_PREM : DAY_C2,
  workshop: V4 ? DAY_V4 : V5 ? DAY_PREM : DAY_C2,
  night: NIGHT_C2,
  space: SPACE_C2,
};

export const LOOK_FOG: Record<Tod, { color: string; near: number; far: number }> = V5
  ? {
      day: { color: "#c3d6ec", near: 26, far: 175 },
      golden: { color: "#f2c6a8", near: 22, far: 150 },
      workshop: { color: "#c3d6ec", near: 26, far: 175 },
      indoor: { color: "#c3d6ec", near: 26, far: 175 },
      night: { color: "#1c244a", near: 18, far: 110 },
      space: { color: "#0b0f22", near: 42, far: 180 },
    }
  : {
      day: { color: "#bcd2ee", near: 16, far: 120 },
      golden: { color: "#e8b49c", near: 30, far: 170 },
      workshop: { color: "#bcd2ee", near: 26, far: 175 },
      indoor: { color: "#bcd2ee", near: 16, far: 120 },
      night: { color: "#1c244a", near: 18, far: 110 },
      space: { color: "#0b0f22", near: 42, far: 180 },
    };

export type Sky = {
  stops: [number, string][];
  cap: string;
  skyline: [string, string];
  cloud: string;
  cloudShade: string;
  glow?: [number, string];
};

const SKY_DAY: Sky = {
  stops: [[0, "#2f6fd0"], [0.4, "#5f9ae2"], [0.7, "#a9cdf0"], [0.84, "#d8e8f6"], [0.9, "#e8eff4"], [1, "#dfe6ee"]],
  cap: "#2f6fd0",
  skyline: ["rgba(158,184,222,.75)", "rgba(138,164,208,.8)"],
  cloud: "rgba(255,255,255,.96)",
  cloudShade: "rgba(160,178,222,.5)",
};

const SKY_GOLDEN: Sky = {
  stops: [[0, "#3f52b0"], [0.38, "#7a74c0"], [0.62, "#d08aa4"], [0.78, "#f6a070"], [0.88, "#ffc884"], [1, "#eaa888"]],
  cap: "#4f62b8",
  skyline: ["rgba(186,128,150,.55)", "rgba(150,104,140,.62)"],
  cloud: "rgba(255,214,186,.95)",
  cloudShade: "rgba(196,128,150,.5)",
  glow: [0.86, "rgba(255,226,170,.85)"],
};

const SKY_NIGHT: Sky = {
  stops: [[0, "#101736"], [0.5, "#1a2452"], [0.85, "#2b3872"], [1, "#394682"]],
  cap: "#101736",
  skyline: ["rgba(26,34,70,.85)", "rgba(18,24,54,.92)"],
  cloud: "rgba(130,150,210,.28)",
  cloudShade: "rgba(40,52,100,.4)",
};

const SKY_SPACE: Sky = {
  stops: [[0, "#050712"], [0.6, "#090d1f"], [1, "#111733"]],
  cap: "#050712",
  skyline: ["rgba(12,18,38,.0)", "rgba(12,18,38,.0)"],
  cloud: "rgba(255,255,255,.0)",
  cloudShade: "rgba(255,255,255,.0)",
};

export const LOOK_SKY: Record<Tod, Sky> = {
  day: SKY_DAY,
  golden: SKY_GOLDEN,
  workshop: SKY_DAY,
  indoor: SKY_DAY,
  night: SKY_NIGHT,
  space: SKY_SPACE,
};

export const LOOK_CHAR_TINT: Record<Tod, string> = {
  day: "#fffdf9",
  golden: V5 ? "#fff1e2" : "#fff2e6",
  workshop: V5 ? "#fffdf9" : "#fff6ec",
  indoor: "#fffdf9",
  night: "#b9c4ee",
  space: "#eef2ff",
};

export const LOOK_HALO: Record<Tod, { color: string; opacity: number }> = {
  day: { color: "#e6f0ff", opacity: 0.16 },
  golden: { color: "#ffd7a8", opacity: 0.22 },
  workshop: { color: "#ffe2b8", opacity: 0.16 },
  indoor: { color: "#e6f0ff", opacity: 0.16 },
  night: { color: "#7f9cff", opacity: 0.26 },
  space: { color: "#a5c8ff", opacity: 0.24 },
};

export const LOOK_PALETTE: Record<string, string> = V5
  ? {}
  : {
      "#e9b0a0": "#e39a6e",
      "#a8d0b8": "#6fb0bc",
      "#f2d27a": "#e8b040",
      "#efe0c0": "#e8c49a",
      "#d8cdb4": "#c4ccd4",
      "#d0607a": "#2f7f86",
      "#8a3a5a": "#2a5f9a",
      "#5b8fb5": "#2f6f9a",
      "#e8c8a8": "#d6c2b6",
      "#d8dce4": "#b6c6da",
      "#c8a890": "#c2b2ac",
      "#e4d8c0": "#c6d0dc",
      "#b8c4cc": "#a6b8cc",
      "#c9b48e": "#b4ac9c",
      "#b8ad98": "#b2aca2",
    };

export const lookPal = (c: string) => LOOK_PALETTE[c.toLowerCase()] ?? c;
const _h = { h: 0, s: 0, l: 0 };
export function lookColor(c: THREE.ColorRepresentation): THREE.Color {
  const col = new THREE.Color(typeof c === "string" ? lookPal(c) : c);
  col.getHSL(_h);
  let { h, s, l } = _h;
  const deg = h * 360;
  if (l > 0.82) s *= 0.55;
  else if (deg > 15 && deg < 60 && s < 0.6 && l < 0.6) {
    s *= 0.82;
    l = Math.max(l, 0.3);
  } else if (deg >= 60 && deg < 100 && s < 0.5) {
    h += 20 / 360;
    s *= 0.8;
  } else if (s > 0.45) {
    s = Math.min(1, s * (V5 ? 1.08 : 1.14));
  }
  if (l < 0.16) l = 0.16 + (l - 0.16) * 0.4;
  return col.setHSL(h, s, l);
}
export const lookHex = (c: string) => "#" + lookColor(c).getHexString();

export const lookToon = (o: THREE.MeshToonMaterialParameters, gloss = 0): THREE.MeshToonMaterial => {
  const col = o.color !== undefined ? { color: lookColor(o.color as THREE.ColorRepresentation) } : {};
  if (X("pbr")) {
    const { gradientMap: _g, ...r } = o as Record<string, unknown>;
    return patchToon(new THREE.MeshStandardMaterial({ ...(r as THREE.MeshStandardMaterialParameters), ...col, roughness: gloss > 0 ? 0.35 : 0.8, metalness: 0 }), 0) as unknown as THREE.MeshToonMaterial;
  }
  return patchToon(new THREE.MeshToonMaterial({ ...o, gradientMap: LOOK_RAMP, ...col }), V4 ? 0 : gloss);
};

const DAY_GRADE: GradeParams = {
  ky: [0.0, 0.1, 0.25, 0.5, 0.76, 0.905, 0.985],
  sat: [1.05, 1.4, 1.22],
  tintS: [XV("tsb", 0.006), 0.01],
  tintM: [XV("tmb", 0.01), 0.002],
  tintH: [XV("thb", 0.006), 0.0],
  vig: [0.32, 0.42],
};

export const LOOK_GRADE: Record<Tod, GradeParams> = {
  day: DAY_GRADE,
  golden: { ky: [0.0, 0.1, 0.26, 0.51, 0.76, 0.905, 0.985], sat: [1.02, 1.3, 1.15], tintS: [0.014, 0.012], tintM: [0.0, 0.01], tintH: [-0.01, 0.012], vig: [0.34, 0.44] },
  workshop: { ky: [0.0, 0.08, 0.24, 0.53, 0.82, 0.95, 1], sat: [0.95, 1.05, 1.0], tintS: [0.028, 0.006], tintM: [0.008, 0.002], tintH: [-0.006, 0.006], vig: [0.46, 0.38] },
  indoor: { ...DAY_GRADE, sat: [XV("isat0", 1.0), XV("isat1", 1.12), XV("isat2", 0.88)] },
  night: { ky: [0.02, 0.1, 0.25, 0.5, 0.78, 0.93, 1], sat: [1.1, 1.0, 0.85], tintS: [0.05, -0.02], tintM: [0.045, -0.02], tintH: [0.015, 0.0], vig: [0.42, 0.36] },
  space: { ky: [0.01, 0.09, 0.24, 0.5, 0.78, 0.93, 1], sat: [1.06, 1.18, 1.1], tintS: [0.02, -0.005], tintM: [0.01, 0.0], tintH: [0.0, 0.0], vig: [0.3, 0.42] },
};

export const LOOK_COLOUR: Record<Tod, ColourOpts> | null = V5
  ? null
  : {
      day: { vib: [XV("vib", 0.3), 0.08, 0.3, 0.5], hue: [XV("cool", 0.55), XV("warm", 0.05), XV("red", 0.0), XV("pink", -0.45)], hue2: [0.0, XV("hlf", 0.93)] },
      golden: { vib: [0.0, 0.08, 0.3, 0.5], hue: [0.4, -0.12, 0.0, -0.15], hue2: [-0.1, 0.82] },
      workshop: { vib: [0.0, 0.08, 0.3, 0.5], hue: [0.4, -0.42, -0.15, -0.2], hue2: [0.0, 0.84] },
      indoor: { vib: [XV("ivib", 0.0), 0.08, 0.3, 0.5], hue: [XV("icool", 0.0), 0.0, 0.0, -0.45], hue2: [0.0, 0.85] },
      night: { vib: [0.0, 0.08, 0.3, 0.5], hue: [0.35, -0.2, 0.0, -0.1], hue2: [0.0, 0.85] },
      space: { vib: [0.15, 0.08, 0.3, 0.5], hue: [0.4, 0.1, 0.0, -0.2], hue2: [0.0, 0.9] },
    };

export const LOOK_BLACK: [number, number, number] = [10 / 255, 9 / 255, 20 / 255];
export const LOOK_BLOOM = V4 ? { intensity: 0.55, threshold: 0.82, smoothing: 0.25, radius: 0.75 } : { intensity: 0.33, threshold: 0.92, smoothing: 0.25, radius: 0.75 };
export const LOOK_NOISE = 0.035;
export const LOOK_DOF = { cInfScale: V5 ? 0.6 : XV("dof", 0.47) };
export const LOOK_BG: Record<Tod, string> = {
  day: "#c3d6ec",
  golden: "#f2c6a8",
  workshop: "#c3d6ec",
  indoor: "#c3d6ec",
  night: "#1a2350",
  space: "#070b1a",
};

export const LOOK_PREM = V4
  ? {
      shadow: { extent: 11, mapSize: 2048, dist: 0, far: 30 },
      cookie: { strength: 0, tile: 34 },
      macro: 0,
      ground: 0,
      ao: { strength: 0, radius: 0.9, gain: 6, color: "#2a2440", scale: 0.5 },
      pool: { gain: 0, edge: 0, radius: 0.45 },
      ink: { farOpacity: 0.85, fadeNear: 18, fadeFar: 30 },
      interior: null as null | { sun: number; sky: number; amb: number; rim: number; lamp: number; cool: number },
      asphalt: "#5c5e6c",
      sidewalk: "#b9b3a8",
      macroGround: 1,
    }
  : {
      shadow: { extent: 26, mapSize: 2048, dist: 60, far: 110 },
      cookie: { strength: 0.3, tile: 34 },
      macro: 0.1,
      ground: 0.2,
      ao: { strength: 1.0, radius: 0.9, gain: 6, color: "#2a2440", scale: 0.5 },
      pool: { gain: 0.08, edge: 0.0, radius: 0.45 },
      ink: { farOpacity: 0.5, fadeNear: 9, fadeFar: 26 },
      interior: (V5
        ? { sun: 0.45, sky: 0.45, amb: 0.6, rim: 0.4, lamp: 60, cool: 0 }
        : { sun: 0.28, sky: 0.24, amb: 0.34, rim: 0.3, lamp: 70, cool: 24 }) as null | {
        sun: number;
        sky: number;
        amb: number;
        rim: number;
        lamp: number;
        cool: number;
      },
      asphalt: V5 ? "#67616a" : "#5d5862",
      sidewalk: V5 ? "#b4ada0" : "#a59c92",
      macroGround: 1.6,
    };

export function todAt(todList: [number, Tod][], f: number): Tod {
  if (V5 || X("allday")) return "day";
  const t = f / 30 + 1e-6;
  let r: Tod = "day";
  for (const [a, k] of todList) if (t >= a) r = k;
  if (r === "workshop" || r === "indoor" || r === "night" || r === "space") return r;
  return X("allgold") ? "golden" : r;
}
