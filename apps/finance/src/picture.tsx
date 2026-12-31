import { Chart } from '@salad/ui/chart'
import { fit, level } from '@salad/ui/fit'
import { looks, text, tones } from '@salad/ui/styles'
import { colors, letters, lines, space } from '@salad/ui/tokens.stylex'
import { Window } from '@salad/ui/window'
import * as stylex from '@stylexjs/stylex'
import { use, type PointerEvent, type ReactNode } from 'react'
import { marks, named, type Range } from './dates'
import { running, scale } from './flows'
import { compact, money, Veil } from './money'
import { chart } from './theme.stylex'

export type Pick = ((key: string) => void) | undefined

export const Picture = ({ children }: { children: ReactNode }) => <div {...stylex.props(styles.picture)}>{children}</div>

type Ticks = { marks: { index: number; label: string }[]; slots: number }

export const Posts = ({ marks, slots }: Ticks) =>
  marks.filter(({ index }) => index > 0).map(({ index }) => <i key={index} {...stylex.props(styles.post, styles.at(`${(index / slots) * 100}%`, '0'))} />)

export const Axis = ({ marks, slots }: Ticks) => (
  <p {...stylex.props(text.note, tones.quiet, styles.axis)}>
    {marks.map(({ index, label }) => (
      <span key={index} {...stylex.props(styles.tick, index > 0 && styles.shy, styles.at(`min(${(index / slots) * 100}%, 100% - ${label.length + 1}ch)`, '0'))}>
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

type Bar = { key: string; up: number; down: number; due: number }

function Strip({ bars, ticks, picked, pick }: { bars: Bar[]; ticks: Ticks; picked: string | undefined; pick: Pick }) {
  const rise = scale(bars.map(({ up }) => up))
  const fall = scale(bars.flatMap(({ down, due }) => [down, due]))
  const drop = (amount: number) => styles.tall(`calc(round(calc((${chart.drop} - ${space.small}) * ${fall(amount)}), ${chart.tile}) + ${space.small})`)
  const faded = (key: string) => picked !== undefined && key !== picked && looks.dim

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
  due,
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
  due: number[]
  past: number[]
  target: number | undefined
  before: Range | undefined
  day: string | undefined
  pick: Pick
}) {
  const { hidden } = use(Veil)
  const ahead = due.map((amount, index) => (index < reach ? 0 : amount))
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
              {before && named(before)}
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
        <Strip bars={keys.map((key, index) => ({ key, up: came[index] ?? 0, down: went[index]!, due: ahead[index]! }))} ticks={ticks} picked={day} pick={pick} />
      </Picture>
      <Axis {...ticks} />
    </>
  )
}

const styles = stylex.create({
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
})
