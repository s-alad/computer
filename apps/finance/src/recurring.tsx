import * as stylex from '@stylexjs/stylex'
import { Choice } from '@salad/ui/choice'
import { Drawer } from '@salad/ui/drawer'
import { Pill } from '@salad/ui/pill'
import { tones } from '@salad/ui/styles'
import { useState } from 'react'
import { Categories, Split } from './categories'
import { useStreams, useTargets } from './client'
import { short, slots } from './dates'
import { bills, bunch, each, kinds, label, owed, running, sum, type Bill, type Kind, type Sort } from './flows'
import { useFold } from './fold'
import { Group, List, Money, Row, Section } from './list'
import { money } from './money'
import { Flows } from './picture'
import { route, useGo, usePeriod } from './route'
import { Billing } from './rules'
import { settings } from './settings'
import { Change, Time } from './time'
import { Chip, Chips, Head, Main, Pinned, Side, type Bank } from './view'

const { Category, Date } = settings.views

const views = Object.entries({ Category, Date }).map(([label, key]) => ({ key, label }))

export function Recurring({ bank }: { bank: Bank }) {
  const search = route.useSearch()
  const go = useGo()
  const [panel, setPanel] = useState<{ open: boolean; id?: string }>({ open: false })
  const fold = useFold()
  const time = usePeriod(useTargets().data?.since)
  const { now, from, to, day, before, grid, daily, leap } = time
  const view = search.view === Date ? Date : Category
  const keys = slots(from, to)
  const streams = useStreams().data ?? []
  const { paid, due, moved } = bills(streams, day ?? from, day ?? to)
  const out = [...due, ...paid].filter(({ amount }) => amount > 0)
  const parts = bunch(out, (bill) => bill.category)
  const category = parts.some(({ key }) => key === search.category) ? search.category : undefined
  const scoped = <Row extends Sort>(rows: Row[]) => (category ? rows.filter((row) => row.category === category) : rows)
  const drawn = bills(scoped(streams), from, daily ? grid.at(-1)! : to)
  const settled = before ? bills(scoped(streams), before.from, before.to).paid.filter(({ amount }) => amount > 0) : []
  const listed = scoped(out)
  const coming = listed.filter(({ due }) => due)
  const spent = drawn.paid.filter(({ amount }) => amount > 0)
  const ahead = drawn.due.filter(({ day, amount }) => amount > 0 && day <= to)
  const total = sum(listed)
  const edge = [now, ...spent.map(({ day }) => day)].toSorted().at(-1)!
  const reach = keys.filter((key) => key <= edge.slice(0, key.length)).length
  const pick = day ? (key: string) => go({ at: key }) : daily ? undefined : leap
  const close = () => setPanel((panel) => ({ ...panel, open: false }))
  const rows = { out, in: paid.filter(({ amount }) => amount < 0).map((bill) => ({ ...bill, amount: -bill.amount })), moved }
  const dated = {
    out: [
      { name: 'Due', fill: 1, tone: 'ink', rows: coming },
      { name: 'Paid', fill: 0, tone: 'quiet', rows: listed.filter(({ due }) => !due) },
    ],
    in: [{ fill: 0, tone: 'accent', rows: rows.in }],
    moved: [{ rows: moved }],
  } as const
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
                {due && view === Category && <Pill tone="warm">Due</Pill>}
                {rows.length > 1 && <Pill>{rows.length} paid</Pill>}
                {rows.length === 1 && last > Math.max(average, 0) && <Pill tone="warm">up {money(last - average)}</Pill>}
                <Pill>{label(frequency)}</Pill>
              </>
            }
            amount={amount}
            tone={view === Category || due ? kind.row : 'quiet'}
            pick={() => setPanel({ open: true, id })}
          />
        )
      })

  return (
    <>
      <Main>
        <Head amount={total} />
        <Time
          time={time}
          change={sum(settled) > 0 && <Change change={total - sum(settled)} base={sum(settled)} good={total <= sum(settled)} />}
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
        <Pinned>
          <Choice boxed label="Group by" options={views} value={view} change={(key) => go({ view: key === Category ? undefined : key })} />
          {category && (
            <Chips>
              <Chip clear={() => go({ category: undefined })}>{label(category)}</Chip>
            </Chips>
          )}
        </Pinned>
        <List>
          <Split parts={parts} category={category} focus={(key) => go({ category: key === category ? undefined : key })} />
          {kinds
            .filter(({ key }) => key === 'out' || rows[key].length > 0)
            .map((kind) => (
              <Section
                key={kind.key}
                name={kind.name}
                amount={kind.key === 'out' ? total : sum(rows[kind.key])}
                tone={kind.closed ? 'quiet' : 'ink'}
                dim={Boolean(category) && kind.key !== 'out'}
                note={
                  view === Category &&
                  kind.key === 'out' &&
                  coming.length > 0 && (
                    <Pill tone="warm">
                      <Money amount={sum(coming)} /> due
                    </Pill>
                  )
                }
                {...fold(kind.key, !kind.closed)}
              >
                {view === Category ? (
                  <Categories few kind={kind} rows={rows[kind.key]} parts={parts} category={category} fold={fold}>
                    {(rows) => lines(kind, rows)}
                  </Categories>
                ) : (
                  dated[kind.key]
                    .filter(({ rows }) => rows.length > 0)
                    .map(({ rows, ...group }, index) => (
                      <Group key={index} {...group} amount={sum(rows)}>
                        {lines(kind, rows)}
                      </Group>
                    ))
                )}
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
