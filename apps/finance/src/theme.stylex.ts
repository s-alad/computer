import * as stylex from '@stylexjs/stylex'

export const colors = stylex.defineVars({
  ground: '#111213',
  lit: '#ffffff',
  hole: '#000000',
  ink: '#f1f1ee',
  soft: '#c9cdd4',
  quiet: '#8d939b',
  accent: '#7fd9ff',
  warm: '#f4a05a',
  faint: 'rgba(255, 255, 255, 0.12)',
  strong: 'rgba(255, 255, 255, 0.3)',
  rule: 'rgba(255, 255, 255, 0.1)',
})

export const fades = stylex.defineVars({
  dim: '0.38',
  spent: '0.3',
  faint: '0.25',
})

const phone = '@media (max-width: 600px)'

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
  swatch: '10px',
  rail: '3px',
  gauge: { default: '56px', [phone]: '32px' },
  picture: '400px',
  cell: { default: '74px', [phone]: '56px' },
  chip: '18px',
  mark: '8px',
  cross: '9px',
  veil: '35px',
  lens: '264px',
})

export const banner = stylex.defineVars({
  top: '31px',
  type: 'clamp(22px, 2.4vw, 30px)',
  bottom: '25px',
  gap: '31px',
})

export const lines = stylex.defineVars({
  thin: '1px',
  mid: '2px',
  bold: '3px',
  dash: '2 4',
})

export const strip = stylex.defineVars({
  height: '88px',
  rise: '46px',
  least: '8px',
  peak: '42px',
  drop: '38px',
  gap: '16px',
  inset: '8px',
  widest: '30px',
})

export const tags = stylex.defineVars({
  block: '3px',
  inline: '5px',
  half: '8px',
  tall: '16px',
  beside: '10px',
  near: '6px',
  goal: '44px',
  past: '52px',
  centre: '27px',
  room: '60px',
  above: '23px',
  below: '9px',
})

export const dots = stylex.defineVars({
  tile: '6px',
  size: '2px',
  least: '0.75px',
  swell: '1.45px',
  soft: '0.25px',
  tint: 'rgba(127, 217, 255, 0.14)',
})

export const chosen = stylex.defineVars({
  fill: 'linear-gradient(90deg, rgba(127,217,255,0.34), rgba(127,217,255,0.1) 55%, rgba(127,217,255,0))',
  glow: 'inset 3px 0 0 #7fd9ff, inset 12px 0 20px -10px rgba(127,217,255,0.6)',
})

export const glass = stylex.defineVars({
  fill: 'linear-gradient(90deg, rgba(255,255,255,0.12) 0%, rgba(255,255,255,0.04) 45%, rgba(255,255,255,0) 85%)',
  glow: 'inset 1px 0 0 rgba(255,255,255,0.9), inset 14px 0 28px -14px rgba(255,255,255,0.28)',
})

export const text = stylex.defineVars({
  badge: '9px',
  tiny: '10px',
  label: '11px',
  group: '12px',
  small: '13px',
  amount: '14px',
  figure: '15px',
  coin: '17px',
  name: '19px',
  address: { default: '13px', [phone]: '11px' },
  title: { default: '34px', [phone]: '26px' },
  tight: '0.02em',
  loose: '0.12em',
})

export const heights = stylex.defineVars({
  split: '20px',
  pill: '32px',
  heading: '36px',
  row: '40px',
  button: '44px',
  field: '52px',
  coin: '56px',
  choice: '64px',
  context: '2lh',
})

export const space = stylex.defineVars({
  hair: '2px',
  tabs: '4px',
  pills: { default: '4px', [phone]: '0px' },
  pill: { default: '14px', [phone]: '9px' },
  lines: '7px',
  button: '8px',
  label: '10px',
  choice: '12px',
  heading: '14px',
  tab: '14px',
  field: '16px',
  under: '20px',
  form: '24px',
  over: '25px',
  column: '60px',
  title: { default: '28px', [phone]: '20px' },
})
