import * as stylex from '@stylexjs/stylex'
import { fonts } from '@salad/fonts/fonts.stylex'
import { Window } from '@salad/ui/window'
import { currency } from './money'

export function Figure({ amount }: { amount?: number | undefined }) {
  const parts = currency.formatToParts(amount ?? 0)
  const cut = parts.findIndex(({ type }) => type === 'decimal')
  const text = (from: number, to?: number) => parts.slice(from, to).map(({ type, value }) => (type === 'minusSign' ? '−' : value)).join('')

  return (
    <Window style={styles.window}>
      {amount === undefined ? (
        <div {...stylex.props(styles.number, styles.blank)}>
          {parts.find(({ type }) => type === 'currency')?.value}
          {Array.from({ length: 6 }, (_, index) => (
            <span key={index} {...stylex.props(styles.block, index === 3 && styles.apart)} />
          ))}
        </div>
      ) : (
        <div {...stylex.props(styles.number)}>
          {text(0, cut)}
          <span {...stylex.props(styles.cents)}>{text(cut)}</span>
        </div>
      )}
    </Window>
  )
}

const styles = stylex.create({
  window: {
    width: 'fit-content',
  },
  number: {
    fontFamily: fonts.display,
    fontSize: 'clamp(64px, 9vw, 128px)',
    lineHeight: 1,
    letterSpacing: '-0.02em',
    whiteSpace: 'nowrap',
  },
  blank: {
    display: 'flex',
    alignItems: 'center',
    gap: '0.07em',
  },
  block: {
    width: '0.46em',
    height: '0.7em',
    backgroundColor: '#ffffff',
  },
  apart: {
    marginLeft: '0.16em',
  },
  cents: {
    fontSize: '0.42em',
    letterSpacing: 0,
    color: '#8c8c8c',
  },
})
