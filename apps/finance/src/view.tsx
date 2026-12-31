import * as stylex from '@stylexjs/stylex'
import { Link } from '@salad/state/router'
import { Button } from '@salad/ui/button'
import { looks, text, tones } from '@salad/ui/styles'
import { colors, heights, page, screens, space } from '@salad/ui/tokens.stylex'
import { use, type ReactNode } from 'react'
import { useAccounts, useCharges, useFresh, useStreams, useTargets } from './client'
import { Deck } from './deck'
import { Figure } from './figure'
import { bills, owed, sides, sum, within } from './flows'
import { Money } from './list'
import { Veil } from './money'
import { route, usePeriod } from './route'
import { settings } from './settings'
import { chart } from './theme.stylex'

export type Bank = { start: (connection?: string) => void; busy: boolean; clash: string | undefined }

export function Head({ amount }: { amount: number }) {
  const { lens } = route.useParams()
  const { hidden, toggle } = use(Veil)
  const period = usePeriod(useTargets().data?.since)
  const [from, to] = period.day ? [period.day, period.day] : [period.from, period.to]
  const accounts = useAccounts().data ?? []
  const charges = within(useCharges().data ?? [], { from, to })
  const { paid, due } = bills(useStreams().data ?? [], from, to)
  const totals = { worth: sum(accounts), spending: sum(sides(charges).out), recurring: owed([...paid, ...due]) }

  return (
    <div {...stylex.props(styles.head)}>
      <button aria-label={hidden ? 'Show balances' : 'Hide balances'} onClick={toggle} {...stylex.props(looks.plain, looks.inline)}>
        <Figure amount={hidden ? undefined : amount} />
      </button>
      <nav {...stylex.props(styles.lenses)}>
        {Object.entries(settings.lenses).map(([name, key]) => (
          <Link key={key} to="/{-$lens}" params={{ lens: key }} search={({ span, at }) => ({ span, at })} resetScroll={false} {...stylex.props(text.action, tones.quiet, looks.tab, styles.lens, key === lens && looks.chosen)}>
            {name}
            {key !== lens && (
              <span {...stylex.props(text.figure, tones.soft)}>
                <Money amount={totals[key]} />
              </span>
            )}
          </Link>
        ))}
        <Deck style={styles.lens} />
      </nav>
    </div>
  )
}

export function Side({ bank, children }: { bank: Bank; children: ReactNode }) {
  const fresh = useFresh()

  return (
    <div {...stylex.props(styles.side)}>
      {bank.clash && <p {...stylex.props(text.name, looks.alert, styles.notice)}>{bank.clash} is already connected</p>}
      {fresh.data?.map(({ connection, institution }) => (
        <div key={connection} {...stylex.props(text.name, looks.alert, styles.notice)}>
          <span {...stylex.props(styles.wide)}>{institution} needs you to sign in again</span>
          <Button look="line" small onClick={() => bank.start(connection)} disabled={bank.busy || fresh.isFetching} style={styles.reconnect}>
            Reconnect
          </Button>
        </div>
      ))}
      {children}
    </div>
  )
}

export const Lost = ({ reads }: { reads: { isLoadingError: boolean }[] }) =>
  reads.some(({ isLoadingError }) => isLoadingError) && <p {...stylex.props(text.name, looks.alert, styles.notice)}>{settings.notes.lost}</p>

export const Main = ({ children }: { children: ReactNode }) => <div {...stylex.props(styles.stuck)}>{children}</div>

export const Pinned = ({ children }: { children: ReactNode }) => <div {...stylex.props(styles.stuck, styles.pinned)}>{children}</div>

const styles = stylex.create({
  stuck: {
    position: { default: 'static', [screens.roomy]: 'sticky' },
    top: `calc(3 * ${space.wide} + ${page.avatar})`,
    backgroundColor: colors.ground,
  },
  pinned: {
    zIndex: 1,
    boxShadow: `0 calc(-1 * ${space.wide}) 0 ${colors.ground}`,
  },
  head: {
    display: 'flex',
    flexWrap: 'wrap',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
    columnGap: space.wide,
    rowGap: space.large,
  },
  lenses: {
    display: 'grid',
    gridTemplateColumns: 'minmax(0, 1fr)',
    flexGrow: 1,
    flexBasis: chart.lens,
    maxWidth: { default: chart.lens, [screens.phone]: 'none' },
  },
  lens: {
    display: 'flex',
    justifyContent: 'space-between',
    gap: space.wide,
    paddingInline: space.medium,
  },
  side: {
    display: 'grid',
    gridTemplateColumns: 'minmax(0, 1fr)',
    gap: space.wide,
    gridColumnStart: {
      default: 2,
      [screens.narrow]: 1,
    },
  },
  wide: { flexGrow: 1 },
  notice: {
    display: 'flex',
    alignItems: 'center',
    gap: space.medium,
    boxSizing: 'border-box',
    minHeight: heights.large,
    marginBlock: 0,
    paddingBlock: space.small,
    paddingInlineStart: space.large,
    paddingInlineEnd: space.medium,
  },
  reconnect: {
    flexShrink: 0,
    borderColor: colors.warm,
    color: colors.warm,
  },
})
