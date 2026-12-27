import * as stylex from '@stylexjs/stylex'
import { fonts } from '@salad/fonts/fonts.stylex'
import { colors, heights, space, text } from './theme.stylex'

export const shared = stylex.create({
  label: {
    color: colors.quiet,
    fontFamily: fonts.mono,
    fontSize: text.label,
    textTransform: 'uppercase',
    letterSpacing: '0.12em',
  },
  plain: {
    display: 'inline-flex',
    padding: 0,
    borderWidth: 0,
    backgroundColor: 'transparent',
    color: colors.quiet,
    cursor: 'pointer',
  },
  action: {
    display: 'inline-flex',
    alignItems: 'center',
    justifyContent: 'center',
    gap: space.button,
    height: heights.button,
    borderWidth: 0,
    backgroundColor: colors.accent,
    color: colors.ground,
    fontFamily: fonts.mono,
    fontSize: text.label,
    fontWeight: 700,
    textTransform: 'uppercase',
    letterSpacing: '0.12em',
    cursor: { default: 'pointer', ':disabled': 'default' },
    opacity: { default: 1, ':disabled': 0.5 },
  },
})
