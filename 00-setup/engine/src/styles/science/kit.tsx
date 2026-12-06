// science-explainer-studio style kit (Kurzgesagt-inspired flat geometric).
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
import { ScienceThemeId, T, THEMES } from "./tokens";
import { buildPhraseChunks, WordTiming } from "../captions";
export type { WordTiming } from "../captions";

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

// ================= WORLD & CAMERA =================
export type K = { t: number; x: number; y: number; z?: number; r?: number };

export type CamState = { x: number; y: number; z: number; r: number; width: number; height: number };
const CamContext = React.createContext<CamState>({ x: 960, y: 540, z: 1, r: 0, width: 1920, height: 1080 });
export const useCam = () => React.useContext(CamContext);

export const kf = (keys: K[], s: number, p: "x" | "y" | "z" | "r", def = 0) => {
  if (keys.length === 1) return keys[0][p] ?? def;
  return interpolate(
    s,
    keys.map((k) => k.t),
    keys.map((k) => k[p] ?? def),
    { ...clamp, easing: easeInOut }
  );
};

/** Continuous world camera; automatically adapts to 16:9 (1920x1080) or 9:16 (1080x1920). */
export const ScienceWorldCam: React.FC<{ keys: K[]; children: React.ReactNode; maxBlur?: number }> = ({
  keys,
  children,
  maxBlur = 3.5,
}) => {
  const { s, fps, width, height } = useSec();
  const d = 1 / fps;
  const x = kf(keys, s, "x");
  const y = kf(keys, s, "y");
  const z = kf(keys, s, "z", 1);
  const r = kf(keys, s, "r");
  const vx = (x - kf(keys, s - d, "x")) * z;
  const vy = (y - kf(keys, s - d, "y")) * z;
  const vz = Math.abs(z - kf(keys, s - d, "z", 1)) * 1200;
  const blur = Math.min(maxBlur, Math.hypot(vx, vy, vz) / 34);

  return (
    <CamContext.Provider value={{ x, y, z, r, width, height }}>
      <AbsoluteFill style={{ overflow: "hidden" }}>
        <div
          style={{
            position: "absolute",
            left: 0,
            top: 0,
            transformOrigin: "0 0",
            transform: `translate(${width / 2}px, ${height / 2}px) rotate(${r}deg) scale(${z}) translate(${-x}px, ${-y}px)`,
            filter: blur > 0.35 ? `blur(${blur.toFixed(2)}px)` : undefined,
          }}
        >
          {children}
        </div>
      </AbsoluteFill>
    </CamContext.Provider>
  );
};

/** Parallax depth wrapper for DOM layers inside ScienceWorldCam (depth < 1 = background, > 1 = foreground). */
export const ParallaxLayer: React.FC<{
  depth?: number;
  origin?: [number, number];
  children: React.ReactNode;
  style?: React.CSSProperties;
}> = ({ depth = 0.6, origin = [0, 0], children, style }) => {
  const cam = useCam();
  const tx = (cam.x - origin[0]) * (1 - depth);
  const ty = (cam.y - origin[1]) * (1 - depth);
  return (
    <div
      style={{
        position: "absolute",
        left: 0,
        top: 0,
        transform: `translate(${tx.toFixed(1)}px, ${ty.toFixed(1)}px)`,
        ...style,
      }}
    >
      {children}
    </div>
  );
};

/** Parallax depth wrapper for SVG <g> layers inside ScienceWorldCam. */
export const ParallaxSvg: React.FC<{
  depth?: number;
  origin?: [number, number];
  opacity?: number;
  children: React.ReactNode;
}> = ({ depth = 0.6, origin = [0, 0], opacity = 1, children }) => {
  const cam = useCam();
  const tx = (cam.x - origin[0]) * (1 - depth);
  const ty = (cam.y - origin[1]) * (1 - depth);
  return (
    <g transform={`translate(${tx.toFixed(1)}, ${ty.toFixed(1)})`} opacity={opacity}>
      {children}
    </g>
  );
};

/** Localized radial nebula/atmosphere wash so each world zone has its own distinct mood & color temperature. */
export const ZoneAtmosphere: React.FC<{
  x: number;
  y: number;
  r?: number;
  primary: string;
  secondary?: string;
  opacity?: number;
}> = ({ x, y, r = 950, primary, secondary, opacity = 0.34 }) => {
  const { s } = useSec();
  const pulse = 1 + 0.05 * Math.sin(s * 0.9 + x * 0.002);
  return (
    <div style={{ position: "absolute", left: x, top: y, pointerEvents: "none" }}>
      <div
        style={{
          position: "absolute",
          left: -r,
          top: -r,
          width: r * 2,
          height: r * 2,
          borderRadius: "50%",
          transform: `scale(${pulse})`,
          background: `radial-gradient(circle, ${primary} 0%, ${secondary ?? primary}44 38%, transparent 72%)`,
          opacity,
        }}
      />
    </div>
  );
};

/** Hero-First SVG choreography: enters large/close in front of the camera, then settles onto its canvas spot. */
export const HeroGroup: React.FC<{
  x: number;
  y: number;
  t: number;
  settleT?: number;
  settleDur?: number;
  enterScale?: number;
  enterX?: number;
  enterY?: number;
  enterRot?: number;
  floatAmp?: number;
  floatSpeed?: number;
  children: React.ReactNode;
}> = ({
  x,
  y,
  t,
  settleT = t + 0.55,
  settleDur = 0.72,
  enterScale = 1.68,
  enterX = 0,
  enterY = 85,
  enterRot = -4,
  floatAmp = 5,
  floatSpeed = 1.8,
  children,
}) => {
  const { s } = useSec();
  const pop = usePop(t, T.motion.pop);
  if (pop <= 0) return null;
  const settle = interpolate(s, [settleT, settleT + Math.max(0.05, settleDur)], [0, 1], { ...clamp, easing: easeInOut });
  const sc = pop * (enterScale + (1 - enterScale) * settle);
  const dx = enterX * (1 - settle);
  const dy = enterY * (1 - settle) + (settle > 0.2 ? Math.sin((s - t) * floatSpeed) * floatAmp * settle : 0);
  const rot = enterRot * (1 - settle);
  return (
    <g transform={`translate(${(x + dx).toFixed(1)}, ${(y + dy).toFixed(1)}) rotate(${rot.toFixed(2)}) scale(${sc.toFixed(4)})`}>
      {children}
    </g>
  );
};

/** Pulls an SVG actor/panel front-and-center during [focusFrom, focusUntil], stepping back when inactive. */
export const FocusSpotlight: React.FC<{
  restX: number;
  restY: number;
  focusFrom: number;
  focusUntil: number;
  focusX?: number;
  focusY?: number;
  focusScale?: number;
  dimmedScale?: number;
  dimmedOpacity?: number;
  ramp?: number;
  children: React.ReactNode;
}> = ({
  restX,
  restY,
  focusFrom,
  focusUntil,
  focusX = 0,
  focusY = -30,
  focusScale = 1.55,
  dimmedScale = 0.65,
  dimmedOpacity = 0.25,
  ramp = 0.36,
  children,
}) => {
  const { s } = useSec();
  const enter = focusFrom <= 0 ? 1 : interpolate(s, [focusFrom - ramp * 0.5, focusFrom + ramp * 0.5], [0, 1], { ...clamp, easing: easeInOut });
  const exit = interpolate(s, [focusUntil - ramp * 0.5, focusUntil + ramp * 0.5], [0, 1], { ...clamp, easing: easeInOut });
  const active = enter * (1 - exit);
  const x = restX + (focusX - restX) * active;
  const y = restY + (focusY - restY) * active;
  const sc = dimmedScale + (focusScale - dimmedScale) * active;
  const op = dimmedOpacity + (1 - dimmedOpacity) * active;
  return (
    <g transform={`translate(${x.toFixed(1)}, ${y.toFixed(1)}) scale(${sc.toFixed(4)})`} opacity={op.toFixed(3)}>
      {children}
    </g>
  );
};

/** Hero-First DOM choreography: enters large in front of the camera, then settles onto its canvas position. */
export const HeroStage: React.FC<{
  x: number;
  y: number;
  t: number;
  settleT?: number;
  settleDur?: number;
  enterScale?: number;
  enterX?: number;
  enterY?: number;
  enterRot?: number;
  children: React.ReactNode;
}> = ({
  x,
  y,
  t,
  settleT = t + 0.55,
  settleDur = 0.7,
  enterScale = 1.45,
  enterX = 0,
  enterY = 70,
  enterRot = -3,
  children,
}) => {
  const { s } = useSec();
  const pop = usePop(t, T.motion.pop);
  if (pop <= 0) return null;
  const settle = interpolate(s, [settleT, settleT + Math.max(0.05, settleDur)], [0, 1], { ...clamp, easing: easeInOut });
  const sc = pop * (enterScale + (1 - enterScale) * settle);
  const dx = enterX * (1 - settle);
  const dy = enterY * (1 - settle);
  const rot = enterRot * (1 - settle);
  return (
    <div
      style={{
        position: "absolute",
        left: x + dx,
        top: y + dy,
        transform: `translate(-50%, -50%) rotate(${rot.toFixed(2)}deg) scale(${sc.toFixed(4)})`,
      }}
    >
      {children}
    </div>
  );
};

/** Ambient drifting depth motes (bokeh / dust / energy sparks) for SVG layers. */
export const DepthMotes: React.FC<{
  w: number;
  h: number;
  count?: number;
  seed?: number;
  color?: string;
  secondary?: string;
  soft?: boolean;
}> = ({ w, h, count = 42, seed = 3, color = T.theme.primary, secondary = T.theme.secondary, soft = false }) => {
  const { s } = useSec();
  const motes = React.useMemo(
    () =>
      Array.from({ length: count }, (_, i) => ({
        x: random(`mx${seed}-${i}`) * w,
        y: random(`my${seed}-${i}`) * h,
        r: (soft ? 10 : 3) + random(`mr${seed}-${i}`) * (soft ? 24 : 8),
        spd: 0.4 + random(`ms${seed}-${i}`) * 0.9,
        ph: random(`mp${seed}-${i}`) * Math.PI * 2,
        col: i % 3 === 0 ? secondary : color,
      })),
    [w, h, count, seed, color, secondary, soft]
  );

  return (
    <g>
      {motes.map((m, i) => {
        const dx = Math.sin(s * m.spd + m.ph) * (soft ? 45 : 22);
        const dy = Math.cos(s * m.spd * 0.8 + m.ph) * (soft ? 36 : 18);
        const op = (soft ? 0.08 : 0.35) + (soft ? 0.06 : 0.25) * Math.sin(s * 1.6 + m.ph);
        return (
          <g key={i} transform={`translate(${(m.x + dx).toFixed(1)}, ${(m.y + dy).toFixed(1)})`}>
            <circle r={m.r * 2} fill={m.col} opacity={op * 0.35} />
            <circle r={m.r} fill={m.col} opacity={op} />
          </g>
        );
      })}
    </g>
  );
};

/** Layered cosmic / science world backdrop with deterministic stars and subtle nebula glows. */
export const CosmicBackdrop: React.FC<{
  w: number;
  h: number;
  theme?: ScienceThemeId;
  stars?: number;
  grid?: boolean;
  drift?: boolean;
}> = ({ w, h, theme = "cosmos", stars = 95, grid = false, drift = true }) => {
  const { f, s } = useSec();
  const th = THEMES[theme];
  const starList = React.useMemo(
    () =>
      Array.from({ length: stars }, (_, i) => ({
        x: random(`sx${i}`) * (w + 1600) - 800,
        y: random(`sy${i}`) * (h + 1600) - 800,
        r: 1.4 + random(`sr${i}`) * 3.4,
        phase: random(`sp${i}`) * Math.PI * 2,
        color: i % 7 === 0 ? th.primary : i % 11 === 0 ? th.secondary : "#ffffff",
      })),
    [w, h, stars, th.primary, th.secondary]
  );
  const nebDx = drift ? Math.sin(s * 0.35) * 45 : 0;
  const nebDy = drift ? Math.cos(s * 0.28) * 35 : 0;

  return (
    <div
      style={{
        position: "absolute",
        left: -1200,
        top: -1200,
        width: w + 2400,
        height: h + 2400,
        background: `radial-gradient(ellipse 80% 70% at 35% 30%, ${th.bgMid} 0%, ${th.bgDeep} 72%)`,
      }}
    >
      <Img
        src={staticFile("science/backdrop.jpg")}
        style={{ position: "absolute", inset: 0, width: "100%", height: "100%", opacity: 0.42, mixBlendMode: "screen" }}
      />
      <div
        style={{
          position: "absolute",
          left: "18%",
          top: "20%",
          width: 1100,
          height: 1100,
          borderRadius: "50%",
          transform: `translate(${nebDx}px, ${nebDy}px)`,
          background: `radial-gradient(circle, ${th.glow}2e 0%, transparent 70%)`,
        }}
      />
      <div
        style={{
          position: "absolute",
          right: "16%",
          bottom: "18%",
          width: 1200,
          height: 1200,
          borderRadius: "50%",
          transform: `translate(${-nebDx}px, ${-nebDy}px)`,
          background: `radial-gradient(circle, ${th.accent}28 0%, transparent 70%)`,
        }}
      />
      {grid ? (
        <svg width={w + 2400} height={h + 2400} style={{ position: "absolute", opacity: 0.06 }}>
          {Array.from({ length: Math.ceil((w + 2400) / 120) }, (_, i) => (
            <line key={`gv${i}`} x1={i * 120} y1={0} x2={i * 120} y2={h + 2400} stroke={th.primary} strokeWidth={1.5} />
          ))}
          {Array.from({ length: Math.ceil((h + 2400) / 120) }, (_, i) => (
            <line key={`gh${i}`} x1={0} y1={i * 120} x2={w + 2400} y2={i * 120} stroke={th.primary} strokeWidth={1.5} />
          ))}
        </svg>
      ) : null}
      <svg width={w + 2400} height={h + 2400} style={{ position: "absolute" }}>
        {starList.map((st, i) => {
          const tw = 0.45 + 0.55 * Math.sin(f * 0.07 + st.phase);
          return <circle key={i} cx={st.x + 1200} cy={st.y + 1200} r={st.r} fill={st.color} opacity={tw * 0.85} />;
        })}
      </svg>
    </div>
  );
};

/** Radial energy warp flash for chapter transitions or cosmic bursts. */
export const WarpFlash: React.FC<{ t: number; dur?: number; color?: string }> = ({
  t,
  dur = 0.45,
  color = "#38e8ff",
}) => {
  const { s } = useSec();
  const o = interpolate(s, [t - dur * 0.35, t, t + dur], [0, 0.92, 0], clamp);
  const sc = interpolate(s, [t - dur * 0.35, t + dur], [0.4, 2.2], clamp);
  if (o <= 0) return null;
  return (
    <AbsoluteFill
      style={{
        pointerEvents: "none",
        opacity: o,
        transform: `scale(${sc})`,
        background: `radial-gradient(circle at 50% 50%, #ffffff 0%, ${color} 35%, transparent 72%)`,
        mixBlendMode: "screen",
      }}
    />
  );
};

/** Subtle screen-space pulse for cosmic collisions or big reveals. */
export const Gate: React.FC<{ pulses?: number[]; children: React.ReactNode }> = ({ pulses = [], children }) => {
  const { f, s } = useSec();
  let dx = 0,
    dy = 0;
  for (const t of pulses) {
    const k = interpolate(s, [t, t + 0.38], [1, 0], clamp);
    if (s >= t && k > 0) {
      dx += Math.sin(f * 2.2) * 10 * k * k;
      dy += Math.cos(f * 2.8) * 8 * k * k;
    }
  }
  return <AbsoluteFill style={{ transform: `translate(${dx}px, ${dy}px)` }}>{children}</AbsoluteFill>;
};

// ================= TYPOGRAPHY, CARDS & DATA =================
/** Rounded glowing callout badge. */
export const BadgeLabel: React.FC<{
  text: string;
  sub?: string;
  t: number;
  x: number;
  y: number;
  accent?: string;
  size?: number;
  center?: boolean;
}> = ({ text, sub, t, x, y, accent = T.theme.primary, size = 44, center = true }) => {
  const p = usePop(t);
  if (p <= 0) return null;
  return (
    <div
      style={{
        position: "absolute",
        left: x,
        top: y,
        transform: `${center ? "translate(-50%,-50%) " : ""}scale(${p})`,
        opacity: Math.min(1, p * 1.4),
        background: T.theme.card,
        border: `2px solid ${accent}77`,
        borderLeft: `10px solid ${accent}`,
        borderRadius: T.radius.md,
        padding: `${size * 0.38}px ${size * 0.7}px`,
        boxShadow: T.shadow.glow(accent),
        fontFamily: T.font.sans,
        color: T.theme.text,
        whiteSpace: "nowrap",
      }}
    >
      <div style={{ fontWeight: 900, fontSize: size, letterSpacing: "0.02em", lineHeight: 1.15 }}>{text}</div>
      {sub ? (
        <div style={{ fontWeight: 700, fontSize: Math.max(24, size * 0.62), color: accent, marginTop: 6, letterSpacing: "0.04em" }}>
          {sub}
        </div>
      ) : null}
    </div>
  );
};

/** Smooth rolling magnitude counter with unit suffix. */
export const NumberCounter: React.FC<{
  from: number;
  to: number;
  t: number;
  t2: number;
  unit?: string;
  decimals?: number;
  size?: number;
  color?: string;
  x?: number;
  y?: number;
}> = ({ from, to, t, t2, unit = "", decimals = 0, size = 124, color = T.theme.secondary, x, y }) => {
  const { s } = useSec();
  const p = interpolate(s, [t, t2], [0, 1], { ...clamp, easing: Easing.out(Easing.cubic) });
  const pop = usePop(t - 0.05);
  if (s < t - 0.05) return null;
  const val = from + (to - from) * p;
  const formatted =
    decimals > 0
      ? val.toLocaleString("en-US", { minimumFractionDigits: decimals, maximumFractionDigits: decimals })
      : Math.round(val).toLocaleString("en-US");
  const settle = interpolate(s, [t2, t2 + 0.22], [1.08, 1], clamp);
  const style: React.CSSProperties =
    x !== undefined && y !== undefined
      ? { position: "absolute", left: x, top: y, transform: `translate(-50%,-50%) scale(${pop * (s >= t2 ? settle : 1)})` }
      : { display: "inline-block", transform: `scale(${s >= t2 ? settle : 1})` };

  return (
    <div style={style}>
      <span
        style={{
          fontFamily: T.font.mono,
          fontWeight: 700,
          fontSize: size,
          color,
          textShadow: `0 0 28px ${color}55, 0 6px 20px rgba(0,0,0,0.6)`,
        }}
      >
        {formatted}
        {unit ? (
          <span style={{ fontSize: size * 0.42, fontFamily: T.font.sans, fontWeight: 700, color: T.theme.text, marginLeft: 14 }}>
            {unit}
          </span>
        ) : null}
      </span>
    </div>
  );
};

/** Equation / scientific law card. */
export const FormulaCard: React.FC<{
  formula: string;
  label: string;
  t: number;
  x: number;
  y: number;
  w?: number;
  accent?: string;
}> = ({ formula, label, t, x, y, w = 760, accent = T.theme.primary }) => {
  const p = usePop(t);
  if (p <= 0) return null;
  return (
    <div
      style={{
        position: "absolute",
        left: x,
        top: y,
        minWidth: w,
        transform: `translate(-50%, -50%) scale(${p})`,
        background: T.theme.card,
        border: `2px solid ${accent}88`,
        borderTop: `9px solid ${accent}`,
        borderRadius: T.radius.lg,
        padding: "24px 40px",
        boxShadow: T.shadow.glow(accent),
        textAlign: "center",
        whiteSpace: "nowrap",
      }}
    >
      <div
        style={{
          fontFamily: T.font.sans,
          fontSize: 26,
          fontWeight: 800,
          letterSpacing: "0.1em",
          textTransform: "uppercase",
          color: accent,
          marginBottom: 10,
        }}
      >
        {label}
      </div>
      <div style={{ fontFamily: T.font.mono, fontSize: 58, fontWeight: 700, color: T.theme.text, letterSpacing: "0.02em" }}>
        {formula}
      </div>
    </div>
  );
};

/** Myth vs Fact split reveal card. */
export const MythVsFact: React.FC<{
  myth: string;
  fact: string;
  tMyth: number;
  tFact: number;
  x: number;
  y: number;
  w?: number;
}> = ({ myth, fact, tMyth, tFact, x, y, w = 840 }) => {
  const pCard = usePop(tMyth - 0.15);
  const strike = useProg(tMyth + 0.35, 0.35);
  const pFact = usePop(tFact);
  if (pCard <= 0) return null;

  return (
    <div
      style={{
        position: "absolute",
        left: x,
        top: y,
        width: w,
        transform: `translate(-50%, -50%) scale(${pCard})`,
        display: "flex",
        flexDirection: "column",
        gap: 16,
      }}
    >
      <div
        style={{
          position: "relative",
          background: "rgba(45, 16, 30, 0.92)",
          border: `2px solid ${T.theme.danger}99`,
          borderRadius: T.radius.md,
          padding: "20px 28px",
          boxShadow: T.shadow.card,
        }}
      >
        <div style={{ fontFamily: T.font.sans, fontSize: 24, fontWeight: 800, color: T.theme.danger, letterSpacing: "0.1em" }}>
          MYTH
        </div>
        <div style={{ position: "relative", fontFamily: T.font.sans, fontSize: 32, fontWeight: 700, color: "#ffd6de", opacity: 1 - strike * 0.35, marginTop: 6 }}>
          {myth}
          <div
            style={{
              position: "absolute",
              left: 0,
              top: "50%",
              height: 5,
              width: `${strike * 100}%`,
              background: T.theme.danger,
              borderRadius: 4,
            }}
          />
        </div>
      </div>

      {pFact > 0 ? (
        <div
          style={{
            transform: `scale(${pFact})`,
            background: "rgba(8, 42, 36, 0.94)",
            border: `2px solid ${T.theme.success}aa`,
            borderRadius: T.radius.md,
            padding: "20px 28px",
            boxShadow: T.shadow.glow(T.theme.success),
          }}
        >
          <div style={{ fontFamily: T.font.sans, fontSize: 24, fontWeight: 800, color: T.theme.success, letterSpacing: "0.1em" }}>
            SCIENCE FACT
          </div>
          <div style={{ fontFamily: T.font.sans, fontSize: 35, fontWeight: 800, color: "#ecfdf5", marginTop: 6 }}>
            {fact}
          </div>
        </div>
      ) : null}
    </div>
  );
};

/** Animated horizontal comparison bars. */
export const BarCompare: React.FC<{
  title?: string;
  items: { label: string; value: number; color: string; unit?: string }[];
  t: number;
  x: number;
  y: number;
  w?: number;
  max?: number;
}> = ({ title, items, t, x, y, w = 680, max }) => {
  const { s } = useSec();
  const pop = usePop(t - 0.1);
  if (pop <= 0) return null;
  const peak = max ?? Math.max(...items.map((it) => it.value), 1);

  return (
    <div
      style={{
        position: "absolute",
        left: x,
        top: y,
        width: w,
        transform: `translate(-50%, -50%) scale(${pop})`,
        background: T.theme.card,
        border: `2px solid ${T.theme.cardBorder}`,
        borderRadius: T.radius.lg,
        padding: "26px 32px",
        boxShadow: T.shadow.card,
      }}
    >
      {title ? (
        <div style={{ fontFamily: T.font.sans, fontWeight: 800, fontSize: 28, color: T.theme.text, marginBottom: 18 }}>
          {title}
        </div>
      ) : null}
      <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
        {items.map((it, idx) => {
          const p = interpolate(s, [t + idx * 0.15, t + idx * 0.15 + 0.65], [0, 1], { ...clamp, easing: easeOut });
          const pct = Math.min(100, (it.value / peak) * 100 * p);
          return (
            <div key={it.label}>
              <div style={{ display: "flex", justifyContent: "space-between", fontFamily: T.font.sans, fontSize: 22, fontWeight: 700, color: T.theme.text, marginBottom: 6 }}>
                <span>{it.label}</span>
                <span style={{ fontFamily: T.font.mono, color: it.color }}>
                  {Math.round(it.value * p).toLocaleString("en-US")}
                  {it.unit ?? ""}
                </span>
              </div>
              <div style={{ width: "100%", height: 24, borderRadius: 999, background: "rgba(255,255,255,0.08)", overflow: "hidden" }}>
                <div
                  style={{
                    width: `${pct}%`,
                    height: "100%",
                    borderRadius: 999,
                    background: it.color,
                    boxShadow: `0 0 16px ${it.color}88`,
                  }}
                />
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};

/** Powers-of-10 / Scale comparison ruler. */
export const ScaleRuler: React.FC<{
  items: { label: string; sizeText: string; color?: string }[];
  t: number;
  x: number;
  y: number;
  w?: number;
}> = ({ items, t, x, y, w = 860 }) => {
  const { s } = useSec();
  const pop = usePop(t);
  const line = useProg(t + 0.1, 0.55);
  if (pop <= 0) return null;

  return (
    <div style={{ position: "absolute", left: x, top: y, width: w, transform: `translate(-50%, -50%) scale(${pop})` }}>
      <div style={{ height: 6, width: `${line * 100}%`, background: T.theme.primary, borderRadius: 999, boxShadow: `0 0 18px ${T.theme.primary}` }} />
      <div style={{ display: "flex", justifyContent: "space-between", marginTop: -13 }}>
        {items.map((it, i) => {
          const itemP = interpolate(s, [t + 0.15 + i * 0.16, t + 0.4 + i * 0.16], [0, 1], { ...clamp, easing: easeOut });
          const col = it.color ?? T.theme.secondary;
          return (
            <div key={it.label} style={{ display: "flex", flexDirection: "column", alignItems: "center", opacity: itemP, transform: `translateY(${(1 - itemP) * 18}px)` }}>
              <div style={{ width: 20, height: 20, borderRadius: "50%", background: col, border: "4px solid #080c1f", boxShadow: `0 0 14px ${col}` }} />
              <div style={{ fontFamily: T.font.mono, fontWeight: 700, fontSize: 22, color: col, marginTop: 10 }}>{it.sizeText}</div>
              <div style={{ fontFamily: T.font.sans, fontWeight: 700, fontSize: 22, color: T.theme.text, marginTop: 2 }}>{it.label}</div>
            </div>
          );
        })}
      </div>
    </div>
  );
};

/** Subtle radial vignette overlay to anchor focus toward the hero scene. */
export const VignetteOverlay: React.FC<{ strength?: number }> = ({ strength = 0.48 }) => (
  <AbsoluteFill
    style={{
      pointerEvents: "none",
      background: `radial-gradient(ellipse 74% 68% at 50% 45%, transparent 45%, rgba(4, 6, 18, ${strength}) 100%)`,
    }}
  />
);

// ================= 9:16 SHORTS CAPTIONS =================
/** Word-by-word highlighted kinetic captions for 9:16 Shorts (phrase-grouped, safely above Shorts/Reels bottom UI). */
export const ShortCaptions: React.FC<{
  words: WordTiming[];
  bottom?: number;
  highlightColor?: string;
  chunkSize?: number;
}> = ({ words, bottom = 360, highlightColor = T.theme.secondary, chunkSize = 4 }) => {
  const { s, f, fr, fps } = useSec();
  const chunks = React.useMemo(() => buildPhraseChunks(words, chunkSize), [words, chunkSize]);
  if (!words.length) return null;
  const activeIdx = words.findIndex((w) => s >= w.start && s <= w.end + 0.15);
  if (activeIdx < 0) return null;
  const activeChunk = chunks.find((c) => activeIdx >= c.startIdx && activeIdx < c.startIdx + c.items.length) ?? chunks[0];
  const chunkStart = activeChunk.startIdx;
  const chunk = activeChunk.items;

  return (
    <div
      style={{
        position: "absolute",
        left: 60,
        right: 130,
        bottom,
        display: "flex",
        justifyContent: "center",
        flexWrap: "wrap",
        gap: 14,
        pointerEvents: "none",
      }}
    >
      {chunk.map((w, i) => {
        const isCurrent = chunkStart + i === activeIdx;
        const punch = isCurrent
          ? spring({ frame: Math.max(0, f - fr(w.start)), fps, config: T.motion.snappy })
          : 0;
        const sc = isCurrent ? 1 + 0.1 * punch : 1;
        return (
          <span
            key={`${chunkStart}-${i}`}
            style={{
              fontFamily: T.font.sans,
              fontWeight: 900,
              fontSize: 56,
              lineHeight: 1.15,
              textTransform: "uppercase",
              color: isCurrent ? highlightColor : "#ffffff",
              background: isCurrent ? "rgba(8, 12, 31, 0.9)" : "rgba(8, 12, 31, 0.58)",
              border: isCurrent ? `2px solid ${highlightColor}88` : "2px solid transparent",
              padding: "8px 18px",
              borderRadius: 14,
              transform: `scale(${sc.toFixed(3)})`,
              textShadow: "0 4px 16px rgba(0,0,0,0.85)",
              boxShadow: isCurrent ? `0 0 26px ${highlightColor}55` : undefined,
            }}
          >
            {w.word}
          </span>
        );
      })}
    </div>
  );
};

// ================= FLAT GEOMETRIC SCIENCE VISUALS =================
/** Kurzgesagt-style flat geometric planet / star / cell orb with crescent shadow and halo. */
export const PlanetOrb: React.FC<{
  x: number;
  y: number;
  r: number;
  color: string;
  shadowColor?: string;
  haloColor?: string;
  ringColor?: string;
  t?: number;
  bands?: boolean;
}> = ({ x, y, r, color, shadowColor = "rgba(5, 8, 22, 0.36)", haloColor, ringColor, t = 0, bands = false }) => {
  const pop = usePop(t);
  const uid = React.useId().replace(/:/g, "");
  if (pop <= 0) return null;
  const halo = haloColor ?? color;

  return (
    <g transform={`translate(${x}, ${y}) scale(${pop})`}>
      <circle r={r * 1.32} fill={halo} opacity={0.16} />
      <circle r={r * 1.14} fill={halo} opacity={0.22} />
      {ringColor ? (
        <ellipse
          rx={r * 1.95}
          ry={r * 0.42}
          fill="none"
          stroke={ringColor}
          strokeWidth={r * 0.16}
          opacity={0.78}
          transform="rotate(-16)"
        />
      ) : null}
      <defs>
        <clipPath id={`orb-${uid}`}>
          <circle r={r} />
        </clipPath>
      </defs>
      <g clipPath={`url(#orb-${uid})`}>
        <circle r={r} fill={color} />
        {bands ? (
          <>
            <rect x={-r} y={-r * 0.52} width={r * 2} height={r * 0.22} fill="rgba(255,255,255,0.16)" />
            <rect x={-r} y={r * 0.14} width={r * 2} height={r * 0.28} fill="rgba(0,0,0,0.12)" />
          </>
        ) : null}
        <circle cx={r * 0.36} cy={r * 0.28} r={r * 1.02} fill={shadowColor} />
        <circle cx={-r * 0.35} cy={-r * 0.35} r={r * 0.22} fill="rgba(255,255,255,0.22)" />
      </g>
      {ringColor ? (
        <path
          d={`M ${-r * 1.95},0 A ${r * 1.95} ${r * 0.42} 0 0 0 ${r * 1.95},0`}
          fill="none"
          stroke={ringColor}
          strokeWidth={r * 0.16}
          transform="rotate(-16)"
        />
      ) : null}
    </g>
  );
};

/** Orbital ring + orbiting body. */
export const OrbitRing: React.FC<{
  cx: number;
  cy: number;
  rx: number;
  ry?: number;
  rot?: number;
  color?: string;
  dashed?: boolean;
  t?: number;
}> = ({ cx, cy, rx, ry, rot = 0, color = "rgba(56, 232, 255, 0.35)", dashed = true, t = 0 }) => {
  const pop = usePop(t);
  if (pop <= 0) return null;
  return (
    <ellipse
      cx={cx}
      cy={cy}
      rx={rx * pop}
      ry={(ry ?? rx) * pop}
      fill="none"
      stroke={color}
      strokeWidth={3}
      strokeDasharray={dashed ? "10 10" : undefined}
      transform={`rotate(${rot} ${cx} ${cy})`}
    />
  );
};

export const OrbitingBody: React.FC<{
  cx: number;
  cy: number;
  rx: number;
  ry?: number;
  period?: number;
  phase?: number;
  r?: number;
  color?: string;
  rot?: number;
}> = ({ cx, cy, rx, ry, period = 6, phase = 0, r = 14, color = T.theme.secondary, rot = 0 }) => {
  const { s } = useSec();
  const a = (s / period) * Math.PI * 2 + phase;
  const rad = (rot * Math.PI) / 180;
  const lx = Math.cos(a) * rx;
  const ly = Math.sin(a) * (ry ?? rx);
  const wx = cx + lx * Math.cos(rad) - ly * Math.sin(rad);
  const wy = cy + lx * Math.sin(rad) + ly * Math.cos(rad);
  return (
    <g>
      <circle cx={wx} cy={wy} r={r * 1.7} fill={color} opacity={0.28} />
      <circle cx={wx} cy={wy} r={r} fill={color} />
    </g>
  );
};

/** Animated flat-geometric Bohr/Rutherford atom model. */
export const AtomModel: React.FC<{
  x: number;
  y: number;
  size?: number;
  t?: number;
  accent?: string;
  coreColor?: string;
}> = ({ x, y, size = 260, t = 0, accent = T.theme.primary, coreColor = T.theme.danger }) => {
  const pop = usePop(t);
  const { s } = useSec();
  if (pop <= 0) return null;
  const rx = size * 0.48;
  const ry = size * 0.17;
  const tilts = [-35, 35, 90];

  return (
    <g transform={`translate(${x}, ${y}) scale(${pop})`}>
      {tilts.map((ang, i) => {
        const a = s * (2.6 + i * 0.4) + i * 2.1;
        const rad = (ang * Math.PI) / 180;
        const lx = Math.cos(a) * rx;
        const ly = Math.sin(a) * ry;
        const ex = lx * Math.cos(rad) - ly * Math.sin(rad);
        const ey = lx * Math.sin(rad) + ly * Math.cos(rad);
        return (
          <g key={ang}>
            <ellipse rx={rx} ry={ry} fill="none" stroke={accent} strokeWidth={3.5} opacity={0.55} transform={`rotate(${ang})`} />
            <circle cx={ex} cy={ey} r={14} fill={accent} opacity={0.28} />
            <circle cx={ex} cy={ey} r={7.5} fill="#ffffff" />
          </g>
        );
      })}
      <circle r={size * 0.14} fill={coreColor} opacity={0.26} />
      {[
        [-8, -6, coreColor],
        [9, -4, T.theme.secondary],
        [0, 9, coreColor],
        [-7, 6, T.theme.secondary],
      ].map(([nx, ny, col], i) => (
        <circle key={i} cx={Number(nx)} cy={Number(ny)} r={size * 0.045} fill={String(col)} />
      ))}
    </g>
  );
};

/** Animated sine / electromagnetic / sound wave simulation. */
export const WaveSim: React.FC<{
  x: number;
  y: number;
  w: number;
  h: number;
  freq?: number;
  amp?: number;
  speed?: number;
  color?: string;
  t?: number;
}> = ({ x, y, w, h, freq = 3, amp = 45, speed = 4, color = T.theme.primary, t = 0 }) => {
  const { s } = useSec();
  const reveal = useProg(t, 0.5);
  if (reveal <= 0) return null;
  const pts: string[] = [];
  const N = 80;
  for (let i = 0; i <= N; i++) {
    const u = i / N;
    const px = u * w * reveal;
    const py = h / 2 + Math.sin(u * Math.PI * 2 * freq - s * speed) * amp;
    pts.push(`${px.toFixed(1)},${py.toFixed(1)}`);
  }
  const d = "M" + pts.join("L");
  return (
    <g transform={`translate(${x}, ${y})`}>
      <line x1={0} y1={h / 2} x2={w * reveal} y2={h / 2} stroke="rgba(255,255,255,0.16)" strokeWidth={2} strokeDasharray="8 8" />
      <path d={d} fill="none" stroke={color} strokeWidth={12} opacity={0.22} strokeLinecap="round" />
      <path d={d} fill="none" stroke={color} strokeWidth={5} strokeLinecap="round" />
    </g>
  );
};

/** Deterministic floating particle cloud (molecules, photons, microbes). */
export const ParticleCloud: React.FC<{
  x: number;
  y: number;
  w: number;
  h: number;
  count?: number;
  seed?: number;
  color?: string;
  t?: number;
}> = ({ x, y, w, h, count = 24, seed = 1, color = T.theme.primary, t = 0 }) => {
  const { s } = useSec();
  const pop = usePop(t);
  if (pop <= 0) return null;
  return (
    <g transform={`translate(${x}, ${y})`} opacity={pop}>
      {Array.from({ length: count }, (_, i) => {
        const bx = random(`pcx${seed}-${i}`) * w;
        const by = random(`pcy${seed}-${i}`) * h;
        const r = 4 + random(`pcr${seed}-${i}`) * 8;
        const dx = Math.sin(s * (1.2 + (i % 4) * 0.4) + i) * 18;
        const dy = Math.cos(s * (1.0 + (i % 3) * 0.5) + i * 1.7) * 16;
        return (
          <g key={i} transform={`translate(${bx + dx}, ${by + dy})`}>
            <circle r={r * 1.8} fill={color} opacity={0.18} />
            <circle r={r} fill={color} opacity={0.85} />
          </g>
        );
      })}
    </g>
  );
};

/** Flowchart node + curved animated energy flow arrow. */
export const ProcessNode: React.FC<{
  x: number;
  y: number;
  w?: number;
  h?: number;
  title: string;
  sub?: string;
  accent?: string;
  t: number;
}> = ({ x, y, w = 260, h = 110, title, sub, accent = T.theme.primary, t }) => {
  const pop = usePop(t);
  if (pop <= 0) return null;
  return (
    <div
      style={{
        position: "absolute",
        left: x,
        top: y,
        width: w,
        minHeight: h,
        transform: `translate(-50%, -50%) scale(${pop})`,
        background: T.theme.card,
        border: `2px solid ${accent}90`,
        borderRadius: T.radius.md,
        padding: "16px 20px",
        boxShadow: T.shadow.glow(accent),
        display: "flex",
        flexDirection: "column",
        justifyContent: "center",
        alignItems: "center",
        textAlign: "center",
      }}
    >
      <div style={{ fontFamily: T.font.sans, fontWeight: 800, fontSize: 26, color: T.theme.text }}>{title}</div>
      {sub ? <div style={{ fontFamily: T.font.sans, fontWeight: 600, fontSize: 18, color: accent, marginTop: 4 }}>{sub}</div> : null}
    </div>
  );
};

export const FlowArrow: React.FC<{
  a: [number, number];
  c: [number, number];
  b: [number, number];
  t: number;
  dur?: number;
  color?: string;
  width?: number;
}> = ({ a, c, b, t, dur = 0.55, color = T.theme.secondary, width = 8 }) => {
  const p = useProg(t, dur, easeInOut);
  const { s } = useSec();
  if (p <= 0) return null;
  const q = (u: number) => [
    (1 - u) ** 2 * a[0] + 2 * (1 - u) * u * c[0] + u * u * b[0],
    (1 - u) ** 2 * a[1] + 2 * (1 - u) * u * c[1] + u * u * b[1],
  ];
  const e = q(p);
  const e0 = q(Math.max(0, p - 0.02));
  const ang = (Math.atan2(e[1] - e0[1], e[0] - e0[0]) * 180) / Math.PI;
  const hs = width * 2.2;
  const dot = q(((s - t) * 0.9) % 1);

  return (
    <g>
      <path
        d={`M${a[0]},${a[1]} Q${c[0]},${c[1]} ${b[0]},${b[1]}`}
        pathLength={1}
        strokeDasharray="1 1"
        strokeDashoffset={1 - p * 0.98}
        fill="none"
        stroke={color}
        strokeWidth={width}
        strokeLinecap="round"
      />
      <polygon
        points={`${hs},0 ${-hs * 0.6},${-hs * 0.72} ${-hs * 0.6},${hs * 0.72}`}
        fill={color}
        transform={`translate(${e[0]}, ${e[1]}) rotate(${ang})`}
      />
      {p >= 0.98 ? <circle cx={dot[0]} cy={dot[1]} r={width * 0.9} fill="#ffffff" /> : null}
    </g>
  );
};

/** Concentric cross-section cutaway (Earth, Star, Cell). */
export const CutawayLayer: React.FC<{
  x: number;
  y: number;
  r: number;
  layers: { frac: number; color: string; label?: string }[];
  t?: number;
}> = ({ x, y, r, layers, t = 0 }) => {
  const { s } = useSec();
  const pop = usePop(t);
  if (pop <= 0) return null;

  return (
    <g transform={`translate(${x}, ${y}) scale(${pop})`}>
      {layers.map((ly, i) => {
        const lp = interpolate(s, [t + i * 0.12, t + i * 0.12 + 0.35], [0, 1], { ...clamp, easing: easeOut });
        return (
          <g key={i}>
            <circle r={r * ly.frac * lp} fill={ly.color} stroke="rgba(8,12,31,0.55)" strokeWidth={3} />
          </g>
        );
      })}
    </g>
  );
};

/** Optional hero card for AI flat-vector illustrations or NASA/Wikimedia photos. */
export const HeroCard: React.FC<{
  src: string;
  aspect: number;
  w: number;
  x: number;
  y: number;
  t?: number;
  label?: string;
  accent?: string;
}> = ({ src, aspect, w, x, y, t = 0, label, accent = T.theme.primary }) => {
  const pop = usePop(t);
  if (pop <= 0) return null;
  const h = w / aspect;
  return (
    <div
      style={{
        position: "absolute",
        left: x,
        top: y,
        width: w,
        transform: `translate(-50%, -50%) scale(${pop})`,
        background: T.theme.card,
        border: `3px solid ${accent}88`,
        borderRadius: T.radius.lg,
        padding: 14,
        boxShadow: T.shadow.glow(accent),
      }}
    >
      <Img src={staticFile(src)} style={{ width: "100%", height: h, objectFit: "cover", borderRadius: T.radius.md, display: "block" }} />
      {label ? (
        <div style={{ fontFamily: T.font.sans, fontWeight: 800, fontSize: 24, color: T.theme.text, marginTop: 12, textAlign: "center" }}>
          {label}
        </div>
      ) : null}
    </div>
  );
};
