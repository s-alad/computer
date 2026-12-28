import * as stylex from '@stylexjs/stylex'
import type { ReactNode } from 'react'
import { Aurora } from './aurora'
import { rpalette } from './palettes'
import { colors } from './tokens.stylex'

const shades = rpalette().slice(3)

const palette = () => shades

export function Window({ style, children }: { style?: stylex.StyleXStyles; children: ReactNode }) {
  return (
    <div {...stylex.props(styles.window, style)}>
      <Aurora palette={palette} />
      <div {...stylex.props(styles.mask)}>{children}</div>
    </div>
  )
}

const styles = stylex.create({
  window: {
    position: 'relative',
    mixBlendMode: 'screen',
  },
  mask: {
    position: 'relative',
    height: '100%',
    backgroundColor: colors.hole,
    color: colors.lit,
    mixBlendMode: 'multiply',
  },
})
