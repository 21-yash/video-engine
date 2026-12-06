// science-explainer-studio design tokens — Kurzgesagt-inspired flat geometric aesthetic.
import "@fontsource/courier-prime/400.css";
import "@fontsource/courier-prime/700.css";
import "@fontsource/libre-baskerville/700.css";

export type ScienceThemeId = "cosmos" | "bio" | "quantum" | "earth";

export type ScienceTheme = {
  bgDeep: string;
  bgMid: string;
  glow: string;
  primary: string;
  secondary: string;
  accent: string;
  danger: string;
  success: string;
  card: string;
  cardBorder: string;
  text: string;
  muted: string;
};

export const THEMES: Record<ScienceThemeId, ScienceTheme> = {
  cosmos: {
    bgDeep: "#080c1f",
    bgMid: "#131b3f",
    glow: "#00b4d8",
    primary: "#38e8ff",
    secondary: "#ffb703",
    accent: "#8338ec",
    danger: "#ff4d6d",
    success: "#06d6a0",
    card: "rgba(16, 24, 58, 0.88)",
    cardBorder: "rgba(56, 232, 255, 0.35)",
    text: "#f8fafc",
    muted: "#94a3b8",
  },
  bio: {
    bgDeep: "#061a22",
    bgMid: "#0f404e",
    glow: "#06d6a0",
    primary: "#06d6a0",
    secondary: "#ffd166",
    accent: "#118ab2",
    danger: "#ff5c8a",
    success: "#4ade80",
    card: "rgba(10, 38, 48, 0.88)",
    cardBorder: "rgba(6, 214, 160, 0.38)",
    text: "#f8fafc",
    muted: "#99c2c9",
  },
  quantum: {
    bgDeep: "#0f0824",
    bgMid: "#26124d",
    glow: "#f15bb5",
    primary: "#00f5d4",
    secondary: "#fee440",
    accent: "#9b5de5",
    danger: "#ff4d6d",
    success: "#00f5d4",
    card: "rgba(25, 13, 56, 0.88)",
    cardBorder: "rgba(0, 245, 212, 0.36)",
    text: "#f8fafc",
    muted: "#b8a8d8",
  },
  earth: {
    bgDeep: "#07192b",
    bgMid: "#123e62",
    glow: "#4cc9f0",
    primary: "#4cc9f0",
    secondary: "#f77f00",
    accent: "#52b788",
    danger: "#ef476f",
    success: "#52b788",
    card: "rgba(11, 36, 62, 0.88)",
    cardBorder: "rgba(76, 201, 240, 0.36)",
    text: "#f8fafc",
    muted: "#a5c4d4",
  },
};

export const T = {
  theme: THEMES.cosmos,
  font: {
    sans: "'Segoe UI', 'Inter', 'Helvetica Neue', Arial, sans-serif",
    mono: "'Courier Prime', 'Consolas', monospace",
    serif: "'Libre Baskerville', Georgia, serif",
  },
  radius: {
    sm: 12,
    md: 20,
    lg: 28,
    pill: 999,
  },
  shadow: {
    card: "0 20px 50px rgba(0, 0, 0, 0.45), 0 4px 14px rgba(0, 0, 0, 0.35)",
    glow: (hex: string) => `0 0 28px ${hex}44, 0 12px 32px rgba(0, 0, 0, 0.4)`,
  },
  motion: {
    pop: { damping: 14, stiffness: 220, mass: 0.7 },
    snappy: { damping: 18, stiffness: 300, mass: 0.5 },
    glide: { damping: 20, stiffness: 140, mass: 0.9 },
  },
};
