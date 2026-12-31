import { Chart } from '@salad/ui/chart'
import { fit, level } from '@salad/ui/fit'
import { text, tones } from '@salad/ui/styles'
import { colors, lines, space } from '@salad/ui/tokens.stylex'
import * as stylex from '@stylexjs/stylex'
import type { ReactNode } from 'react'
import { useHistory } from './client'
import { days, full, marks, month, move, today } from './dates'
import { bunch, each, type Charge } from './flows'
import { useFold } from './fold'
import { Group, Money, Section, Sections } from './list'
import { Axis, Layer, Mark, Posts } from './picture'
import { settings } from './settings'
import { chart } from './theme.stylex'

export function Balance({ id }: { id: string }) {
  const { since = '', amounts = [] } = useHistory().data?.find(({ account }) => account === id) ?? {}
  const values = amounts.slice(-settings.recent)
  if (values.length < 2) return null
  const domain = fit(values)
  const start = move(since, amounts.length - values.length, 'day')
  const ticks = { marks: marks(days(start, move(start, values.length - 1, 'day'))), slots: values.length }
  return (
    <div>
      <div {...stylex.props(styles.frame)}>
        <Posts {...ticks} />
        <Layer lit>
          <Chart slots={values.length} domain={domain} series={[{ values, line: lines.bold, dots: true }]} />
        </Layer>
        <Mark left="100%" top={`${level(domain, values.at(-1)!) * 100}%`} />
      </div>
      <Axis {...ticks} />
    </div>
  )
}

export function Visits({ rows, due, on }: { rows: { day: string; amount: number }[]; due?: { day: string; amount: number } | undefined; on?: (day: string) => boolean }) {
  const keys = days(move(today(), -settings.recent, 'day'), [today(), due?.day ?? ''].toSorted().at(-1)!)
  const sizes = each(rows, keys).map(Math.abs)
  const most = Math.max(...sizes, due ? Math.abs(due.amount) : 0)
  const ticks = { marks: marks(keys), slots: keys.length }
  const place = (day: string, amount: number) => styles.visit(`${((keys.indexOf(day) + 0.5) / keys.length) * 100}%`, `max(${chart.tile}, ${(Math.abs(amount) / most) * 100}%)`)
  if (!most) return null
  return (
    <div>
      <div {...stylex.props(styles.frame)}>
        <Posts {...ticks} />
        {keys.map((day, index) => sizes[index]! > 0 && <i key={day} {...stylex.props(tones[on ? (on(day) ? 'accent' : 'quiet') : 'ink'], styles.paid, place(day, sizes[index]!))} />)}
        {due && <i {...stylex.props(styles.due, place(due.day, due.amount))} />}
      </div>
      <Axis {...ticks} />
    </div>
  )
}

export function Spent({ rows, goal, months }: { rows: { day: string; amount: number }[]; goal: number; months: number }) {
  const keys = Array.from({ length: months + 1 }, (_, index) => move(today(), index - months, 'month').slice(0, 7))
  const sizes = each(rows, keys)
  const most = Math.max(goal, ...sizes)
  return (
    <div>
      <div {...stylex.props(styles.frame)}>
        <div {...stylex.props(styles.months, styles.tall)}>
          {sizes.map((amount, index) => (
            <i key={keys[index]} {...stylex.props(amount > goal ? tones.warm : tones.ink, amount > 0 && styles.paid, styles.size(`${(amount / most) * 100}%`))} />
          ))}
        </div>
        <i {...stylex.props(tones.accent, styles.goal(`${(goal / most) * 100}%`))} />
      </div>
      <div {...stylex.props(text.note, tones.quiet, styles.months, styles.names)}>
        {sizes.map((amount, index) => (
          <span key={keys[index]} {...stylex.props(styles.name)}>
            {month(`${keys[index]}-01`)}
            <span {...stylex.props(tones.soft)}>
              <Money amount={amount} />
            </span>
          </span>
        ))}
      </div>
    </div>
  )
}

export function Months({ rows, open = rows[0]?.day, children }: { rows: Charge[]; open?: string | undefined; children: (row: Charge) => ReactNode }) {
  const fold = useFold()
  return (
    <Sections>
      {bunch(rows, ({ day }) => day.slice(0, 7))
        .toSorted((a, b) => b.key.localeCompare(a.key))
        .map(({ key, rows, amount }) => (
          <Section key={key} name={full(`${key}-01`)} amount={amount} {...fold(key, open?.startsWith(key) ?? false)}>
            <Group>{rows.map(children)}</Group>
          </Section>
        ))}
    </Sections>
  )
}

const styles = stylex.create({
  frame: {
    position: 'relative',
    height: chart.strip,
    borderBottomWidth: lines.thin,
    borderBottomStyle: 'solid',
    borderBottomColor: colors.strong,
  },
  visit: (left: string, height: string) => ({
    position: 'absolute',
    insetInlineStart: left,
    bottom: 0,
    boxSizing: 'border-box',
    width: `calc(2 * ${chart.tile} - ${lines.mid})`,
    height,
    marginInlineStart: `calc(${lines.thin} - ${chart.tile})`,
  }),
  paid: {
    borderTopWidth: lines.mid,
    borderTopStyle: 'solid',
    backgroundImage: `conic-gradient(at ${lines.mid} ${lines.mid}, transparent 75%, currentColor 0)`,
    backgroundSize: `${chart.tile} ${chart.tile}`,
    backgroundPosition: `calc(-1 * ${lines.mid}) ${lines.mid}`,
  },
  due: {
    borderWidth: lines.thin,
    borderStyle: 'solid',
    borderColor: colors.strong,
  },
  months: {
    display: 'grid',
    gridAutoFlow: 'column',
    gridAutoColumns: 'minmax(0, 1fr)',
    alignItems: 'end',
    columnGap: space.medium,
  },
  tall: { height: '100%' },
  size: (height: string) => ({ boxSizing: 'border-box', height }),
  goal: (bottom: string) => ({
    position: 'absolute',
    insetInline: 0,
    bottom,
    borderTopWidth: lines.thin,
    borderTopStyle: 'dashed',
  }),
  names: { marginTop: space.small },
  name: {
    display: 'flex',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    gap: space.tiny,
  },
})
