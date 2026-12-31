import * as stylex from '@stylexjs/stylex'
import { text } from '@salad/ui/styles'
import { colors } from '@salad/ui/tokens.stylex'
import { Window } from '@salad/ui/window'
import { currency } from './money'
import { figure } from './theme.stylex'

export function Figure({ amount, small }: { amount?: number | undefined; small?: boolean }) {
  const size = small ? text.large : text.display
  const parts = currency.formatToParts(amount ?? 0)
  const cut = parts.findIndex(({ type }) => type === 'decimal')
  const write = (from: number, to?: number) => parts.slice(from, to).map(({ type, value }) => (type === 'minusSign' ? '−' : value)).join('')

  return (
    <Window style={styles.window}>
      {amount === undefined ? (
        <div {...stylex.props(size, styles.number, styles.blank)}>
          {parts.find(({ type }) => type === 'currency')?.value}
          {Array.from({ length: 6 }, (_, index) => (
            <span key={index} {...stylex.props(styles.block, index === 3 && styles.apart)} />
          ))}
        </div>
      ) : (
        <div {...stylex.props(size, styles.number)}>
          {write(0, cut)}
          <span {...stylex.props(styles.cents)}>{write(cut)}</span>
        </div>
      )}
    </Window>
  )
}

const styles = stylex.create({
  window: { width: 'fit-content' },
  number: { whiteSpace: 'nowrap' },
  blank: {
    display: 'flex',
    alignItems: 'center',
    gap: figure.gap,
  },
  block: {
    width: '0.46em',
    height: '0.7em',
    backgroundColor: 'currentColor',
  },
  apart: { marginLeft: figure.comma },
  cents: {
    fontSize: figure.cents,
    color: colors.quiet,
  },
})
