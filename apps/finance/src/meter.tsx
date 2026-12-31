import * as stylex from '@stylexjs/stylex'
import { looks, text, tones } from '@salad/ui/styles'
import { heights, screens, space } from '@salad/ui/tokens.stylex'
import { Money, Track } from './list'

type Figure = { amount: number; word: string }

export function Meter({ main, aside, whole, of, share, pick }: { main: Figure; aside?: Figure | false; whole: number; of?: string; share: number; pick?: () => void }) {
  const Tag = pick ? 'button' : 'div'
  return (
    <Tag onClick={pick} {...stylex.props(pick && looks.plain, looks.inline, styles.meter)}>
      <span {...stylex.props(text.figure, styles.pair, share > 1 ? tones.warm : tones.ink)}>
        <Money amount={main.amount} />
        <span {...stylex.props(text.label, tones.quiet)}>{main.word}</span>
      </span>
      {aside && (
        <span {...stylex.props(text.figure, tones.soft, styles.pair, styles.aside)}>
          <Money amount={aside.amount} />
          <span {...stylex.props(text.label, tones.quiet)}>{aside.word}</span>
        </span>
      )}
      <span {...stylex.props(text.figure, tones.soft, styles.pair, styles.of, !of && styles.spare)}>
        <span {...stylex.props(text.label, tones.quiet)}>{of ?? 'of'}</span>
        <Money amount={whole} />
      </span>
      <Track share={share} tone="ink" style={styles.rail} />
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
  of: { marginInlineStart: 'auto' },
  spare: { display: { default: 'inline-flex', [screens.phone]: 'none' } },
  rail: {
    position: 'absolute',
    insetInlineStart: 0,
    bottom: 0,
    width: '100%',
  },
})
