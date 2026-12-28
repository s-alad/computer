import * as stylex from '@stylexjs/stylex'
import { Link } from '@salad/state/router'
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
import { shared } from './shared'
import { banner, chosen, colors, heights, lines, sizes, space, text } from './theme.stylex'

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
      <button aria-label={hidden ? 'Show balances' : 'Hide balances'} onClick={toggle} {...stylex.props(shared.plain)}>
        <Figure amount={hidden ? undefined : amount} />
      </button>
      <nav {...stylex.props(styles.lenses)}>
        {Object.entries(settings.lenses).map(([name, key]) => (
          <Link key={key} to="/{-$lens}" params={{ lens: key }} search={({ span, at }) => ({ span, at })} resetScroll={false} {...stylex.props(shared.label, styles.lens, key === lens && styles.on)}>
            {name}
            {key !== lens && (
              <span {...stylex.props(styles.sum)}>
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
      {bank.clash && <p {...stylex.props(styles.notice)}>{bank.clash} is already connected</p>}
      {expired.map(({ connection, institution }) => (
        <div key={connection} {...stylex.props(styles.notice)}>
          <span {...stylex.props(styles.wide)}>{institution} needs you to sign in again</span>
          <button onClick={() => bank.start(connection)} disabled={bank.busy || fresh.isFetching} {...stylex.props(shared.label, styles.reconnect)}>
            Reconnect
          </button>
        </div>
      ))}
      {children}
      {accounts.some(({ connection }) => connection) && (
        <button onClick={() => fresh.refetch()} disabled={fresh.isFetching} {...stylex.props(shared.label, shared.plain, styles.updated)}>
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
  <button aria-label="Sort" aria-pressed={open} onClick={toggle} {...stylex.props(styles.sort, open && styles.open)}>
    <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="square">
      <path d="M4 7h16M4 12h11M4 17h6" />
    </svg>
  </button>
)

export const Choices = ({ children }: { children: ReactNode }) => <div {...stylex.props(styles.across)}>{children}</div>

export const Choice = ({ on, pick, children }: { on: boolean; pick: () => void; children: ReactNode }) => (
  <button aria-pressed={on} onClick={pick} {...stylex.props(shared.label, styles.option, on && styles.lit)}>
    {children}
  </button>
)

export const Chips = ({ children }: { children: ReactNode }) => <div {...stylex.props(styles.chips)}>{children}</div>

export const Chip = ({ clear, children }: { clear: () => void; children: ReactNode }) => (
  <button onClick={clear} {...stylex.props(shared.label, styles.chip, styles.lit)}>
    {children}
    <Icon small path="M5 5l14 14M19 5L5 19" />
  </button>
)

const roomy = '@media (min-width: 901px) and (min-height: 820px)'

const styles = stylex.create({
  stuck: {
    position: { default: 'static', [roomy]: 'sticky' },
    top: `calc(${banner.top} + ${banner.type} + ${banner.bottom} + ${banner.gap})`,
    backgroundColor: colors.ground,
  },
  pinned: {
    zIndex: 1,
    boxShadow: `0 calc(-1 * ${banner.gap}) 0 ${colors.ground}`,
  },
  tools: {
    display: 'flex',
    gap: space.button,
  },
  sort: {
    display: 'grid',
    placeItems: 'center',
    flexShrink: 0,
    width: heights.button,
    height: heights.button,
    padding: 0,
    borderWidth: sizes.line,
    borderStyle: 'solid',
    borderColor: colors.strong,
    backgroundColor: 'transparent',
    color: colors.ink,
    cursor: 'pointer',
  },
  open: {
    borderColor: colors.ink,
    backgroundColor: colors.faint,
  },
  across: {
    display: 'grid',
    gridAutoFlow: 'column',
    gridAutoColumns: 'minmax(0, 1fr)',
    gap: space.button,
    marginTop: space.button,
  },
  chips: {
    display: 'flex',
    flexWrap: 'wrap',
    gap: space.button,
    marginTop: space.choice,
  },
  chip: {
    display: 'inline-flex',
    alignItems: 'center',
    gap: space.choice,
    height: heights.pill,
    paddingInline: space.tab,
    borderWidth: 0,
    backgroundColor: 'transparent',
    fontWeight: 700,
    cursor: 'pointer',
  },
  option: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    height: heights.button,
    paddingInline: space.pill,
    outlineOffset: `calc(-1 * ${lines.mid})`,
    borderWidth: sizes.line,
    borderStyle: 'solid',
    borderColor: colors.faint,
    backgroundColor: 'transparent',
    fontWeight: 700,
    cursor: 'pointer',
  },
  lit: {
    borderColor: 'transparent',
    color: colors.ink,
    backgroundImage: chosen.fill,
    boxShadow: chosen.glow,
  },
  head: {
    display: 'flex',
    flexWrap: 'wrap',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
    columnGap: space.form,
    rowGap: space.field,
  },
  lenses: {
    display: 'grid',
    gridTemplateColumns: 'minmax(0, 1fr)',
    flexGrow: 1,
    flexBasis: sizes.lens,
    maxWidth: { default: sizes.lens, '@media (max-width: 600px)': 'none' },
  },
  lens: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: space.form,
    height: heights.pill,
    paddingInline: space.tab,
    fontWeight: 700,
    lineHeight: 1,
    textDecoration: 'none',
  },
  on: {
    color: colors.ink,
    backgroundImage: chosen.fill,
    boxShadow: chosen.glow,
  },
  sum: {
    color: colors.soft,
    fontSize: text.amount,
    fontWeight: 400,
    letterSpacing: text.tight,
    textTransform: 'none',
  },
  side: {
    display: 'grid',
    gridTemplateColumns: 'minmax(0, 1fr)',
    gap: space.form,
    gridColumnStart: {
      default: 2,
      '@media (max-width: 900px)': 1,
    },
  },
  wide: { flexGrow: 1 },
  notice: {
    display: 'flex',
    alignItems: 'center',
    gap: space.heading,
    boxSizing: 'border-box',
    minHeight: sizes.bar,
    marginBlock: 0,
    paddingBlock: space.button,
    paddingInlineStart: sizes.inset,
    paddingInlineEnd: space.choice,
    backgroundImage: `linear-gradient(90deg, color-mix(in srgb, ${colors.warm} 20%, transparent), color-mix(in srgb, ${colors.warm} 4%, transparent) 70%, transparent)`,
    boxShadow: `inset ${sizes.edge} 0 0 ${colors.warm}`,
    fontSize: sizes.title,
    lineHeight: 1.2,
    letterSpacing: sizes.track,
  },
  reconnect: {
    flexShrink: 0,
    height: heights.pill,
    paddingInline: space.choice,
    borderWidth: sizes.line,
    borderStyle: 'solid',
    borderColor: colors.warm,
    backgroundColor: 'transparent',
    color: colors.warm,
    fontWeight: 700,
    cursor: { default: 'pointer', ':disabled': 'default' },
    opacity: { default: 1, ':disabled': 0.5 },
  },
  updated: {
    alignItems: 'center',
    justifySelf: 'start',
    gap: space.button,
  },
})
