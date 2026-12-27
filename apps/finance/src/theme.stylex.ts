import * as stylex from '@stylexjs/stylex'

export const colors = stylex.defineVars({
  ground: '#111213',
  ink: '#f1f1ee',
  soft: '#c9cdd4',
  quiet: '#8d939b',
  accent: '#7fd9ff',
  warm: '#f4a05a',
  faint: 'rgba(255, 255, 255, 0.12)',
  strong: 'rgba(255, 255, 255, 0.3)',
})

export const sizes = stylex.defineVars({
  line: '1px',
  tick: '6px',
  logo: '26px',
  tile: '32px',
  edge: '3px',
  inset: '16px',
  title: '17px',
  bar: '52px',
  track: '0.01em',
})

export const chosen = stylex.defineVars({
  fill: 'linear-gradient(90deg, rgba(127,217,255,0.34), rgba(127,217,255,0.1) 55%, rgba(127,217,255,0))',
  glow: 'inset 3px 0 0 #7fd9ff, inset 12px 0 20px -10px rgba(127,217,255,0.6)',
})
