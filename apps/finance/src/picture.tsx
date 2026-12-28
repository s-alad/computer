import * as stylex from '@stylexjs/stylex'
import { Chart, fit, level } from '@salad/ui/chart'
import { looks, text, tones } from '@salad/ui/styles'
import { colors, fades, heights, letters, lights, lines, screens, space, tracks } from '@salad/ui/tokens.stylex'
import { Window } from '@salad/ui/window'
import { use, type PointerEvent, type ReactNode } from 'react'
import { marks } from './dates'
import { running } from './flows'
import { Icon } from './form'
import { compact, currency, money, Veil } from './money'
import { chart } from './theme.stylex'

export const Under = ({ children }: { children: ReactNode }) => <div {...stylex.props(styles.under)}>{children}</div>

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

export function Tabs<Key extends string>({ tabs, on, pick }: { tabs: [name: string, key: Key][]; on: Key; pick: (key: Key) => void }) {
  return (
    <nav {...stylex.props(styles.tabs)}>
      {tabs.map(([name, key]) => (
        <button key={key} onClick={() => pick(key)} {...stylex.props(text.action, tones.quiet, looks.plain, styles.tab, key === on && looks.chosen)}>
          {name}
        </button>
      ))}
    </nav>
  )
}

export function Switch({ on, flip, children }: { on: boolean; flip: (on: boolean) => void; children: ReactNode }) {
  return (
    <button role="switch" aria-checked={on} onClick={() => flip(!on)} {...stylex.props(text.action, on ? tones.ink : tones.quiet, looks.plain, looks.inline, styles.switch)}>
      <i {...stylex.props(styles.track, on && styles.live)}>
        <i {...stylex.props(styles.knob, on && styles.moved)} />
      </i>
      {children}
    </button>
  )
}

const pictures = { line: 'M4 17l5-6 4 3 7-9', calendar: 'M4 5h16v15H4zM4 10h16M9 5v15M15 5v15' }

export function Toggle({ on, pick }: { on: keyof typeof pictures; pick: (picture: keyof typeof pictures) => void }) {
  return (
    <span {...stylex.props(styles.toggle)}>
      {Object.entries(pictures).map(([name, path]) => (
        <button key={name} aria-label={name} aria-pressed={name === on} onClick={() => pick(name as keyof typeof pictures)} {...stylex.props(tones.quiet, looks.plain, styles.pick, name === on && looks.chosen)}>
          <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="square">
            <path d={path} />
          </svg>
        </button>
      ))}
    </span>
  )
}

export const Picture = ({ children }: { children: ReactNode }) => <div {...stylex.props(styles.picture)}>{children}</div>

type Ticks = { marks: { index: number; label: string }[]; slots: number }

const Posts = ({ marks, slots }: Ticks) =>
  marks.filter(({ index }) => index > 0).map(({ index }) => <i key={index} {...stylex.props(styles.post, styles.at(`${(index / slots) * 100}%`, '0'))} />)

export const Axis = ({ marks, slots }: Ticks) => (
  <p {...stylex.props(text.note, tones.quiet, styles.axis)}>
    {marks.map(({ index, label }) => (
      <span key={index} {...stylex.props(styles.tick, index > 0 && styles.shy, styles.at(`${(index / slots) * 100}%`, '0'))}>
        {label}
      </span>
    ))}
  </p>
)

export const Frame = ({ ticks, read, children }: { ticks?: Ticks; read?: (share: number | undefined) => void; children: ReactNode }) => (
  <div
    {...(read && {
      onPointerMove: ({ currentTarget, clientX }: PointerEvent<HTMLDivElement>) => {
        const { left, width } = currentTarget.getBoundingClientRect()
        read((clientX - left) / width)
      },
      onPointerLeave: () => read(undefined),
    })}
    {...stylex.props(styles.frame, read && styles.read)}
  >
    {ticks && <Posts {...ticks} />}
    {[25, 50, 75].map((top) => (
      <i key={top} {...stylex.props(styles.rule, styles.at('0', `${top}%`))} />
    ))}
    <i {...stylex.props(styles.cross, styles.left)} />
    <i {...stylex.props(styles.cross, styles.right)} />
    {children}
  </div>
)

export const Layer = ({ lit, children }: { lit?: boolean; children: ReactNode }) =>
  lit ? <Window style={styles.fill}>{children}</Window> : <div {...stylex.props(styles.fill)}>{children}</div>

export const Tag = ({
  left = 'auto',
  right = 'auto',
  top,
  tone = colors.soft,
  children,
}: {
  left?: string | undefined
  right?: string | undefined
  top: string
  tone?: string
  children: ReactNode
}) => <span {...stylex.props(text.note, styles.tag, styles.place(left, right, top), styles.tint(tone))}>{children}</span>

export const Mark = ({ left, top, tone = colors.ink }: { left: string; top: string; tone?: string }) => (
  <i {...stylex.props(styles.mark, styles.at(left, top), styles.paint(tone))} />
)

const Goal = ({ top, tone }: { top: string; tone: string }) => <i {...stylex.props(styles.goal, styles.at('0', top), styles.tint(tone))} />

const scale = (amounts: number[]) => {
  const sizes = amounts.filter((amount) => amount > 0)
  const low = Math.min(...sizes)
  const span = Math.log(Math.max(...sizes) / low)
  return (amount: number) => (span ? Math.log(amount / low) / span : 1)
}

type Bar = { key: string; up: number; down: number; due: number }

function Strip({ bars, ticks, picked, pick }: { bars: Bar[]; ticks: Ticks; picked?: string | undefined; pick?: (key: string) => void }) {
  const rise = scale(bars.map(({ up }) => up))
  const fall = scale(bars.flatMap(({ down, due }) => [down, due]))
  const drop = (amount: number) => styles.tall(`calc(round(calc((${chart.drop} - ${space.small}) * ${fall(amount)}), ${chart.tile}) + ${space.small})`)
  const faded = (key: string) => picked !== undefined && key !== picked && styles.dim

  return (
    <div {...stylex.props(styles.strip)}>
      <Posts {...ticks} />
      <Layer lit>
        <div {...stylex.props(styles.slots)}>
          {bars.map(({ key, down }) => (
            <i key={key} {...stylex.props(styles.slot, faded(key))}>
              {down > 0 && <i {...stylex.props(styles.bar, styles.down, drop(down))} />}
            </i>
          ))}
        </div>
      </Layer>
      <div {...stylex.props(styles.fill, styles.slots, styles.base)}>
        {bars.map(({ key, up, due }) => (
          <button key={key} aria-label={key} disabled={!pick} onClick={() => pick?.(key)} {...stylex.props(looks.plain, styles.slot, styles.press, key === picked && styles.lit, faded(key))}>
            {up > 0 && <i {...stylex.props(styles.bar, styles.up, styles.tall(`round(calc(${space.small} + (${chart.peak} - ${space.small}) * ${rise(up)}), ${lines.thin})`))} />}
            {due > 0 && <i {...stylex.props(styles.bar, styles.due, drop(due))} />}
          </button>
        ))}
      </div>
    </div>
  )
}

export function Flows({
  keys,
  reach,
  went,
  came,
  ahead,
  past,
  target,
  before,
  day,
  pick,
}: {
  keys: string[]
  reach: number
  went: number[]
  came: number[]
  ahead: number[]
  past: number[]
  target: number | undefined
  before: string
  day?: string | undefined
  pick?: (key: string) => void
}) {
  const { hidden } = use(Veil)
  const [outs, ins] = [running(went).slice(0, reach), running(came).slice(0, reach)]
  const [used, gained] = [outs.at(-1) ?? 0, ins.at(-1) ?? 0]
  const projected = ahead.some(Boolean) ? running(ahead).map((amount, index) => (index < reach - 1 ? undefined : used + amount)) : []
  const domain = fit([...outs, ...ins, ...past, ...projected.flatMap((amount) => amount ?? []), ...(target ? [target] : [])], 0)
  const y = (amount: number, shift = '0px') => `calc(${level(domain, amount) * 100}% + ${shift})`
  const up = `calc(-1 * ${space.small})`
  const at = `${(reach / keys.length) * 100}%`
  const beside = reach * 2 > keys.length ? { right: `calc(100% - ${at} + ${space.small})` } : { left: `calc(${at} + ${space.small})` }
  const tone = target !== undefined && (projected.at(-1) ?? used) > target ? colors.warm : colors.accent
  const ticks = { marks: marks(keys), slots: keys.length }

  return (
    <>
      <Picture>
        <Frame ticks={ticks}>
          <Layer lit>
            <Chart
              slots={keys.length}
              domain={domain}
              series={[came.length ? { values: ins.map((amount, index) => (amount > outs[index]! ? amount : undefined)), base: outs, dots: true } : { values: outs, line: lines.bold, dots: true }]}
            />
          </Layer>
          <Layer>
            <Chart
              slots={keys.length}
              domain={domain}
              series={[
                { values: past, tone: colors.strong, line: lines.thin },
                ...(came.length ? [{ values: outs.map((amount, index) => (amount > ins[index]! ? amount : undefined)), base: ins, tone: colors.warm, dots: true }] : []),
                { values: projected, tone: colors.quiet, line: lines.mid, dash: chart.dash },
                ...(came.length
                  ? [
                      { values: outs, tone: colors.ink, line: lines.bold },
                      { values: ins, tone: colors.accent, line: lines.bold },
                    ]
                  : []),
              ]}
            />
          </Layer>
          {target !== undefined && <Goal top={y(target)} tone={tone} />}
          {target !== undefined && !hidden && (
            <Tag left={`calc(100% - ${chart.goal})`} top={y(target, up)} tone={tone}>
              {compact.format(target)}
            </Tag>
          )}
          {(past.at(-1) ?? 0) > 0 && (
            <Tag left={`calc(${(past.length / keys.length) * 100}% - ${chart.past})`} top={`min(${y(past.at(-1)!, space.tiny)}, calc(100% - ${space.large} - ${space.tiny}))`} tone={colors.quiet}>
              {before}
            </Tag>
          )}
          {reach > 0 && came.length > 0 && !hidden && Boolean(gained || used) && (
            <>
              <Tag {...beside} top={y(gained, gained < used ? space.small : `calc(-1 * (${space.large} + ${space.small}))`)} tone={colors.accent}>
                In {money(gained)}
              </Tag>
              <Tag {...beside} top={y((gained + used) / 2, up)}>
                Kept {money(gained - used)}
              </Tag>
            </>
          )}
          {reach > 0 && came.length > 0 && <Mark left={at} top={y(gained)} tone={colors.accent} />}
          {reach > 0 && <Mark left={at} top={y(used)} />}
        </Frame>
        <Strip bars={keys.map((key, index) => ({ key, up: came[index] ?? 0, down: went[index]!, due: ahead[index]! }))} ticks={ticks} picked={day} {...(pick && { pick })} />
      </Picture>
      <Axis {...ticks} />
    </>
  )
}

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
  picked?: string | undefined
  pick?: (key: string) => void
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

type Step = { name: string; go: (() => void) | undefined } | undefined

export function Dates({ name, earlier, later }: { name: string; earlier: Step; later: Step }) {
  const steps = Boolean(earlier?.go || later?.go)
  return (
    <div {...stylex.props(styles.dates)}>
      {steps && (
        <button disabled={!earlier?.go} onClick={earlier?.go} {...stylex.props(text.action, looks.plain, looks.inline, styles.step)}>
          <Icon path="M15 5l-7 7 7 7" />
          {earlier?.name}
        </button>
      )}
      <span {...stylex.props(text.action, tones.ink, styles.period)}>{name}</span>
      {steps && (
        <button disabled={!later?.go} onClick={later?.go} {...stylex.props(text.action, looks.plain, looks.inline, styles.step, styles.end)}>
          {later?.name}
          <Icon path="M9 5l7 7-7 7" />
        </button>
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
  tabs: {
    display: 'flex',
    width: { default: 'auto', [screens.phone]: '100%' },
    gap: space.tiny,
  },
  tab: {
    height: heights.small,
    paddingInline: { default: space.medium, [screens.phone]: space.small },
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
  toggle: {
    display: 'inline-flex',
    gap: space.tiny,
    order: { default: 0, [screens.phone]: 1 },
    marginLeft: 'auto',
  },
  pick: {
    width: heights.small,
    height: heights.small,
  },
  picture: {
    display: 'flex',
    flexDirection: 'column',
    height: chart.height,
  },
  frame: {
    position: 'relative',
    flexGrow: 1,
    borderBottomWidth: lines.thin,
    borderBottomStyle: 'solid',
    borderBottomColor: colors.strong,
  },
  read: {
    touchAction: 'pan-y',
    cursor: 'crosshair',
  },
  fill: {
    position: 'absolute',
    inset: 0,
    shapeRendering: 'crispEdges',
  },
  at: (left: string, top: string) => ({ left, top }),
  place: (left: string, right: string, top: string) => ({ left, right, top }),
  tint: (color: string) => ({ color }),
  paint: (backgroundColor: string) => ({ backgroundColor }),
  rule: {
    position: 'absolute',
    right: 0,
    borderTopWidth: lines.thin,
    borderTopStyle: 'dotted',
    borderTopColor: colors.faint,
  },
  post: {
    position: 'absolute',
    bottom: 0,
    borderLeftWidth: lines.thin,
    borderLeftStyle: 'dotted',
    borderLeftColor: colors.faint,
  },
  axis: {
    position: 'relative',
    height: letters.note,
    marginTop: space.small,
    marginBottom: 0,
  },
  tick: { position: 'absolute' },
  shy: { paddingInlineStart: space.tiny },
  cross: {
    position: 'absolute',
    top: `calc((${lines.thin} - ${chart.cross}) / 2)`,
    width: chart.cross,
    height: chart.cross,
    backgroundImage: 'linear-gradient(currentColor, currentColor), linear-gradient(currentColor, currentColor)',
    backgroundSize: `${chart.cross} ${lines.thin}, ${lines.thin} ${chart.cross}`,
    backgroundPosition: 'center',
    backgroundRepeat: 'no-repeat',
    color: colors.quiet,
  },
  left: { left: `calc((${lines.thin} - ${chart.cross}) / 2)` },
  right: { right: `calc((${lines.thin} - ${chart.cross}) / 2)` },
  tag: {
    position: 'absolute',
    display: 'flex',
    alignItems: 'center',
    height: space.large,
    paddingInline: space.tiny,
    backgroundColor: colors.ground,
    whiteSpace: 'nowrap',
  },
  mark: {
    position: 'absolute',
    width: space.small,
    height: space.small,
    marginTop: `calc(${space.small} / -2)`,
    marginLeft: `calc(${space.small} / -2)`,
  },
  goal: {
    position: 'absolute',
    right: 0,
    borderTopWidth: lines.thin,
    borderTopStyle: 'dashed',
    borderTopColor: 'currentColor',
  },
  strip: {
    position: 'relative',
    flexShrink: 0,
    height: chart.strip,
    marginTop: space.large,
    borderBottomWidth: lines.thin,
    borderBottomStyle: 'solid',
    borderBottomColor: colors.strong,
  },
  slots: {
    display: 'grid',
    gridAutoFlow: 'column',
    gridAutoColumns: 'minmax(0, 1fr)',
    height: '100%',
  },
  base: {
    backgroundImage: `linear-gradient(${colors.faint}, ${colors.faint})`,
    backgroundSize: `100% ${lines.thin}`,
    backgroundPosition: `0 ${chart.rise}`,
    backgroundRepeat: 'no-repeat',
  },
  slot: {
    display: 'grid',
    gridTemplateRows: `${chart.rise} minmax(0, 1fr)`,
    justifyItems: 'center',
  },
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
  tall: (height: string) => ({ height }),
  up: {
    gridRowStart: 1,
    alignSelf: 'end',
    backgroundColor: colors.accent,
  },
  down: {
    gridRowStart: 2,
    marginTop: lines.thin,
    borderBottomWidth: lines.mid,
    borderBottomStyle: 'solid',
    borderBottomColor: colors.lit,
    backgroundImage: `conic-gradient(at ${lines.mid} ${lines.mid}, transparent 75%, ${colors.lit} 0)`,
    backgroundSize: `${chart.tile} ${chart.tile}`,
    backgroundPosition: `${lines.mid} ${lines.mid}`,
  },
  due: {
    gridRowStart: 2,
    borderWidth: lines.thin,
    borderStyle: 'solid',
    borderColor: colors.strong,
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
  step: {
    justifySelf: 'start',
    gap: space.small,
    height: heights.small,
    paddingInline: space.medium,
    borderWidth: lines.thin,
    borderStyle: 'solid',
    borderColor: { default: colors.strong, ':disabled': colors.faint },
    color: { default: colors.ink, ':disabled': colors.strong },
  },
  end: { justifySelf: 'end' },
})
