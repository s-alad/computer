import * as stylex from '@stylexjs/stylex'
import type { ReactNode } from 'react'
import { Aurora } from './aurora'
import { rpalette } from './palettes'

const palette = rpalette().slice(3)

export function Window({ style, children }: { style?: stylex.StyleXStyles; children: ReactNode }) {
  return (
    <div {...stylex.props(styles.window, style)}>
      <Aurora palette={() => palette} {...stylex.props(styles.fill)} />
      <div {...stylex.props(styles.fill, styles.fine)} />
      <div {...stylex.props(styles.fill, styles.coarse)} />
      <div {...stylex.props(styles.mask)}>{children}</div>
    </div>
  )
}

const styles = stylex.create({
  window: {
    position: 'relative',
    mixBlendMode: 'screen',
  },
  fill: {
    position: 'absolute',
    inset: 0,
    width: '100%',
    height: '100%',
    pointerEvents: 'none',
  },
  fine: {
    opacity: 0.22,
    mixBlendMode: 'multiply',
    backgroundImage: 'repeating-linear-gradient(90deg, rgba(0,0,0,0.55) 0 1px, rgba(0,0,0,0) 1px 3px)',
  },
  coarse: {
    backgroundImage: 'repeating-linear-gradient(0deg, rgba(255,255,255,0.05) 0 1px, rgba(0,0,0,0) 1px 4px)',
  },
  mask: {
    position: 'relative',
    height: '100%',
    backgroundColor: '#000000',
    color: '#ffffff',
    mixBlendMode: 'multiply',
  },
})
