import * as stylex from '@stylexjs/stylex'
import type { ReactNode } from 'react'
import { Icon } from './icon'
import { looks, text, tones } from './styles'
import { heights, letters, lights, space } from './tokens.stylex'

export type Tap = { title?: string; on?: boolean; pick?: () => void }

export const Pill = ({ tone = 'quiet', image, title, on, pick, children }: Tap & { tone?: keyof typeof tones; image?: string | null | undefined; children: ReactNode }) => {
  const Tag = pick ? 'button' : 'span'
  return (
    <Tag title={title} onClick={pick} {...stylex.props(text.note, tones[pick ? 'ink' : tone], styles.pill, pick && styles.tap, on && looks.chosen)}>
      {image && <img src={image} alt="" {...stylex.props(styles.image)} />}
      <span {...stylex.props(looks.inline, styles.words)}>{children}</span>
      {pick && <Icon small name={on ? 'close' : 'down'} style={tones.quiet} />}
    </Tag>
  )
}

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
  tap: {
    position: 'relative',
    gap: space.small,
    minWidth: 'auto',
    maxWidth: '100%',
    borderWidth: 0,
    textAlign: 'start',
    whiteSpace: 'normal',
    cursor: 'pointer',
    '::before': {
      content: '""',
      position: 'absolute',
      insetInline: 0,
      insetBlock: `calc(-1 * ${space.medium})`,
    },
  },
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
