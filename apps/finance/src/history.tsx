import { Chart, fit, level } from '@salad/ui/chart'
import { use, useState } from 'react'
import { useCharges } from './client'
import { days, frame, move, number, short, today, weekday } from './dates'
import { each, sides } from './flows'
import { compact, money, Veil } from './money'
import { Calendar, Change, Dates, Frame, Layer, Mark, Picture, Strip, Tabs, Tag, Toggle, Under } from './picture'
import { settings } from './settings'
import { lines, tags } from './theme.stylex'
import { route, useGo } from './route'

type Point = { day: string; amount: number }

const signed = (amount: number) => `${amount < 0 ? '−' : '+'}${money(Math.abs(amount))}`

export function History({ points }: { points: Point[] }) {
  const { hidden } = use(Veil)
  const { calendar, at = today() } = route.useSearch()
  const picture = calendar ? 'calendar' : 'line'
  const go = useGo()
  const [range, setRange] = useState<string>(settings.range)
  const span = settings.ranges[range]
  const last = points.at(-1)!.day
  const lined = span === undefined ? points.filter(({ day }) => day.slice(0, 4) === last.slice(0, 4)) : points.slice(-(span + 1))
  const { from, to } = picture === 'line' ? { from: lined[0]!.day, to: last } : frame('month', at)
  const charges = sides(useCharges(from, to).data ?? [])
  const values = lined.map(({ amount }) => amount)
  const first = values[0] ?? 0
  const change = (values.at(-1) ?? 0) - first
  const domain = fit(values)
  const spot = (index: number, shift: string) => ({
    left: `clamp(0px, calc(${((index + 0.5) / values.length) * 100}% - ${tags.centre}), calc(100% - ${tags.room}))`,
    top: `calc(${level(domain, values[index]!) * 100}% + ${shift})`,
  })
  const [high, low] = [values.indexOf(Math.max(...values)), values.indexOf(Math.min(...values))]
  const keys = days(from, to)
  const [came, went] = [each(charges.in, keys), each(charges.out, keys)]
  const worth = new Map(points.map(({ day, amount }) => [day, amount]))
  const grid = days(frame('week', from).from, frame('week', to).to)

  return (
    <>
      <Under>
        <Change change={change} base={first} good={change >= 0} />
        <Tabs tabs={Object.keys(settings.ranges).map((name) => [name, name])} on={range} pick={setRange} />
        <Toggle on={picture} pick={(picture) => go({ calendar: picture === 'calendar' || undefined })} />
      </Under>
      {picture === 'line' ? (
        <Picture>
          <Frame>
            <Layer lit>
              <Chart slots={values.length} domain={domain} series={[{ values, line: lines.bold, dots: true }]} />
            </Layer>
            {!hidden && high !== low && (
              <>
                <Tag {...spot(high, `calc(-1 * ${tags.above})`)}>{compact.format(values[high]!).replace('-', '−')}</Tag>
                <Tag {...spot(low, tags.below)}>{compact.format(values[low]!).replace('-', '−')}</Tag>
              </>
            )}
            <Mark left="100%" top={`${level(domain, values.at(-1)!) * 100}%`} />
          </Frame>
          {[...came, ...went].some((amount) => amount > 0) && <Strip bars={keys.map((key, index) => ({ key, up: came[index]!, down: went[index]!, due: 0 }))} />}
        </Picture>
      ) : (
        <Calendar
          heads={grid.slice(0, 7).map(weekday)}
          columns={7}
          now={today()}
          cells={grid.map((key) => {
            const moved = worth.has(key) && worth.has(move(key, -1, 'day')) ? worth.get(key)! - worth.get(move(key, -1, 'day'))! : 0
            return { key, label: number(key), size: Math.abs(moved), warm: moved < 0, text: moved ? signed(moved) : undefined, outside: key < from || key > to }
          })}
        />
      )}
      <Dates
        from={short(from)}
        to={short(to)}
        {...(picture === 'calendar' && { earlier: () => go({ at: move(from, -1, 'month') }), later: to < today() ? () => go({ at: move(from, 1, 'month') }) : undefined })}
      />
    </>
  )
}
