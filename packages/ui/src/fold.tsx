import * as stylex from '@stylexjs/stylex'
import type { ReactNode } from 'react'
import { motion } from './tokens.stylex'

export function Fold({ open, children }: { open: boolean; children: ReactNode }) {
  return (
    <div inert={!open} {...stylex.props(styles.fold, open && styles.open)}>
      <div {...stylex.props(styles.clip)}>{children}</div>
    </div>
  )
}

const styles = stylex.create({
  fold: {
    display: 'grid',
    gridTemplateRows: '0fr',
    transitionProperty: 'grid-template-rows',
    transitionDuration: { default: motion.speed, '@media (prefers-reduced-motion: reduce)': '0s' },
    transitionTimingFunction: motion.ease,
  },
  open: { gridTemplateRows: '1fr' },
  clip: {
    minHeight: 0,
    overflow: 'hidden',
  },
})
