import * as stylex from "@stylexjs/stylex";

export const colors = stylex.defineVars({
  bg: "#ffffff",
  fg: "#111111",
  border: "#d4d4d4",
  muted: "#9ca3af",
});

export const space = stylex.defineVars({
  sm: "8px",
  md: "12px",
  lg: "20px",
});

const phone = "@media (max-width: 600px)";

export const screens = stylex.defineConsts({ phone });

export const motion = stylex.defineVars({
  speed: "450ms",
  ease: "cubic-bezier(0.32, 0.72, 0, 1)",
});

export const drawer = stylex.defineVars({
  width: "560px",
  height: "90dvh",
  panel: "40px",
  sheet: "24px",
  foot: "32px",
  cover: "rgba(8, 8, 9, 0.6)",
  left:
    "inset -1px 0 0 rgba(255,255,255,0.9), inset -18px 0 36px -18px rgba(255,255,255,0.22), 40px 0 80px rgba(0,0,0,0.5)",
  right:
    "inset 1px 0 0 rgba(255,255,255,0.9), inset 18px 0 36px -18px rgba(255,255,255,0.22), -40px 0 80px rgba(0,0,0,0.5)",
  bottom:
    "inset 0 1px 0 rgba(255,255,255,0.9), inset 0 18px 36px -18px rgba(255,255,255,0.22), 0 -40px 80px rgba(0,0,0,0.5)",
});

export const menu = stylex.defineVars({
  width: "min(440px, 100vw - 70px)",
  top: { default: "86px", [phone]: "72px" },
  row: "48px",
  inset: "28px",
  gap: "10px",
  mark: "12px",
  type: "15px",
  track: "0.1em",
  ground: "#111213",
  ink: "#ffffff",
  soft: "#c9cdd4",
  hover: "linear-gradient(90deg, rgba(255,255,255,0.1), rgba(255,255,255,0))",
  fill: "linear-gradient(90deg, rgba(127,217,255,0.42), rgba(127,217,255,0.14) 55%, rgba(127,217,255,0.02))",
  glow: "inset 3px 0 0 #7fd9ff, inset 12px 0 20px -10px rgba(127,217,255,0.7)",
});

export const account = stylex.defineVars({
  avatar: "clamp(26px, 3vw, 40px)",
  edge: "28px",
  corner: "2px",
  line: "1px",
  heading: "36px",
  button: "44px",
  row: "64px",
  cross: "18px",
  title: { default: "34px", [phone]: "26px" },
  name: "19px",
  email: "13px",
  label: "11px",
  tight: "-0.01em",
  loose: "0.01em",
  track: "0.12em",
  under: { default: "28px", [phone]: "20px" },
  over: "24px",
  inset: "16px",
  gap: "12px",
  near: "4px",
  ground: "#111213",
  ink: "#f1f1ee",
  soft: "#c9cdd4",
  quiet: "#8d939b",
  accent: "#7fd9ff",
  warm: "#f4a05a",
  strong: "rgba(255, 255, 255, 0.3)",
  guest: "rgba(255, 255, 255, 0.85)",
  guestglow: "0 0 10px rgba(255, 255, 255, 0.5), 0 0 3px rgba(255, 255, 255, 0.65)",
  member: "rgba(74, 158, 255, 0.95)",
  memberglow: "0 0 12px rgba(74, 158, 255, 0.6), 0 0 3px rgba(140, 190, 255, 0.7)",
  fill: "linear-gradient(90deg, rgba(127,217,255,0.34), rgba(127,217,255,0.1) 55%, rgba(127,217,255,0))",
  glow: "inset 3px 0 0 #7fd9ff, inset 12px 0 20px -10px rgba(127,217,255,0.6)",
});

export const radius = stylex.defineVars({
  md: "8px",
});
