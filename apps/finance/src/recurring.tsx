import * as stylex from '@stylexjs/stylex'
import { Drawer } from '@salad/ui/drawer'
import { useState } from 'react'
import { useStreams } from './client'
import { days, frame, month, move, number, short, slots, today, weekday, year } from './dates'
import { bills, bunch, each, label, owed, running, sum, type Stream } from './flows'
import { Group, List, Row, Section } from './list'
import { money } from './money'
import { Calendar, Change, Dates, Flows, Tabs, Toggle, Under } from './picture'
import { route, useGo } from './route'
import { Billing } from './rules'
import { settings } from './settings'
import { styles as shell, tones } from './shared'
import { space } from './theme.stylex'
import { Head, Main, Side, type Bank } from './view'

const tabs = Object.entries(settings.periods).filter(([, key]) => settings.spans[key][1] === 'month')

export function Recurring({ bank }: { bank: Bank }) {
  const search = route.useSearch()
  const go = useGo()
  const [panel, setPanel] = useState<{ open: boolean; stream?: Stream }>({ open: false })
  const now = today()
  const period = tabs.find(([, key]) => key === search.period)?.[1] ?? settings.period
  const { from, to } = frame(period, search.at ?? now)
  const before = frame(period, move(from, -1, 'day'))
  const keys = slots(period, from, to)
  const grid = period === 'year' ? keys : days(frame('week', from).from, frame('week', to).to)
  const streams = useStreams().data ?? []
  const { paid, due } = bills(streams, from, period === 'year' ? to : grid.at(-1)!)
  const settled = bills(streams, before.from, before.to).paid.filter(({ amount }) => amount > 0)
  const coming = due.filter(({ day, amount }) => amount > 0 && day <= to)
  const sent = paid.filter(({ amount }) => amount > 0)
  const earned = bunch(
    paid.filter(({ amount }) => amount < 0).map((bill) => ({ ...bill, amount: -bill.amount })),
    ({ stream }) => stream.id,
  )
  const total = sum([...sent, ...coming])
  const edge = [now, ...sent.map(({ day }) => day)].toSorted().at(-1)!
  const reach = keys.filter((key) => key <= edge.slice(0, key.length)).length
  const pick = period === 'year' && { pick: (key: string) => go({ period: 'month', at: `${key}-01` }) }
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
          <Tabs tabs={tabs} on={period} pick={(period) => go({ period })} />
          <Toggle on={search.calendar === false ? 'line' : 'calendar'} pick={(picture) => go({ calendar: picture === 'line' ? false : undefined })} />
        </Under>
        {search.calendar === false ? (
          <Flows
            keys={keys}
            reach={reach}
            went={each(sent, keys)}
            came={[]}
            ahead={each(coming, keys).map((amount, index) => (index < reach ? 0 : amount))}
            past={running(each(settled, slots(period, before.from, before.to))).slice(0, keys.length)}
            target={undefined}
            before={{ week: short, month, year }[period](before.from)}
            {...pick}
          />
        ) : (
          <Calendar
            heads={period === 'year' ? [] : grid.slice(0, 7).map(weekday)}
            columns={period === 'year' ? settings.quarter : 7}
            now={now.slice(0, keys[0]!.length)}
            {...pick}
            cells={grid.map((key) => {
              const amount = sum(sent.filter((bill) => bill.day.startsWith(key)))
              return {
                key,
                label: period === 'year' ? month(`${key}-01`) : number(key),
                size: amount,
                text: amount ? money(amount) : undefined,
                due: owed(due.filter((bill) => bill.day.startsWith(key))),
                outside: key < from.slice(0, key.length) || key > to.slice(0, key.length),
              }
            })}
          />
        )}
        <Dates from={short(from)} to={short(to)} earlier={() => go({ at: before.from })} later={to < now ? () => go({ at: move(to, 1, 'day') }) : undefined} />
      </Main>
      <Side bank={bank}>
        <List>
          <div>
            <Section name="Out" amount={total} />
            {coming.length > 0 && <Group name="Due" amount={sum(coming)} />}
            {coming
              .toSorted((a, b) => a.day.localeCompare(b.day))
              .map(({ stream, day, amount }) => (
                <Row key={stream.id + day} site={stream.site} name={stream.name} sub={<span {...stylex.props(tones.soft)}>{short(day)}</span>} digits={about(stream)} amount={amount} pick={open(stream)} />
              ))}
            {sent.length > 0 && <Group name="Paid" amount={sum(sent)} />}
            {bunch(sent, ({ stream }) => stream.id)
              .toSorted((a, b) => a.rows[0]!.day.localeCompare(b.rows[0]!.day))
              .map(({ key, rows, amount }) => (
                <Row key={key} site={rows[0]!.stream.site} name={rows[0]!.stream.name} sub={short(rows[0]!.day)} digits={about(rows[0]!.stream)} amount={amount} tone="quiet" pick={open(rows[0]!.stream)} />
              ))}
          </div>
          {earned.length > 0 && (
            <div>
              <Section name="In" amount={sum(earned)} />
              {earned.map(({ key, rows, amount }) => (
                <Row key={key} site={rows[0]!.stream.site} name={rows[0]!.stream.name} sub={label(rows[0]!.stream.frequency)} digits={`${rows.length} paid`} amount={amount} tone="quiet" pick={open(rows[0]!.stream)} />
              ))}
            </div>
          )}
          {streams.some(({ hidden }) => hidden) && (
            <div {...stylex.props(tones.quiet)}>
              <Section name="Not counted" amount={sum(streams.filter(({ hidden }) => hidden).map(({ last }) => ({ amount: Math.abs(last) })))} tone="quiet" />
              {streams
                .filter(({ hidden }) => hidden)
                .map((stream) => (
                  <Row key={stream.id} site={stream.site} name={stream.name} sub={label(stream.frequency)} amount={Math.abs(stream.last)} tone="quiet" pick={open(stream)} />
                ))}
            </div>
          )}
        </List>
      </Side>
      <Drawer open={panel.open} close={() => setPanel((panel) => ({ ...panel, open: false }))} style={shell.panel}>
        {panel.stream && <Billing stream={panel.stream} close={() => setPanel((panel) => ({ ...panel, open: false }))} />}
      </Drawer>
    </>
  )
}

const styles = stylex.create({
  up: { marginLeft: space.button },
})
