// story-diorama-studio style kit — 2.5D Cinematic Stick-Character Diorama.
// Rules: only useCurrentFrame / interpolate / spring; always call hooks before early returns.
import React from "react";
import {
  AbsoluteFill,
  Easing,
  Img,
  interpolate,
  random,
  spring,
  staticFile,
  useCurrentFrame,
  useVideoConfig,
} from "remotion";
import { DIORAMA_MOODS, DioramaMoodId, T } from "./tokens";

export { Diorama3DCanvas } from "./Diorama3DCanvas";
export type { Diorama3DSceneSetup, Diorama3DUpdateResult, Diorama3DScreenReveal } from "./Diorama3DCanvas";
export * from "./character2D";
export * from "./threeObjects";
export * from "./threeShaders";
export * from "./presets";

export const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
export const easeOut = Easing.bezier(0.22, 1, 0.36, 1);
export const easeInOut = Easing.bezier(0.65, 0, 0.35, 1);

export const useSec = () => {
  const f = useCurrentFrame();
  const { fps, width, height } = useVideoConfig();
  return { f, fps, width, height, s: f / fps, fr: (t: number) => Math.round(t * fps) };
};

export const useProg = (t: number, dur: number, e = easeOut) => {
  const { s } = useSec();
  return interpolate(s, [t, t + Math.max(0.001, dur)], [0, 1], { ...clamp, easing: e });
};

export const usePop = (t: number, cfg = T.motion.pop) => {
  const { f, fr, fps } = useSec();
  const p = spring({ frame: Math.max(0, f - fr(t)), fps, config: cfg });
  return f < fr(t) ? 0 : p;
};

// ================= CAMERA, RACK FOCUS & TRANSITIONS =================
/** Camera keyframe. `focus`: 0 = background, 0.5 = mid-ground, 1 = foreground. */
export type K = { t: number; x: number; y: number; z?: number; r?: number; focus?: number };

export type CamState = { x: number; y: number; z: number; r: number; focus: number; width: number; height: number };
const CamContext = React.createContext<CamState>({
  x: 540,
  y: 960,
  z: 1,
  r: 0,
  focus: 0.5,
  width: 1080,
  height: 1920,
});
export const useCam = () => React.useContext(CamContext);

export const kf = (keys: K[], s: number, p: "x" | "y" | "z" | "r" | "focus", def = 0) => {
  if (keys.length === 1) return keys[0][p] ?? def;
  return interpolate(
    s,
    keys.map((k) => k.t),
    keys.map((k) => k[p] ?? def),
    { ...clamp, easing: easeInOut }
  );
};

/** Continuous 2.5D diorama camera with velocity blur and rack-focus context. */
export const DioramaCam: React.FC<{ keys: K[]; children: React.ReactNode; maxBlur?: number }> = ({
  keys,
  children,
  maxBlur = 3.2,
}) => {
  const { s, fps, width, height } = useSec();
  const d = 1 / fps;
  const x = kf(keys, s, "x");
  const y = kf(keys, s, "y");
  const z = kf(keys, s, "z", 1);
  const r = kf(keys, s, "r", 0);
  const focus = kf(keys, s, "focus", 0.5);

  const vx = (x - kf(keys, s - d, "x")) * z;
  const vy = (y - kf(keys, s - d, "y")) * z;
  const vz = Math.abs(z - kf(keys, s - d, "z", 1)) * 1100;
  const motionBlur = Math.min(maxBlur, Math.hypot(vx, vy, vz) / 36);

  return (
    <CamContext.Provider value={{ x, y, z, r, focus, width, height }}>
      <AbsoluteFill style={{ overflow: "hidden" }}>
        <div
          style={{
            position: "absolute",
            left: 0,
            top: 0,
            transformOrigin: "0 0",
            transform: `translate(${width / 2}px, ${height / 2}px) rotate(${r}deg) scale(${z}) translate(${-x}px, ${-y}px)`,
            filter: motionBlur > 0.35 ? `blur(${motionBlur.toFixed(2)}px)` : undefined,
          }}
        >
          {children}
        </div>
      </AbsoluteFill>
    </CamContext.Provider>
  );
};

/** Rack-focus + 2.5D parallax depth plane. `depth`: 0 = far bg, 0.5 = mid stage, 1.0 = close fg. */
export const DepthPlane: React.FC<{
  depth?: number;
  parallax?: number;
  maxFocusBlur?: number;
  origin?: [number, number];
  children: React.ReactNode;
  style?: React.CSSProperties;
}> = ({ depth = 0.5, parallax = 0, maxFocusBlur = 9, origin = [540, 960], children, style }) => {
  const cam = useCam();
  const dist = Math.abs(cam.focus - depth);
  const blur = Math.max(0, (dist - 0.14) * maxFocusBlur * 1.45);
  const tx = parallax !== 0 ? (cam.x - origin[0]) * parallax : 0;
  const ty = parallax !== 0 ? (cam.y - origin[1]) * parallax : 0;

  return (
    <div
      style={{
        position: "absolute",
        left: 0,
        top: 0,
        transform: parallax !== 0 ? `translate(${tx.toFixed(1)}px, ${ty.toFixed(1)}px)` : undefined,
        filter: blur > 0.25 ? `blur(${blur.toFixed(2)}px)` : undefined,
        ...style,
      }}
    >
      {children}
    </div>
  );
};

/** Smooth cross-dissolve / match-cut container for individual diorama beats inside a world. */
export const SceneBeat: React.FC<{
  a: number;
  b: number;
  fadeIn?: number;
  fadeOut?: number;
  children: React.ReactNode;
}> = ({ a, b, fadeIn = 0.28, fadeOut = 0.28, children }) => {
  const { s } = useSec();
  if (s < a - 0.05 || s > b + fadeOut + 0.05) return null;
  const opIn = fadeIn > 0 ? interpolate(s, [a, a + fadeIn], [0, 1], clamp) : 1;
  const opOut = fadeOut > 0 ? interpolate(s, [b, b + fadeOut], [1, 0], clamp) : 1;
  const op = Math.min(opIn, opOut);
  if (op <= 0.005) return null;
  return <AbsoluteFill style={{ opacity: op }}>{children}</AbsoluteFill>;
};

/** Subtle handheld micro-drift + slam shake impulses (button hits, door slams, launches). */
export const DioramaGate: React.FC<{ shakes?: number[]; handheld?: number; children: React.ReactNode }> = ({
  shakes = [],
  handheld = 1.4,
  children,
}) => {
  const { f, s } = useSec();
  let dx = Math.sin(s * 1.35) * handheld + (random(`dhx${f}`) - 0.5) * 0.6;
  let dy = Math.cos(s * 1.1) * handheld * 0.8 + (random(`dhy${f}`) - 0.5) * 0.6;
  let rot = Math.sin(s * 0.8) * 0.12;
  for (const t of shakes) {
    const k = interpolate(s, [t, t + 0.36], [1, 0], clamp);
    if (s >= t && k > 0) {
      dx += Math.sin(f * 2.4) * 18 * k * k;
      dy += Math.cos(f * 3.1) * 14 * k * k;
      rot += Math.sin(f * 1.9) * 0.8 * k * k;
    }
  }
  return <AbsoluteFill style={{ transform: `translate(${dx.toFixed(2)}px, ${dy.toFixed(2)}px) rotate(${rot.toFixed(2)}deg)` }}>{children}</AbsoluteFill>;
};

// ================= 2.5D ARCHITECTURAL ROOMS & LIGHTING =================
/** 2.5D angled room set with ceiling grid, brick/wood/clean walls, trim, and tiled/carpet floor. */
export const PerspectiveRoom: React.FC<{
  w: number;
  h: number;
  mood: DioramaMoodId;
  wallPattern?: "brick" | "wood" | "clean";
  cornerX?: number;
  ceilingH?: number;
  floorY?: number;
  texture?: boolean;
}> = ({ w, h, mood, wallPattern = "brick", cornerX = w * 0.62, ceilingH = h * 0.22, floorY = h * 0.72, texture = true }) => {
  const m = DIORAMA_MOODS[mood];
  const uid = React.useId().replace(/:/g, "");
  const leftCols = 7;
  const rightCols = 5;
  const rows = 9;

  return (
    <div style={{ position: "absolute", left: 0, top: 0, width: w, height: h, overflow: "hidden", background: m.bg }}>
      <svg width={w} height={h} style={{ position: "absolute", inset: 0 }}>
        <defs>
          <linearGradient id={`wl-${uid}`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={m.wallTop} />
            <stop offset="100%" stopColor={m.wallBottom} />
          </linearGradient>
          <linearGradient id={`fl-${uid}`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={m.floorTop} />
            <stop offset="100%" stopColor={m.floorBottom} />
          </linearGradient>
        </defs>

        {/* Ceiling */}
        <polygon points={`0,0 ${w},0 ${w},${ceilingH * 1.18} ${cornerX},${ceilingH} 0,${ceilingH * 1.14}`} fill={m.ceiling} />
        {Array.from({ length: 6 }, (_, i) => {
          const t = (i + 1) / 7;
          const yL = ceilingH * 1.14 * t;
          const yC = ceilingH * t;
          const yR = ceilingH * 1.18 * t;
          return <polyline key={`cg-${i}`} points={`0,${yL} ${cornerX},${yC} ${w},${yR}`} fill="none" stroke={m.ceilingLine} strokeWidth={2} />;
        })}
        {Array.from({ length: 10 }, (_, i) => {
          const xTop = (w * i) / 9;
          const xBot = xTop + (xTop - cornerX) * 0.16;
          return <line key={`cv-${i}`} x1={xTop} y1={0} x2={xBot} y2={ceilingH * 1.16} stroke={m.ceilingLine} strokeWidth={2} />;
        })}

        {/* Left & Right Walls */}
        <polygon points={`0,${ceilingH * 1.14} ${cornerX},${ceilingH} ${cornerX},${floorY} 0,${floorY + h * 0.08}`} fill={`url(#wl-${uid})`} />
        <polygon points={`${cornerX},${ceilingH} ${w},${ceilingH * 1.18} ${w},${floorY + h * 0.1} ${cornerX},${floorY}`} fill={`url(#wl-${uid})`} opacity={0.9} />

        {/* Wall brick / wood / panel lines */}
        {wallPattern === "brick"
          ? Array.from({ length: rows }, (_, r) => {
              const u = (r + 1) / (rows + 1);
              const yL = ceilingH * 1.14 + (floorY + h * 0.08 - ceilingH * 1.14) * u;
              const yC = ceilingH + (floorY - ceilingH) * u;
              const yR = ceilingH * 1.18 + (floorY + h * 0.1 - ceilingH * 1.18) * u;
              return (
                <g key={`br-${r}`}>
                  <polyline points={`0,${yL} ${cornerX},${yC} ${w},${yR}`} fill="none" stroke={m.wallLine} strokeWidth={2} />
                  {Array.from({ length: leftCols }, (__, c) => {
                    const f = (c + (r % 2) * 0.5) / leftCols;
                    if (f <= 0 || f >= 1) return null;
                    const x = f * cornerX;
                    const yTop = ceilingH * 1.14 + (ceilingH - ceilingH * 1.14) * f + ((floorY + h * 0.08 - ceilingH * 1.14) * r) / (rows + 1);
                    const yBot = ceilingH * 1.14 + (ceilingH - ceilingH * 1.14) * f + ((floorY + h * 0.08 - ceilingH * 1.14) * (r + 1)) / (rows + 1);
                    return <line key={`bl-${r}-${c}`} x1={x} y1={yTop} x2={x} y2={yBot} stroke={m.wallLine} strokeWidth={1.6} />;
                  })}
                  {Array.from({ length: rightCols }, (__, c) => {
                    const f = (c + (r % 2) * 0.5) / rightCols;
                    if (f <= 0 || f >= 1) return null;
                    const x = cornerX + f * (w - cornerX);
                    const y0 = ceilingH + (ceilingH * 1.18 - ceilingH) * f;
                    const dy = floorY - ceilingH + f * h * 0.1;
                    return <line key={`brv-${r}-${c}`} x1={x} y1={y0 + (dy * r) / (rows + 1)} x2={x} y2={y0 + (dy * (r + 1)) / (rows + 1)} stroke={m.wallLine} strokeWidth={1.6} />;
                  })}
                </g>
              );
            })
          : wallPattern === "wood"
          ? Array.from({ length: 14 }, (_, r) => {
              const u = (r + 1) / 15;
              const yL = ceilingH * 1.14 + (floorY + h * 0.08 - ceilingH * 1.14) * u;
              const yC = ceilingH + (floorY - ceilingH) * u;
              const yR = ceilingH * 1.18 + (floorY + h * 0.1 - ceilingH * 1.18) * u;
              return <polyline key={`wd-${r}`} points={`0,${yL} ${cornerX},${yC} ${w},${yR}`} fill="none" stroke={m.wallLine} strokeWidth={2.2} />;
            })
          : null}

        {/* Mid-wall dado stripe / trim + corner line */}
        <polyline
          points={`0,${floorY * 0.62} ${cornerX},${floorY * 0.58} ${w},${floorY * 0.63}`}
          fill="none"
          stroke={m.trim}
          strokeWidth={6}
          opacity={0.55}
        />
        <line x1={cornerX} y1={ceilingH} x2={cornerX} y2={floorY} stroke={T.ink} strokeWidth={2.5} opacity={0.35} />

        {/* Floor */}
        <polygon points={`0,${floorY + h * 0.08} ${cornerX},${floorY} ${w},${floorY + h * 0.1} ${w},${h} 0,${h}`} fill={`url(#fl-${uid})`} />
        {Array.from({ length: 8 }, (_, i) => {
          const u = (i + 1) / 8;
          const yL = floorY + h * 0.08 + (h - floorY - h * 0.08) * u;
          const yC = floorY + (h - floorY) * u * 0.92;
          const yR = floorY + h * 0.1 + (h - floorY - h * 0.1) * u;
          return <polyline key={`fg-${i}`} points={`0,${yL} ${cornerX},${yC} ${w},${yR}`} fill="none" stroke={m.floorLine} strokeWidth={2} />;
        })}
        {Array.from({ length: 12 }, (_, i) => {
          const xTop = (w * i) / 11;
          const xBot = xTop + (xTop - cornerX) * 0.45;
          return <line key={`fv-${i}`} x1={xTop} y1={floorY} x2={xBot} y2={h} stroke={m.floorLine} strokeWidth={2} />;
        })}

        {/* Wall-floor corner baseboard shadow */}
        <polyline points={`0,${floorY + h * 0.08} ${cornerX},${floorY} ${w},${floorY + h * 0.1}`} fill="none" stroke={T.ink} strokeWidth={4} opacity={0.45} />
      </svg>

      {texture ? (
        <Img
          src={staticFile("diorama/wall_grain.jpg")}
          style={{ position: "absolute", inset: 0, width: "100%", height: "100%", objectFit: "cover", opacity: 0.12, mixBlendMode: "overlay", pointerEvents: "none" }}
        />
      ) : null}
      <div style={{ position: "absolute", inset: 0, background: m.ambientWash, pointerEvents: "none" }} />
    </div>
  );
};

/** Diagonal window / doorway volumetric light shaft cutting across a room. */
export const LightShaft: React.FC<{
  x: number;
  y: number;
  angle?: number;
  width?: number;
  length?: number;
  color?: string;
  opacity?: number;
  t?: number;
}> = ({ x, y, angle = 22, width = 340, length = 1400, color = "#ffd34d", opacity = 0.38, t = 0 }) => {
  const { s } = useSec();
  const uid = React.useId().replace(/:/g, "");
  const pop = interpolate(s, [t, t + 0.35], [0, 1], clamp);
  const shimmer = 0.94 + 0.06 * Math.sin(s * 1.4 + x * 0.01);
  if (pop <= 0) return null;

  return (
    <div style={{ position: "absolute", left: x, top: y, transform: `rotate(${angle}deg)`, transformOrigin: "0 0", pointerEvents: "none", opacity: opacity * pop * shimmer }}>
      <svg width={length} height={width * 1.6} style={{ overflow: "visible" }}>
        <defs>
          <linearGradient id={`ls-${uid}`} x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stopColor={color} stopOpacity="0.9" />
            <stop offset="65%" stopColor={color} stopOpacity="0.45" />
            <stop offset="100%" stopColor={color} stopOpacity="0" />
          </linearGradient>
        </defs>
        <polygon points={`0,${width * 0.2} ${length},0 ${length},${width * 1.5} 0,${width * 0.95}`} fill={`url(#ls-${uid})`} />
      </svg>
    </div>
  );
};

/** Radial practical light pool (wall sconce, red alarm, screen glow, desk lamp). */
export const PracticalGlow: React.FC<{
  x: number;
  y: number;
  r?: number;
  color?: string;
  intensity?: number;
  pulseSpeed?: number;
  t?: number;
}> = ({ x, y, r = 380, color = "#ffb85c", intensity = 0.52, pulseSpeed = 0, t = 0 }) => {
  const { s } = useSec();
  const on = interpolate(s, [t, t + 0.25], [0, 1], clamp);
  const pulse = pulseSpeed > 0 ? 0.8 + 0.2 * Math.sin(s * pulseSpeed) : 1;
  if (on <= 0) return null;
  return (
    <div
      style={{
        position: "absolute",
        left: x - r,
        top: y - r,
        width: r * 2,
        height: r * 2,
        borderRadius: "50%",
        background: `radial-gradient(circle, ${color} 0%, ${color}66 36%, transparent 72%)`,
        opacity: intensity * on * pulse,
        pointerEvents: "none",
        mixBlendMode: "screen",
      }}
    />
  );
};

/** Screen-space cinematic vignette & edge contrast polish. */
export const AtmosphereOverlay: React.FC<{ vignette?: number }> = ({ vignette = 0.45 }) => (
  <AbsoluteFill
    style={{
      pointerEvents: "none",
      background: `radial-gradient(ellipse 78% 72% at 50% 48%, rgba(0,0,0,0) 46%, rgba(4,8,24,${vignette}) 100%)`,
    }}
  />
);

/** Office / building window showing day, twilight, or night city skyline. */
export const WindowSkyline: React.FC<{
  x: number;
  y: number;
  w: number;
  h: number;
  timeOfDay?: "day" | "twilight" | "night";
}> = ({ x, y, w, h, timeOfDay = "day" }) => {
  const skyTop = timeOfDay === "day" ? "#3b82f6" : timeOfDay === "twilight" ? "#1e1b4b" : "#071130";
  const skyBot = timeOfDay === "day" ? "#93c5fd" : timeOfDay === "twilight" ? "#f97316" : "#1e3a8a";
  const bldCol = timeOfDay === "day" ? "#60a5fa" : "#0f172a";
  const uid = React.useId().replace(/:/g, "");

  return (
    <svg width={w} height={h} style={{ position: "absolute", left: x, top: y, overflow: "hidden" }}>
      <defs>
        <linearGradient id={`sky-${uid}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={skyTop} />
          <stop offset="100%" stopColor={skyBot} />
        </linearGradient>
      </defs>
      <rect width={w} height={h} rx={6} fill={`url(#sky-${uid})`} stroke={T.ink} strokeWidth={T.stroke.prop} />
      {[0.08, 0.24, 0.42, 0.62, 0.78].map((bx, i) => {
        const bw = w * (0.14 + (i % 2) * 0.04);
        const bh = h * (0.45 + ((i * 19) % 35) / 100);
        return (
          <g key={i}>
            <rect x={bx * w} y={h - bh} width={bw} height={bh} fill={bldCol} opacity={0.85} stroke={T.ink} strokeWidth={2} />
            {timeOfDay !== "day"
              ? Array.from({ length: 6 }, (_, wy) => (
                  <rect
                    key={wy}
                    x={bx * w + bw * 0.2}
                    y={h - bh + 18 + wy * 26}
                    width={bw * 0.6}
                    height={10}
                    fill="#fbbf24"
                    opacity={random(`win${i}-${wy}`) > 0.45 ? 0.75 : 0.15}
                  />
                ))
              : null}
          </g>
        );
      })}
      {/* Window mullions */}
      <line x1={w * 0.5} y1={0} x2={w * 0.5} y2={h} stroke={T.ink} strokeWidth={4} />
      <line x1={0} y1={h * 0.5} x2={w} y2={h * 0.5} stroke={T.ink} strokeWidth={3} />
    </svg>
  );
};

// ================= ROUND-HEAD STICK CHARACTER RIG =================
export type CharacterMood = "neutral" | "fakeSmile" | "smug" | "shocked" | "stressed" | "chill" | "deadpan" | "evilGrin" | "sad";
export type CharacterPose = "stand" | "sit" | "feetUp" | "lean" | "peek" | "walk";
export type ArmPose = "idle" | "bothUp" | "raiseR" | "raiseL" | "reachR" | "holdPhone" | "pointR";
export type HairStyle = "parted" | "slick" | "bob" | "spiky" | "none";

export const DioramaCharacter: React.FC<{
  x: number;
  y: number;
  scale?: number;
  flip?: boolean;
  t?: number;
  skinColor?: string;
  shirtColor?: string;
  tieColor?: string;
  suit?: boolean;
  hairStyle?: HairStyle;
  hairColor?: string;
  badge?: boolean;
  glasses?: boolean;
  sunglasses?: boolean;
  mood?: CharacterMood;
  pose?: CharacterPose;
  armPose?: ArmPose;
  armProgress?: number;
  propInHand?: "none" | "key" | "phone" | "mug";
  lookX?: number;
  lookY?: number;
  sweat?: boolean;
  blush?: boolean;
  sirenHat?: boolean;
  headTilt?: number;
  squashY?: number;
  shadow?: boolean;
  chair?: boolean;
}> = ({
  x,
  y,
  scale = 1,
  flip = false,
  t = 0,
  skinColor = T.skin.fair,
  shirtColor = T.outfit.workerShirt,
  tieColor = T.outfit.workerTie,
  suit = false,
  hairStyle = "parted",
  hairColor = "#242936",
  badge = false,
  glasses = false,
  sunglasses = false,
  mood = "neutral",
  pose = "stand",
  armPose = "idle",
  armProgress = 1,
  propInHand = "none",
  lookX = 0,
  lookY = 0,
  sweat = false,
  blush = false,
  sirenHat = false,
  headTilt = 0,
  squashY = 1,
  shadow = true,
  chair,
}) => {
  const { s } = useSec();
  const pop = usePop(t);
  const uid = React.useId().replace(/:/g, "");
  if (pop <= 0) return null;
  const showChair = chair ?? (pose === "sit" || pose === "feetUp");

  const breathe = Math.sin(s * 2.6 + x * 0.01) * 2.4;
  const walkSwing = pose === "walk" ? Math.sin(s * 10) * 22 : 0;
  const blink = (s + x * 0.007) % 3.8 > 3.68;
  const headR = 54;
  const headY = -126 + breathe * 0.6 + (pose === "lean" ? 12 : 0);
  const headX = pose === "lean" ? 18 : 0;
  const ap = Math.max(0, Math.min(1, armProgress));

  // Articulated arm targets [elbowX, elbowY, handX, handY]
  const idleL: [number, number, number, number] = [-48 - walkSwing * 0.5, -8, -34 - walkSwing * 0.4, 24];
  const idleR: [number, number, number, number] = [48 + walkSwing * 0.5, -8, 34 + walkSwing * 0.4, 24];
  const lerpArm = (a: [number, number, number, number], b: [number, number, number, number]): [number, number, number, number] => [
    a[0] + (b[0] - a[0]) * ap,
    a[1] + (b[1] - a[1]) * ap,
    a[2] + (b[2] - a[2]) * ap,
    a[3] + (b[3] - a[3]) * ap,
  ];

  let armL = idleL;
  let armR = idleR;
  if (pose === "feetUp") {
    armL = [-58, -10, -28, 6];
    armR = [54, -10, 28, 6];
  } else if (pose === "peek") {
    armL = [-46, -10, -22, 8];
    armR = [54, -22, 62, 2];
  }
  if (armPose === "bothUp") {
    armL = lerpArm(idleL, [-78, -68, -96, -126]);
    armR = lerpArm(idleR, [78, -68, 96, -126]);
  } else if (armPose === "raiseR") {
    armR = lerpArm(idleR, [74, -42, 108, -74]);
  } else if (armPose === "raiseL") {
    armL = lerpArm(idleL, [-74, -42, -108, -74]);
  } else if (armPose === "reachR" || armPose === "pointR") {
    armR = lerpArm(idleR, [72, -34, 118, -38]);
  } else if (armPose === "holdPhone") {
    armR = lerpArm(idleR, [62, -24, 86, -68]);
  }

  return (
    <g transform={`translate(${x}, ${y}) scale(${(flip ? -1 : 1) * scale * pop}, ${scale * pop * squashY})`}>
      {/* Contact shadow */}
      {shadow ? <ellipse cx={0} cy={136} rx={58} ry={16} fill="rgba(6,12,32,0.32)" /> : null}

      {/* Optional 2.5D Office Swivel Chair behind sitting/reclining character */}
      {showChair ? (
        <g>
          <rect x={-5} y={48} width={10} height={62} fill="#334155" stroke={T.ink} strokeWidth={3} />
          <path d="M 0,108 L -42,126 M 0,108 L 42,126 M 0,108 L 0,130" stroke={T.ink} strokeWidth={5} strokeLinecap="round" />
          <circle cx={-42} cy={128} r={6} fill={T.ink} />
          <circle cx={42} cy={128} r={6} fill={T.ink} />
          <circle cx={0} cy={132} r={6} fill={T.ink} />
          <rect x={-46} y={-82} width={92} height={116} rx={16} fill="#334155" stroke={T.ink} strokeWidth={T.stroke.prop} />
          <rect x={-52} y={32} width={104} height={22} rx={8} fill="#475569" stroke={T.ink} strokeWidth={T.stroke.prop} />
        </g>
      ) : null}

      {/* Legs */}
      {pose === "feetUp" ? (
        <g stroke={T.ink} strokeWidth={T.stroke.limb} strokeLinecap="round">
          <path d="M -14,32 L -75,18 L -115,-8" fill="none" />
          <path d="M 14,32 L -45,24 L -95,4" fill="none" />
          <ellipse cx={-122} cy={-12} rx={18} ry={10} fill="#4a3121" stroke={T.ink} strokeWidth={3.5} />
          <ellipse cx={-102} cy={2} rx={18} ry={10} fill="#4a3121" stroke={T.ink} strokeWidth={3.5} />
        </g>
      ) : pose === "sit" ? (
        <g stroke={T.ink} strokeWidth={T.stroke.limb} strokeLinecap="round">
          <path d="M -16,32 L -26,82 L -26,124" fill="none" />
          <path d="M 16,32 L 22,82 L 22,124" fill="none" />
          <ellipse cx={-18} cy={128} rx={16} ry={8} fill={T.ink} />
          <ellipse cx={30} cy={128} rx={16} ry={8} fill={T.ink} />
        </g>
      ) : (
        <g stroke={T.ink} strokeWidth={T.stroke.limb} strokeLinecap="round">
          <line x1={-14} y1={32} x2={-18 - walkSwing} y2={126} />
          <line x1={14} y1={32} x2={18 + walkSwing} y2={126} />
          <ellipse cx={-12 - walkSwing} cy={130} rx={15} ry={7} fill={T.ink} />
          <ellipse cx={24 + walkSwing} cy={130} rx={15} ry={7} fill={T.ink} />
        </g>
      )}

      {/* Torso */}
      <g transform={`translate(${pose === "lean" ? 8 : 0}, ${breathe * 0.4})`}>
        <rect x={-38} y={-68} width={76} height={106} rx={36} fill={shirtColor} stroke={T.ink} strokeWidth={T.stroke.hero} />
        {/* Cel shading crescent */}
        <path d="M 10,-65 A 36 36 0 0 1 36,-32 L 36,12 A 36 36 0 0 1 10,36 L 18,-65 Z" fill="rgba(0,0,0,0.16)" />

        {/* Suit lapels or shirt collar + tie */}
        {suit ? (
          <>
            <polygon points="-16,-68 0,-28 16,-68" fill="#ffffff" stroke={T.ink} strokeWidth={2.5} />
            <polygon points="-5,-64 5,-64 8,-14 0,-4 -8,-14" fill={tieColor} stroke={T.ink} strokeWidth={2.2} />
            <polygon points="-24,-66 -6,-26 -18,-18 -34,-50" fill="#283a63" stroke={T.ink} strokeWidth={2.4} />
            <polygon points="24,-66 6,-26 18,-18 34,-50" fill="#283a63" stroke={T.ink} strokeWidth={2.4} />
            <polygon points="14,-36 28,-36 24,-28 16,-28" fill="#ffffff" stroke={T.ink} strokeWidth={1.8} />
          </>
        ) : tieColor ? (
          <>
            <polygon points="-14,-68 0,-48 14,-68" fill="#e8f1fa" stroke={T.ink} strokeWidth={2.2} />
            <polygon points="-4,-56 4,-56 7,-12 0,-2 -7,-12" fill={tieColor} stroke={T.ink} strokeWidth={2} />
          </>
        ) : null}

        {badge ? (
          <g transform="translate(15, -24)">
            <rect x={0} y={0} width={18} height={24} rx={3} fill="#ffffff" stroke={T.ink} strokeWidth={2} />
            <rect x={3} y={4} width={12} height={7} fill="#93c5fd" />
            <line x1={3} y1={16} x2={15} y2={16} stroke={T.ink} strokeWidth={2} />
          </g>
        ) : null}

        {/* Articulated Arms + Optional Hand Props */}
        <g stroke={T.ink} strokeWidth={T.stroke.limb} strokeLinecap="round" fill="none">
          <path d={`M -34,-42 L ${armL[0]},${armL[1]} L ${armL[2]},${armL[3]}`} />
          <path d={`M 34,-42 L ${armR[0]},${armR[1]} L ${armR[2]},${armR[3]}`} />
          <circle cx={armL[2]} cy={armL[3]} r={7} fill={skinColor} stroke={T.ink} strokeWidth={3} />
          <circle cx={armR[2]} cy={armR[3]} r={7} fill={skinColor} stroke={T.ink} strokeWidth={3} />
        </g>

        {propInHand === "key" ? (
          <g transform={`translate(${armR[2]}, ${armR[3] + 6}) rotate(${Math.sin(s * 4.2) * 8})`}>
            <circle cx={0} cy={8} r={7} fill="none" stroke="#f59e0b" strokeWidth={3} />
            <rect x={-12} y={14} width={24} height={64} rx={4} fill="#e63946" stroke={T.ink} strokeWidth={2.8} />
            <text
              x={0}
              y={46}
              textAnchor="middle"
              fill="#ffffff"
              fontSize={10}
              fontWeight={900}
              fontFamily={T.font.sans}
              transform="rotate(-90 0 46)"
            >
              STORAGE
            </text>
          </g>
        ) : propInHand === "phone" ? (
          <g transform={`translate(${armR[2] - 10}, ${armR[3] - 28}) rotate(10)`}>
            <rect x={0} y={0} width={28} height={48} rx={5} fill="#0f172a" stroke={T.ink} strokeWidth={2.8} />
            <rect x={3} y={5} width={22} height={36} rx={2} fill="#38bdf8" />
            <circle cx={14} cy={14} r={5} fill="#fde047" />
            <rect x={3} y={28} width={22} height={13} fill="#f59e0b" />
          </g>
        ) : propInHand === "mug" ? (
          <g transform={`translate(${armR[2] - 8}, ${armR[3] - 12})`}>
            <rect x={0} y={0} width={22} height={24} rx={3} fill="#f8fafc" stroke={T.ink} strokeWidth={2.5} />
          </g>
        ) : null}
      </g>

      {/* Head */}
      <g transform={`translate(${headX}, ${headY}) rotate(${headTilt})`}>
        {sirenHat ? (
          <g transform="translate(0, -56)">
            <rect x={-12} y={0} width={24} height={10} rx={3} fill="#475569" stroke={T.ink} strokeWidth={2.5} />
            <circle cx={0} cy={-6} r={11} fill={T.alert.red} stroke={T.ink} strokeWidth={2.5} />
            <circle cx={0} cy={-6} r={22} fill={T.alert.red} opacity={0.28 + 0.16 * Math.sin(s * 10)} />
          </g>
        ) : null}

        <defs>
          <clipPath id={`hc-${uid}`}>
            <circle r={headR} />
          </clipPath>
        </defs>
        <g clipPath={`url(#hc-${uid})`}>
          <circle r={headR} fill={skinColor} />
          {/* Side cel-shadow crescent */}
          <path d={`M ${headR * 0.35},${-headR} A ${headR} ${headR} 0 0 1 ${headR * 0.35},${headR} L ${headR},${headR} L ${headR},${-headR} Z`} fill={T.skin.shadow} />
          {/* Hair */}
          {hairStyle === "parted" ? (
            <>
              <path d={`M ${-headR},-18 Q -8,-58 ${headR},-14 L ${headR},${-headR} L ${-headR},${-headR} Z`} fill={hairColor} />
              <path d={`M -28,-32 Q 6,-42 32,-26`} fill="none" stroke="rgba(255,255,255,0.22)" strokeWidth={3.5} strokeLinecap="round" />
            </>
          ) : hairStyle === "slick" ? (
            <>
              <path d={`M ${-headR},-14 Q 0,-46 ${headR},-16 L ${headR},${-headR} L ${-headR},${-headR} Z`} fill={hairColor} />
              <path d={`M -34,-26 Q 0,-40 34,-24`} fill="none" stroke="rgba(255,255,255,0.3)" strokeWidth={4} strokeLinecap="round" />
            </>
          ) : hairStyle === "bob" ? (
            <path d={`M ${-headR},-8 Q 0,-50 ${headR},-8 L ${headR},${-headR} L ${-headR},${-headR} Z`} fill={hairColor} />
          ) : hairStyle === "spiky" ? (
            <path d={`M ${-headR},-14 L -26,-44 L -6,-32 L 10,-48 L 28,-30 L ${headR},-16 L ${headR},${-headR} L ${-headR},${-headR} Z`} fill={hairColor} />
          ) : null}
        </g>
        <circle r={headR} fill="none" stroke={T.ink} strokeWidth={T.stroke.hero} />

        {/* Blush */}
        {blush ? (
          <>
            <ellipse cx={-28} cy={8} rx={9} ry={5} fill="#fb7185" opacity={0.45} />
            <ellipse cx={28} cy={8} rx={9} ry={5} fill="#fb7185" opacity={0.45} />
          </>
        ) : null}

        {/* Sweat drop */}
        {sweat ? (
          <path d="M -36,-22 Q -44,-8 -36,-2 Q -28,-8 -36,-22 Z" fill="#60a5fa" stroke={T.ink} strokeWidth={2} />
        ) : null}

        {/* Eyes + Brows */}
        {sunglasses ? (
          <g transform="translate(0, -6)">
            <rect x={-36} y={-10} width={30} height={20} rx={8} fill="#0f172a" stroke={T.ink} strokeWidth={3} />
            <rect x={6} y={-10} width={30} height={20} rx={8} fill="#0f172a" stroke={T.ink} strokeWidth={3} />
            <line x1={-6} y1={-4} x2={6} y2={-4} stroke={T.ink} strokeWidth={3.5} />
            <line x1={-30} y1={-5} x2={-18} y2={4} stroke="rgba(255,255,255,0.35)" strokeWidth={2.5} strokeLinecap="round" />
            <line x1={12} y1={-5} x2={24} y2={4} stroke="rgba(255,255,255,0.35)" strokeWidth={2.5} strokeLinecap="round" />
          </g>
        ) : mood === "fakeSmile" || mood === "chill" ? (
          <g stroke={T.ink} strokeWidth={4} strokeLinecap="round" fill="none">
            <path d="M -28,-6 Q -18,-15 -8,-6" />
            <path d="M 8,-6 Q 18,-15 28,-6" />
            <path d="M -30,-22 Q -18,-27 -8,-21" strokeWidth={3} />
            <path d="M 8,-21 Q 18,-27 30,-22" strokeWidth={3} />
          </g>
        ) : blink ? (
          <g stroke={T.ink} strokeWidth={3.5} strokeLinecap="round">
            <line x1={-28} y1={-4} x2={-8} y2={-4} />
            <line x1={8} y1={-4} x2={28} y2={-4} />
          </g>
        ) : (
          <g>
            {/* Brows */}
            <path
              d={
                mood === "stressed" || mood === "sad"
                  ? "M -30,-16 Q -18,-24 -8,-22 M 8,-22 Q 18,-24 30,-16"
                  : mood === "smug" || mood === "evilGrin"
                  ? "M -30,-22 Q -18,-28 -8,-20 M 8,-20 Q 18,-28 30,-22"
                  : "M -29,-21 Q -18,-25 -8,-21 M 8,-21 Q 18,-25 29,-21"
              }
              fill="none"
              stroke={T.ink}
              strokeWidth={3.2}
              strokeLinecap="round"
            />
            {/* Eye whites */}
            {[-18, 18].map((ex) => (
              <g key={ex} transform={`translate(${ex}, -4)`}>
                <ellipse
                  rx={mood === "shocked" || mood === "stressed" ? 13 : 10}
                  ry={mood === "deadpan" ? 6 : mood === "shocked" || mood === "stressed" ? 14 : 11}
                  fill="#ffffff"
                  stroke={T.ink}
                  strokeWidth={2.8}
                />
                {mood === "deadpan" ? (
                  <line x1={-11} y1={-5} x2={11} y2={-5} stroke={T.ink} strokeWidth={3} />
                ) : null}
                <circle cx={lookX * 4} cy={lookY * 4} r={mood === "shocked" ? 3.5 : 4.2} fill={T.ink} />
              </g>
            ))}
            {glasses ? (
              <g fill="none" stroke={T.ink} strokeWidth={2.8}>
                <rect x={-32} y={-16} width={28} height={22} rx={5} />
                <rect x={4} y={-16} width={28} height={22} rx={5} />
                <line x1={-4} y1={-6} x2={4} y2={-6} />
              </g>
            ) : null}
          </g>
        )}

        {/* Mouth */}
        {mood === "fakeSmile" || mood === "evilGrin" ? (
          <g transform="translate(0, 22)">
            <rect x={-20} y={-10} width={40} height={20} rx={9} fill="#ffffff" stroke={T.ink} strokeWidth={3} />
            <line x1={-20} y1={0} x2={20} y2={0} stroke={T.ink} strokeWidth={2.2} />
            <line x1={-8} y1={-10} x2={-8} y2={10} stroke={T.ink} strokeWidth={2} />
            <line x1={8} y1={-10} x2={8} y2={10} stroke={T.ink} strokeWidth={2} />
          </g>
        ) : mood === "shocked" ? (
          <ellipse cx={0} cy={22} rx={11} ry={14} fill="#3f1d28" stroke={T.ink} strokeWidth={3} />
        ) : mood === "stressed" || mood === "sad" ? (
          <path d="M -14,25 Q 0,16 14,25" fill="none" stroke={T.ink} strokeWidth={3.5} strokeLinecap="round" />
        ) : mood === "chill" || mood === "smug" ? (
          <path d="M -14,18 Q 0,28 14,18" fill="none" stroke={T.ink} strokeWidth={3.5} strokeLinecap="round" />
        ) : mood === "deadpan" ? (
          <line x1={-12} y1={22} x2={12} y2={22} stroke={T.ink} strokeWidth={3.5} strokeLinecap="round" />
        ) : (
          <path d="M -11,20 Q 0,25 11,20" fill="none" stroke={T.ink} strokeWidth={3.2} strokeLinecap="round" />
        )}
      </g>
    </g>
  );
};

// ================= DIORAMA SET PROPS =================
/** 2.5D doorway with frosted/view glass window, taped sign, push plate, and swinging door. */
export const Doorway: React.FC<{
  x: number;
  y: number;
  w?: number;
  h?: number;
  open?: number;
  doorColor?: string;
  signText?: string;
  signSub?: string;
  windowContent?: React.ReactNode;
}> = ({ x, y, w = 280, h = 560, open = 0, doorColor = "#8cb2d9", signText, signSub, windowContent }) => {
  const leafScaleX = Math.max(0.18, 1 - open * 0.72);
  const skewY = open * -12;

  return (
    <div style={{ position: "absolute", left: x, top: y, width: w, height: h }}>
      {/* Outer door frame */}
      <div
        style={{
          position: "absolute",
          inset: 0,
          background: "#0d1b38",
          border: `${T.stroke.hero}px solid ${T.ink}`,
          boxShadow: "0 14px 30px rgba(0,0,0,0.35)",
          overflow: "hidden",
        }}
      >
        {windowContent}
      </div>

      {/* Swinging door leaf */}
      <div
        style={{
          position: "absolute",
          inset: 10,
          background: doorColor,
          border: `${T.stroke.prop}px solid ${T.ink}`,
          transformOrigin: "left center",
          transform: `scaleX(${leafScaleX}) skewY(${skewY}deg)`,
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          paddingTop: 34,
        }}
      >
        {/* Door window */}
        <div
          style={{
            width: w * 0.44,
            height: h * 0.24,
            background: "rgba(186, 224, 245, 0.45)",
            border: `3px solid ${T.ink}`,
            overflow: "hidden",
            position: "relative",
          }}
        >
          {windowContent}
        </div>

        {/* Taped sign */}
        {signText ? (
          <div
            style={{
              marginTop: 28,
              width: "92%",
              background: T.alert.paper,
              border: `2.5px solid ${T.ink}`,
              padding: "10px 8px",
              textAlign: "center",
              boxShadow: "0 4px 10px rgba(0,0,0,0.22)",
              position: "relative",
            }}
          >
            <div style={{ position: "absolute", left: -12, top: 8, width: 28, height: 10, background: T.alert.tape, transform: "rotate(-28deg)", opacity: 0.9 }} />
            <div style={{ position: "absolute", right: -12, top: 8, width: 28, height: 10, background: T.alert.tape, transform: "rotate(28deg)", opacity: 0.9 }} />
            <div style={{ fontFamily: T.font.sign, fontWeight: 900, fontSize: 20, color: "#1d4ed8", lineHeight: 1.1 }}>{signText}</div>
            {signSub ? <div style={{ fontFamily: T.font.sans, fontWeight: 800, fontSize: 16, color: T.alert.red, marginTop: 2 }}>{signSub}</div> : null}
          </div>
        ) : null}

        {/* Brass mail slot & handle */}
        <div style={{ marginTop: 22, width: 90, height: 18, background: "#d99b26", border: `2.5px solid ${T.ink}` }} />
        <div style={{ position: "absolute", right: 18, top: "54%", width: 34, height: 10, borderRadius: 5, background: "#cbd5e1", border: `2px solid ${T.ink}` }} />
      </div>
    </div>
  );
};

/** 2.5D angled desk with optional taped-out missing equipment, cobwebbed tray, coffee rings, or mug. */
export const DeskProp: React.FC<{
  x: number;
  y: number;
  w?: number;
  h?: number;
  topColor?: string;
  bodyColor?: string;
  emptyTaped?: boolean;
  trayLabel?: string;
  cobweb?: boolean;
  mugName?: string;
  coffeeRings?: number;
}> = ({
  x,
  y,
  w = 420,
  h = 210,
  topColor = "#cbd5e1",
  bodyColor = "#64748b",
  emptyTaped = false,
  trayLabel,
  cobweb = false,
  mugName,
  coffeeRings = 0,
}) => (
  <svg width={w + 40} height={h + 80} style={{ position: "absolute", left: x, top: y, overflow: "visible" }}>
    {/* Floor shadow */}
    <polygon points={`20,${h + 46} ${w + 26},${h + 46} ${w + 10},${h + 70} 4,${h + 70}`} fill="rgba(6,12,32,0.28)" />
    {/* Desk legs & drawers */}
    <rect x={28} y={76} width={20} height={h - 24} fill="#334155" stroke={T.ink} strokeWidth={T.stroke.prop} />
    <rect x={w - 110} y={76} width={116} height={h - 20} fill={bodyColor} stroke={T.ink} strokeWidth={T.stroke.prop} />
    {[0, 1, 2].map((d) => (
      <g key={d}>
        <rect x={w - 98} y={90 + d * 44} width={92} height={34} fill="#475569" stroke={T.ink} strokeWidth={2.5} />
        <line x1={w - 64} y1={107 + d * 44} x2={w - 40} y2={107 + d * 44} stroke="#cbd5e1" strokeWidth={3} strokeLinecap="round" />
      </g>
    ))}
    {/* Desk top perspective slab */}
    <polygon points={`36,10 ${w + 24},10 ${w + 4},84 0,84`} fill={topColor} stroke={T.ink} strokeWidth={T.stroke.hero} />
    <rect x={0} y={84} width={w + 4} height={18} fill={bodyColor} stroke={T.ink} strokeWidth={T.stroke.prop} />

    {/* Yellow masking-tape outlines of removed computer/keyboard */}
    {emptyTaped ? (
      <g opacity={0.85}>
        <polygon points="105,22 250,22 242,56 96,56" fill="none" stroke="#eab308" strokeWidth={5} />
        <polygon points="118,62 232,62 228,76 112,76" fill="none" stroke="#eab308" strokeWidth={4} />
        <rect x={54} y={30} width={34} height={24} fill="#fde047" stroke={T.ink} strokeWidth={1.8} />
      </g>
    ) : null}

    {/* Coffee rings left after disappearance */}
    {coffeeRings > 0
      ? Array.from({ length: coffeeRings }, (_, i) => (
          <ellipse key={i} cx={160 + i * 74} cy={46} rx={16} ry={7} fill="none" stroke="#6f4e37" strokeWidth={4} opacity={0.75} />
        ))
      : null}

    {/* Inbox tray with optional cobweb */}
    {trayLabel ? (
      <g transform={`translate(${w - 135}, 24)`}>
        <polygon points="14,0 112,0 102,40 0,40" fill="#1d4ed8" stroke={T.ink} strokeWidth={3} />
        <rect x={0} y={40} width={102} height={22} fill="#1e40af" stroke={T.ink} strokeWidth={3} />
        <text x={51} y={56} textAnchor="middle" fill="#ffffff" fontSize={13} fontWeight={800} fontFamily={T.font.sans}>
          {trayLabel}
        </text>
        {cobweb ? <Cobweb x={12} y={4} r={34} /> : null}
      </g>
    ) : null}

    {/* Personalized mug */}
    {mugName ? (
      <g transform="translate(56, 22)">
        <rect x={0} y={0} width={36} height={38} rx={4} fill="#f8fafc" stroke={T.ink} strokeWidth={2.8} />
        <path d="M 36,8 C 48,8 48,28 36,28" fill="none" stroke={T.ink} strokeWidth={3} />
        <text x={18} y={24} textAnchor="middle" fill="#1d4ed8" fontSize={11} fontWeight={900} fontFamily={T.font.sans}>
          {mugName}
        </text>
      </g>
    ) : null}
  </svg>
);

/** Cobweb SVG helper for unused trays/mailboxes. */
export const Cobweb: React.FC<{ x: number; y: number; r?: number }> = ({ x, y, r = 36 }) => (
  <g transform={`translate(${x}, ${y})`} stroke="rgba(255,255,255,0.82)" strokeWidth={1.6} fill="none">
    {[0, 0.35, 0.7, 1.05, 1.4].map((ang, i) => (
      <line key={i} x1={0} y1={0} x2={Math.cos(ang) * r} y2={Math.sin(ang) * r} />
    ))}
    {[0.4, 0.7, 1.0].map((fr, i) => (
      <path key={i} d={`M ${r * fr},0 Q ${r * fr * 0.7},${r * fr * 0.7} 0,${r * fr}`} />
    ))}
  </g>
);

/** Ticking red-rimmed office wall clock. */
export const WallClock: React.FC<{ x: number; y: number; r?: number; speed?: number; t?: number }> = ({
  x,
  y,
  r = 68,
  speed = 1,
  t = 0,
}) => {
  const { s } = useSec();
  const pop = usePop(t);
  if (pop <= 0) return null;
  const secStep = Math.floor(s * speed);
  const secAng = secStep * 6;
  const minAng = (s * speed * 0.6) % 360;

  return (
    <svg width={r * 2.3} height={r * 2.3} style={{ position: "absolute", left: x - r * 1.15, top: y - r * 1.15, overflow: "visible" }}>
      <g transform={`translate(${r * 1.15}, ${r * 1.15}) scale(${pop})`}>
        <circle cx={4} cy={6} r={r} fill="rgba(0,0,0,0.22)" />
        <circle r={r} fill="#dc2626" stroke={T.ink} strokeWidth={4} />
        <circle r={r * 0.84} fill="#f8fafc" stroke={T.ink} strokeWidth={2.5} />
        {Array.from({ length: 12 }, (_, i) => {
          const a = (i * 30 * Math.PI) / 180;
          return (
            <line
              key={i}
              x1={Math.sin(a) * r * 0.64}
              y1={-Math.cos(a) * r * 0.64}
              x2={Math.sin(a) * r * 0.76}
              y2={-Math.cos(a) * r * 0.76}
              stroke={T.ink}
              strokeWidth={i % 3 === 0 ? 3.5 : 2}
              strokeLinecap="round"
            />
          );
        })}
        <line x1={0} y1={0} x2={0} y2={-r * 0.45} stroke={T.ink} strokeWidth={4.5} strokeLinecap="round" transform="rotate(-85)" />
        <line x1={0} y1={0} x2={0} y2={-r * 0.62} stroke={T.ink} strokeWidth={3.5} strokeLinecap="round" transform={`rotate(${minAng})`} />
        <line x1={0} y1={10} x2={0} y2={-r * 0.7} stroke="#dc2626" strokeWidth={2.2} strokeLinecap="round" transform={`rotate(${secAng})`} />
        <circle r={5} fill={T.ink} />
      </g>
    </svg>
  );
};

/** Pin-hung wall calendar for passage-of-time match cuts. */
export const WallCalendar: React.FC<{ x: number; y: number; month: string; dayName: string; dayNum: string | number; scale?: number }> = ({
  x,
  y,
  month,
  dayName,
  dayNum,
  scale = 1,
}) => (
  <div
    style={{
      position: "absolute",
      left: x,
      top: y,
      width: 148,
      background: "#ffffff",
      border: `3.5px solid ${T.ink}`,
      boxShadow: "4px 8px 18px rgba(0,0,0,0.3)",
      transform: `translate(-50%, -50%) scale(${scale})`,
      textAlign: "center",
      overflow: "hidden",
    }}
  >
    <div style={{ background: "#e63946", color: "#ffffff", fontFamily: T.font.sans, fontWeight: 900, fontSize: 22, padding: "4px 0", borderBottom: `3px solid ${T.ink}` }}>
      {month}
    </div>
    <div style={{ fontFamily: T.font.sans, fontWeight: 900, fontSize: 20, color: "#e63946", marginTop: 8 }}>{dayName}</div>
    <div style={{ fontFamily: T.font.sans, fontWeight: 900, fontSize: 58, color: T.ink, lineHeight: 1.05, paddingBottom: 10 }}>{dayNum}</div>
  </div>
);

/** Hallway wall sconce with warm amber downward cone glow. */
export const WallSconce: React.FC<{ x: number; y: number; scale?: number }> = ({ x, y, scale = 1 }) => (
  <div style={{ position: "absolute", left: x, top: y, transform: `translate(-50%, -50%) scale(${scale})`, pointerEvents: "none" }}>
    <PracticalGlow x={0} y={24} r={260} color="#ffb347" intensity={0.62} />
    <svg width={90} height={80} style={{ position: "relative", left: -45, top: -40, overflow: "visible" }}>
      <polygon points="24,18 66,18 76,52 14,52" fill="#f3d299" stroke={T.ink} strokeWidth={3.5} />
      <ellipse cx={45} cy={52} rx={31} ry={9} fill="#fff3cc" stroke={T.ink} strokeWidth={3} />
    </svg>
  </div>
);

/** Interactive electrical breaker panel with labeled switches that physically flip OFF. */
export const BreakerPanel: React.FC<{
  x: number;
  y: number;
  title?: string;
  switches: { label: string; offAt?: number }[];
  scale?: number;
}> = ({ x, y, title = "SYSTEM PANEL", switches, scale = 1 }) => {
  const { s } = useSec();
  return (
    <div
      style={{
        position: "absolute",
        left: x,
        top: y,
        width: 280,
        background: "#1e293b",
        border: `4px solid ${T.ink}`,
        padding: 14,
        boxShadow: "0 14px 28px rgba(0,0,0,0.45)",
        transform: `translate(-50%, -50%) scale(${scale})`,
      }}
    >
      <div style={{ fontFamily: T.font.mono, fontWeight: 700, fontSize: 15, color: "#fbbf24", textAlign: "center", marginBottom: 10, letterSpacing: "0.06em" }}>
        {title}
      </div>
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
        {switches.map((sw, i) => {
          const isOff = sw.offAt !== undefined && s >= sw.offAt;
          return (
            <div key={i} style={{ background: "#0f172a", border: `2px solid ${T.ink}`, padding: "8px 6px", display: "flex", flexDirection: "column", alignItems: "center" }}>
              <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 6 }}>
                <div style={{ width: 10, height: 10, borderRadius: "50%", background: isOff ? "#ef4444" : "#22c55e", boxShadow: `0 0 10px ${isOff ? "#ef4444" : "#22c55e"}` }} />
                <div style={{ width: 26, height: 14, background: isOff ? "#475569" : "#e2e8f0", border: `2px solid ${T.ink}`, transform: `translateX(${isOff ? -3 : 3}px)` }} />
              </div>
              <div style={{ background: "#facc15", color: T.ink, fontFamily: T.font.sans, fontWeight: 900, fontSize: 12, padding: "2px 6px" }}>{sw.label}</div>
            </div>
          );
        })}
      </div>
    </div>
  );
};

/** Giant foreground 2.5D emergency button with hazard ring & slam state. */
export const AlarmButton: React.FC<{
  x: number;
  y: number;
  label: string;
  sub?: string;
  pressAt?: number;
  scale?: number;
}> = ({ x, y, label, sub, pressAt, scale = 1 }) => {
  const { s } = useSec();
  const pressed = pressAt !== undefined && s >= pressAt;
  const pressDepth = pressed ? interpolate(s, [pressAt!, pressAt! + 0.1], [0, 12], clamp) : 0;

  return (
    <div style={{ position: "absolute", left: x, top: y, transform: `translate(-50%, -50%) scale(${scale})` }}>
      <PracticalGlow x={160} y={40} r={240} color="#ef4444" intensity={pressed ? 0.8 : 0.45} />
      <svg width={320} height={210} style={{ overflow: "visible" }}>
        {/* Pedestal box */}
        <polygon points="36,52 284,52 316,138 4,138" fill="#334155" stroke={T.ink} strokeWidth={T.stroke.hero} />
        <rect x={4} y={138} width={312} height={58} fill="#1e293b" stroke={T.ink} strokeWidth={T.stroke.hero} />
        {/* Plaque */}
        <rect x={48} y={146} width={224} height={42} fill="#f59e0b" stroke={T.ink} strokeWidth={3} />
        <text x={160} y={168} textAnchor="middle" fill="#b91c1c" fontSize={22} fontWeight={900} fontFamily={T.font.sign}>
          {label}
        </text>
        {sub ? (
          <text x={160} y={183} textAnchor="middle" fill="#7f1d1d" fontSize={11} fontWeight={800} fontFamily={T.font.sans}>
            {sub}
          </text>
        ) : null}
        {/* Hazard ring */}
        <ellipse cx={160} cy={90} rx={92} ry={34} fill="#eab308" stroke={T.ink} strokeWidth={4} />
        <ellipse cx={160} cy={90} rx={72} ry={24} fill="#1e293b" stroke={T.ink} strokeWidth={3} />
        {/* Glowing red dome */}
        <g transform={`translate(0, ${pressDepth})`}>
          <path d="M 104,88 C 104,22 216,22 216,88 Z" fill="#ef4444" stroke={T.ink} strokeWidth={4} />
          <ellipse cx={142} cy={54} rx={16} ry={9} fill="rgba(255,255,255,0.45)" transform="rotate(-18 142 54)" />
        </g>
      </svg>
    </div>
  );
};

/** Crisp in-world smartphone notification / empty inbox close-up. */
export const PhoneScreen: React.FC<{
  x: number;
  y: number;
  title: string;
  value: string;
  sub?: string;
  variant?: "money" | "inbox" | "alert";
  scale?: number;
  t?: number;
}> = ({ x, y, title, value, sub, variant = "money", scale = 1, t = 0 }) => {
  const pop = usePop(t);
  if (pop <= 0) return null;
  const accent = variant === "money" ? "#10b981" : variant === "alert" ? "#ef4444" : "#3b82f6";

  return (
    <div
      style={{
        position: "absolute",
        left: x,
        top: y,
        width: 220,
        height: 390,
        borderRadius: 28,
        background: "#0f172a",
        border: `5px solid ${T.ink}`,
        padding: 10,
        boxShadow: "0 20px 40px rgba(0,0,0,0.45)",
        transform: `translate(-50%, -50%) scale(${scale * pop})`,
      }}
    >
      <div style={{ width: "100%", height: "100%", borderRadius: 20, background: "#f8fafc", padding: 14, display: "flex", flexDirection: "column", justifyContent: "center", alignItems: "center", textAlign: "center", boxSizing: "border-box" }}>
        <div style={{ fontFamily: T.font.sans, fontWeight: 800, fontSize: 16, color: "#64748b", marginBottom: 10 }}>{title}</div>
        <div style={{ fontFamily: T.font.sans, fontWeight: 900, fontSize: 30, color: accent, lineHeight: 1.1 }}>{value}</div>
        {sub ? <div style={{ fontFamily: T.font.sans, fontWeight: 600, fontSize: 14, color: "#475569", marginTop: 10 }}>{sub}</div> : null}
      </div>
    </div>
  );
};

/** Sparkle glint on keys, coins, or glasses. */
export const GlintSpark: React.FC<{ x: number; y: number; t: number; size?: number; color?: string }> = ({
  x,
  y,
  t,
  size = 46,
  color = "#fff7cc",
}) => {
  const { s } = useSec();
  const p = interpolate(s, [t, t + 0.16, t + 0.36], [0, 1, 0], clamp);
  if (p <= 0) return null;
  return (
    <svg width={size * 2} height={size * 2} style={{ position: "absolute", left: x - size, top: y - size, pointerEvents: "none" }}>
      <g transform={`translate(${size}, ${size}) scale(${p}) rotate(${p * 45})`}>
        <path d={`M 0,${-size} Q 6,-6 ${size},0 Q 6,6 0,${size} Q -6,6 ${-size},0 Q -6,-6 0,${-size} Z`} fill={color} />
      </g>
    </svg>
  );
};

/** Cartoon dust puff cloud when a character lands or slams. */
export const DustPuff: React.FC<{ x: number; y: number; t: number; scale?: number }> = ({ x, y, t, scale = 1 }) => {
  const { s } = useSec();
  const p = interpolate(s, [t, t + 0.45], [0, 1], clamp);
  if (p <= 0 || p >= 1) return null;
  const op = 1 - p;
  const spread = p * 44;
  return (
    <g transform={`translate(${x}, ${y}) scale(${scale})`} opacity={op}>
      {[-1, -0.4, 0.4, 1].map((dir, i) => (
        <circle key={i} cx={dir * (28 + spread)} cy={-Math.abs(dir) * 8 - p * 12} r={18 + p * 14} fill="#e2e8f0" stroke={T.ink} strokeWidth={2} />
      ))}
    </g>
  );
};

/** Articulated foreground mallet/fist arm that raises in anticipation and slams onto AlarmButton. */
export const MalletArm: React.FC<{ x: number; y: number; slamAt: number; scale?: number }> = ({ x, y, slamAt, scale = 1 }) => {
  const { s } = useSec();
  const raise = interpolate(s, [slamAt - 0.8, slamAt - 0.16], [0, -34], { ...clamp, easing: easeInOut });
  const strike = interpolate(s, [slamAt - 0.14, slamAt], [0, 56], { ...clamp, easing: Easing.in(Easing.cubic) });
  const rebound = interpolate(s, [slamAt, slamAt + 0.25], [0, -14], { ...clamp, easing: easeOut });
  const angle = raise + strike + rebound;

  return (
    <svg width={460} height={300} style={{ position: "absolute", left: x, top: y, overflow: "visible", pointerEvents: "none" }}>
      <g transform={`scale(${scale}) rotate(${angle} 380 80)`}>
        <path d="M 420,120 L 210,36 L 96,12" stroke={T.ink} strokeWidth={22} strokeLinecap="round" fill="none" />
        <ellipse cx={86} cy={12} rx={36} ry={28} fill="#18181b" stroke={T.ink} strokeWidth={4.5} />
        <ellipse cx={120} cy={18} rx={10} ry={18} fill="#f59e0b" stroke={T.ink} strokeWidth={3} />
      </g>
    </svg>
  );
};

/** Acoustic ceiling tile that pops/spins open when a character launches through the ceiling. */
export const BreakingCeilingTile: React.FC<{ x: number; y: number; w?: number; breakAt: number }> = ({ x, y, w = 160, breakAt }) => {
  const { s } = useSec();
  const open = interpolate(s, [breakAt, breakAt + 0.22], [0, 1], { ...clamp, easing: easeOut });
  return (
    <svg width={w} height={w * 0.65} style={{ position: "absolute", left: x - w / 2, top: y - w * 0.32, overflow: "visible" }}>
      <polygon points={`18,0 ${w},0 ${w - 18},${w * 0.55} 0,${w * 0.55}`} fill="#0b132b" stroke={T.ink} strokeWidth={3} />
      <g transform={`translate(0, ${-open * 24}) rotate(${open * -32} 18 0) scale(1, ${1 - open * 0.45})`}>
        <polygon points={`18,0 ${w},0 ${w - 18},${w * 0.55} 0,${w * 0.55}`} fill="#e2e8f0" stroke={T.ink} strokeWidth={3.5} />
      </g>
    </svg>
  );
};

/** Framed vertical wall scroll (e.g., calligraphy kanji behind boss's desk). */
export const CalligraphyScroll: React.FC<{ x: number; y: number; char?: string; w?: number; h?: number }> = ({
  x,
  y,
  char = "誠",
  w = 180,
  h = 260,
}) => (
  <div
    style={{
      position: "absolute",
      left: x - w / 2,
      top: y - h / 2,
      width: w,
      height: h,
      background: "#f5e9cc",
      border: `8px solid #9a6b3b`,
      outline: `3.5px solid ${T.ink}`,
      boxShadow: "0 12px 24px rgba(0,0,0,0.38)",
      display: "flex",
      alignItems: "center",
      justifyContent: "center",
    }}
  >
    <div style={{ fontSize: w * 0.58, fontWeight: 900, color: "#1c1917", lineHeight: 1 }}>{char}</div>
  </div>
);

/** Foreground or midground mahogany study desk with green blotter mat and binder stacks. */
export const StudyDesk: React.FC<{ x: number; y: number; w?: number; h?: number; children?: React.ReactNode }> = ({
  x,
  y,
  w = 960,
  h = 340,
  children,
}) => (
  <div style={{ position: "absolute", left: x - w / 2, top: y, width: w, height: h }}>
    <svg width={w} height={h} style={{ overflow: "visible" }}>
      <polygon points={`80,0 ${w - 80},0 ${w},${h} 0,${h}`} fill="#9a5b32" stroke={T.ink} strokeWidth={4.5} />
      <polygon points={`165,42 ${w - 165},42 ${w - 125},${h - 36} 125,${h - 36}`} fill="#145c43" stroke={T.ink} strokeWidth={4} />
      <polygon points={`182,56 ${w - 182},56 ${w - 146},${h - 52} 146,${h - 52}`} fill="none" stroke="#eab308" strokeWidth={2.5} opacity={0.65} />
      {/* Side binder stack */}
      <rect x={44} y={32} width={86} height={54} fill="#b91c1c" stroke={T.ink} strokeWidth={3} />
      <rect x={54} y={14} width={76} height={24} fill="#d97706" stroke={T.ink} strokeWidth={3} />
    </svg>
    {children}
  </div>
);

/** 2.5D angled bookshelf packed with colorful books. */
export const BookshelfProp: React.FC<{ x: number; y: number; w?: number; h?: number }> = ({ x, y, w = 200, h = 360 }) => {
  const cols = ["#ef4444", "#3b82f6", "#eab308", "#10b981", "#8b5cf6", "#f97316"];
  return (
    <svg width={w} height={h} style={{ position: "absolute", left: x, top: y, overflow: "visible" }}>
      <rect x={8} y={10} width={w} height={h} fill="rgba(0,0,0,0.2)" />
      <rect x={0} y={0} width={w} height={h} fill="#854d27" stroke={T.ink} strokeWidth={4} />
      {[0, 1, 2].map((row) => {
        const sy = 18 + row * ((h - 30) / 3);
        const sh = (h - 48) / 3;
        return (
          <g key={row}>
            <rect x={12} y={sy} width={w - 24} height={sh} fill="#3f2310" stroke={T.ink} strokeWidth={2.5} />
            {Array.from({ length: 7 }, (_, b) => (
              <rect
                key={b}
                x={18 + b * ((w - 42) / 7)}
                y={sy + 10 + (b % 2) * 8}
                width={(w - 50) / 7}
                height={sh - 12 - (b % 2) * 8}
                fill={cols[(row * 3 + b) % cols.length]}
                stroke={T.ink}
                strokeWidth={2}
              />
            ))}
          </g>
        );
      })}
    </svg>
  );
};

/** Stacked cardboard moving boxes. */
export const CardboardBox: React.FC<{ x: number; y: number; w?: number; h?: number }> = ({ x, y, w = 110, h = 95 }) => (
  <svg width={w + 20} height={h + 20} style={{ position: "absolute", left: x, top: y, overflow: "visible" }}>
    <polygon points={`18,0 ${w + 14},0 ${w},22 0,22`} fill="#d4a373" stroke={T.ink} strokeWidth={3} />
    <rect x={0} y={22} width={w} height={h - 22} fill="#bc8a5f" stroke={T.ink} strokeWidth={3.5} />
    <polygon points={`${w},22 ${w + 14},0 ${w + 14},${h - 22} ${w},${h}`} fill="#9c6644" stroke={T.ink} strokeWidth={3} />
    <line x1={w * 0.45} y1={10} x2={w * 0.65} y2={10} stroke="#fef3c7" strokeWidth={5} />
  </svg>
);

/** Office printer on steel frame with OUT OF ORDER note. */
export const PrinterStand: React.FC<{ x: number; y: number; label?: string }> = ({ x, y, label = "OUT OF ORDER" }) => (
  <svg width={130} height={190} style={{ position: "absolute", left: x, top: y, overflow: "visible" }}>
    <rect x={14} y={64} width={10} height={116} fill="#334155" stroke={T.ink} strokeWidth={2.5} />
    <rect x={104} y={64} width={10} height={116} fill="#334155" stroke={T.ink} strokeWidth={2.5} />
    <rect x={12} y={60} width={104} height={12} fill="#64748b" stroke={T.ink} strokeWidth={2.5} />
    <rect x={16} y={14} width={96} height={46} rx={5} fill="#e2e8f0" stroke={T.ink} strokeWidth={3.5} />
    <rect x={32} y={4} width={64} height={12} fill="#94a3b8" stroke={T.ink} strokeWidth={2.5} />
    <rect x={28} y={32} width={72} height={22} fill="#fef08a" stroke={T.ink} strokeWidth={2} />
    <text x={64} y={47} textAnchor="middle" fill={T.ink} fontSize={9.5} fontWeight={900} fontFamily={T.font.sans}>
      {label}
    </text>
  </svg>
);

/** Cork notice board with pinned office memos. */
export const NoticeBoard: React.FC<{ x: number; y: number; w?: number; h?: number }> = ({ x, y, w = 230, h = 160 }) => (
  <div
    style={{
      position: "absolute",
      left: x,
      top: y,
      width: w,
      height: h,
      background: "#b47b48",
      border: `6px solid #784820`,
      outline: `3px solid ${T.ink}`,
      boxShadow: "0 8px 16px rgba(0,0,0,0.3)",
      padding: 12,
      display: "flex",
      gap: 10,
      flexWrap: "wrap",
    }}
  >
    <div style={{ width: 68, height: 64, background: "#fca5a5", border: `2px solid ${T.ink}`, padding: 5, fontSize: 11, fontWeight: 900, transform: "rotate(-4deg)" }}>
      SAFETY FIRST
    </div>
    <div style={{ width: 68, height: 54, background: "#fef08a", border: `2px solid ${T.ink}`, padding: 5, fontSize: 10, fontWeight: 800, transform: "rotate(3deg)" }}>
      LUNCH ORDER
    </div>
    <div style={{ width: 58, height: 30, background: "#e2e8f0", border: `2px solid ${T.ink}`, padding: 4, fontSize: 10, fontWeight: 900 }}>
      QUIET!
    </div>
  </div>
);

/** Maneki-neko lucky cat figurine on a cabinet. */
export const LuckyCat: React.FC<{ x: number; y: number; scale?: number }> = ({ x, y, scale = 1 }) => {
  const { s } = useSec();
  const wave = Math.sin(s * 6) * 14;
  return (
    <svg width={90} height={110} style={{ position: "absolute", left: x, top: y, transform: `scale(${scale})`, overflow: "visible" }}>
      <ellipse cx={45} cy={74} rx={28} ry={32} fill="#f8fafc" stroke={T.ink} strokeWidth={3.5} />
      <circle cx={45} cy={38} r={24} fill="#f8fafc" stroke={T.ink} strokeWidth={3.5} />
      <polygon points="24,24 26,6 38,18" fill="#f8fafc" stroke={T.ink} strokeWidth={3} />
      <polygon points="66,24 64,6 52,18" fill="#f8fafc" stroke={T.ink} strokeWidth={3} />
      <rect x={26} y={56} width={38} height={7} rx={3} fill="#ef4444" stroke={T.ink} strokeWidth={2} />
      <circle cx={45} cy={65} r={8} fill="#eab308" stroke={T.ink} strokeWidth={2.5} />
      <path d="M 34,35 Q 38,31 42,35 M 48,35 Q 52,31 56,35" stroke={T.ink} strokeWidth={2.5} fill="none" strokeLinecap="round" />
      <g transform={`rotate(${wave} 66 56)`}>
        <ellipse cx={68} cy={36} rx={8} ry={16} fill="#f8fafc" stroke={T.ink} strokeWidth={3} />
      </g>
    </svg>
  );
};

/** Potted desk cactus or bonsai tree. */
export const PottedPlant: React.FC<{ x: number; y: number; variant?: "cactus" | "bonsai" }> = ({ x, y, variant = "cactus" }) => (
  <svg width={76} height={96} style={{ position: "absolute", left: x, top: y, overflow: "visible" }}>
    <polygon points="18,60 58,60 52,90 24,90" fill="#c2593f" stroke={T.ink} strokeWidth={3} />
    {variant === "cactus" ? (
      <g>
        <rect x={30} y={18} width={16} height={42} rx={8} fill="#22c55e" stroke={T.ink} strokeWidth={3} />
        <path d="M 30,42 L 20,42 L 20,28" fill="none" stroke="#22c55e" strokeWidth={10} strokeLinecap="round" />
        <path d="M 30,42 L 20,42 L 20,28" fill="none" stroke={T.ink} strokeWidth={3} strokeLinecap="round" />
      </g>
    ) : (
      <g>
        <path d="M 38,60 Q 34,38 44,24" fill="none" stroke="#78350f" strokeWidth={8} strokeLinecap="round" />
        <circle cx={26} cy={26} r={14} fill="#16a34a" stroke={T.ink} strokeWidth={3} />
        <circle cx={46} cy={18} r={16} fill="#22c55e" stroke={T.ink} strokeWidth={3} />
        <circle cx={56} cy={32} r={12} fill="#15803d" stroke={T.ink} strokeWidth={3} />
      </g>
    )}
  </svg>
);

/** Optional in-world taped note / placard (never generic SaaS UI cards). */
export const StoryLabel: React.FC<{ text: string; x: number; y: number; t?: number; rot?: number }> = ({
  text,
  x,
  y,
  t = 0,
  rot = -1.5,
}) => {
  const pop = usePop(t);
  if (pop <= 0) return null;
  return (
    <div
      style={{
        position: "absolute",
        left: x,
        top: y,
        transform: `translate(-50%, -50%) rotate(${rot}deg) scale(${pop})`,
        background: T.alert.paper,
        border: `3px solid ${T.ink}`,
        padding: "10px 20px",
        fontFamily: T.font.sign,
        fontWeight: 900,
        fontSize: 28,
        color: T.ink,
        boxShadow: "0 8px 18px rgba(0,0,0,0.3)",
      }}
    >
      <div style={{ position: "absolute", left: "40%", top: -10, width: 46, height: 16, background: T.alert.tape, opacity: 0.9 }} />
      {text}
    </div>
  );
};

// ================= 9:16 SHORTS CAPTIONS =================
export type WordTiming = { word: string; start: number; end: number };

/** Crisp bold white outlined captions positioned cleanly near 70% height (default bottom: 520px). */
export const DioramaShortCaptions: React.FC<{
  words: WordTiming[];
  bottom?: number;
  containerRef?: React.RefObject<HTMLDivElement>;
  highlight?: boolean;
  highlightColor?: string;
  chunkSize?: number;
  fontSize?: number;
}> = ({ words, bottom = 560, containerRef, highlight = false, highlightColor = "#ffdf5e", chunkSize = 2, fontSize = 72 }) => {
  const { s } = useSec();
  if (!words.length) return null;

  const chunks: WordTiming[][] = [];
  for (let i = 0; i < words.length; i += chunkSize) {
    chunks.push(words.slice(i, i + chunkSize));
  }

  const activeIdx = chunks.findIndex((c, idx) => {
    const nextStart = idx + 1 < chunks.length ? chunks[idx + 1][0].start : Infinity;
    const endCap = Math.min(c[c.length - 1].end + 0.16, nextStart - 0.02);
    return s >= c[0].start - 0.04 && s <= endCap;
  });
  const activeChunk = activeIdx >= 0 ? chunks[activeIdx] : undefined;

  const chunkAge = activeChunk ? Math.max(0, s - (activeChunk[0].start - 0.05)) : 0;
  const chunkPop = interpolate(chunkAge, [0, 0.06, 0.1], [0.82, 1.05, 1.0], clamp);

  return (
    <div
      ref={containerRef}
      style={{
        position: "absolute",
        left: 64,
        right: 64,
        bottom,
        display: "flex",
        justifyContent: "center",
        flexWrap: "wrap",
        gap: "10px 22px",
        pointerEvents: "none",
        visibility: activeChunk ? "visible" : "hidden",
        transform: `scale(${chunkPop.toFixed(3)})`,
      }}
    >
      {activeChunk?.map((w, idx) => {
        const isCurrent = s >= w.start - 0.03 && s <= w.end + 0.05;
        return (
          <span
            key={`${w.start}-${idx}`}
            style={{
              fontFamily: "'Arial Black', 'Segoe UI', Impact, sans-serif",
              fontWeight: 900,
              fontSize,
              lineHeight: 1.08,
              color: highlight && isCurrent ? highlightColor : "#ffffff",
              WebkitTextStroke: "12px #0a0d14",
              paintOrder: "stroke fill",
              textShadow: "0 6px 12px rgba(0,0,0,0.85), 0 2px 4px rgba(0,0,0,0.9)",
              transform: `scale(${highlight && isCurrent ? 1.06 : 1})`,
              display: "inline-block",
              letterSpacing: "-0.5px",
            }}
          >
            {w.word}
          </span>
        );
      })}
    </div>
  );
};

// ================= TRANSITION OVERLAYS & 1-OF-1 IRIS STAMP =================
/** 2-frame flash overlay for flashCut transitions (impacts, alarms). */
export const TransitionFlashOverlay: React.FC<{ t: number; color?: string; frames?: number }> = ({
  t,
  color = "#ffffff",
  frames = 2,
}) => {
  const { s, fps } = useSec();
  const dur = frames / fps;
  if (s < t || s > t + dur) return null;
  const op = interpolate(s, [t, t + dur], [0.95, 0], clamp);
  return <AbsoluteFill style={{ backgroundColor: color, opacity: op, pointerEvents: "none" }} />;
};

/** Foreground sweep wipe overlay for wipeByForeground transitions. */
export const WipeForegroundOverlay: React.FC<{ t: number; dur?: number; color?: string }> = ({
  t,
  dur = 0.28,
  color = "#1e293b",
}) => {
  const { s, width, height } = useSec();
  if (s < t || s > t + dur) return null;
  const u = interpolate(s, [t, t + dur], [0, 1], { ...clamp, easing: easeInOut });
  const x = interpolate(u, [0, 1], [-width * 0.45, width * 1.15]);
  return (
    <div
      style={{
        position: "absolute",
        left: x,
        top: -height * 0.05,
        width: width * 0.42,
        height: height * 1.1,
        background: color,
        borderLeft: "8px solid #231a17",
        borderRight: "8px solid #231a17",
        pointerEvents: "none",
      }}
    />
  );
};

/** 1-of-1 signature end-frame stamp: closes an inked iris circle to black around a hero point (cx, cy in %). */
export const EndStampIris: React.FC<{
  tStart: number;
  dur?: number;
  cxPct?: number;
  cyPct?: number;
}> = ({ tStart, dur = 0.26, cxPct = 50, cyPct = 46 }) => {
  const { s, width, height } = useSec();
  if (s < tStart) return null;
  const u = interpolate(s, [tStart, tStart + dur], [0, 1], { ...clamp, easing: easeInOut });
  const maxR = Math.hypot(width, height) * 0.72;
  const r = maxR * (1 - u);
  const cx = (cxPct / 100) * width;
  const cy = (cyPct / 100) * height;
  return (
    <svg width={width} height={height} style={{ position: "absolute", inset: 0, pointerEvents: "none" }}>
      <defs>
        <mask id="diorama-iris-mask">
          <rect width={width} height={height} fill="#ffffff" />
          <circle cx={cx} cy={cy} r={Math.max(0, r)} fill="#000000" />
        </mask>
      </defs>
      <rect width={width} height={height} fill="#0b0908" mask="url(#diorama-iris-mask)" />
      {r > 2 ? (
        <circle cx={cx} cy={cy} r={r} fill="none" stroke="#231a17" strokeWidth={10} />
      ) : null}
    </svg>
  );
};
