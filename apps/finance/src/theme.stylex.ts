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
  icon: '18px',
  chevron: '12px',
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

export const glass = stylex.defineVars({
  fill: 'linear-gradient(90deg, rgba(255,255,255,0.12) 0%, rgba(255,255,255,0.04) 45%, rgba(255,255,255,0) 85%)',
  glow: 'inset 1px 0 0 rgba(255,255,255,0.9), inset 14px 0 28px -14px rgba(255,255,255,0.28)',
})

const phone = '@media (max-width: 600px)'

export const text = stylex.defineVars({
  label: '11px',
  figure: '15px',
  coin: '17px',
  name: '19px',
  address: { default: '13px', [phone]: '11px' },
  title: { default: '34px', [phone]: '26px' },
})

export const heights = stylex.defineVars({
  pill: '32px',
  heading: '36px',
  button: '44px',
  field: '52px',
  coin: '56px',
  choice: '64px',
})

export const space = stylex.defineVars({
  pills: { default: '4px', [phone]: '0px' },
  pill: { default: '14px', [phone]: '9px' },
  lines: '7px',
  button: '8px',
  label: '10px',
  choice: '12px',
  heading: '14px',
  field: '16px',
  form: '24px',
  title: { default: '28px', [phone]: '20px' },
})
