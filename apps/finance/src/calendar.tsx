import { looks, text, tones } from '@salad/ui/styles'
import { colors, fades, heights, lights, lines, screens, space, tracks } from '@salad/ui/tokens.stylex'
import * as stylex from '@stylexjs/stylex'
import { use } from 'react'
import { scale } from './flows'
import { money, Veil } from './money'
import { Layer, type Pick } from './picture'
import { chart } from './theme.stylex'

export type Cell = { key: string; label: string; size: number; warm?: boolean; text?: string | undefined; due?: number; outside?: boolean }

export function Calendar({
  cells,
  heads,
  columns,
  now,
  picked,
  pick,
}: {
  cells: Cell[]
  heads: string[]
  columns: number
  now: string
  picked: string | undefined
  pick: Pick
}) {
  const { hidden } = use(Veil)
  const size = scale(cells.map(({ size }) => size))
  const grid = [styles.grid, styles.columns(columns)]
  const field = (amount: number) => styles.field(`calc(${chart.least} + ${chart.swell} * ${size(amount)})`)
  const faded = ({ key, outside }: Cell) => (outside || (picked !== undefined && key !== picked)) && styles.dim
  const noted = ({ text: words, due = 0 }: Cell) => (hidden ? undefined : (words ?? (due > 0 ? money(due) : undefined)))

  return (
    <div>
      <div {...stylex.props(grid, styles.heads)}>
        {heads.map((name) => (
          <span key={name} {...stylex.props(text.note, tones.quiet, styles.head)}>
            {name}
          </span>
        ))}
      </div>
      <div {...stylex.props(styles.sheet)}>
        <Layer lit>
          <div {...stylex.props(grid, styles.rows)}>
            {cells.map((cell) => (
              <i key={cell.key} {...stylex.props(styles.cell, faded(cell))}>
                {cell.size > 0 && !cell.warm && (
                  <>
                    <i {...stylex.props(styles.dots, styles.white, field(cell.size))} />
                    <i {...stylex.props(text.note, styles.chip, styles.number, styles.named(cell.label.length), styles.hole)} />
                    {noted(cell) && <i {...stylex.props(text.figure, styles.chip, styles.amount, styles.wide(noted(cell)!.length), styles.hole)} />}
                  </>
                )}
              </i>
            ))}
          </div>
        </Layer>
        <div {...stylex.props(grid, styles.rows, styles.over)}>
          {cells.map((cell) => {
            const { key, label, size, warm, text: words, due = 0, outside } = cell
            const empty = !size && !outside && key <= now && key !== picked
            const solid = ((size > 0 && warm) || empty) && styles.solid
            const edge = key === picked ? styles.picked : key === now ? tones.ink : key > now && !outside && styles.ahead
            return (
              <button key={key} aria-label={key} disabled={!pick || outside} onClick={() => pick?.(key)} {...stylex.props(looks.plain, styles.cell, styles.press, edge && styles.edged, edge, faded(cell))}>
                {size > 0 && warm && <i {...stylex.props(tones.warm, styles.dots, field(size))} />}
                {empty && <i {...stylex.props(styles.dots, styles.ghost, styles.field(chart.least))} />}
                <span {...stylex.props(text.note, key === picked ? tones.ink : tones.quiet, styles.chip, styles.number, styles.named(label.length), solid)}>{label}</span>
                {noted(cell) && (
                  <span {...stylex.props(text.figure, !words ? tones.quiet : warm ? tones.warm : tones.ink, styles.chip, styles.amount, styles.wide(noted(cell)!.length), solid)}>
                    {noted(cell)}
                  </span>
                )}
                {!words && due > 0 && <i {...stylex.props(styles.owed)} />}
              </button>
            )
          })}
        </div>
      </div>
    </div>
  )
}

const styles = stylex.create({
  press: { color: 'inherit' },
  lit: {
    backgroundColor: `color-mix(in srgb, ${colors.accent} 14%, transparent)`,
    boxShadow: `inset ${lines.thin} 0 0 ${colors.accent}, inset calc(-1 * ${lines.thin}) 0 0 ${colors.accent}`,
  },
  dim: { opacity: fades.dim },
  bar: {
    boxSizing: 'border-box',
    width: `clamp(${chart.tile}, round(down, 100% - ${space.small}, ${chart.tile}), ${chart.widest})`,
    maxWidth: '100%',
  },
  grid: {
    display: 'grid',
    gap: space.hair,
  },
  columns: (count: number) => ({ gridTemplateColumns: `repeat(${count}, minmax(0, 1fr))` }),
  heads: { marginBottom: space.medium },
  head: {
    paddingLeft: space.hair,
  },
  sheet: { position: 'relative' },
  rows: { gridAutoRows: { default: chart.cell, [screens.phone]: heights.large } },
  over: { position: 'relative' },
  cell: {
    position: 'relative',
    display: 'block',
    textAlign: 'start',
  },
  edged: {
    '::after': {
      content: '""',
      position: 'absolute',
      inset: 0,
      borderWidth: lines.thin,
      borderStyle: 'solid',
      borderColor: 'currentColor',
      pointerEvents: 'none',
    },
  },
  ahead: { color: colors.faint },
  picked: {
    color: colors.accent,
    backgroundImage: lights.chosen,
    boxShadow: lights.glow,
  },
  dots: {
    display: 'block',
    width: `round(down, 100%, ${chart.tile})`,
    height: `round(down, 100%, ${chart.tile})`,
    backgroundSize: `${chart.tile} ${chart.tile}`,
  },
  field: (radius: string) => ({
    backgroundImage: `radial-gradient(circle at calc(${chart.tile} / 2) calc(${chart.tile} / 2), currentColor calc(${radius} - ${chart.soft}), transparent calc(${radius} + ${chart.soft}))`,
  }),
  white: { color: colors.lit },
  ghost: { color: colors.faint },
  chip: {
    position: 'absolute',
    left: 0,
    display: 'flex',
    boxSizing: 'border-box',
    height: chart.chip,
    paddingLeft: space.hair,
    lineHeight: 1,
  },
  solid: { backgroundColor: colors.ground },
  hole: { backgroundColor: colors.hole },
  number: {
    top: 0,
    paddingTop: space.hair,
  },
  named: (letters: number) => ({ width: `max(${chart.chip}, round(up, calc(${letters} * (1ch + ${tracks.wide}) + ${space.hair}), ${chart.tile}))` }),
  amount: {
    top: `calc(round(down, 100%, ${chart.tile}) - ${chart.chip})`,
    alignItems: 'flex-end',
    paddingBottom: lines.thin,
    display: { default: 'flex', [screens.phone]: 'none' },
  },
  wide: (letters: number) => ({ width: `round(up, calc(${letters} * (1ch + ${tracks.open}) + ${space.tiny}), ${chart.tile})` }),
  owed: {
    position: 'absolute',
    left: space.hair,
    bottom: space.hair,
    width: space.tiny,
    height: space.tiny,
    backgroundColor: colors.quiet,
    display: { default: 'none', [screens.phone]: 'block' },
  },
})
