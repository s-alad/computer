import * as stylex from '@stylexjs/stylex'
import type { ReactNode } from 'react'
import { Aurora } from './aurora'
import { palette } from './palettes'
import { colors } from './tokens.stylex'

const shades = palette.slice(3)

export function Window({ style, children }: { style?: stylex.StyleXStyles; children: ReactNode }) {
  return (
    <div {...stylex.props(styles.window, style)}>
      <Aurora palette={shades} />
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
