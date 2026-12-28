import * as stylex from '@stylexjs/stylex'
import { Drawer } from '@salad/ui/drawer'
import { tones } from '@salad/ui/styles'
import { space } from '@salad/ui/tokens.stylex'
import { useState } from 'react'
import { useStreams, useTargets } from './client'
import { cells, month, monthly, named, number, short, slots, spans, weekday } from './dates'
import { bills, bunch, each, label, owed, running, sum, type Stream } from './flows'
import { Group, List, Row, Section } from './list'
import { money } from './money'
import { Calendar, Change, Dates, Flows, Switch, Tabs, Toggle, Under } from './picture'
import { useCalendar, useGo, usePeriod } from './route'
import { Billing } from './rules'
import { settings } from './settings'
import { styles as shell } from './shared'
import { Head, Main, Side, type Bank } from './view'

export function Recurring({ bank }: { bank: Bank }) {
  const [calendar, show] = useCalendar()
  const go = useGo()
  const [panel, setPanel] = useState<{ open: boolean; stream?: Stream }>({ open: false })
  const { span, rolling, roll, now, from, to, day, before, pick: turn, dates } = usePeriod(useTargets().data?.since)
  const keys = slots(from, to)
  const grid = cells(from, to)
  const daily = grid[0]!.length === now.length
  const streams = useStreams().data ?? []
  const drawn = bills(streams, from, daily ? grid.at(-1)! : to)
  const { paid, due } = day ? bills(streams, day, day) : drawn
  const settled = before ? bills(streams, before.from, before.to).paid.filter(({ amount }) => amount > 0) : []
  const coming = due.filter(({ day, amount }) => amount > 0 && day <= to)
  const sent = paid.filter(({ amount }) => amount > 0)
  const spent = drawn.paid.filter(({ amount }) => amount > 0)
  const ahead = drawn.due.filter(({ day, amount }) => amount > 0 && day <= to)
  const earned = bunch(
    paid.filter(({ amount }) => amount < 0).map((bill) => ({ ...bill, amount: -bill.amount })),
    ({ stream }) => stream.id,
  )
  const total = sum([...sent, ...coming])
  const edge = [now, ...spent.map(({ day }) => day)].toSorted().at(-1)!
  const reach = keys.filter((key) => key <= edge.slice(0, key.length)).length
  const pick = (!daily || day) && { pick: (key: string) => go(daily ? { at: key } : { span: settings.span, at: monthly(`${key}-01`).to }) }
  const open = (stream: Stream) => () => setPanel({ open: true, stream })
  const about = ({ frequency, last, average }: Stream) => (
    <>
      {label(frequency)}
      {last > average && <span {...stylex.props(tones.warm, styles.up)}>up {money(last - average)}</span>}
    </>
  )

  return (
    <>
      <Main>
        <Head amount={total} />
        <Under>
          {sum(settled) > 0 && <Change change={total - sum(settled)} base={sum(settled)} good={total <= sum(settled)} />}
          <Switch on={rolling} flip={roll}>
            {settings.rolling}
          </Switch>
          <Tabs tabs={spans} on={span} pick={turn} />
          <Toggle on={calendar ? 'calendar' : 'line'} pick={show} />
        </Under>
        {!calendar ? (
          <Flows
            keys={keys}
            reach={reach}
            went={each(spent, keys)}
            came={[]}
            ahead={each(ahead, keys).map((amount, index) => (index < reach ? 0 : amount))}
            past={before ? running(each(settled, slots(before.from, before.to))).slice(0, keys.length) : []}
            target={undefined}
            before={before ? named(before) : ''}
            day={day}
            {...pick}
          />
        ) : (
          <Calendar
            heads={daily ? grid.slice(0, 7).map(weekday) : []}
            columns={daily ? 7 : settings.quarter}
            now={now.slice(0, grid[0]!.length)}
            picked={day}
            {...pick}
            cells={grid.map((key) => {
              const amount = sum(spent.filter((bill) => bill.day.startsWith(key)))
              return {
                key,
                label: daily ? number(key) : month(`${key}-01`),
                size: amount,
                text: amount ? money(amount) : undefined,
                due: owed(drawn.due.filter((bill) => bill.day.startsWith(key))),
                outside: key < from.slice(0, key.length) || key > to.slice(0, key.length),
              }
            })}
          />
        )}
        <Dates {...dates} />
      </Main>
      <Side bank={bank}>
        <List>
          <Section name="Out" amount={total}>
            {coming.length > 0 && (
              <Group name="Due" amount={sum(coming)} fill={1}>
                {coming
                  .toSorted((a, b) => a.day.localeCompare(b.day))
                  .map(({ stream, day, amount }) => (
                    <Row key={stream.id + day} site={stream.site} name={stream.name} sub={<span {...stylex.props(tones.soft)}>{short(day)}</span>} digits={about(stream)} amount={amount} pick={open(stream)} />
                  ))}
              </Group>
            )}
            {sent.length > 0 && (
              <Group name="Paid" amount={sum(sent)} fill={0} tone="quiet">
                {bunch(sent, ({ stream }) => stream.id)
                  .toSorted((a, b) => a.rows[0]!.day.localeCompare(b.rows[0]!.day))
                  .map(({ key, rows, amount }) => (
                    <Row key={key} site={rows[0]!.stream.site} name={rows[0]!.stream.name} sub={short(rows[0]!.day)} digits={about(rows[0]!.stream)} amount={amount} tone="quiet" pick={open(rows[0]!.stream)} />
                  ))}
              </Group>
            )}
          </Section>
          {earned.length > 0 && (
            <Section name="In" amount={sum(earned)}>
              <Group fill={0} tone="accent">
                {earned.map(({ key, rows, amount }) => (
                  <Row key={key} site={rows[0]!.stream.site} name={rows[0]!.stream.name} sub={label(rows[0]!.stream.frequency)} digits={`${rows.length} paid`} amount={amount} tone="quiet" pick={open(rows[0]!.stream)} />
                ))}
              </Group>
            </Section>
          )}
          {streams.some(({ hidden }) => hidden) && (
            <Section name="Not counted" amount={sum(streams.filter(({ hidden }) => hidden).map(({ last }) => ({ amount: Math.abs(last) })))} tone="quiet">
              <Group>
                {streams
                  .filter(({ hidden }) => hidden)
                  .map((stream) => (
                    <Row key={stream.id} site={stream.site} name={stream.name} sub={label(stream.frequency)} amount={Math.abs(stream.last)} tone="quiet" pick={open(stream)} />
                  ))}
              </Group>
            </Section>
          )}
        </List>
      </Side>
      <Drawer open={panel.open} close={() => setPanel((panel) => ({ ...panel, open: false }))} style={shell.panel}>
        {streams
          .filter(({ id }) => id === panel.stream?.id)
          .map((stream) => (
            <Billing key={stream.id} stream={stream} close={() => setPanel((panel) => ({ ...panel, open: false }))} />
          ))}
      </Drawer>
    </>
  )
}

const styles = stylex.create({
  up: { marginLeft: space.small },
})
