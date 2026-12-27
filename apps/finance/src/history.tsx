import * as stylex from '@stylexjs/stylex'
import { fonts } from '@salad/fonts/fonts.stylex'
import { Chart, level } from '@salad/ui/chart'
import { Window } from '@salad/ui/window'
import { useState } from 'react'
import { compact, currency } from './money'
import { settings } from './settings'
import { colors } from './theme.stylex'

type Point = { day: string; amount: number }

const date = new Intl.DateTimeFormat(undefined, { day: 'numeric', month: 'short', timeZone: 'UTC' })

const short = (day: string) => {
  const parts = date.formatToParts(new Date(day))
  return ['day', 'month'].map((type) => parts.find((part) => part.type === type)?.value).join(' ')
}

export function History({ points, hidden }: { points: Point[]; hidden: boolean }) {
  const [range, setRange] = useState<string>(settings.range)
  const { words, days } = settings.ranges[range]!
  const year = points.at(-1)?.day.slice(0, 4)
  const shown = days === undefined ? points.filter(({ day }) => day.slice(0, 4) === year) : points.slice(-(days + 1))
  const values = shown.map(({ amount }) => amount)
  const first = values[0] ?? 0
  const change = (values.at(-1) ?? 0) - first
  const high = values.indexOf(Math.max(...values))
  const low = values.indexOf(Math.min(...values))

  return (
    <>
      {shown.length > 0 && (
        <p {...stylex.props(styles.figures, styles.change)}>
          <span {...stylex.props(styles.tone, change < 0 && styles.down)}>
            <svg viewBox="0 0 10 10" width="9" height="9" {...stylex.props(change < 0 && styles.flip)}>
              <path d="M5 1l4.5 8h-9z" fill="currentColor" />
            </svg>
            {!hidden && currency.format(Math.abs(change))}
          </span>
          <span {...stylex.props(styles.tone, change < 0 && styles.down)}>
            {change < 0 ? '−' : '+'}
            {(first ? Math.abs(change / first) * 100 : 0).toFixed(2)}%
          </span>
          <span {...stylex.props(styles.label)}>{words}</span>
        </p>
      )}
      <div {...stylex.props(styles.frame, shown.length === 0 && styles.spaced)}>
        {shown.length > 0 && (
          <Window style={styles.plot}>
            <Chart values={values} />
          </Window>
        )}
        {[25, 50, 75].map((top) => (
          <i key={top} {...stylex.props(styles.rule, styles.at(`${top}%`))} />
        ))}
        <i {...stylex.props(styles.cross, styles.left)} />
        <i {...stylex.props(styles.cross, styles.right)} />
        {shown.length === 0 && (
          <p {...stylex.props(styles.empty)}>
            <span {...stylex.props(styles.patch)}>Your history starts the day you connect.</span>
          </p>
        )}
        {!hidden &&
          high !== low &&
          [
            { index: high, shift: '-20px' },
            { index: low, shift: '12px' },
          ].map(({ index, shift }) => (
            <span
              key={shift}
              {...stylex.props(
                styles.figures,
                styles.extreme,
                styles.spot(`${((index + 0.5) / values.length) * 100}%`, `${level(values, values[index]!) * 100}%`, shift),
              )}
            >
              {compact.format(values[index]!)}
            </span>
          ))}
        {shown.length > 0 && <i {...stylex.props(styles.now, styles.at(`${level(values, values.at(-1)!) * 100}%`))} />}
      </div>
      {shown.length > 0 && (
        <>
          <p {...stylex.props(styles.label, styles.dates)}>
            <span>{short(shown[0]!.day)}</span>
            <span>{short(shown.at(-1)!.day)}</span>
          </p>
          <nav {...stylex.props(styles.ranges)}>
            {Object.keys(settings.ranges).map((name) => (
              <button key={name} onClick={() => setRange(name)} {...stylex.props(styles.label, styles.tab, name === range && styles.on)}>
                {name}
              </button>
            ))}
          </nav>
        </>
      )}
    </>
  )
}

const styles = stylex.create({
  figures: {
    fontFamily: fonts.mono,
    letterSpacing: '0.02em',
    lineHeight: 1,
    whiteSpace: 'nowrap',
  },
  label: {
    color: colors.quiet,
    fontFamily: fonts.mono,
    fontSize: '11px',
    textTransform: 'uppercase',
    letterSpacing: '0.12em',
    lineHeight: 1,
  },
  change: {
    display: 'flex',
    alignItems: 'center',
    gap: '14px',
    marginTop: '20px',
    marginBottom: '33px',
    marginLeft: '2px',
    fontSize: '15px',
  },
  tone: {
    display: 'inline-flex',
    alignItems: 'center',
    gap: '8px',
    color: colors.accent,
  },
  down: { color: colors.warm },
  flip: { transform: 'rotate(180deg)' },
  frame: {
    position: 'relative',
    height: '400px',
    borderBottomWidth: '1px',
    borderBottomStyle: 'solid',
    borderBottomColor: colors.strong,
  },
  spaced: { marginTop: '68px' },
  plot: {
    height: '100%',
    shapeRendering: 'crispEdges',
  },
  rule: {
    position: 'absolute',
    insetInline: 0,
    borderTopWidth: '1px',
    borderTopStyle: 'dotted',
    borderTopColor: 'rgba(255, 255, 255, 0.1)',
  },
  at: (top: string) => ({ top }),
  cross: {
    position: 'absolute',
    top: '-4px',
    width: '9px',
    height: '9px',
    backgroundImage: 'linear-gradient(currentColor, currentColor), linear-gradient(currentColor, currentColor)',
    backgroundSize: '9px 1px, 1px 9px',
    backgroundPosition: 'center',
    backgroundRepeat: 'no-repeat',
    color: colors.quiet,
  },
  left: { left: '-4px' },
  right: { right: '-4px' },
  empty: {
    position: 'absolute',
    insetInline: 0,
    top: '50%',
    margin: 0,
    transform: 'translateY(-50%)',
    textAlign: 'center',
    color: colors.quiet,
    fontSize: '20px',
    letterSpacing: '0.01em',
  },
  patch: {
    paddingBlock: '6px',
    paddingInline: '16px',
    backgroundColor: colors.ground,
  },
  extreme: {
    position: 'absolute',
    paddingBlock: '3px',
    paddingInline: '5px',
    backgroundColor: colors.ground,
    color: colors.soft,
    fontSize: '10px',
  },
  spot: (left: string, top: string, shift: string) => ({
    left: `clamp(0px, calc(${left} - 27px), calc(100% - 60px))`,
    top: `calc(${top} + ${shift} - 3px)`,
  }),
  now: {
    position: 'absolute',
    right: '-4px',
    width: '8px',
    height: '8px',
    marginTop: '-4px',
    backgroundColor: colors.ink,
  },
  dates: {
    display: 'flex',
    justifyContent: 'space-between',
    marginTop: '12px',
    marginBottom: '22px',
    fontSize: '10px',
  },
  ranges: {
    display: 'flex',
    gap: '4px',
  },
  tab: {
    height: '32px',
    paddingInline: '14px',
    borderWidth: 0,
    backgroundColor: 'transparent',
    fontWeight: 700,
    cursor: 'pointer',
  },
  on: {
    color: colors.ink,
    backgroundImage: 'linear-gradient(90deg, rgba(127,217,255,0.34), rgba(127,217,255,0.1) 55%, rgba(127,217,255,0))',
    boxShadow: 'inset 3px 0 0 #7fd9ff, inset 12px 0 20px -10px rgba(127,217,255,0.6)',
  },
})
