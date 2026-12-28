import * as stylex from '@stylexjs/stylex'
import type { ReactNode } from 'react'
import { looks, text, tones } from './styles'
import { heights, space } from './tokens.stylex'

export const Fact = ({ label, faint, children }: { label: string; faint?: boolean; children?: ReactNode }) => (
  <p {...stylex.props(faint ? looks.rule : looks.line, styles.fact)}>
    <span {...stylex.props(text.label, tones.quiet)}>{label}</span>
    <span {...stylex.props(faint ? [text.label, tones.soft] : text.figure, looks.clip)}>{children}</span>
  </p>
)

const styles = stylex.create({
  fact: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: space.wide,
    height: heights.medium,
    margin: 0,
  },
})
