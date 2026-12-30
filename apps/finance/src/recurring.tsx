import * as stylex from '@stylexjs/stylex'
import { Drawer } from '@salad/ui/drawer'
import { Pill } from '@salad/ui/pill'
import { tones } from '@salad/ui/styles'
import { useState, type ReactNode } from 'react'
import { Categories, Split } from './categories'
import { useStreams, useTargets } from './client'
import { short, slots } from './dates'
import { Filter, type View } from './filter'
import { bills, bunch, each, kinds, label, owed, running, sum, type Bill, type Kind, type Sort } from './flows'
import { useFold } from './fold'
import { Group, List, Money, Row, Section } from './list'
import { Meter } from './meter'
import { money } from './money'
import { Flows } from './picture'
import { route, useGo, usePeriod } from './route'
import { Billing } from './rules'
import { settings } from './settings'
import { Change, Time } from './time'
import { Chip, Chips, Head, Main, Side, type Bank } from './view'

const { Category, Date } = settings.views

const stages = [
  { name: 'Due', due: true, fill: 1, tone: 'ink' },
  { name: 'Paid', due: false, fill: 0, tone: 'quiet' },
] as const

export function Recurring({ bank }: { bank: Bank }) {
  const search = route.useSearch()
  const go = useGo()
  const [panel, setPanel] = useState<{ open: boolean; id?: string }>({ open: false })
  const [find, setFind] = useState('')
  const time = usePeriod(useTargets().data?.since)
  const { now, from, to, day, before, grid, daily, pick } = time
  const fold = useFold(Boolean(day || find))
  const { data: streams } = useStreams()
  if (!streams) return null

  const view = search.view ?? Category
  const keys = slots(from, to)
  const { paid, due, moved } = bills(streams, day ?? from, day ?? to)
  const out = [...due, ...paid].filter(({ amount }) => amount > 0)
  const parts = bunch(out, (bill) => bill.category)
  const category = parts.some(({ key }) => key === search.category) ? search.category : undefined
  const scoped = <Row extends Sort>(rows: Row[]) => (category ? rows.filter((row) => row.category === category) : rows)
  const drawn = bills(scoped(streams), from, daily ? grid.at(-1)! : to)
  const settled = before ? bills(scoped(streams), before.from, before.to).paid.filter(({ amount }) => amount > 0) : []
  const listed = scoped(out)
  const coming = sum(listed.filter(({ due }) => due))
  const spent = drawn.paid.filter(({ amount }) => amount > 0)
  const ahead = drawn.due.filter(({ day, amount }) => amount > 0 && day <= to)
  const total = sum(listed)
  const edge = [now, ...spent.map(({ day }) => day)].toSorted().at(-1)!
  const reach = keys.filter((key) => key <= edge.slice(0, key.length)).length
  const close = () => setPanel((panel) => ({ ...panel, open: false }))
  const found = (rows: Bill[]) => rows.filter(({ stream }) => stream.name.toLowerCase().includes(find.toLowerCase()))
  const rows = {
    out: found(view === Category ? out : listed),
    in: found(paid.filter(({ amount }) => amount < 0).map((bill) => ({ ...bill, amount: -bill.amount }))),
    moved: found(moved),
  }
  const lines = (kind: Kind, rows: Bill[]) =>
    bunch(rows, ({ stream, day, due }) => `${stream.id} ${due && day}`)
      .toSorted((a, b) => (view === Date ? a.rows[0]!.day.localeCompare(b.rows[0]!.day) : 0))
      .map(({ key, rows, amount }) => {
        const { stream, day, due } = rows[0]!
        const { id, image, name, frequency, last, average } = stream
        return (
          <Row
            key={key}
            flush={view === Category}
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
  const lists: Record<View, (kind: Kind) => ReactNode> = {
    category: (kind) => (
      <Categories kind={kind} rows={rows[kind.key]} parts={parts} category={category} fold={fold}>
        {(rows) => lines(kind, rows)}
      </Categories>
    ),
    merchant: (kind) => <Group>{lines(kind, rows[kind.key])}</Group>,
    day: (kind) =>
      kind.key === 'out' ? (
        stages.map(({ due, ...stage }) => {
          const some = rows.out.filter((bill) => bill.due === due)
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
          {lines(kind, rows[kind.key])}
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
            return { size: amount, text: amount ? money(amount) : undefined, due: owed(drawn.due.filter((bill) => bill.day.startsWith(key))) }
          }}
        >
          <Flows
            keys={keys}
            reach={reach}
            went={each(spent, keys)}
            came={[]}
            due={each(ahead, keys)}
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
          view={view}
          find={find}
          hint="Find a bill"
          change={setFind}
          lead={<Meter main={{ amount: total - coming, word: 'paid' }} aside={coming > 0 && { amount: coming, word: 'due' }} whole={total} share={total && 1 - coming / total} />}
        >
          {category && (
            <Chips>
              <Chip clear={() => go({ category: undefined })}>{label(category)}</Chip>
            </Chips>
          )}
        </Filter>
        <List>
          <Split parts={parts} category={category} focus={(key) => go({ category: key === category ? undefined : key })} />
          {kinds.map((kind) => (
            <Section
              key={kind.key}
              name={kind.name}
              amount={sum(kind.key === 'out' ? found(listed) : rows[kind.key])}
              tone={kind.closed ? 'quiet' : 'ink'}
              dim={Boolean(category) && kind.key !== 'out'}
              {...fold(kind.key, !kind.closed)}
            >
              {lists[view](kind)}
            </Section>
          ))}
        </List>
      </Side>
      <Drawer open={panel.open} close={close}>
        {streams
          .filter(({ id }) => id === panel.id)
          .map((stream) => (
            <Billing key={stream.id} stream={stream} close={close} />
          ))}
      </Drawer>
    </>
  )
}
