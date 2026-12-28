import * as stylex from '@stylexjs/stylex'
import { fonts } from '@salad/fonts/fonts.stylex'
import { Chart, fit, level } from '@salad/ui/chart'
import { Drawer } from '@salad/ui/drawer'
import { Fold } from '@salad/ui/fold'
import { use, useState } from 'react'
import { useCharges, useStreams, useTargets } from './client'
import { days, frame, month, move, number, short, slots, today, weekday, year } from './dates'
import { bills, bunch, each, label, running, sides, sum, type Charge } from './flows'
import { Bar, Focus, Group, List, Mask, Member, Money, Row, Section, Track } from './list'
import { compact, money, Veil } from './money'
import { Calendar, Change, Dates, Day, Frame, Goal, Layer, Mark, Picture, Strip, Tabs, Tag, Toggle, Under } from './picture'
import { route, useGo } from './route'
import { Rule, Target } from './rules'
import { settings } from './settings'
import { shared, styles as shell, tones } from './shared'
import { colors, glass, heights, lines, sizes, space, tags, text } from './theme.stylex'
import { Choice, Choices, Head, Main, Pinned, Side, Sort, Tools, type Bank } from './view'

type Open = { kind: 'target' | 'merchant' | 'charge'; id?: string }

const { Category, Merchant } = settings.groups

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
  const group = search.group ?? Category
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
  const coming = category ? [] : bills(streams, charges, period === 'year' ? to : grid.at(-1)!).due.filter(({ amount }) => amount > 0)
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
                <Choice key={key} on={key === group} pick={() => go({ group: key })}>
                  {name}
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
          rows={{ out: found(day || group !== Category ? listed : all.out), in: found(all.in), moved: found(all.moved) }}
          parts={bunch(day ? listed : all.out, (row) => row.category)}
          whole={sum(all.out)}
          category={category}
          flat={Boolean(day)}
          group={group}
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

function Flows({
  keys,
  reach,
  went,
  came,
  ahead,
  past,
  target,
  before,
  day,
  pick,
}: {
  keys: string[]
  reach: number
  went: number[]
  came: number[]
  ahead: number[]
  past: number[]
  target: number | undefined
  before: string
  day: string | undefined
  pick: (key: string) => void
}) {
  const { hidden } = use(Veil)
  const [outs, ins] = [running(went).slice(0, reach), running(came).slice(0, reach)]
  const [used, gained] = [outs.at(-1) ?? 0, ins.at(-1) ?? 0]
  const projected = ahead.some(Boolean) ? running(ahead).map((amount, index) => (index < reach - 1 ? undefined : used + amount)) : []
  const domain = fit([...outs, ...ins, ...past, ...projected.flatMap((amount) => amount ?? []), ...(target ? [target] : [])], 0)
  const y = (amount: number, shift = '0px') => `calc(${level(domain, amount) * 100}% + ${shift})`
  const up = `calc(-1 * ${tags.half})`
  const at = `${(reach / keys.length) * 100}%`
  const beside = reach * 2 > keys.length ? { right: `calc(100% - ${at} + ${tags.beside})` } : { left: `calc(${at} + ${tags.beside})` }
  const tone = target !== undefined && (projected.at(-1) ?? used) > target ? colors.warm : colors.accent

  return (
    <Picture>
      <Frame>
        <Layer lit>
          <Chart
            slots={keys.length}
            domain={domain}
            series={[came.length ? { values: ins.map((amount, index) => (amount > outs[index]! ? amount : undefined)), base: outs, dots: true } : { values: outs, line: lines.bold, dots: true }]}
          />
        </Layer>
        <Layer>
          <Chart
            slots={keys.length}
            domain={domain}
            series={[
              { values: past, tone: colors.strong, line: lines.thin },
              ...(came.length
                ? [
                    { values: outs.map((amount, index) => (amount > ins[index]! ? amount : undefined)), base: ins, tone: colors.warm, dots: true },
                    { values: projected, tone: colors.quiet, line: lines.mid, dash: lines.dash },
                    { values: outs, tone: colors.ink, line: lines.bold },
                    { values: ins, tone: colors.accent, line: lines.bold },
                  ]
                : []),
            ]}
          />
        </Layer>
        {target !== undefined && <Goal top={y(target)} tone={tone} />}
        {target !== undefined && !hidden && (
          <Tag left={`calc(100% - ${tags.goal})`} top={y(target, up)} tone={tone}>
            {compact.format(target)}
          </Tag>
        )}
        {(past.at(-1) ?? 0) > 0 && (
          <Tag left={`calc(${(past.length / keys.length) * 100}% - ${tags.past})`} top={y(past.at(-1)!, tags.near)} tone={colors.quiet}>
            {before}
          </Tag>
        )}
        {reach > 0 && came.length > 0 && !hidden && (
          <>
            <Tag {...beside} top={y(gained, gained < used ? tags.half : `calc(-1 * (${tags.tall} + ${tags.half}))`)} tone={colors.accent}>
              In {money(gained)}
            </Tag>
            <Tag {...beside} top={y((gained + used) / 2, up)}>
              Kept {money(gained - used)}
            </Tag>
          </>
        )}
        {reach > 0 && came.length > 0 && <Mark left={at} top={y(gained)} tone={colors.accent} />}
        {reach > 0 && <Mark left={at} top={y(used)} />}
      </Frame>
      <Strip bars={keys.map((key, index) => ({ key, up: came[index] ?? 0, down: went[index]!, due: ahead[index]! }))} picked={day} pick={pick} />
    </Picture>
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

function Ledger({
  rows,
  parts,
  whole,
  category,
  flat,
  group,
  open,
  used,
  focus,
  show,
}: {
  rows: Record<(typeof kinds)[number]['key'], Charge[]>
  parts: { key: string; amount: number }[]
  whole: number
  category: string | undefined
  flat: boolean
  group: string
  open: boolean
  used: (key: string) => number | undefined
  focus: (key: string) => void
  show: (kind: 'merchant' | 'charge', id: string) => void
}) {
  const charge = (row: Charge, tone: keyof typeof tones) => (
    <Row
      key={row.id}
      site={row.site}
      name={row.name}
      sub={row.detail && label(row.detail)}
      digits={row.pending ? 'Pending' : row.mask && <Mask mask={row.mask} />}
      amount={row.amount}
      tone={row.pending ? 'quiet' : tone}
      pick={() => show('charge', row.id)}
    />
  )
  const shop = ({ key, rows, amount }: { key: string; rows: Charge[]; amount: number }, word: string, tone: keyof typeof tones, inset = false) => (
    <Row
      key={key}
      site={rows.find(({ site }) => site)?.site}
      name={rows[0]!.name}
      sub={rows[0]!.detail && label(rows[0]!.detail)}
      digits={rows.length > 1 ? `${rows.length} ${word}` : rows[0]!.pending && 'Pending'}
      amount={amount}
      tone={rows.length === 1 && rows[0]!.pending ? 'quiet' : tone}
      inset={inset}
      pick={() => show('merchant', key)}
    />
  )
  const body = ({ key, word, row, charge: tone, swatch, closed }: (typeof kinds)[number]) => {
    if (flat) return rows[key].toSorted((a, b) => b.amount - a.amount).map((item) => charge(item, tone))
    if (closed && !open) return null
    if (group === Merchant)
      return bunch(rows[key], (item) => item.merchant).map((item) => (
        <div key={item.key}>
          {shop(item, word, row)}
          {open && item.rows.map(({ id, day, mask, amount }) => <Member key={id} name={short(day)} digits={mask && <Mask mask={mask} />} amount={amount} indent pick={() => show('charge', id)} />)}
        </div>
      ))
    if (group !== Category)
      return bunch(rows[key], (item) => item.day)
        .toSorted((a, b) => b.key.localeCompare(a.key))
        .map((item) => (
          <div key={item.key}>
            <Group name={`${weekday(item.key)} ${short(item.key)}`} amount={item.amount} />
            {open && item.rows.map((each) => charge(each, tone))}
          </div>
        ))
    return bunch(rows[key], (item) => item.category).map((kin, index) => (
      <Focus key={kin.key} on={category && key === 'out' ? kin.key === category : undefined}>
        <Group
          name={label(kin.key)}
          amount={kin.amount}
          {...(!closed && { fill: key === 'out' ? parts.findIndex((part) => part.key === kin.key) : index })}
          tone={swatch}
          share={key === 'out' && kin.amount > 0 && kin.amount / whole}
          note={key === 'out' && used(kin.key) !== undefined && <Track share={used(kin.key)!} />}
          inset={kin.key === category}
          {...(key === 'out' && { pick: () => focus(kin.key) })}
        />
        {(open || kin.key === category) && bunch(kin.rows, (item) => item.merchant).map((item) => shop(item, word, row, kin.key === category))}
      </Focus>
    ))
  }

  return (
    <List>
      {parts.filter(({ amount }) => amount > 0).length > 1 && (
        <Bar parts={parts.map(({ key, amount }, fill) => ({ key, label: label(key), size: amount, fill, faded: Boolean(category) && key !== category }))} pick={focus} />
      )}
      {kinds
        .filter(({ key }) => key === 'out' || (rows[key].length > 0 && !flat && (!category || group === Category)))
        .map((kind) => (
          <Focus key={kind.key} on={category && kind.key !== 'out' ? false : undefined}>
            <Section name={kind.name} amount={sum(rows[kind.key])} tone={kind.closed ? 'quiet' : 'ink'} dim={Boolean(category) && kind.key === 'out' && group === Category} />
            <div {...stylex.props(kind.closed && tones.quiet)}>{body(kind)}</div>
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
