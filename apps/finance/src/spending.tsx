import * as stylex from '@stylexjs/stylex'
import { fonts } from '@salad/fonts/fonts.stylex'
import { Drawer } from '@salad/ui/drawer'
import { Fold } from '@salad/ui/fold'
import { useState } from 'react'
import { useCharges, useStreams, useTargets } from './client'
import { cells, dated, days, month, monthly, named, number, short, slots, spans, weekday } from './dates'
import { bills, bunch, each, label, running, sides, sum, type Charge } from './flows'
import { Bar, Focus, Group, Inside, List, Mask, Money, Row, Section, Track } from './list'
import { money } from './money'
import { Calendar, Change, Dates, Flows, Switch, Tabs, Toggle, Under } from './picture'
import { route, useCalendar, useGo, usePeriod } from './route'
import { Rule, Target } from './rules'
import { settings } from './settings'
import { shared, styles as shell, tones } from './shared'
import { colors, glass, heights, sizes, space, text } from './theme.stylex'
import { Chip, Chips, Choice, Choices, Head, Main, Pinned, Side, Sort, Tools, type Bank } from './view'

type Open = { kind: 'target' | 'merchant' | 'charge'; id?: string }

const { Category } = settings.views

const kinds = [
  { name: 'Out', key: 'out', swatch: 'ink', word: 'charges', row: 'soft', charge: 'soft', closed: false },
  { name: 'In', key: 'in', swatch: 'accent', word: 'deposits', row: 'soft', charge: 'accent', closed: false },
  { name: 'Not counted', key: 'moved', swatch: 'quiet', word: 'charges', row: 'quiet', charge: 'quiet', closed: true },
] as const

export function Spending({ bank }: { bank: Bank }) {
  const search = route.useSearch()
  const go = useGo()
  const [calendar, show] = useCalendar()
  const [sorting, setSorting] = useState(false)
  const [find, setFind] = useState('')
  const [opens, setOpens] = useState<Record<string, boolean>>({})
  const [panel, setPanel] = useState<{ open: boolean; view?: Open }>({ open: false })
  const goals = useTargets().data
  const { span, rolling, roll, now, from, to, day: single, before, pick: turn, earlier, later } = usePeriod(goals?.since)
  const view = search.view ?? Category
  const billed = monthly(to < now ? to : now)
  const keys = slots(from, to)
  const grid = cells(from, to)
  const daily = grid[0]!.length === now.length
  const charges = useCharges(from, to).data ?? []
  const older = sides(useCharges((before ?? { from }).from, (before ?? { to }).to).data ?? []).out
  const budgeted = sides(useCharges(billed.from, billed.to).data ?? []).out
  const streams = useStreams().data ?? []
  const targets = goals?.targets ?? []
  const all = sides(charges)
  const category = all.out.some((row) => row.category === search.category) ? search.category : undefined
  const day = single ?? (search.day && search.day >= from && search.day <= to ? search.day : undefined)
  const scoped = (rows: Charge[]) => (category ? rows.filter((row) => row.category === category) : rows)
  const picked = (rows: Charge[]) => (day ? rows.filter((row) => row.day === day) : rows)
  const out = scoped(all.out)
  const listed = picked(out)
  const edge = [now, charges[0]?.day ?? ''].toSorted().at(-1)!
  const reach = keys.filter((key) => key <= edge.slice(0, key.length)).length
  const coming = category ? [] : bills(streams, from, daily ? grid.at(-1)! : to).due.filter(({ amount }) => amount > 0)
  const goal = (key: string | undefined) => targets.find((target) => target.category === (key ?? null))?.amount
  const budget = goal(category)
  const left = (budget ?? 0) - sum(scoped(budgeted))
  const past = before ? running(each(scoped(older), slots(before.from, before.to))) : []
  const prior = past[Math.min(reach, past.length) - 1] ?? 0
  const pick = (key: string) => {
    if (key.length < now.length) return go({ span: settings.span, at: `${key}-01` })
    return single ? go({ at: key }) : go({ day: key === day ? undefined : key })
  }
  const found = (rows: Charge[]) => (find ? rows.filter(({ name }) => name.toLowerCase().includes(find.toLowerCase())) : rows)
  const close = () => setPanel((panel) => ({ ...panel, open: false }))
  const { kind: showing, id: chosen } = panel.view ?? {}

  return (
    <>
      <Main>
        <Head amount={sum(listed)} />
        <Under>
          {!day && prior > 0 && <Change change={sum(out) - prior} base={prior} good={sum(out) <= prior} />}
          <Switch on={rolling} flip={roll}>
            {settings.rolling}
          </Switch>
          <Tabs tabs={spans} on={span} pick={turn} />
          <Toggle on={calendar ? 'calendar' : 'line'} pick={show} />
        </Under>
        {calendar ? (
          <Calendar
            heads={daily ? grid.slice(0, 7).map(weekday) : []}
            columns={daily ? 7 : settings.quarter}
            now={now.slice(0, grid[0]!.length)}
            picked={day}
            pick={pick}
            cells={grid.map((key) => {
              const amount = sum(out.filter((row) => row.day.startsWith(key)))
              return {
                key,
                label: daily ? number(key) : month(`${key}-01`),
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
            target={span === settings.span && !rolling ? budget : undefined}
            before={before ? named(before) : ''}
            day={day}
            pick={pick}
          />
        )}
        <Dates from={single ? `${weekday(single)} ${short(single)}` : dated(from, to)} to={single ? '' : dated(to, from)} earlier={earlier} later={later} />
      </Main>
      <Side bank={bank}>
        <Pinned>
          <Tools>
            <Gauge
              budget={budget}
              left={left}
              daily={!category && billed.to >= now && left > 0 ? left / days(now, billed.to).length : undefined}
              set={() => setPanel({ open: true, view: { kind: 'target' } })}
            />
            <Sort open={sorting} toggle={() => setSorting(!sorting)} />
          </Tools>
          <Fold open={sorting}>
            <Choices>
              {Object.entries(settings.views).map(([name, key]) => (
                <Choice key={key} on={view === key} pick={() => go({ view: key === Category ? undefined : key })}>
                  {name}
                </Choice>
              ))}
            </Choices>
            <label {...stylex.props(styles.find)}>
              <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="square">
                <path d="M11 4a7 7 0 1 0 0 14a7 7 0 0 0 0-14zM16 16l4 4" />
              </svg>
              <input value={find} onChange={(event) => setFind(event.target.value)} placeholder="Find a charge" {...stylex.props(shell.input, shared.label, styles.typed)} />
            </label>
          </Fold>
          {((day && !single) || category) && (
            <Chips>
              {day && !single && (
                <Chip clear={() => go({ day: undefined })}>
                  {weekday(day)} {short(day)}
                </Chip>
              )}
              {category && <Chip clear={() => go({ category: undefined })}>{label(category)}</Chip>}
            </Chips>
          )}
        </Pinned>
        <Ledger
          rows={{ out: found(view === Category ? picked(all.out) : listed), in: found(picked(all.in)), moved: found(picked(all.moved)) }}
          sums={{ out: sum(found(listed)), in: sum(found(picked(all.in))), moved: sum(found(picked(all.moved))) }}
          parts={bunch(picked(all.out), (row) => row.category)}
          whole={sum(picked(all.out))}
          category={category}
          view={view}
          opened={(key, usual) => opens[key] ?? (usual || Boolean(day || find))}
          flip={(key, open) => setOpens({ ...opens, [key]: !open })}
          used={(key) => (day || goal(key) === undefined ? undefined : sum(budgeted.filter((row) => row.category === key)) / goal(key)!)}
          focus={(key) => go({ category: key === category ? undefined : key })}
          show={(kind, id) => setPanel({ open: true, view: { kind, id } })}
        />
      </Side>
      <Drawer open={panel.open} close={close} style={shell.panel}>
        {showing === 'target' && <Target key={category} category={category} goal={budget} close={close} />}
        {showing && showing !== 'target' && (
          <Rule
            key={chosen}
            merchant={showing === 'merchant'}
            heading={named({ from, to })}
            rows={[...all.out, ...all.in, ...all.moved].filter((row) => (showing === 'merchant' ? row.group : row.id) === chosen)}
            show={(id) => setPanel({ open: true, view: { kind: 'charge', id } })}
          />
        )}
      </Drawer>
    </>
  )
}

function Gauge({ budget, left, daily, set }: { budget: number | undefined; left: number; daily: number | undefined; set: () => void }) {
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

type Kind = (typeof kinds)[number]
type View = (typeof settings.views)[keyof typeof settings.views]

function Ledger({
  rows,
  sums,
  parts,
  whole,
  category,
  view,
  opened,
  flip,
  used,
  focus,
  show,
}: {
  rows: Record<Kind['key'], Charge[]>
  sums: Record<Kind['key'], number>
  parts: { key: string; amount: number }[]
  whole: number
  category: string | undefined
  view: View
  opened: (key: string, usual: boolean) => boolean
  flip: (key: string, open: boolean) => void
  used: (key: string) => number | undefined
  focus: (key: string) => void
  show: (kind: 'merchant' | 'charge', id: string) => void
}) {
  const shops = (kind: Kind, found: Charge[], inset = false) =>
    bunch(found, (row) => row.group).map(({ key, rows: [first, ...more], amount }) => (
      <Row
        key={key}
        site={[first, ...more].find((row) => row?.site)?.site}
        name={first!.name}
        sub={first!.memo && first!.memo !== first!.name ? first!.memo : first!.detail && label(first!.detail)}
        digits={more.length ? `${more.length + 1} ${kind.word}` : first!.pending ? 'Pending' : first!.other?.mask && <Mask mask={first!.other.mask} />}
        amount={amount}
        tone={!more.length && first!.pending ? 'quiet' : kind.row}
        inset={inset}
        pick={() => show('merchant', key)}
      />
    ))
  const lists = {
    category: (kind: Kind, found: Charge[]) =>
      bunch(found, (row) => row.category).map(({ key, rows, amount }, index) => {
        const top = kind.key === 'out'
        const lit = top && key === category
        const open = opened(`${kind.key} ${key}`, kind.closed || lit)
        return (
          <Focus key={key} on={top && category ? lit : undefined}>
            <Group
              name={label(key)}
              amount={amount}
              {...(!kind.closed && { fill: top ? parts.findIndex((part) => part.key === key) : index })}
              tone={kind.swatch}
              share={top && amount > 0 && amount / whole}
              note={top && used(key) !== undefined && <Track share={used(key)!} />}
              inset={lit}
              open={open}
              pick={() => flip(`${kind.key} ${key}`, open)}
            />
            {open && <Inside>{shops(kind, rows, lit)}</Inside>}
          </Focus>
        )
      }),
    merchant: shops,
    day: (kind: Kind, found: Charge[]) =>
      bunch(found, (row) => row.day)
        .toSorted((a, b) => b.key.localeCompare(a.key))
        .map(({ key, rows, amount }) => (
          <div key={key}>
            <Group name={`${weekday(key)} ${short(key)}`} amount={amount} />
            {rows.map((row) => (
              <Row
                key={row.id}
                site={row.site}
                name={row.name}
                sub={row.detail && label(row.detail)}
                digits={row.pending ? 'Pending' : row.mask && <Mask mask={row.mask} />}
                amount={row.amount}
                tone={row.pending ? 'quiet' : kind.charge}
                pick={() => show('charge', row.id)}
              />
            ))}
          </div>
        )),
  }

  return (
    <List>
      {parts.filter(({ amount }) => amount > 0).length > 1 && (
        <Bar parts={parts.map(({ key, amount }, fill) => ({ key, label: label(key), size: amount, fill, faded: Boolean(category) && key !== category }))} pick={focus} />
      )}
      {kinds.map((kind) => {
        const open = opened(kind.key, !kind.closed)
        return (
          <Focus key={kind.key} on={category && kind.key !== 'out' ? false : undefined}>
            <Section name={kind.name} amount={sums[kind.key]} tone={kind.closed ? 'quiet' : 'ink'} open={open} pick={() => flip(kind.key, open)} />
            {open && <div {...stylex.props(kind.closed && tones.quiet)}>{lists[view](kind, rows[kind.key])}</div>}
          </Focus>
        )
      })}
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
