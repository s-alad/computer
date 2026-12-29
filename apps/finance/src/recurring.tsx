import * as stylex from '@stylexjs/stylex'
import { Drawer } from '@salad/ui/drawer'
import { Pill } from '@salad/ui/pill'
import { tones } from '@salad/ui/styles'
import { useState } from 'react'
import { useStreams, useTargets } from './client'
import { short, slots } from './dates'
import { bills, bunch, each, label, owed, running, sum, type Stream } from './flows'
import { Group, List, Row, Section } from './list'
import { money } from './money'
import { Flows } from './picture'
import { useGo, usePeriod } from './route'
import { Billing } from './rules'
import { Change, Time } from './time'
import { Head, Main, Side, type Bank } from './view'

export function Recurring({ bank }: { bank: Bank }) {
  const go = useGo()
  const [panel, setPanel] = useState<{ open: boolean; stream?: Stream }>({ open: false })
  const time = usePeriod(useTargets().data?.since)
  const { now, from, to, day, before, grid, daily, leap } = time
  const keys = slots(from, to)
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
  const pick = day ? (key: string) => go({ at: key }) : daily ? undefined : leap
  const open = (stream: Stream) => () => setPanel({ open: true, stream })
  const about = ({ frequency, last, average }: Stream) => (
    <>
      {last > average && <Pill tone="warm">up {money(last - average)}</Pill>}
      <Pill>{label(frequency)}</Pill>
    </>
  )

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
        <List>
          <Section name="Out" amount={total}>
            {coming.length > 0 && (
              <Group name="Due" amount={sum(coming)} fill={1}>
                {coming
                  .toSorted((a, b) => a.day.localeCompare(b.day))
                  .map(({ stream, day, amount }) => (
                    <Row key={stream.id + day} image={stream.image} name={stream.name} sub={<span {...stylex.props(tones.soft)}>{short(day)}</span>} digits={about(stream)} amount={amount} pick={open(stream)} />
                  ))}
              </Group>
            )}
            {sent.length > 0 && (
              <Group name="Paid" amount={sum(sent)} fill={0} tone="quiet">
                {bunch(sent, ({ stream }) => stream.id)
                  .toSorted((a, b) => a.rows[0]!.day.localeCompare(b.rows[0]!.day))
                  .map(({ key, rows, amount }) => (
                    <Row key={key} image={rows[0]!.stream.image} name={rows[0]!.stream.name} sub={<span {...stylex.props(tones.soft)}>{short(rows[0]!.day)}</span>} digits={about(rows[0]!.stream)} amount={amount} tone="quiet" pick={open(rows[0]!.stream)} />
                  ))}
              </Group>
            )}
          </Section>
          {earned.length > 0 && (
            <Section name="In" amount={sum(earned)}>
              <Group fill={0} tone="accent">
                {earned.map(({ key, rows, amount }) => (
                  <Row key={key} image={rows[0]!.stream.image} name={rows[0]!.stream.name} sub={<span {...stylex.props(tones.soft)}>{short(rows[0]!.day)}</span>} digits={<><Pill>{rows.length} paid</Pill><Pill>{label(rows[0]!.stream.frequency)}</Pill></>} amount={amount} tone="quiet" pick={open(rows[0]!.stream)} />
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
                    <Row key={stream.id} image={stream.image} name={stream.name} sub={stream.paid[0] && <span {...stylex.props(tones.soft)}>{short(stream.paid[0].day)}</span>} digits={<Pill>{label(stream.frequency)}</Pill>} amount={Math.abs(stream.last)} tone="quiet" pick={open(stream)} />
                  ))}
              </Group>
            </Section>
          )}
        </List>
      </Side>
      <Drawer open={panel.open} close={() => setPanel((panel) => ({ ...panel, open: false }))}>
        {streams
          .filter(({ id }) => id === panel.stream?.id)
          .map((stream) => (
            <Billing key={stream.id} stream={stream} close={() => setPanel((panel) => ({ ...panel, open: false }))} />
          ))}
      </Drawer>
    </>
  )
}
