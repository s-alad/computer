import * as stylex from '@stylexjs/stylex'
import { Button } from '@salad/ui/button'
import { Drawer, Foot } from '@salad/ui/drawer'
import { Note } from '@salad/ui/field'
import { Pill } from '@salad/ui/pill'
import { tones } from '@salad/ui/styles'
import { space } from '@salad/ui/tokens.stylex'
import { useState, type ReactNode } from 'react'
import { Cards, Categories } from './categories'
import { useCharges, useStreams, useTargets } from './client'
import { days, monthly, short, slots, titled, weekday } from './dates'
import { Filter, Views, type View } from './filter'
import { cut, facets, listed, narrow, searched, useFilters, type Part } from './filters'
import { bills, bunch, each, joined, kinds, label, running, sides, sum, within, type Charge, type Kind } from './flows'
import { useFold, type Fold } from './fold'
import { Group, List, Mask, Pair, Pending, Row, Section, Track } from './list'
import { Manage } from './manage'
import { Meter } from './meter'
import { money } from './money'
import { Flows } from './picture'
import { route, useGo, usePeriod } from './route'
import { Linked, Rule, Target } from './rules'
import { settings } from './settings'
import { Change, Time } from './time'
import { type Bank, Head, Lost, Main, Side } from './view'

type Open = { open: boolean; kind: 'target' | 'merchant' | 'charge' | 'manage' | 'pair'; ids: string[]; from?: { group: string; ids: string[] } | undefined }

const { Category, Card } = settings.views

export function Spending({ bank }: { bank: Bank }) {
  const search = route.useSearch()
  const go = useGo()
  const { on } = useFilters()
  const [panel, setPanel] = useState<Open>({ open: false, kind: 'target', ids: [] })
  const targets = useTargets()
  const goals = targets.data
  const time = usePeriod(goals?.since)
  const { span, now, from, to, day: single, before, grid, daily, leap } = time
  const day = single ?? (search.day && search.day >= from && search.day <= to ? search.day : undefined)
  const fold = useFold(Boolean(day) || searched(on))
  const view = search.view ?? Category
  const billed = monthly(to < now ? to : now)
  const read = useCharges()
  const charges = read.data
  const streams = useStreams().data ?? []
  if (!goals || !charges) return <Lost reads={[targets, read]} />

  const keys = slots(from, to)
  const axis = view === Card ? Card : Category
  const ever = sides(charges)
  const spanned = within(charges, { from, to })
  const whole = sides(spanned)
  const { loose, kept, shown } = narrow(spanned, on, axis)
  const { out, in: came } = sides(kept)
  const picked = (rows: Charge[]) => (day ? rows.filter((row) => row.day === day) : rows)
  const spent = picked(out)
  const edge = [now, spanned[0]?.day ?? ''].toSorted().at(-1)!
  const reach = keys.filter((key) => key <= edge.slice(0, key.length)).length
  const coming = narrow(bills(streams, from, daily ? grid.at(-1)! : to).due, on).kept.filter(({ amount }) => amount > 0)
  const goal = (key: string | undefined) => goals.targets.find((target) => target.category === (key ?? null))?.amount
  const [scope, ...others] = on.filter((filter) => cut(filter).by === Category)
  const category = scope && !others.length && !scope.includes('/') ? cut(scope).key : undefined
  const budget = goal(category)
  const budgeted = sides(within(charges, billed)).out
  const left = (budget ?? 0) - sum(budgeted.filter((row) => !category || row.category === category))
  const past = before ? running(each(sides(narrow(within(charges, before), on).kept).out, slots(before.from, before.to))) : []
  const bar = facets(picked(sides(loose).out), whole.out)[axis]
  const prior = past[Math.min(reach, past.length) - 1] ?? 0
  const pick = (key: string) => {
    if (key.length < now.length) return leap(key)
    return single ? go({ at: key }) : go({ day: key === day ? undefined : key })
  }
  const close = () => setPanel((panel) => ({ ...panel, open: false }))
  const show = (kind: Open['kind'], ids: string[] = [], from?: Open['from']) => setPanel({ open: true, kind, ids, from })
  const { kind: showing, ids: chosen, from: origin } = panel
  const side = Object.values(ever).find((rows) => rows.some(({ id }) => id === chosen[0])) ?? []
  const rows = chosen.flatMap((id) => side.find((row) => row.id === id) ?? [])
  const visits = side.filter(({ group }) => group === rows[0]?.group)
  const live = showing === 'target' || rows.length > 0
  const panels: Record<Open['kind'], () => ReactNode> = {
    target: () => <Target key={category} category={category} goal={budget} close={close} />,
    charge: () =>
      rows.map((row) => {
        const rest = origin?.ids.filter((id) => id !== row.id || row.group === origin.group) ?? []
        return <Rule key={row.id} heading={titled({ from: row.day, to: row.day })} rows={[row]} visits={visits} show={(id) => show('charge', [id], origin)} back={rest.length ? () => show('merchant', rest) : undefined} />
      }),
    merchant: () => (
      <Rule whole key={chosen[0]} heading={titled({ from, to })} rows={rows} visits={visits} show={(id) => show('charge', [id], { group: rows[0]!.group, ids: chosen })}>
        {rows.length > 1 && (
          <Foot>
            <Button look="line" onClick={() => show('manage', chosen, { group: rows[0]!.group, ids: chosen })}>
              Manage
            </Button>
          </Foot>
        )}
      </Rule>
    ),
    pair: () => <Linked key={chosen[0]} rows={joined(rows, true)} heading={titled({ from, to })} close={close} />,
    manage: () => <Manage key={chosen[0]} heading={titled({ from, to })} rows={rows} back={origin && ((ids) => show('merchant', ids))} close={close} />,
  }

  return (
    <>
      <Main>
        <Head amount={sum(spent)} />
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
            came={on.length && !came.length ? [] : each(came, keys)}
            due={each(coming, keys)}
            past={past.slice(0, keys.length)}
            target={span === settings.span && on.length === Number(Boolean(category)) ? budget : undefined}
            before={before}
            day={day}
            pick={pick}
          />
        </Time>
      </Main>
      <Side bank={bank}>
        <Filter
          hint="Store, card, category or amount"
          day={!single && day}
          groups={listed(whole.out, [...whole.out, ...whole.in], 'Store')}
          known={charges}
          bar={bar}
          lead={
            budget === undefined ? (
              <Button look="line" onClick={() => show('target')}>
                Set a target
              </Button>
            ) : (
              <Meter
                main={{ amount: Math.abs(left), word: left < 0 ? 'over' : 'left' }}
                aside={!category && billed.to >= now && left > 0 && { amount: left / days(now, billed.to).length, word: 'a day' }}
                whole={budget}
                share={1 - left / budget}
                pick={() => show('target')}
              />
            )
          }
        >
          <Views view={view} />
        </Filter>
        <Ledger
          rows={sides(picked(view === axis ? shown : kept))}
          kept={sides(picked(kept))}
          whole={whole}
          parts={bar}
          on={on}
          view={view}
          fold={fold}
          note={(key) => !day && goal(key) !== undefined && <Track share={sum(budgeted.filter((row) => row.category === key)) / goal(key)!} />}
          show={show}
        />
      </Side>
      <Drawer open={panel.open && live} close={close}>
        {live && panels[showing]()}
      </Drawer>
    </>
  )
}

type Sides = Record<Kind['key'], Charge[]>

const card = ({ pending, bank, mask }: Charge) => (pending ? <Pending /> : mask && <Mask bank={bank} mask={mask} />)

function Ledger({
  rows,
  kept,
  whole,
  parts,
  on,
  view,
  fold,
  note,
  show,
}: {
  rows: Sides
  kept: Sides
  whole: Sides
  parts: Part[]
  on: string[]
  view: View
  fold: Fold
  note: (key: string) => ReactNode
  show: (kind: Open['kind'], ids: string[]) => void
}) {
  const shops = (kind: Kind, found: Charge[]) =>
    bunch(found, (row) => row.group).map(({ key, rows: [first, ...more], amount }) => (
      <Row
        key={key}
        image={[first, ...more].find((row) => row?.image)?.image}
        name={first!.name}
        sub={<span {...stylex.props(tones.soft)}>{short(first!.day)}</span>}
        digits={more.length ? <Pill>{more.length + 1} {kind.word}</Pill> : card(first!)}
        amount={amount}
        tone={!more.length && first!.pending ? 'quiet' : kind.row}
        pick={() => show('merchant', whole[kind.key].filter(({ group }) => group === key).map(({ id }) => id))}
      />
    ))
  const lists = {
    category: (kind: Kind, found: Charge[], on: string[]) => (
      <Categories kind={kind} rows={found} parts={parts} on={on} fold={fold} note={note}>
        {(rows) => shops(kind, rows)}
      </Categories>
    ),
    card: (kind: Kind, found: Charge[], on: string[]) => (
      <Cards kind={kind} rows={found} parts={parts} on={on} fold={fold}>
        {(rows) => shops(kind, rows)}
      </Cards>
    ),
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
                tone={row.pending ? 'quiet' : kind.row}
                pick={() => show('charge', [row.id])}
              />
            ))}
          </Group>
        )),
  }

  const waiting = joined([...rows.out, ...rows.moved], false)
  const rest = rows.moved.filter(({ other }) => !other?.linked)
  const pairs = joined(rows.moved, true)

  const sections = kinds.filter(({ key }) => !on.length || rows[key].length > 0)
  if (!sections.length) return <Note>{settings.notes.empty}</Note>

  return (
    <List>
      {sections.map((kind) => {
        const dim = rows[kind.key].length > 0 && !kept[kind.key].length
        return (
          <Section
            key={kind.key}
            name={kind.name}
            amount={sum(dim ? rows[kind.key] : kept[kind.key])}
            tone={kind.closed ? 'quiet' : 'ink'}
            dim={dim}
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
                {bunch(pairs, ({ account, mask, other, came }) => [account, mask, other.account, other.mask, came].join()).map(({ key, rows }) => (
                  <Pair key={key} rows={rows} pick={() => show('pair', rows.map(({ id }) => id))} />
                ))}
              </Group>
            )}
            {lists[view](kind, kind.closed ? rest : rows[kind.key], dim ? [] : on)}
          </Section>
        )
      })}
    </List>
  )
}

const styles = stylex.create({
  manage: {
    gridColumn: '1 / -1',
    display: 'grid',
    padding: space.large,
  },
})
