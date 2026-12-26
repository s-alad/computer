import * as stylex from '@stylexjs/stylex'
import { fonts } from '@salad/fonts/fonts.stylex'
import { Aurora } from '@salad/ui/aurora'
import { rpalette } from '@salad/ui/palettes'
import { currency } from './money'

const bright = () => rpalette().slice(3)

export function Figure({ amount }: { amount: number }) {
  const parts = currency.formatToParts(amount)
  const cut = parts.findIndex(({ type }) => type === 'decimal')
  const text = (from: number, to?: number) => parts.slice(from, to).map(({ value }) => value).join('')

  return (
    <div {...stylex.props(styles.window)}>
      <Aurora palette={bright} {...stylex.props(styles.fill)} />
      <div {...stylex.props(styles.fill, styles.fine)} />
      <div {...stylex.props(styles.fill, styles.coarse)} />
      <div {...stylex.props(styles.mask)}>
        {text(0, cut)}
        <span {...stylex.props(styles.cents)}>{text(cut)}</span>
      </div>
    </div>
  )
}

const styles = stylex.create({
  window: {
    position: 'relative',
    width: 'fit-content',
    mixBlendMode: 'screen',
  },
  fill: {
    position: 'absolute',
    inset: 0,
    width: '100%',
    height: '100%',
    pointerEvents: 'none',
  },
  fine: {
    opacity: 0.22,
    mixBlendMode: 'multiply',
    backgroundImage: 'repeating-linear-gradient(90deg, rgba(0,0,0,0.55) 0 1px, rgba(0,0,0,0) 1px 3px)',
  },
  coarse: {
    backgroundImage: 'repeating-linear-gradient(0deg, rgba(255,255,255,0.05) 0 1px, rgba(0,0,0,0) 1px 4px)',
  },
  mask: {
    position: 'relative',
    backgroundColor: '#000000',
    color: '#ffffff',
    mixBlendMode: 'multiply',
    fontFamily: fonts.display,
    fontSize: 'clamp(64px, 9vw, 128px)',
    lineHeight: 1,
    letterSpacing: '-0.02em',
    whiteSpace: 'nowrap',
  },
  cents: {
    fontSize: '0.42em',
    letterSpacing: 0,
    color: '#8c8c8c',
  },
})
