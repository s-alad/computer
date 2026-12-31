import { fonts } from '@salad/fonts/fonts.stylex'
import * as stylex from '@stylexjs/stylex'
import { colors, fades, heights, letters, lights, lines, screens, space, tracks } from './tokens.stylex'

export const text = stylex.create({
  display: {
    fontFamily: fonts.display,
    fontSize: letters.display,
    fontWeight: 400,
    lineHeight: 1,
    letterSpacing: tracks.tight,
  },
  large: {
    fontFamily: fonts.display,
    fontSize: letters.large,
    fontWeight: 400,
    lineHeight: 1,
    letterSpacing: tracks.tight,
  },
  head: {
    fontFamily: fonts.display,
    fontSize: letters.head,
    fontWeight: 400,
    lineHeight: 1,
    letterSpacing: tracks.tight,
    textTransform: 'uppercase',
  },
  heading: {
    fontFamily: fonts.display,
    fontSize: letters.heading,
    fontWeight: 400,
    lineHeight: 1.2,
    letterSpacing: tracks.tight,
  },
  title: {
    fontFamily: fonts.display,
    fontSize: letters.title,
    fontWeight: 400,
    lineHeight: 1.2,
    letterSpacing: tracks.tight,
  },
  name: {
    fontFamily: fonts.display,
    fontSize: letters.name,
    fontWeight: 400,
    lineHeight: 1.3,
    letterSpacing: tracks.open,
    textTransform: 'none',
  },
  figure: {
    fontFamily: fonts.mono,
    fontSize: letters.figure,
    fontWeight: 400,
    lineHeight: 1.3,
    letterSpacing: tracks.open,
    textTransform: 'none',
    whiteSpace: 'nowrap',
  },
  menu: {
    fontFamily: fonts.mono,
    fontSize: letters.figure,
    fontWeight: 700,
    lineHeight: 1.3,
    letterSpacing: tracks.wide,
    textTransform: 'uppercase',
  },
  action: {
    fontFamily: fonts.mono,
    fontSize: letters.label,
    fontWeight: 700,
    lineHeight: 1.3,
    letterSpacing: tracks.wide,
    textTransform: 'uppercase',
  },
  label: {
    fontFamily: fonts.mono,
    fontSize: letters.label,
    fontWeight: 400,
    lineHeight: 1.3,
    letterSpacing: tracks.wide,
    textTransform: 'uppercase',
  },
  note: {
    fontFamily: fonts.mono,
    fontSize: letters.note,
    fontWeight: 400,
    lineHeight: 1,
    letterSpacing: tracks.wide,
    textTransform: 'uppercase',
  },
})

export const tones = stylex.create({
  ink: { color: colors.ink },
  soft: { color: colors.soft },
  quiet: { color: colors.quiet },
  accent: { color: colors.accent },
  warm: { color: colors.warm },
})

export const looks = stylex.create({
  chosen: {
    color: colors.ink,
    backgroundImage: lights.chosen,
    boxShadow: lights.glow,
  },
  alert: {
    backgroundImage: `linear-gradient(90deg, color-mix(in srgb, ${colors.warm} 20%, transparent), color-mix(in srgb, ${colors.warm} 4%, transparent) 70%, transparent)`,
    boxShadow: `inset ${lines.bold} 0 0 ${colors.warm}`,
  },
  dim: { opacity: fades.dim },
  plain: {
    padding: 0,
    borderWidth: 0,
    backgroundColor: 'transparent',
    cursor: { default: 'pointer', ':disabled': 'default' },
  },
  inline: {
    display: 'inline-flex',
    alignItems: 'center',
  },
  tab: {
    display: 'inline-flex',
    alignItems: 'center',
    height: heights.small,
    paddingInline: { default: space.medium, [screens.phone]: space.small },
    textDecoration: 'none',
  },
  line: {
    borderTopWidth: lines.thin,
    borderTopStyle: 'solid',
    borderTopColor: colors.strong,
  },
  rule: {
    borderTopWidth: lines.thin,
    borderTopStyle: 'solid',
    borderTopColor: colors.faint,
  },
  branch: {
    position: 'relative',
    '::before': {
      content: '""',
      position: 'absolute',
      top: 0,
      bottom: { default: 0, ':last-child': '50%' },
      insetInlineStart: 0,
      width: lines.thin,
      backgroundColor: colors.strong,
    },
    '::after': {
      content: '""',
      position: 'absolute',
      top: '50%',
      insetInlineStart: 0,
      width: space.medium,
      height: lines.thin,
      backgroundColor: colors.strong,
    },
  },
  clip: {
    overflow: 'hidden',
    textOverflow: 'ellipsis',
    whiteSpace: 'nowrap',
  },
})
