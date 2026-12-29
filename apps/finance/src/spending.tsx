import * as stylex from '@stylexjs/stylex'
import { Button } from '@salad/ui/button'
import { Choice } from '@salad/ui/choice'
import { Drawer, Foot } from '@salad/ui/drawer'
import { Box, Input } from '@salad/ui/field'
import { Icon } from '@salad/ui/icon'
import { Pill } from '@salad/ui/pill'
import { looks, text, tones } from '@salad/ui/styles'
import { colors, heights, lines, screens, space } from '@salad/ui/tokens.stylex'
import { useState } from 'react'
import { useCategories, useCharges, useStreams, useTargets } from './client'
import { days, monthly, short, slots, titled, weekday } from './dates'
import { bills, bunch, each, joined, label, running, sides, sum, type Charge } from './flows'
import { Bar, Group, List, Mask, Money, Nest, Pair, Pending, Row, Section, Subgroup, Track } from './list'
import { Manage } from './manage'
import { money } from './money'
import { Flows } from './picture'
import { route, useGo, usePeriod } from './route'
import { Linked, Rule, Target } from './rules'
import { settings } from './settings'
import { Change, Time } from './time'
import { type Bank, Chip, Chips, Head, Main, Pinned, Side, Sort, Sorting, Tools } from './view'

type Open = { open: boolean; kind: 'target' | 'merchant' | 'charge' | 'manage' | 'pair'; ids: string[]; from?: { group: string; ids: string[] } | undefined }

const { Category } = settings.views

const views = Object.entries(settings.views).map(([label, key]) => ({ key, label }))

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
  const [opens, setOpens] = useState<Record<string, boolean>>({})
  const [panel, setPanel] = useState<Open>({ open: false, kind: 'target', ids: [] })
  const goals = useTargets().data
  const time = usePeriod(goals?.since)
  const { span, now, from, to, day: single, before, grid, daily, leap } = time
  const view = search.view ?? Category
  const billed = monthly(to < now ? to : now)
  const keys = slots(from, to)
  const charges = useCharges(from, to).data ?? []
  const older = sides(useCharges((before ?? { from }).from, (before ?? { to }).to).data ?? []).out
  const budgeted = sides(useCharges(billed.from, billed.to).data ?? []).out
  const streams = useStreams().data ?? []
  const categories = useCategories().data ?? []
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
    if (key.length < now.length) return leap(key)
    return single ? go({ at: key }) : go({ day: key === day ? undefined : key })
  }
  const named = ({ name, account, other }: Charge) => (other?.linked ? `${account} ${other.account}` : name).toLowerCase()
  const found = (rows: Charge[]) => (find ? rows.filter((row) => named(row).includes(find.toLowerCase())) : rows)
  const close = () => setPanel((panel) => ({ ...panel, open: false }))
  const show = (kind: Open['kind'], ids: string[] = [], from?: Open['from']) => setPanel({ open: true, kind, ids, from })
  const { kind: showing, ids: chosen, from: origin } = panel
  const sided = [...all.out, ...all.in, ...all.moved]
  const shown = chosen.flatMap((id) => sided.find((row) => row.id === id) ?? [])

  return (
    <>
      <Main>
        <Head amount={sum(listed)} />
        <Time
          time={time}
          change={!day && prior > 0 && <Change change={sum(out) - prior} base={prior} good={sum(out) <= prior} />}
          picked={day}
          pick={pick}
          cell={(key) => {
            const amount = sum(out.filter((row) => row.day.startsWith(key)))
            return { size: Math.max(amount, 0), text: amount ? money(amount) : undefined, due: sum(coming.filter((bill) => bill.day.startsWith(key))) }
          }}
        >
          <Flows
            keys={keys}
            reach={reach}
            went={each(out, keys)}
            came={category ? [] : each(all.in, keys)}
            due={each(coming, keys)}
            past={past.slice(0, keys.length)}
            target={span === settings.span ? budget : undefined}
            before={before}
            day={day}
            pick={pick}
          />
        </Time>
      </Main>
      <Side bank={bank}>
        <Pinned>
          <Tools>
            <Gauge
              budget={budget}
              left={left}
              daily={!category && billed.to >= now && left > 0 ? left / days(now, billed.to).length : undefined}
              set={() => show('target')}
            />
            <Sort open={sorting} toggle={() => setSorting(!sorting)} />
          </Tools>
          <Sorting open={sorting}>
            <Choice boxed label="Group by" options={views} value={view} change={(key) => go({ view: key === Category ? undefined : key })} />
            <Box small>
              <Icon name="search" style={tones.quiet} />
              <Input value={find} onChange={(event) => setFind(event.target.value)} placeholder="Find a charge" style={text.label} />
            </Box>
          </Sorting>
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
          show={show}
        />
      </Side>
      <Drawer open={panel.open} close={close}>
        {showing === 'target' && <Target key={category} category={category} goal={budget} close={close} />}
        {showing === 'charge' &&
          shown.map((row) => {
            const rest = origin?.ids.filter((id) => id !== row.id || row.group === origin.group) ?? []
            return <Rule key={row.id} heading={titled({ from: row.day, to: row.day })} categories={categories} rows={[row]} back={rest.length ? () => show('merchant', rest) : undefined} />
          })}
        {showing === 'merchant' && shown.length > 0 && (
          <Rule key={chosen[0]} heading={titled({ from, to })} categories={categories} rows={shown} show={(id) => show('charge', [id], { group: shown[0]!.group, ids: chosen })}>
            {shown.length > 1 && (
              <Foot>
                <Button look="line" onClick={() => show('manage', chosen, { group: shown[0]!.group, ids: chosen })}>
                  Manage
                </Button>
              </Foot>
            )}
          </Rule>
        )}
        {showing === 'pair' && <Linked key={chosen[0]} rows={joined(shown, true)} heading={titled({ from, to })} close={close} />}
        {showing === 'manage' && (
          <Manage
            key={chosen[0]}
            heading={titled({ from, to })}
            categories={categories}
            rows={shown}
            back={origin && ((ids) => show('merchant', ids))}
            close={close}
          />
        )}
      </Drawer>
    </>
  )
}

function Gauge({ budget, left, daily, set }: { budget: number | undefined; left: number; daily: number | undefined; set: () => void }) {
  if (budget === undefined)
    return (
      <Button look="line" onClick={set} style={styles.wide}>
        Set a target
      </Button>
    )

  return (
    <button onClick={set} {...stylex.props(looks.plain, looks.inline, styles.wide, styles.meter)}>
      <span {...stylex.props(text.figure, styles.pair, left < 0 ? tones.warm : tones.ink)}>
        <Money amount={Math.abs(left)} />
        <span {...stylex.props(text.label, tones.quiet)}>{left < 0 ? 'over' : 'left'}</span>
      </span>
      {daily !== undefined && (
        <span {...stylex.props(text.figure, tones.soft, styles.pair, styles.daily)}>
          <Money amount={daily} />
          <span {...stylex.props(text.label, tones.quiet)}>a day</span>
        </span>
      )}
      <span {...stylex.props(text.figure, tones.soft, styles.pair, styles.of)}>
        <span {...stylex.props(text.label, tones.quiet)}>of</span>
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

const card = ({ pending, bank, mask }: Charge) => (pending ? <Pending /> : mask && <Mask bank={bank} mask={mask} />)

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
  show: (kind: Open['kind'], ids: string[]) => void
}) {
  const fold = (key: string, usual: boolean) => {
    const open = opened(key, usual)
    return { open, pick: () => flip(key, open) }
  }
  const shops = (kind: Kind, found: Charge[]) =>
    bunch(found, (row) => row.group).map(({ key, rows: [first, ...more], amount }) => (
      <Row
        key={key}
        flush={view === Category}
        image={[first, ...more].find((row) => row?.image)?.image}
        name={first!.name}
        sub={<span {...stylex.props(tones.soft)}>{short(first!.day)}</span>}
        digits={more.length ? <Pill>{more.length + 1} {kind.word}</Pill> : card(first!)}
        amount={amount}
        tone={!more.length && first!.pending ? 'quiet' : kind.row}
        pick={() => show('merchant', [first!, ...more].map(({ id }) => id))}
      />
    ))
  const lists = {
    category: (kind: Kind, found: Charge[]) =>
      bunch(found, (row) => row.category).map(({ key, rows, amount }, index, { length }) => {
        const top = kind.key === 'out'
        const lit = top && key === category
        return (
          <Group
            key={key}
            name={label(key)}
            amount={amount}
            {...(!kind.closed && { fill: top ? parts.findIndex((part) => part.key === key) : index })}
            tone={kind.swatch}
            share={top && amount > 0 && amount / whole}
            note={top && used(key) !== undefined && <Track share={used(key)!} />}
            on={top && category ? lit : undefined}
            {...fold(`${kind.key} ${key}`, kind.closed || lit || length === 1)}
          >
            <Nest>
              {bunch(rows, (row) => row.kind).map(({ key: name, rows, amount }, _, { length }) => (
                <Subgroup key={name} name={label(name)} amount={amount} tone={kind.row} {...fold(`${kind.key} ${key} ${name}`, length === 1)}>
                  {shops(kind, rows)}
                </Subgroup>
              ))}
            </Nest>
          </Group>
        )
      }),
    merchant: (kind: Kind, found: Charge[]) => <Group>{shops(kind, found)}</Group>,
    day: (kind: Kind, found: Charge[]) =>
      bunch(found, (row) => row.day)
        .toSorted((a, b) => b.key.localeCompare(a.key))
        .map(({ key, rows, amount }) => (
          <Group key={key} name={`${weekday(key)} ${short(key)}`} amount={amount}>
            {rows.map((row) => (
              <Row
                key={row.id}
                image={row.image}
                name={row.name}
                sub={label(row.kind === settings.uncategorized ? row.category : row.kind)}
                digits={card(row)}
                amount={row.amount}
                tone={row.pending ? 'quiet' : kind.charge}
                pick={() => show('charge', [row.id])}
              />
            ))}
          </Group>
        )),
  }

  const waiting = joined([...rows.out, ...rows.moved], false)
  const rest = rows.moved.filter(({ other }) => !other?.linked)
  const pairs = joined(rows.moved, true)

  return (
    <List>
      {parts.filter(({ amount }) => amount > 0).length > 1 && (
        <Bar parts={parts.map(({ key, amount }, fill) => ({ key, label: label(key), size: amount, fill, faded: Boolean(category) && key !== category }))} pick={focus} />
      )}
      {kinds.map((kind) => (
        <Section
          key={kind.key}
          name={kind.name}
          amount={sums[kind.key]}
          tone={kind.closed ? 'quiet' : 'ink'}
          dim={Boolean(category) && kind.key !== 'out'}
          note={kind.closed && waiting.length > 0 && <Pill tone="accent">{waiting.length} to link</Pill>}
          {...fold(kind.key, !kind.closed)}
        >
          {kind.closed && (waiting.length > 0 || rest.length > 1) && (
            <div {...stylex.props(styles.manage)}>
              <Button look="line" onClick={() => show('manage', [...new Set([...waiting, ...rest])].map(({ id }) => id))}>
                Manage
              </Button>
            </div>
          )}
          {kind.closed && pairs.length > 0 && (
            <Group name="Between accounts" amount={sum(pairs)} {...fold('pairs', true)}>
              <Nest>
                {bunch(pairs, ({ account, mask, other, came }) => [account, mask, other.account, other.mask, came].join()).map(({ key, rows }) => (
                  <Pair key={key} rows={rows} pick={() => show('pair', rows.map(({ id }) => id))} />
                ))}
              </Nest>
            </Group>
          )}
          {lists[view](kind, kind.closed ? rest : rows[kind.key])}
        </Section>
      ))}
    </List>
  )
}

const styles = stylex.create({
  manage: {
    gridColumn: '1 / -1',
    display: 'grid',
    padding: space.large,
  },
  wide: {
    flexGrow: 1,
    minWidth: 0,
  },
  meter: {
    position: 'relative',
    justifyContent: 'flex-start',
    gap: space.large,
    boxSizing: 'border-box',
    height: heights.medium,
    paddingBottom: space.tiny,
  },
  pair: {
    display: 'inline-flex',
    alignItems: 'baseline',
    gap: space.small,
  },
  daily: {
    marginInlineEnd: { default: 'auto', [screens.phone]: 0 },
    marginInlineStart: { default: 0, [screens.phone]: 'auto' },
  },
  of: {
    marginInlineStart: 'auto',
    display: { default: 'inline-flex', [screens.phone]: 'none' },
  },
  rail: {
    position: 'absolute',
    insetInline: 0,
    bottom: 0,
    height: lines.bold,
    backgroundColor: colors.faint,
  },
  used: (width: string) => ({
    display: 'block',
    width,
    height: '100%',
    backgroundColor: 'currentColor',
  }),
})
