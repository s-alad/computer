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

export const screens = stylex.defineConsts({
  phone: "@media (max-width: 600px)",
});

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
  right:
    "inset 1px 0 0 rgba(255,255,255,0.9), inset 18px 0 36px -18px rgba(255,255,255,0.22), -40px 0 80px rgba(0,0,0,0.5)",
  bottom:
    "inset 0 1px 0 rgba(255,255,255,0.9), inset 0 18px 36px -18px rgba(255,255,255,0.22), 0 -40px 80px rgba(0,0,0,0.5)",
});

export const radius = stylex.defineVars({
  md: "8px",
});
