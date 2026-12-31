import { Button } from '@salad/ui/button'
import { Choice } from '@salad/ui/choice'
import { Icon } from '@salad/ui/icon'
import { text, tones } from '@salad/ui/styles'
import { heights, screens, space } from '@salad/ui/tokens.stylex'
import * as stylex from '@stylexjs/stylex'
import { use, type ReactNode } from 'react'
import { Calendar, type Cell } from './calendar'
import { month, number, spans, weekday } from './dates'
import { currency, Veil } from './money'
import type { Pick } from './picture'
import type { usePeriod } from './route'
import { settings } from './settings'

const times = spans.map((key) => ({ key, label: key }))

const pictures = (['line', 'calendar', 'map'] as const).map((key) => ({ key, name: key, label: <Icon name={key} /> }))

export type Map = { kinds: { key: string; label: string }[]; kind: string | undefined; pick: (kind: string) => void; blocks: ReactNode }

export function Time({
  time: { span, turn, picture, calendar, show, now, from, to, grid, daily, dates },
  name = dates.name,
  change,
  picked,
  pick,
  cell,
  map,
  children,
}: {
  time: ReturnType<typeof usePeriod>
  name?: string
  change: ReactNode
  picked?: string | undefined
  pick: Pick
  cell: (key: string) => Omit<Cell, 'key' | 'label' | 'outside'>
  map?: Map
  children: ReactNode
}) {
  const mapped = picture === 'map' ? map : undefined
  const switcher = <Choice label="Picture" options={map ? pictures : pictures.slice(0, 2)} value={calendar ? 'calendar' : mapped ? 'map' : 'line'} change={show} style={styles.pictures} />
  if (mapped)
    return (
      <>
        <div {...stylex.props(styles.under)}>
          <Choice label="Kind" options={mapped.kinds} value={mapped.kind} change={mapped.pick} style={styles.times} />
          {switcher}
        </div>
        {mapped.blocks}
      </>
    )

  return (
    <>
      <div {...stylex.props(styles.under)}>
        <Choice label="Time" options={times} value={span} change={turn} style={styles.times} />
        {change}
        {switcher}
      </div>
      {calendar ? (
        <Calendar
          heads={daily ? grid.slice(0, 7).map(weekday) : []}
          columns={daily ? 7 : settings.quarter}
          now={now.slice(0, grid[0]!.length)}
          picked={picked}
          pick={pick}
          cells={grid.map((key) => ({
            ...cell(key),
            key,
            label: daily ? number(key) : month(`${key}-01`),
            outside: key < from.slice(0, key.length) || key > to.slice(0, key.length),
          }))}
        />
      ) : (
        children
      )}
      <Dates {...dates} name={name} />
    </>
  )
}

export function Change({ change, base, good }: { change: number; base: number; good: boolean }) {
  const { hidden } = use(Veil)
  return (
    <p {...stylex.props(text.figure, good ? tones.accent : tones.warm, styles.change)}>
      <span {...stylex.props(styles.tone)}>
        <svg viewBox="0 0 10 10" width="9" height="9" {...stylex.props(change < 0 && styles.flip)}>
          <path d="M5 1l4.5 8h-9z" fill="currentColor" />
        </svg>
        {!hidden && currency.format(Math.abs(change))}
      </span>
      {base !== 0 && (
        <span>
          {change < 0 ? '−' : '+'}
          {(Math.abs(change / base) * 100).toFixed(2)}%
        </span>
      )}
    </p>
  )
}

type Step = { name: string; go: (() => void) | undefined } | undefined

function Dates({ name, earlier, later }: { name: string; earlier: Step; later: Step }) {
  const steps = Boolean(earlier?.go || later?.go)
  return (
    <div {...stylex.props(styles.dates)}>
      {steps && (
        <Button look="line" small disabled={!earlier?.go} onClick={earlier?.go} style={styles.start}>
          <Icon name="left" />
          {earlier?.name}
        </Button>
      )}
      <span {...stylex.props(text.action, tones.ink, styles.period)}>{name}</span>
      {steps && (
        <Button look="line" small disabled={!later?.go} onClick={later?.go} style={styles.end}>
          {later?.name}
          <Icon name="right" />
        </Button>
      )}
    </div>
  )
}

const styles = stylex.create({
  under: {
    display: 'flex',
    alignItems: 'center',
    flexWrap: 'wrap',
    columnGap: space.wide,
    rowGap: space.medium,
    marginTop: space.large,
    marginBottom: space.wide,
  },
  change: {
    display: 'flex',
    alignItems: 'center',
    gap: space.medium,
    margin: 0,
  },
  tone: {
    display: 'inline-flex',
    alignItems: 'center',
    gap: space.small,
  },
  flip: { transform: 'rotate(180deg)' },
  times: {
    order: { default: 0, [screens.phone]: 1 },
    width: { default: 'auto', [screens.phone]: '100%' },
  },
  pictures: { marginLeft: 'auto' },
  dates: {
    display: 'grid',
    gridTemplateColumns: 'minmax(max-content, 1fr) auto minmax(max-content, 1fr)',
    alignItems: 'center',
    gap: space.small,
    minHeight: heights.small,
    marginTop: space.large,
  },
  period: {
    gridColumn: 2,
    textAlign: 'center',
  },
  start: { justifySelf: 'start' },
  end: { justifySelf: 'end' },
})
