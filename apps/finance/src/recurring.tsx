import * as stylex from '@stylexjs/stylex'
import { Drawer } from '@salad/ui/drawer'
import { Note } from '@salad/ui/field'
import { Pill } from '@salad/ui/pill'
import { tones } from '@salad/ui/styles'
import { useState, type ReactNode } from 'react'
import { Cards, Categories } from './categories'
import { useStreams, useTargets } from './client'
import { short, slots } from './dates'
import { Filter, Views, type View } from './filter'
import { facets, listed, narrow, searched, useFilters } from './filters'
import { bills, bunch, each, kinds, label, owed, running, sum, type Bill, type Kind } from './flows'
import { useFold } from './fold'
import { Group, List, Money, Row, Section } from './list'
import { Meter } from './meter'
import { money } from './money'
import { Flows } from './picture'
import { route, usePeriod } from './route'
import { Billing } from './rules'
import { settings } from './settings'
import { Change, Time } from './time'
import { Head, Lost, Main, Side, type Bank } from './view'

const { Category, Date, Card } = settings.views

const stages = [
  { name: 'Due', due: true, fill: 1, tone: 'ink' },
  { name: 'Paid', due: false, fill: 0, tone: 'quiet' },
] as const

export function Recurring({ bank }: { bank: Bank }) {
  const search = route.useSearch()
  const { on } = useFilters()
  const [panel, setPanel] = useState<{ open: boolean; id?: string }>({ open: false })
  const time = usePeriod(useTargets().data?.since)
  const { now, from, to, day, before, grid, daily, pick } = time
  const fold = useFold(Boolean(day) || searched(on))
  const read = useStreams()
  const streams = read.data
  if (!streams) return <Lost reads={[read]} />

  const view = search.view ?? Category
  const keys = slots(from, to)
  const axis = view === Card ? Card : Category
  const split = (from: string, to: string) => {
    const { paid, due, moved } = bills(streams, from, to)
    return {
      out: [...due, ...paid].filter(({ amount }) => amount > 0),
      in: paid.filter(({ amount }) => amount < 0).map((bill) => ({ ...bill, amount: -bill.amount })),
      moved,
    }
  }
  const whole = split(day ?? from, day ?? to)
  const { loose, kept: out } = narrow(whole.out, on, axis)
  const drawn = narrow(split(from, daily ? grid.at(-1)! : to).out, on).kept
  const settled = before ? narrow(split(before.from, before.to).out, on).kept.filter(({ due }) => !due) : []
  const coming = sum(out.filter(({ due }) => due))
  const spent = drawn.filter(({ due }) => !due)
  const owing = drawn.filter(({ due }) => due)
  const total = sum(out)
  const edge = [now, ...spent.map(({ day }) => day)].toSorted().at(-1)!
  const reach = keys.filter((key) => key <= edge.slice(0, key.length)).length
  const billed = streams.find(({ id }) => id === panel.id)
  const close = () => setPanel((panel) => ({ ...panel, open: false }))
  const bar = facets(loose, whole.out)[axis]
  const sections = kinds.flatMap((kind) => {
    const { kept, shown } = narrow(whole[kind.key], on, axis)
    const rows = view === axis ? shown : kept
    return on.length && !rows.length ? [] : [{ kind, rows, kept, dim: rows.length > 0 && !kept.length }]
  })
  const lines = (kind: Kind, rows: Bill[]) =>
    bunch(rows, ({ stream, day, due }) => `${stream.id} ${due && day}`)
      .toSorted((a, b) => (view === Date ? a.rows[0]!.day.localeCompare(b.rows[0]!.day) : 0))
      .map(({ key, rows, amount }) => {
        const { stream, day, due } = rows[0]!
        const { id, image, name, frequency, last, average } = stream
        return (
          <Row
            key={key}
            image={image}
            name={name}
            sub={<span {...stylex.props(tones.soft)}>{short(day)}</span>}
            digits={
              <>
                {due && view !== Date && <Pill tone="warm">Due</Pill>}
                {rows.length > 1 && <Pill>{rows.length} paid</Pill>}
                {rows.length === 1 && last > Math.max(average, 0) && (
                  <Pill tone="warm">
                    <span>
                      up <Money amount={last - average} />
                    </span>
                  </Pill>
                )}
                <Pill>{label(frequency)}</Pill>
              </>
            }
            amount={amount}
            tone={view === Date && kind.key === 'out' && !due ? 'quiet' : kind.row}
            pick={() => setPanel({ open: true, id })}
          />
        )
      })
  const lists: Record<View, (kind: Kind, rows: Bill[], on: string[]) => ReactNode> = {
    category: (kind, rows, on) => (
      <Categories kind={kind} rows={rows} parts={bar} on={on} fold={fold}>
        {(rows) => lines(kind, rows)}
      </Categories>
    ),
    card: (kind, rows, on) => (
      <Cards kind={kind} rows={rows} parts={bar} on={on} fold={fold}>
        {(rows) => lines(kind, rows)}
      </Cards>
    ),
    merchant: (kind, rows) => <Group>{lines(kind, rows)}</Group>,
    day: (kind, rows) =>
      kind.key === 'out' ? (
        stages.map(({ due, ...stage }) => {
          const some = rows.filter((bill) => bill.due === due)
          return (
            some.length > 0 && (
              <Group key={stage.name} {...stage} amount={sum(some)}>
                {lines(kind, some)}
              </Group>
            )
          )
        })
      ) : (
        <Group {...(!kind.closed && { fill: 0 })} tone={kind.swatch}>
          {lines(kind, rows)}
        </Group>
      ),
  }

  return (
    <>
      <Main>
        <Head amount={total} />
        <Time
          time={time}
          change={!day && sum(settled) > 0 && <Change change={total - sum(settled)} base={sum(settled)} good={total <= sum(settled)} />}
          picked={day}
          pick={pick}
          cell={(key) => {
            const amount = sum(spent.filter((bill) => bill.day.startsWith(key)))
            return { size: amount, text: amount ? money(amount) : undefined, due: owed(owing.filter((bill) => bill.day.startsWith(key))) }
          }}
        >
          <Flows
            keys={keys}
            reach={reach}
            went={each(spent, keys)}
            came={[]}
            due={each(owing, keys)}
            past={before ? running(each(settled, slots(before.from, before.to))).slice(0, keys.length) : []}
            target={undefined}
            before={before}
            day={day}
            pick={pick}
          />
        </Time>
      </Main>
      <Side bank={bank}>
        <Filter
          hint="Bill, card, category or amount"
          groups={listed(whole.out, [...whole.out, ...whole.in], 'Bill')}
          known={streams.map((stream) => ({ ...stream, amount: stream.last }))}
          bar={bar}
          lead={<Meter main={{ amount: total - coming, word: 'paid' }} aside={coming > 0 && { amount: coming, word: 'due' }} whole={total} share={total && 1 - coming / total} />}
        >
          <Views view={view} />
        </Filter>
        <List>
          {sections.map(({ kind, rows, kept, dim }) => (
            <Section key={kind.key} name={kind.name} amount={sum(dim ? rows : kept)} tone={kind.closed ? 'quiet' : 'ink'} dim={dim} {...fold(kind.key, !kind.closed)}>
              {lists[view](kind, rows, dim ? [] : on)}
            </Section>
          ))}
        </List>
        {!sections.length && <Note>{settings.notes.empty}</Note>}
      </Side>
      <Drawer open={panel.open && Boolean(billed)} close={close}>
        {billed && <Billing key={billed.id} stream={billed} close={close} />}
      </Drawer>
    </>
  )
}
