import { Chart, fit, level } from '@salad/ui/chart'
import { lines, space } from '@salad/ui/tokens.stylex'
import { use } from 'react'
import { cells, dated, days, marks, month, monthly, move, number, spans, titled, weekday } from './dates'
import { compact, money, Veil } from './money'
import { Axis, Calendar, Change, Dates, Frame, Layer, Mark, Picture, Switch, Tabs, Tag, Toggle, Under } from './picture'
import { useCalendar, useGo, usePeriod } from './route'
import { settings } from './settings'
import { chart } from './theme.stylex'

export type Point = { day: string; amount: number }

const signed = (amount: number) => `${amount < 0 ? '−' : '+'}${money(Math.abs(amount))}`

export function History({ points, read, pick: choose }: { points: Point[]; read: Point | undefined; pick: (point: Point | undefined) => void }) {
  const { hidden } = use(Veil)
  const [calendar, show] = useCalendar()
  const go = useGo()
  const { span, rolling, roll, now, from, to, day, pick, dates } = usePeriod(points[0]!.day)
  const [open, shut] = day && !calendar ? [move(day, -1, 'day'), day] : [from, to]
  const [start, end] = calendar ? [open, shut] : [[open, points[0]!.day].toSorted()[1]!, [shut, now].toSorted()[0]!]
  const valued = (day: string) => points.findLast((point) => point.day <= day)?.amount
  const keys = days(start, end)
  const values = keys.flatMap((day) => valued(day) ?? [])
  const ticks = { marks: marks(keys), slots: keys.length }
  const [first = 0, last = 0] = [values[0], values.at(-1)]
  const domain = fit(values.length ? values : [0])
  const spot = (index: number, shift: string) => ({
    left: `clamp(0px, calc(${((index + 0.5) / values.length) * 100}% - ${chart.centre}), calc(100% - ${chart.room}))`,
    top: `calc(${level(domain, values[index]!) * 100}% + ${shift})`,
  })
  const at = read && !calendar ? keys.indexOf(read.day) : -1
  const shown = values[at] ?? last
  const point = (share: number | undefined) => {
    const index = Math.min(values.length - 1, Math.max(0, Math.floor((share ?? 0) * values.length)))
    choose(share === undefined || values[index] === undefined ? undefined : { day: keys[index]!, amount: values[index] })
  }
  const [high, low] = [Math.max(...values), Math.min(...values)]
  const grid = cells(from, to)
  const daily = grid[0]!.length === now.length

  return (
    <>
      <Under>
        <Change change={shown - first} base={first} good={shown >= first} />
        <Switch on={rolling} flip={roll}>
          {settings.rolling}
        </Switch>
        <Tabs tabs={spans} on={span} pick={pick} />
        <Toggle on={calendar ? 'calendar' : 'line'} pick={show} />
      </Under>
      {calendar ? (
        <Calendar
          heads={daily ? grid.slice(0, 7).map(weekday) : []}
          columns={daily ? 7 : settings.quarter}
          now={now.slice(0, grid[0]!.length)}
          {...(!daily && { pick: (key: string) => go({ span: settings.span, at: monthly(`${key}-01`).to }) })}
          cells={grid.map((key) => {
            const [start, end] = daily ? [key, key] : [`${key}-01`, monthly(`${key}-01`).to]
            const [before, after] = [valued(move(start, -1, 'day')), start > now ? undefined : valued(end)]
            const moved = before === undefined || after === undefined ? 0 : after - before
            return {
              key,
              label: daily ? number(key) : month(start),
              size: Math.abs(moved),
              warm: moved < 0,
              text: moved ? signed(moved) : undefined,
              outside: key < from.slice(0, key.length) || key > to.slice(0, key.length),
            }
          })}
        />
      ) : (
        <Picture>
          <Frame ticks={ticks} read={point}>
            <Layer lit>
              <Chart slots={values.length} domain={domain} series={[{ values, line: lines.bold, dots: true }]} />
            </Layer>
            {!hidden && high > low && at < 0 && (
              <>
                <Tag {...spot(values.indexOf(high), `calc(-1 * ${space.wide})`)}>{compact.format(high).replace('-', '−')}</Tag>
                <Tag {...spot(values.indexOf(low), space.small)}>{compact.format(low).replace('-', '−')}</Tag>
              </>
            )}
            {at >= 0 && <Tag {...spot(at, `calc(-1 * ${space.wide})`)}>{dated(keys[at]!, now)}</Tag>}
            {values.length > 0 && <Mark left={at < 0 ? '100%' : `${((at + 1) / values.length) * 100}%`} top={`${level(domain, shown) * 100}%`} />}
          </Frame>
        </Picture>
      )}
      {!calendar && <Axis {...ticks} />}
      <Dates {...dates} name={day ? dates.name : titled({ from, to }, { from: start, to: end })} />
    </>
  )
}
