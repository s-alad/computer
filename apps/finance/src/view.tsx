import * as stylex from '@stylexjs/stylex'
import { Link } from '@salad/state/router'
import { looks, text, tones } from '@salad/ui/styles'
import { colors, heights, fades, lines, page, screens, space } from '@salad/ui/tokens.stylex'
import { use, type ReactNode } from 'react'
import { useAccounts, useCharges, useFresh, useStreams, useTargets } from './client'
import { ago } from './dates'
import { Figure } from './figure'
import { Icon } from './form'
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
          <Link key={key} to="/{-$lens}" params={{ lens: key }} search={({ span, at }) => ({ span, at })} resetScroll={false} {...stylex.props(text.action, tones.quiet, styles.lens, key === lens && looks.chosen)}>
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
          <button onClick={() => bank.start(connection)} disabled={bank.busy || fresh.isFetching} {...stylex.props(text.action, tones.warm, looks.plain, styles.reconnect)}>
            Reconnect
          </button>
        </div>
      ))}
      {children}
      {accounts.some(({ connection }) => connection) && (
        <button onClick={() => fresh.refetch()} disabled={fresh.isFetching} {...stylex.props(text.label, tones.quiet, looks.plain, looks.inline, styles.updated)}>
          Updated {ago(Math.min(...read))}
          <svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="square">
            <path d="M20 5v5h-5M4 19v-5h5M19.5 10A8 8 0 0 0 5 8.5M4.5 14A8 8 0 0 0 19 15.5" />
          </svg>
        </button>
      )}
    </div>
  )
}

export const Main = ({ children }: { children: ReactNode }) => <div {...stylex.props(styles.stuck)}>{children}</div>

export const Pinned = ({ children }: { children: ReactNode }) => <div {...stylex.props(styles.stuck, styles.pinned)}>{children}</div>

export const Tools = ({ children }: { children: ReactNode }) => <div {...stylex.props(styles.tools)}>{children}</div>

export const Sort = ({ open, toggle }: { open: boolean; toggle: () => void }) => (
  <button aria-label="Sort" aria-pressed={open} onClick={toggle} {...stylex.props(tones.ink, looks.plain, styles.sort, open && styles.open)}>
    <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="square">
      <path d="M4 7h16M4 12h11M4 17h6" />
    </svg>
  </button>
)

export const Choices = ({ children }: { children: ReactNode }) => <div {...stylex.props(styles.across)}>{children}</div>

export const Choice = ({ on, pick, children }: { on: boolean; pick: () => void; children: ReactNode }) => (
  <button aria-pressed={on} onClick={pick} {...stylex.props(text.action, tones.quiet, looks.plain, looks.inline, styles.option, on && looks.chosen, on && styles.lit)}>
    {children}
  </button>
)

export const Chips = ({ children }: { children: ReactNode }) => <div {...stylex.props(styles.chips)}>{children}</div>

export const Chip = ({ clear, children }: { clear: () => void; children: ReactNode }) => (
  <button onClick={clear} {...stylex.props(text.action, looks.plain, looks.inline, looks.chosen, styles.chip)}>
    {children}
    <Icon small path="M5 5l14 14M19 5L5 19" />
  </button>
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
  sort: {
    flexShrink: 0,
    width: heights.medium,
    height: heights.medium,
    borderWidth: lines.thin,
    borderStyle: 'solid',
    borderColor: colors.strong,
  },
  open: {
    borderColor: colors.ink,
    backgroundColor: colors.faint,
  },
  across: {
    display: 'grid',
    gridAutoFlow: 'column',
    gridAutoColumns: 'minmax(0, 1fr)',
    gap: space.small,
    marginTop: space.small,
  },
  chips: {
    display: 'flex',
    flexWrap: 'wrap',
    gap: space.small,
    marginTop: space.medium,
  },
  chip: {
    gap: space.medium,
    height: heights.small,
    paddingInline: space.medium,
  },
  option: {
    justifyContent: 'space-between',
    height: heights.medium,
    paddingInline: space.medium,
    outlineOffset: `calc(-1 * ${lines.mid})`,
    borderWidth: lines.thin,
    borderStyle: 'solid',
    borderColor: colors.faint,
  },
  lit: { borderColor: 'transparent' },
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
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: space.wide,
    height: heights.small,
    paddingInline: space.medium,
    textDecoration: 'none',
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
    height: heights.small,
    paddingInline: space.medium,
    borderWidth: lines.thin,
    borderStyle: 'solid',
    borderColor: 'currentColor',
    opacity: { default: 1, ':disabled': fades.dim },
  },
  updated: {
    justifySelf: 'start',
    gap: space.small,
  },
})
