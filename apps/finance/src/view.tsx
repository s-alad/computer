import * as stylex from '@stylexjs/stylex'
import { Link } from '@salad/state/router'
import { Button } from '@salad/ui/button'
import { Fold } from '@salad/ui/fold'
import { Icon } from '@salad/ui/icon'
import { looks, text, tones } from '@salad/ui/styles'
import { colors, heights, lines, page, screens, space } from '@salad/ui/tokens.stylex'
import { use, type ReactNode } from 'react'
import { useAccounts, useCharges, useFresh, useStreams, useTargets } from './client'
import { ago } from './dates'
import { Figure } from './figure'
import { bills, owed, sides, sum } from './flows'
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
  const charges = useCharges(from, to).data ?? []
  const { paid, due } = bills(useStreams().data ?? [], from, to)
  const totals = { worth: sum(accounts), spending: sum(sides(charges).out), recurring: owed([...paid, ...due]) }

  return (
    <div {...stylex.props(styles.head)}>
      <button aria-label={hidden ? 'Show balances' : 'Hide balances'} onClick={toggle} {...stylex.props(tones.quiet, looks.plain, looks.inline)}>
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
      </nav>
    </div>
  )
}

export function Side({ bank, children }: { bank: Bank; children: ReactNode }) {
  const fresh = useFresh()
  const accounts = useAccounts().data ?? []
  const expired = fresh.data ?? []
  const read = accounts.flatMap(({ connection, synced }) => (synced && !expired.some((late) => late.connection === connection) ? [Date.parse(synced)] : []))

  return (
    <div {...stylex.props(styles.side)}>
      {bank.clash && <p {...stylex.props(text.name, styles.notice)}>{bank.clash} is already connected</p>}
      {expired.map(({ connection, institution }) => (
        <div key={connection} {...stylex.props(text.name, styles.notice)}>
          <span {...stylex.props(styles.wide)}>{institution} needs you to sign in again</span>
          <Button look="line" small onClick={() => bank.start(connection)} disabled={bank.busy || fresh.isFetching} style={styles.reconnect}>
            Reconnect
          </Button>
        </div>
      ))}
      {children}
      {accounts.some(({ connection }) => connection) && (
        <Button look="bare" onClick={() => fresh.refetch()} disabled={fresh.isFetching} style={[text.label, styles.updated]}>
          Updated {ago(Math.min(...read))}
          <Icon name="refresh" small />
        </Button>
      )}
    </div>
  )
}

export const Main = ({ children }: { children: ReactNode }) => <div {...stylex.props(styles.stuck)}>{children}</div>

export const Pinned = ({ children }: { children: ReactNode }) => <div {...stylex.props(styles.stuck, styles.pinned)}>{children}</div>

export const Tools = ({ children }: { children: ReactNode }) => <div {...stylex.props(styles.tools)}>{children}</div>

export const Sort = ({ open, toggle }: { open: boolean; toggle: () => void }) => (
  <Button look="line" aria-label="Sort" aria-pressed={open} onClick={toggle} style={[styles.square, open && styles.open]}>
    <Icon name="sort" />
  </Button>
)

export const Sorting = ({ open, children }: { open: boolean; children: ReactNode }) => (
  <Fold open={open}>
    <div {...stylex.props(styles.sorting)}>{children}</div>
  </Fold>
)

export const Chips = ({ children }: { children: ReactNode }) => <div {...stylex.props(styles.chips)}>{children}</div>

export const Chip = ({ clear, children }: { clear: () => void; children: ReactNode }) => (
  <Button look="bare" small onClick={clear} style={[looks.tab, looks.chosen, styles.chip]}>
    {children}
    <Icon name="close" small style={tones.quiet} />
  </Button>
)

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
  tools: {
    display: 'flex',
    gap: space.small,
  },
  square: {
    flexShrink: 0,
    width: heights.medium,
    paddingInline: 0,
  },
  open: {
    borderColor: colors.ink,
    backgroundColor: colors.faint,
  },
  sorting: {
    display: 'grid',
    gap: space.small,
    paddingTop: space.small,
  },
  chips: {
    display: 'flex',
    flexWrap: 'wrap',
    gap: space.small,
    marginTop: space.medium,
  },
  chip: {
    gap: space.medium,
    paddingInline: space.medium,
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
    backgroundImage: `linear-gradient(90deg, color-mix(in srgb, ${colors.warm} 20%, transparent), color-mix(in srgb, ${colors.warm} 4%, transparent) 70%, transparent)`,
    boxShadow: `inset ${lines.bold} 0 0 ${colors.warm}`,
  },
  reconnect: {
    flexShrink: 0,
    borderColor: colors.warm,
    color: colors.warm,
  },
  updated: { justifySelf: 'start' },
})
