import * as stylex from '@stylexjs/stylex'
import type { ComponentProps } from 'react'
import { looks, text } from './styles'
import { colors, fades, heights, lines, space } from './tokens.stylex'

type Props = Omit<ComponentProps<'button'>, 'style' | 'className'> & { look?: keyof typeof kinds; small?: boolean; style?: stylex.StyleXStyles }

export const Button = ({ look = 'solid', small, style, ...props }: Props) => (
  <button type="button" {...props} {...stylex.props(text.action, looks.plain, looks.inline, styles.button, small && styles.small, kinds[look], style)} />
)

const styles = stylex.create({
  button: {
    justifyContent: 'center',
    gap: space.small,
    height: heights.medium,
    paddingInline: space.large,
    opacity: { default: 1, ':disabled': fades.dim },
  },
  small: {
    height: heights.small,
    paddingInline: space.medium,
  },
})

const kinds = stylex.create({
  solid: {
    backgroundColor: colors.accent,
    color: colors.ground,
  },
  line: {
    borderWidth: lines.thin,
    borderStyle: 'solid',
    borderColor: colors.strong,
    color: colors.ink,
  },
  warm: {
    justifySelf: 'center',
    color: colors.warm,
  },
  bare: {
    alignSelf: 'stretch',
    height: 'auto',
    marginInlineEnd: `calc(-1 * ${space.large})`,
    color: colors.quiet,
  },
})
