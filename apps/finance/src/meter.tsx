import * as stylex from '@stylexjs/stylex'
import { looks, text, tones } from '@salad/ui/styles'
import { colors, heights, lines, screens, space } from '@salad/ui/tokens.stylex'
import { Money } from './list'

type Figure = { amount: number; word: string }

export function Meter({ main, aside, whole, share, over, pick }: { main: Figure; aside?: Figure | false; whole: number; share: number; over?: boolean; pick?: () => void }) {
  const Tag = pick ? 'button' : 'div'
  return (
    <Tag onClick={pick} {...stylex.props(pick && looks.plain, looks.inline, styles.meter)}>
      <span {...stylex.props(text.figure, styles.pair, over ? tones.warm : tones.ink)}>
        <Money amount={main.amount} />
        <span {...stylex.props(text.label, tones.quiet)}>{main.word}</span>
      </span>
      {aside && (
        <span {...stylex.props(text.figure, tones.soft, styles.pair, styles.aside)}>
          <Money amount={aside.amount} />
          <span {...stylex.props(text.label, tones.quiet)}>{aside.word}</span>
        </span>
      )}
      <span {...stylex.props(text.figure, tones.soft, styles.pair, styles.of)}>
        <span {...stylex.props(text.label, tones.quiet)}>of</span>
        <Money amount={whole} />
      </span>
      <i {...stylex.props(styles.rail)}>
        <i {...stylex.props(styles.used(`${Math.min(share, 1) * 100}%`), over ? tones.warm : tones.ink)} />
      </i>
    </Tag>
  )
}

const styles = stylex.create({
  meter: {
    position: 'relative',
    flexGrow: 1,
    justifyContent: 'flex-start',
    gap: space.large,
    boxSizing: 'border-box',
    minWidth: 0,
    height: heights.medium,
    paddingBottom: space.tiny,
  },
  pair: {
    display: 'inline-flex',
    alignItems: 'baseline',
    gap: space.small,
  },
  aside: {
    marginInlineEnd: { default: 'auto', [screens.phone]: 0 },
    marginInlineStart: { default: 0, [screens.phone]: 'auto' },
  },
  of: {
    marginInlineStart: 'auto',
    display: { default: 'inline-flex', [screens.phone]: 'none' },
  },
  rail: {
    position: 'absolute',
    insetInline: 0,
    bottom: 0,
    height: lines.bold,
    backgroundColor: colors.faint,
  },
  used: (width: string) => ({
    display: 'block',
    width,
    height: '100%',
    backgroundColor: 'currentColor',
  }),
})
