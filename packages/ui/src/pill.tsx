import * as stylex from '@stylexjs/stylex'
import type { ReactNode } from 'react'
import { looks, text, tones } from './styles'
import { heights, letters, lights, space } from './tokens.stylex'

export const Pill = ({ tone = 'quiet', small, image, children }: { tone?: keyof typeof tones; small?: boolean; image?: string | null | undefined; children: ReactNode }) => (
  <span {...stylex.props(text.note, tones[tone], styles.pill, small && styles.small)}>
    {image && <img src={image} alt="" {...stylex.props(styles.image)} />}
    <span {...stylex.props(looks.inline, styles.words)}>{children}</span>
  </span>
)

const styles = stylex.create({
  pill: {
    display: 'inline-flex',
    alignItems: 'center',
    flexShrink: 0,
    boxSizing: 'border-box',
    minWidth: { default: 'auto', ':last-child': `calc(2 * ${heights.medium})` },
    verticalAlign: 'middle',
    paddingBlock: space.tiny,
    paddingInline: space.small,
    whiteSpace: 'nowrap',
    backgroundColor: lights.tint,
  },
  small: { minWidth: heights.large },
  words: {
    flexGrow: 1,
    justifyContent: 'center',
  },
  image: {
    height: `calc(${letters.note} + 2 * ${space.tiny})`,
    marginBlock: `calc(-1 * ${space.tiny})`,
    marginInlineStart: `calc(-1 * ${space.small})`,
    marginInlineEnd: space.small,
  },
})
