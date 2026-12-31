import * as stylex from '@stylexjs/stylex'

export const colors = stylex.defineVars({
  ground: '#111213',
  ink: '#f1f1ee',
  soft: '#c9cdd4',
  quiet: '#8d939b',
  accent: '#7fd9ff',
  warm: '#f4a05a',
  lit: '#ffffff',
  hole: '#000000',
  strong: 'rgba(255, 255, 255, 0.3)',
  faint: 'rgba(255, 255, 255, 0.12)',
  band: 'rgba(255, 255, 255, 0.07)',
  sheet: 'rgba(255, 255, 255, 0.03)',
  cover: 'rgba(0, 0, 0, 0.6)',
})

export const lights = stylex.defineVars({
  chosen: `linear-gradient(90deg, color-mix(in srgb, ${colors.accent} 34%, transparent), color-mix(in srgb, ${colors.accent} 10%, transparent) 55%, transparent)`,
  glow: `inset 3px 0 0 ${colors.accent}, inset 12px 0 20px -10px color-mix(in srgb, ${colors.accent} 60%, transparent)`,
  glass: `linear-gradient(90deg, ${colors.faint}, color-mix(in srgb, ${colors.lit} 4%, transparent) 45%, transparent 85%)`,
  gleam: `inset 1px 0 0 ${colors.lit}, inset 14px 0 28px -14px ${colors.strong}`,
  halo: '0 0 12px color-mix(in srgb, currentColor 60%, transparent), 0 0 3px color-mix(in srgb, currentColor 70%, transparent)',
  tint: 'color-mix(in srgb, currentColor 16%, transparent)',
  left: `inset -1px 0 0 ${colors.lit}, inset -18px 0 36px -18px ${colors.strong}, 40px 0 80px ${colors.cover}`,
  right: `inset 1px 0 0 ${colors.lit}, inset 18px 0 36px -18px ${colors.strong}, -40px 0 80px ${colors.cover}`,
  foot: `inset 0 1px 0 ${colors.strong}, inset 1px 0 0 ${colors.lit}, inset 18px 0 36px -18px ${colors.strong}`,
  down: `inset 0 1px 0 ${colors.lit}, inset 0 18px 36px -18px ${colors.strong}, 0 -40px 80px ${colors.cover}`,
})

export const space = stylex.defineConsts({
  hair: '2px',
  tiny: '4px',
  small: '8px',
  medium: '12px',
  large: '16px',
  wide: '24px',
  huge: '40px',
  vast: '64px',
})

export const heights = stylex.defineConsts({
  small: '32px',
  medium: '44px',
  large: '56px',
})

export const icons = stylex.defineConsts({
  small: '12px',
  medium: '16px',
})

export const lines = stylex.defineConsts({
  thin: '1px',
  mid: '2px',
  bold: '3px',
})

export const letters = stylex.defineConsts({
  note: '10px',
  label: '11px',
  figure: '14px',
  name: '17px',
  title: 'clamp(26px, 5vw, 34px)',
  heading: 'clamp(24px, 5vw, 28px)',
  head: 'clamp(22px, 2.4vw, 30px)',
  large: '64px',
  display: 'clamp(64px, 9vw, 128px)',
})

export const tracks = stylex.defineConsts({
  tight: '-0.01em',
  open: '0.02em',
  wide: '0.12em',
})

export const fades = stylex.defineConsts({
  dim: '0.4',
})

export const motion = stylex.defineVars({
  speed: { default: '450ms', '@media (prefers-reduced-motion: reduce)': '0ms' },
  ease: 'cubic-bezier(0.32, 0.72, 0, 1)',
})

export const screens = stylex.defineConsts({
  phone: '@media (max-width: 600px)',
  narrow: '@media (max-width: 900px)',
  roomy: '@media (min-width: 901px) and (min-height: 820px)',
})

export const page = stylex.defineConsts({
  gutter: 'clamp(16px, 3vw, 40px)',
  column: '480px',
  avatar: 'clamp(26px, 3vw, 40px)',
})

export const panel = stylex.defineConsts({
  width: '560px',
  menu: '440px',
  height: '90dvh',
})
