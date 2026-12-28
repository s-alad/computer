import { Button } from '@salad/ui/button'
import { Choice } from '@salad/ui/choice'
import { Icon } from '@salad/ui/icon'
import { looks, text, tones } from '@salad/ui/styles'
import { colors, heights, lines, screens, space } from '@salad/ui/tokens.stylex'
import * as stylex from '@stylexjs/stylex'
import { use, type ReactNode } from 'react'
import { Calendar, type Cell } from './calendar'
import { month, number, spans, weekday } from './dates'
import { currency, Veil } from './money'
import type { Pick } from './picture'
import type { usePeriod } from './route'
import { settings } from './settings'

const times = spans.map(([label, key]) => ({ key, label }))

const pictures = (['line', 'calendar'] as const).map((key) => ({ key, name: key, label: <Icon name={key} /> }))

export function Time({
  time: { span, turn, rolling, roll, calendar, show, now, from, to, grid, daily, dates },
  name = dates.name,
  change,
  picked,
  pick,
  cell,
  children,
}: {
  time: ReturnType<typeof usePeriod>
  name?: string
  change: ReactNode
  picked?: string | undefined
  pick: Pick
  cell: (key: string) => Omit<Cell, 'key' | 'label' | 'outside'>
  children: ReactNode
}) {
  return (
    <>
      <div {...stylex.props(styles.under)}>
        {change}
        <Switch on={rolling} flip={roll}>
          {settings.rolling}
        </Switch>
        <Choice label="Time" options={times} value={span} change={turn} style={styles.times} />
        <Choice label="Picture" options={pictures} value={calendar ? 'calendar' : 'line'} change={show} style={styles.pictures} />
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
      <span>
        {change < 0 ? '−' : '+'}
        {(base ? Math.abs(change / base) * 100 : 0).toFixed(2)}%
      </span>
    </p>
  )
}

function Switch({ on, flip, children }: { on: boolean; flip: (on: boolean) => void; children: ReactNode }) {
  return (
    <button role="switch" aria-checked={on} onClick={() => flip(!on)} {...stylex.props(text.action, on ? tones.ink : tones.quiet, looks.plain, looks.inline, styles.switch)}>
      <i {...stylex.props(styles.track, on && styles.live)}>
        <i {...stylex.props(styles.knob, on && styles.moved)} />
      </i>
      {children}
    </button>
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
  times: { width: { default: 'auto', [screens.phone]: '100%' } },
  pictures: {
    order: { default: 0, [screens.phone]: 1 },
    marginLeft: 'auto',
  },
  switch: {
    gap: space.small,
    order: { default: 0, [screens.phone]: 1 },
    height: heights.small,
  },
  track: {
    display: 'flex',
    boxSizing: 'content-box',
    width: `calc(${space.medium} * 2)`,
    padding: space.hair,
    borderWidth: lines.thin,
    borderStyle: 'solid',
    borderColor: colors.strong,
  },
  live: { borderColor: colors.accent },
  knob: {
    width: space.medium,
    height: space.medium,
    backgroundColor: colors.quiet,
  },
  moved: {
    marginInlineStart: space.medium,
    backgroundColor: colors.accent,
  },
  dates: {
    display: 'grid',
    gridTemplateColumns: 'minmax(max-content, 1fr) auto minmax(max-content, 1fr)',
    alignItems: 'center',
    gap: space.small,
    marginTop: space.large,
  },
  period: {
    gridColumn: 2,
    textAlign: 'center',
  },
  start: { justifySelf: 'start' },
  end: { justifySelf: 'end' },
})
