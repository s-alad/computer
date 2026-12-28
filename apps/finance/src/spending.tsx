import * as stylex from '@stylexjs/stylex'
import { fonts } from '@salad/fonts/fonts.stylex'
import { Drawer } from '@salad/ui/drawer'
import { Fold } from '@salad/ui/fold'
import { useState, type ReactNode } from 'react'
import { useCharges, useStreams, useTargets } from './client'
import { days, frame, month, move, number, short, slots, today, weekday, year } from './dates'
import { bills, bunch, each, label, running, sides, sum, type Charge } from './flows'
import { Bar, Focus, Group, List, Mask, Member, Money, Row, Section, Track } from './list'
import { money } from './money'
import { Calendar, Change, Dates, Day, Flows, Tabs, Toggle, Under } from './picture'
import { route, useGo } from './route'
import { Rule, Target } from './rules'
import { settings } from './settings'
import { shared, styles as shell, tones } from './shared'
import { colors, glass, heights, sizes, space, text } from './theme.stylex'
import { Choice, Choices, Head, Main, Pinned, Side, Sort, Tools, type Bank } from './view'

type Open = { kind: 'target' | 'merchant' | 'charge'; id?: string }

const { Category, Merchant, Day: Daily } = settings.groups

const kinds = [
  { name: 'Out', key: 'out', swatch: 'ink', word: 'charges', row: 'soft', charge: 'soft', closed: false },
  { name: 'In', key: 'in', swatch: 'accent', word: 'deposits', row: 'soft', charge: 'accent', closed: false },
  { name: 'Not counted', key: 'moved', swatch: 'quiet', word: 'charges', row: 'quiet', charge: 'quiet', closed: true },
] as const

export function Spending({ bank }: { bank: Bank }) {
  const search = route.useSearch()
  const go = useGo()
  const [sorting, setSorting] = useState(false)
  const [find, setFind] = useState('')
  const [panel, setPanel] = useState<{ open: boolean; view?: Open }>({ open: false })
  const now = today()
  const period = search.period ?? settings.period
  const levels = search.group?.length ? [...new Set(search.group)] : [Category]
  const { from, to } = frame(period, search.at ?? now)
  const before = frame(period, move(from, -1, 'day'))
  const billed = frame('month', to < now ? to : now)
  const keys = slots(period, from, to)
  const grid = period === 'year' ? keys : days(frame('week', from).from, frame('week', to).to)
  const named = { week: short, month, year }[period]
  const charges = useCharges(from, to).data ?? []
  const earlier = sides(useCharges(before.from, before.to).data ?? []).out
  const monthly = sides(useCharges(billed.from, billed.to).data ?? []).out
  const streams = useStreams().data ?? []
  const targets = useTargets().data?.targets ?? []
  const all = sides(charges)
  const category = all.out.some((row) => row.category === search.category) ? search.category : undefined
  const day = period !== 'year' && search.day && search.day >= from && search.day <= to ? search.day : undefined
  const scoped = (rows: Charge[]) => (category ? rows.filter((row) => row.category === category) : rows)
  const out = scoped(all.out)
  const listed = day ? out.filter((row) => row.day === day) : out
  const edge = [now, charges[0]?.day ?? ''].toSorted().at(-1)!
  const reach = keys.filter((key) => key <= edge.slice(0, key.length)).length
  const coming = category ? [] : bills(streams, from, period === 'year' ? to : grid.at(-1)!).due.filter(({ amount }) => amount > 0)
  const goal = (key: string | undefined) => targets.find((target) => target.category === (key ?? null))?.amount
  const budget = period === 'year' ? undefined : goal(category)
  const left = (budget ?? 0) - sum(scoped(monthly))
  const past = running(each(scoped(earlier), slots(period, before.from, before.to)))
  const prior = past[Math.min(reach, past.length) - 1] ?? 0
  const pick = (key: string) => (period === 'year' ? go({ period: 'month', at: `${key}-01` }) : go({ day: key === day ? undefined : key }))
  const found = (rows: Charge[]) => (find ? rows.filter(({ name }) => name.toLowerCase().includes(find.toLowerCase())) : rows)
  const close = () => setPanel((panel) => ({ ...panel, open: false }))
  const { kind: showing, id: chosen } = panel.view ?? {}

  return (
    <>
      <Main>
        <Head amount={sum(listed)} />
        <Under>
          {day && (
            <Day>
              {weekday(day)} {short(day)}
            </Day>
          )}
          {!day && prior > 0 && <Change change={sum(out) - prior} base={prior} good={sum(out) <= prior} />}
          <Tabs tabs={Object.entries(settings.periods)} on={period} pick={(period) => go({ period })} />
          <Toggle on={search.calendar ? 'calendar' : 'line'} pick={(picture) => go({ calendar: picture === 'calendar' || undefined })} />
        </Under>
        {search.calendar ? (
          <Calendar
            heads={period === 'year' ? [] : grid.slice(0, 7).map(weekday)}
            columns={period === 'year' ? settings.quarter : 7}
            now={now.slice(0, keys[0]!.length)}
            picked={day}
            pick={pick}
            cells={grid.map((key) => {
              const amount = sum(out.filter((row) => row.day.startsWith(key)))
              return {
                key,
                label: period === 'year' ? month(`${key}-01`) : number(key),
                size: Math.max(amount, 0),
                text: amount ? money(amount) : undefined,
                due: sum(coming.filter((bill) => bill.day.startsWith(key))),
                outside: key < from.slice(0, key.length) || key > to.slice(0, key.length),
              }
            })}
          />
        ) : (
          <Flows
            keys={keys}
            reach={reach}
            went={each(out, keys)}
            came={category ? [] : each(all.in, keys)}
            ahead={each(coming, keys).map((amount, index) => (index < reach ? 0 : amount))}
            past={past.slice(0, keys.length)}
            target={period === 'month' ? budget : undefined}
            before={named(before.from)}
            day={day}
            pick={pick}
          />
        )}
        <Dates from={short(from)} to={short(to)} earlier={() => go({ at: before.from })} later={to < now ? () => go({ at: move(to, 1, 'day') }) : undefined} />
      </Main>
      <Side bank={bank}>
        <Pinned>
          <Tools>
            <Gauge
              budget={budget}
              left={left}
              daily={!category && billed.to >= now && left > 0 ? left / days(now, billed.to).length : undefined}
              {...(period !== 'year' && { set: () => setPanel({ open: true, view: { kind: 'target' } }) })}
            />
            <Sort open={sorting} toggle={() => setSorting(!sorting)} />
          </Tools>
          <Fold open={sorting}>
            <Choices>
              {Object.entries(settings.groups).map(([name, key]) => (
                <Choice
                  key={key}
                  on={levels.includes(key)}
                  pick={() => {
                    const next = levels.includes(key) ? levels.filter((level) => level !== key) : [...levels, key]
                    if (next.length) void go({ group: next })
                  }}
                >
                  {name}
                  {levels.length > 1 && levels.includes(key) && <span>{levels.indexOf(key) + 1}</span>}
                </Choice>
              ))}
              <Choice on={Boolean(search.details)} pick={() => go({ details: !search.details || undefined })}>
                Details
              </Choice>
            </Choices>
            <label {...stylex.props(styles.find)}>
              <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="square">
                <path d="M11 4a7 7 0 1 0 0 14a7 7 0 0 0 0-14zM16 16l4 4" />
              </svg>
              <input value={find} onChange={(event) => setFind(event.target.value)} placeholder="Find a charge" {...stylex.props(shell.input, shared.label, styles.typed)} />
            </label>
          </Fold>
        </Pinned>
        <Ledger
          rows={{ out: found(day || levels[0] !== Category ? listed : all.out), in: found(all.in), moved: found(all.moved) }}
          parts={bunch(day ? listed : all.out, (row) => row.category)}
          whole={sum(all.out)}
          category={category}
          flat={Boolean(day)}
          levels={levels}
          open={Boolean(search.details || find)}
          used={(key) => (period === 'year' || goal(key) === undefined ? undefined : sum(monthly.filter((row) => row.category === key)) / goal(key)!)}
          focus={(key) => go({ category: key === category ? undefined : key })}
          show={(kind, id) => setPanel({ open: true, view: { kind, id } })}
        />
      </Side>
      <Drawer open={panel.open} close={close} style={shell.panel}>
        {showing === 'target' && <Target key={category} category={category} goal={budget} close={close} />}
        {showing && showing !== 'target' && (
          <Rule
            merchant={showing === 'merchant'}
            heading={named(from)}
            rows={[...all.out, ...all.in, ...all.moved].filter((row) => (showing === 'merchant' ? row.merchant : row.id) === chosen)}
          />
        )}
      </Drawer>
    </>
  )
}

function Gauge({ budget, left, daily, set }: { budget: number | undefined; left: number; daily: number | undefined; set?: () => void }) {
  if (!set) return <span {...stylex.props(styles.wide)} />
  if (budget === undefined)
    return (
      <button onClick={set} {...stylex.props(shared.label, styles.wide, styles.set)}>
        Set a target
      </button>
    )

  return (
    <button onClick={set} {...stylex.props(styles.wide, styles.meter)}>
      <span {...stylex.props(styles.pair, left < 0 ? tones.warm : tones.ink)}>
        <Money amount={Math.abs(left)} />
        <span {...stylex.props(shared.label)}>{left < 0 ? 'over' : 'left'}</span>
      </span>
      {daily !== undefined && (
        <span {...stylex.props(styles.pair, styles.daily, tones.soft)}>
          <Money amount={daily} />
          <span {...stylex.props(shared.label)}>a day</span>
        </span>
      )}
      <span {...stylex.props(styles.pair, styles.of, tones.soft)}>
        <span {...stylex.props(shared.label)}>of</span>
        <Money amount={budget} />
      </span>
      <i {...stylex.props(styles.rail)}>
        <i {...stylex.props(styles.used(`${Math.min(1 - left / budget, 1) * 100}%`), left < 0 ? tones.warm : tones.ink)} />
      </i>
    </button>
  )
}

type Level = (typeof settings.groups)[keyof typeof settings.groups]
type Kind = (typeof kinds)[number]

const keyed = { category: (row: Charge) => row.category, merchant: (row: Charge) => row.merchant, day: (row: Charge) => row.day }

function Ledger({
  rows,
  parts,
  whole,
  category,
  flat,
  levels,
  open,
  used,
  focus,
  show,
}: {
  rows: Record<Kind['key'], Charge[]>
  parts: { key: string; amount: number }[]
  whole: number
  category: string | undefined
  flat: boolean
  levels: Level[]
  open: boolean
  used: (key: string) => number | undefined
  focus: (key: string) => void
  show: (kind: 'merchant' | 'charge', id: string) => void
}) {
  const charge = (row: Charge, tone: keyof typeof tones, inset = false) => (
    <Row
      key={row.id}
      site={row.site}
      name={row.name}
      sub={row.detail && label(row.detail)}
      digits={row.pending ? 'Pending' : row.mask && <Mask mask={row.mask} />}
      amount={row.amount}
      tone={row.pending ? 'quiet' : tone}
      inset={inset}
      pick={() => show('charge', row.id)}
    />
  )
  const nest = (kind: Kind, found: Charge[], [level, ...rest]: Level[], depth = 0, inset = false, shop = false): ReactNode => {
    if (!level)
      return (
        open &&
        found.map((row) =>
          shop ? (
            <Member key={row.id} name={short(row.day)} digits={row.mask && <Mask mask={row.mask} />} amount={row.amount} indent inset={inset} pick={() => show('charge', row.id)} />
          ) : (
            charge(row, kind.charge, inset)
          ),
        )
      )
    const groups = bunch(found, keyed[level])
    return (level === Daily ? groups.toSorted((a, b) => b.key.localeCompare(a.key)) : groups).map(({ key, rows: [first, ...more], amount }, index) => {
      const top = level === Category && !depth && kind.key === 'out'
      const within = inset || (top && key === category)
      const name = level === Daily ? `${weekday(key)} ${short(key)}` : label(key)
      return (
        <Focus key={key} on={top && category ? key === category : undefined}>
          {level === Merchant ? (
            <Row
              site={[first, ...more].find((row) => row?.site)?.site}
              name={first!.name}
              sub={first!.detail && label(first!.detail)}
              digits={more.length ? `${more.length + 1} ${kind.word}` : first!.pending && 'Pending'}
              amount={amount}
              tone={!more.length && first!.pending ? 'quiet' : kind.row}
              inset={within}
              pick={() => show('merchant', key)}
            />
          ) : depth ? (
            <Member name={name} amount={amount} indent={shop} inset={within} />
          ) : (
            <Group
              name={name}
              amount={amount}
              {...(level === Category && !kind.closed && { fill: top ? parts.findIndex((part) => part.key === key) : index })}
              tone={kind.swatch}
              share={top && amount > 0 && amount / whole}
              note={top && used(key) !== undefined && <Track share={used(key)!} />}
              inset={within}
              {...(top && { pick: () => focus(key) })}
            />
          )}
          {nest(kind, [first!, ...more], top && key === category && !rest.length ? [Merchant] : rest, depth + 1, within, shop || level === Merchant)}
        </Focus>
      )
    })
  }

  return (
    <List>
      {parts.filter(({ amount }) => amount > 0).length > 1 && (
        <Bar parts={parts.map(({ key, amount }, fill) => ({ key, label: label(key), size: amount, fill, faded: Boolean(category) && key !== category }))} pick={focus} />
      )}
      {kinds
        .filter(({ key }) => key === 'out' || (rows[key].length > 0 && !flat && (!category || levels[0] === Category)))
        .map((kind) => (
          <Focus key={kind.key} on={category && kind.key !== 'out' ? false : undefined}>
            <Section name={kind.name} amount={sum(rows[kind.key])} tone={kind.closed ? 'quiet' : 'ink'} dim={Boolean(category) && kind.key === 'out' && levels[0] === Category} />
            <div {...stylex.props(kind.closed && tones.quiet)}>
              {flat && rows[kind.key].toSorted((a, b) => b.amount - a.amount).map((row) => charge(row, kind.charge))}
              {!flat && (open || !kind.closed) && nest(kind, rows[kind.key], levels)}
            </div>
          </Focus>
        ))}
    </List>
  )
}

const styles = stylex.create({
  wide: {
    flexGrow: 1,
    minWidth: 0,
  },
  set: {
    height: heights.button,
    borderWidth: sizes.line,
    borderStyle: 'solid',
    borderColor: colors.strong,
    backgroundColor: 'transparent',
    color: colors.ink,
    fontWeight: 700,
    cursor: 'pointer',
  },
  meter: {
    position: 'relative',
    display: 'flex',
    alignItems: 'center',
    gap: space.field,
    boxSizing: 'border-box',
    height: heights.button,
    paddingTop: 0,
    paddingInline: 0,
    paddingBottom: space.tabs,
    borderWidth: 0,
    backgroundColor: 'transparent',
    fontFamily: 'inherit',
    cursor: 'pointer',
  },
  pair: {
    display: 'inline-flex',
    alignItems: 'baseline',
    gap: space.label,
    fontFamily: fonts.mono,
    fontSize: text.figure,
    letterSpacing: text.tight,
    whiteSpace: 'nowrap',
  },
  daily: {
    marginInlineEnd: { default: 'auto', '@media (max-width: 600px)': 0 },
    marginInlineStart: { default: 0, '@media (max-width: 600px)': 'auto' },
    fontSize: { default: text.small, '@media (max-width: 600px)': text.figure },
  },
  of: {
    marginInlineStart: 'auto',
    display: { default: 'inline-flex', '@media (max-width: 600px)': 'none' },
  },
  rail: {
    position: 'absolute',
    insetInline: 0,
    bottom: 0,
    height: sizes.rail,
    backgroundColor: colors.faint,
  },
  used: (width: string) => ({
    display: 'block',
    width,
    height: '100%',
    backgroundColor: 'currentColor',
  }),
  find: {
    display: 'flex',
    alignItems: 'center',
    gap: space.label,
    boxSizing: 'border-box',
    height: heights.button,
    marginTop: space.button,
    paddingInline: space.pill,
    color: colors.quiet,
    backgroundImage: glass.fill,
    boxShadow: glass.glow,
  },
  typed: {
    color: colors.ink,
    '::placeholder': { color: colors.quiet },
  },
})
