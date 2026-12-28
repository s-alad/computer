import * as stylex from '@stylexjs/stylex'
import type { ReactNode } from 'react'
import { text, tones } from './styles'
import { letters, lights, space } from './tokens.stylex'

export const Pill = ({ tone = 'quiet', image, children }: { tone?: keyof typeof tones; image?: string | null | undefined; children: ReactNode }) => (
  <span {...stylex.props(text.note, tones[tone], styles.pill)}>
    {image && <img src={image} alt="" {...stylex.props(styles.image)} />}
    {children}
  </span>
)

const styles = stylex.create({
  pill: {
    display: 'inline-flex',
    alignItems: 'center',
    flexShrink: 0,
    verticalAlign: 'middle',
    paddingBlock: space.tiny,
    paddingInline: space.small,
    whiteSpace: 'nowrap',
    backgroundColor: lights.tint,
  },
  image: {
    height: `calc(${letters.note} + 2 * ${space.tiny})`,
    marginBlock: `calc(-1 * ${space.tiny})`,
    marginInlineStart: `calc(-1 * ${space.small})`,
    marginInlineEnd: space.small,
  },
})
