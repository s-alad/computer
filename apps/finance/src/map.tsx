import { looks, text, tones } from '@salad/ui/styles'
import { tiles, type Spot } from '@salad/ui/tiles'
import { Tip, Tips } from '@salad/ui/tip'
import { colors, motion, space } from '@salad/ui/tokens.stylex'
import * as stylex from '@stylexjs/stylex'
import { useLayoutEffect, useRef, useState } from 'react'
import { saved } from './client'
import type { Part } from './filters'
import { sum } from './flows'
import type { Account, things } from './groups'
import { Badge, Money, Swatch } from './list'
import { portion } from './money'
import { Layer } from './picture'
import { settings } from './settings'
import { chart } from './theme.stylex'

export type Kind = Part & { items: ReturnType<typeof things> }

export function Blocks({
  kinds,
  whole,
  enter,
  open,
  read,
}: {
  kinds: Kind[]
  whole: number
  enter: (kind: string) => void
  open: (rows: Account[]) => void
  read: (amount?: number) => void
}) {
  const frame = useRef<HTMLDivElement>(null)
  const [size, setSize] = useState<[number, number]>()
  const [over, setOver] = useState<string>()
  useLayoutEffect(() => {
    const watch = new ResizeObserver(([entry]) => setSize([entry!.contentRect.width, entry!.contentRect.height].map((side) => Math.floor(side / settings.map.tile)) as [number, number]))
    watch.observe(frame.current!)
    return () => watch.disconnect()
  }, [])
  const inside = kinds.length === 1
  const groups = size ? tiles(kinds, size, inside ? 0 : settings.map.head) : []
  const blocks = groups.flatMap(({ group, items }) => items.map(({ item, ...spot }) => ({ key: `${group.value} ${item.key}`, group, item, spot })))
  const drawn = (warm: boolean) =>
    blocks
      .filter(({ group }) => (group.tone === 'warm') === warm)
      .flatMap(({ key, group, spot }) => {
        const weave = weaves[group.fill % weaves.length]!
        return [
          <i key={key} {...stylex.props(warm && tones.warm, weave(1), styles.block, at(spot))} />,
          key === over && <i key={`${key} over`} {...stylex.props(warm && tones.warm, weave(settings.map.swell), styles.block, styles.over, at(spot))} />,
        ]
      })
  const hover = (key?: string) => {
    if (key === over) return
    const block = blocks.find((block) => block.key === key)
    setOver(block?.key)
    read(block && sum(block.item.rows))
  }

  return (
    <Tips area={frame} over={hover} style={styles.frame}>
      <Layer lit>{drawn(false)}</Layer>
      {drawn(true)}
      {blocks.map(({ key, group, item: { name, image, rows }, spot }) => (
        <Tip
          key={key}
          id={key}
          aria-label={name}
          payload={
            <>
              <span {...stylex.props(text.name, tones.ink)}>{name}</span>
              <span {...stylex.props(styles.facts)}>
                <span {...stylex.props(text.figure, tones.ink)}>
                  <Money amount={sum(rows)} />
                </span>
                <span {...stylex.props(text.label, tones.quiet)}>{portion.format(Math.abs(sum(rows) / whole))}</span>
              </span>
            </>
          }
          onClick={() => (inside ? open(rows) : enter(group.value))}
          {...stylex.props(looks.plain, styles.block, at(spot))}
        >
          <span {...stylex.props(styles.logo, image !== null && styles.small)}>
            <Badge picture={image && saved(image)} name={name} />
          </span>
        </Tip>
      ))}
      {groups
        .filter(({ named }) => named)
        .map(({ group: { value, label, amount, fill, tone }, ...spot }) => (
          <button key={value} aria-label={label} onClick={() => enter(value)} {...stylex.props(looks.plain, styles.block, styles.head, at({ ...spot, high: settings.map.head }))}>
            <Swatch fill={fill} tone={tone} />
            <span {...stylex.props(text.action, tones.ink, looks.clip, styles.label)}>{label}</span>
            <span {...stylex.props(text.figure, tones.soft, styles.total)}>
              <Money amount={amount} />
            </span>
          </button>
        ))}
    </Tips>
  )
}

const weaves = Object.values(
  stylex.create({
    solid: (swell: number) => ({ backgroundImage: `linear-gradient(color-mix(in srgb, currentColor calc(36% * ${swell}), transparent) 0 0)` }),
    dots: (swell: number) => ({
      backgroundImage: `radial-gradient(circle at calc(${chart.tile} / 2) calc(${chart.tile} / 2), currentColor calc(1.3px * ${swell}), transparent calc(1.3px * ${swell} + 0.4px))`,
      backgroundSize: `${chart.tile} ${chart.tile}`,
    }),
    lines: (swell: number) => ({ backgroundImage: `repeating-linear-gradient(135deg, currentColor 0 calc(1px * ${swell}), transparent calc(1px * ${swell}) 5px)` }),
    grid: (swell: number) => ({
      backgroundImage: `linear-gradient(currentColor calc(1px * ${swell}), transparent 0), linear-gradient(90deg, currentColor calc(1px * ${swell}), transparent 0)`,
      backgroundSize: `${chart.tile} ${chart.tile}`,
    }),
  }),
)

const at = ({ left, top, wide, high }: Spot) => styles.spot(left, top, wide, high)

const fits = '@container (min-width: 32px) and (min-height: 32px)'

const styles = stylex.create({
  frame: {
    position: 'relative',
    height: chart.map,
  },
  block: {
    position: 'absolute',
    display: 'block',
    containerType: 'size',
    transitionProperty: 'left, top, width, height',
    transitionDuration: motion.speed,
    transitionTimingFunction: motion.ease,
  },
  spot: (left: number, top: number, wide: number, high: number) => ({
    left: `calc(${left} * ${chart.tile})`,
    top: `calc(${top} * ${chart.tile})`,
    width: `calc(${wide} * ${chart.tile} - ${space.tiny})`,
    height: `calc(${high} * ${chart.tile} - ${space.tiny})`,
  }),
  over: {
    opacity: { default: 1, '@starting-style': 0 },
    transitionProperty: 'opacity',
  },
  logo: {
    pointerEvents: 'none',
    position: 'absolute',
    top: 0,
    insetInlineStart: 0,
    display: { default: 'none', [fits]: 'block' },
    backgroundColor: colors.ground,
  },
  small: {
    display: { default: 'none', '@container (min-width: 18px) and (min-height: 18px)': 'block' },
    zoom: { default: 0.5, [fits]: 1 },
  },
  facts: {
    display: 'flex',
    alignItems: 'baseline',
    justifyContent: 'space-between',
    gap: space.wide,
  },
  head: {
    display: 'flex',
    alignItems: 'center',
    gap: space.small,
  },
  label: { display: { default: 'none', '@container (min-width: 110px)': 'block' } },
  total: {
    marginInlineStart: 'auto',
    display: { default: 'none', '@container (min-width: 230px)': 'block' },
  },
})
