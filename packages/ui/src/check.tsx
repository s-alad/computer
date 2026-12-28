import { Checkbox } from '@base-ui/react/checkbox'
import * as stylex from '@stylexjs/stylex'
import type { ReactNode } from 'react'
import { colors, icons, lights, lines, space } from './tokens.stylex'

export const Check = ({ on, part = false, change, children }: { on: boolean; part?: boolean; change: () => void; children: ReactNode }) => (
  <label {...stylex.props(styles.check, on && styles.lit)}>
    <Checkbox.Root checked={on} indeterminate={part && !on} onCheckedChange={change} {...stylex.props(styles.square, (on || part) && styles.on, part && !on && styles.part)} />
    <span {...stylex.props(styles.content)}>{children}</span>
  </label>
)

const styles = stylex.create({
  check: {
    display: 'flex',
    alignItems: 'center',
    gap: space.medium,
    paddingInline: space.large,
    cursor: 'pointer',
  },
  lit: {
    backgroundImage: lights.chosen,
    boxShadow: `inset ${lines.bold} 0 0 ${colors.accent}`,
  },
  square: {
    flexShrink: 0,
    boxSizing: 'border-box',
    width: icons.medium,
    height: icons.medium,
    padding: space.hair,
    borderWidth: lines.thin,
    borderStyle: 'solid',
    borderColor: colors.strong,
    backgroundClip: 'content-box',
  },
  on: {
    borderColor: colors.accent,
    backgroundColor: colors.accent,
  },
  part: { paddingBlock: `calc((${icons.medium} - ${lines.mid}) / 2 - ${lines.thin})` },
  content: {
    flexGrow: 1,
    minWidth: 0,
  },
})
