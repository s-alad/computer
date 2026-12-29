import * as stylex from '@stylexjs/stylex'
import { Icon } from '@salad/ui/icon'
import { Pill } from '@salad/ui/pill'
import { looks, text, tones } from '@salad/ui/styles'
import { colors, fades, heights, icons, lights, lines, screens, space } from '@salad/ui/tokens.stylex'
import { createContext, use, type ReactNode } from 'react'
import { saved } from './client'
import { short } from './dates'
import type { Paid } from './flows'
import { money, Veil } from './money'
import { chart } from './theme.stylex'

export const Money = ({ amount }: { amount: number }) => (use(Veil).hidden ? <span {...stylex.props(styles.veil)} /> : money(amount))

type Tone = keyof typeof tones
type Pick = (() => void) | undefined

const Line = ({ pick, style, children }: { pick: Pick; style: stylex.StyleXStyles; children: ReactNode }) =>
  pick ? (
    <button onClick={pick} {...stylex.props(looks.plain, styles.press, styles.row, style)}>
      {children}
    </button>
  ) : (
    <div {...stylex.props(styles.row, style)}>{children}</div>
  )

const Caret = ({ open, style }: { open: boolean | undefined; style?: stylex.StyleXStyles }) =>
  open !== undefined && (
    <span {...stylex.props(styles.caret, style)}>
      <Icon small name={open ? 'down' : 'right'} />
    </span>
  )

const Listed = createContext(false)

const useSides = () => (use(Listed) ? styles.listed : styles.sides)

export const List = ({ children }: { children: ReactNode }) => (
  <Listed value>
    <section {...stylex.props(styles.list)}>{children}</section>
  </Listed>
)

export function Bar({ parts, pick }: { parts: { key: string; label: string; size: number; fill: number; tone?: Tone; faded?: boolean }[]; pick: (key: string) => void }) {
  return (
    <div {...stylex.props(styles.bar)}>
      {parts
        .filter(({ size }) => size > 0)
        .map(({ key, label, size, fill, tone = 'ink', faded }) => (
        <button
          key={key}
          aria-label={label}
          onClick={() => pick(key)}
          {...stylex.props(looks.plain, tones[tone], fills[fill % fills.length], styles.share(size), faded && styles.faded)}
        />
        ))}
    </div>
  )
}

export const Section = ({
  name,
  amount,
  tone = 'ink',
  dim,
  open,
  pick,
  children,
}: {
  name: string
  amount: number
  tone?: Tone
  dim?: boolean
  open?: boolean
  pick?: Pick
  children: ReactNode
}) => (
  <div {...stylex.props(tones[tone], styles.sheet, dim && styles.dim)}>
    <Line pick={pick} style={[styles.group, useSides(), styles.band]}>
      <span {...stylex.props(text.label, tones.quiet, styles.grow)}>{name}</span>
      <span {...stylex.props(text.figure)}>
        <Money amount={amount} />
      </span>
      <Caret open={open} />
    </Line>
    {open !== false && children}
  </div>
)

export function Group({
  name,
  amount = 0,
  fill,
  tone = 'ink',
  share,
  note,
  on,
  inset,
  open,
  pick,
  children,
}: {
  name?: string
  amount?: number
  fill?: number
  tone?: Tone
  share?: number | false
  note?: ReactNode
  on?: boolean | undefined
  inset?: boolean
  open?: boolean
  pick?: Pick
  children: ReactNode
}) {
  const pattern = fill !== undefined && [tones[tone], fills[fill % fills.length]]

  return (
    <div {...stylex.props(styles.part, useSides(), inset && styles.inset, on !== undefined && (on ? styles.chosen : styles.dim))}>
      {pattern && <i {...stylex.props(pattern, on && tones.accent, styles.edge)} />}
      {name && (
        <Line pick={pick} style={styles.group}>
          {pattern && <span {...stylex.props(pattern, styles.swatch)} />}
          <span {...stylex.props(text.action, looks.clip, styles.grow)}>{name}</span>
          {note}
          {typeof share === 'number' && (
            <span {...stylex.props(Boolean(note) && styles.spare)}>
              <Pill>{(share * 100).toFixed(1)}%</Pill>
            </span>
          )}
          <span {...stylex.props(text.figure)}>
            <Money amount={amount} />
          </span>
          <Caret open={open} />
        </Line>
      )}
      {open !== false && <div {...stylex.props(styles.body, !name && styles.alone, open && styles.under)}>{children}</div>}
    </div>
  )
}

export const Nest = ({ children }: { children: ReactNode }) => <div {...stylex.props(styles.inset, styles.nest, styles.outer)}>{children}</div>

export const Subgroup = ({ name, amount, tone, open, pick, children }: { name: string; amount: number; tone: Tone; open: boolean; pick: Pick; children: ReactNode }) => (
  <>
    <Line pick={pick} style={[styles.group, tones[tone]]}>
      <span {...stylex.props(text.label, looks.clip, styles.grow)}>{name}</span>
      <span {...stylex.props(text.figure)}>
        <Money amount={amount} />
      </span>
      <Caret open={open} style={styles.hang} />
    </Line>
    {open && <div {...stylex.props(styles.inset, styles.nest, styles.inner)}>{children}</div>}
  </>
)

export function Row({
  image,
  name,
  sub,
  digits,
  amount,
  tone = 'soft',
  bare,
  flush,
  open,
  pick,
}: {
  image?: string | null | undefined
  name: string
  sub?: ReactNode
  digits?: ReactNode
  amount: number
  tone?: Tone
  bare?: boolean
  flush?: boolean
  open?: boolean | undefined
  pick?: Pick
}) {
  const picture = image && saved(image)

  return (
    <Line pick={pick} style={[styles.account, bare ? styles.bare : !flush && styles.deep]}>
      {!bare && (
        <span {...stylex.props(text.note, tones.soft, styles.badge)}>
          {picture ? <img {...stylex.props(styles.logo(picture))} src={picture} alt="" /> : name.slice(0, 2)}
        </span>
      )}
      <span {...stylex.props(styles.lines, styles.grow)}>
        <span {...stylex.props(text.name, !bare && looks.clip)}>{name}</span>
        {(sub || digits) && (
          <span {...stylex.props(text.label, tones.quiet, styles.sub, bare && styles.wrap)}>
            <span {...stylex.props(!bare && looks.clip)}>{sub}</span>
            {digits && <span {...stylex.props(styles.digits)}>{digits}</span>}
          </span>
        )}
      </span>
      <span {...stylex.props(text.figure, tones[tone])}>
        <Money amount={amount} />
      </span>
      <Caret open={open} style={styles.hang} />
    </Line>
  )
}

export const Entry = ({ row: { day, memo, name, bank, account, mask, amount, pending }, card, pick }: { row: Paid; card?: boolean; pick?: Pick }) => (
  <Row
    bare
    name={memo ?? name}
    sub={card ? account : <span {...stylex.props(tones.soft)}>{short(day)}</span>}
    digits={
      <>
        {mask && <Mask bank={bank} mask={mask} />}
        {pending && <Pending />}
      </>
    }
    amount={amount}
    tone={pending ? 'quiet' : 'soft'}
    pick={pick}
  />
)

export const Member = ({
  name,
  digits,
  amount,
  indent,
  pick,
}: {
  name: string
  digits?: ReactNode
  amount: number
  indent?: boolean
  pick?: Pick
}) => (
  <Line pick={pick} style={[styles.member, indent && styles.indent, tones.quiet]}>
    <span {...stylex.props(text.label, styles.sub, styles.grow)}>
      <span {...stylex.props(looks.clip)}>{name}</span>
      {digits && <span {...stylex.props(styles.digits)}>{digits}</span>}
    </span>
    <span {...stylex.props(text.figure)}>
      <Money amount={amount} />
    </span>
  </Line>
)

export const Mask = ({ bank, mask }: { bank?: string | null; mask: string }) => (
  <Pill image={bank && saved(bank)}>
    <span {...stylex.props(styles.dots)} />
    {mask}
  </Pill>
)

export const Pending = () => <Pill tone="warm">Pending</Pill>

export const Track = ({ share }: { share: number }) => (
  <i {...stylex.props(styles.track)}>
    <i {...stylex.props(styles.used(`${Math.min(share, 1) * 100}%`), share > 1 ? tones.warm : tones.soft)} />
  </i>
)

const fills = Object.values(
  stylex.create({
    solid: { backgroundColor: 'currentColor' },
    dots: {
      backgroundImage: 'radial-gradient(currentColor 1px, transparent 1.2px)',
      backgroundSize: '4px 4px',
    },
    lines: {
      backgroundImage: 'repeating-linear-gradient(135deg, currentColor 0 1px, transparent 1px 4px)',
    },
    grid: {
      backgroundImage: 'linear-gradient(currentColor 1px, transparent 1px), linear-gradient(90deg, currentColor 1px, transparent 1px)',
      backgroundSize: '4px 4px',
    },
  }),
)

const styles = stylex.create({
  list: {
    display: 'grid',
    gridTemplateColumns: 'minmax(0, 1fr)',
    gap: space.small,
    alignContent: 'start',
  },
  bar: {
    display: 'flex',
    gap: space.hair,
    height: chart.split,
    marginBottom: space.large,
  },
  share: (amount: number) => ({
    flexGrow: amount,
    flexBasis: 0,
    minWidth: space.medium,
  }),
  caret: {
    display: 'inline-flex',
    flexShrink: 0,
    color: colors.quiet,
  },
  body: { paddingBottom: space.small },
  alone: { paddingTop: space.small },
  under: { paddingInlineEnd: `calc(${space.medium} + ${icons.small})` },
  hang: { marginInlineEnd: `calc(-1 * (${space.medium} + ${icons.small}))` },
  nest: {
    paddingBlock: space.tiny,
    paddingInlineStart: space.medium,
    marginInlineEnd: { default: `calc(-1 * (${space.large} + ${space.medium} + ${icons.small}))`, [screens.phone]: `calc(-1 * (2 * ${space.medium} + ${icons.small}))` },
    backgroundColor: colors.sheet,
  },
  outer: {
    marginInlineStart: space.medium,
    marginBottom: `calc(-1 * ${space.small})`,
  },
  inner: {
    marginInlineStart: { default: 0, [screens.phone]: `calc(-1 * ${space.medium})` },
    paddingBottom: space.small,
  },
  row: {
    display: 'flex',
    alignItems: 'center',
    gap: space.medium,
  },
  press: {
    width: '100%',
    color: 'inherit',
    textAlign: 'start',
  },
  faded: { opacity: fades.dim },
  dim: { opacity: fades.dim },
  chosen: {
    backgroundImage: lights.chosen,
    boxShadow: lights.glow,
  },
  sheet: { backgroundColor: colors.sheet },
  sides: { paddingInline: space.large },
  listed: {
    paddingInlineStart: { default: space.wide, [screens.phone]: `calc(${space.small} + ${space.medium})` },
    paddingInlineEnd: { default: space.large, [screens.phone]: space.medium },
  },
  band: { backgroundColor: colors.band },
  part: {
    position: 'relative',
    boxShadow: `inset 0 ${lines.thin} 0 ${colors.band}`,
  },
  inset: { paddingInlineEnd: { default: `calc(${space.large} + ${space.medium} + ${icons.small})`, [screens.phone]: `calc(2 * ${space.medium} + ${icons.small})` } },
  edge: {
    position: 'absolute',
    top: lines.thin,
    bottom: 0,
    insetInlineStart: 0,
    width: space.small,
  },
  group: {
    boxSizing: 'border-box',
    height: heights.medium,
  },
  account: {
    boxSizing: 'border-box',
    minHeight: `calc(${heights.large} + ${space.tiny})`,
    paddingBlock: space.small,
  },
  deep: { paddingInlineStart: space.wide },
  bare: { overflowWrap: 'anywhere' },
  member: {
    boxSizing: 'border-box',
    height: heights.medium,
  },
  indent: { paddingInlineStart: `calc(${space.wide} + ${heights.small} + ${space.medium})` },
  lines: {
    display: 'grid',
    gridTemplateColumns: 'minmax(0, 1fr)',
    gap: space.tiny,
  },
  grow: {
    flexGrow: 1,
    minWidth: 0,
  },
  sub: {
    display: 'flex',
    alignItems: 'center',
    gap: space.small,
  },
  wrap: {
    flexWrap: 'wrap',
    rowGap: space.tiny,
  },
  digits: {
    display: 'inline-flex',
    flexShrink: 0,
    gap: space.small,
  },
  veil: {
    display: 'inline-block',
    width: chart.veil,
    height: lines.bold,
    verticalAlign: 'middle',
    backgroundImage: 'repeating-linear-gradient(90deg, currentColor 0 3px, transparent 3px 8px)',
  },
  dots: {
    display: 'inline-block',
    width: `calc(3 * ${space.hair})`,
    height: space.hair,
    marginRight: space.tiny,
    verticalAlign: 'middle',
    backgroundImage: 'linear-gradient(90deg, currentColor 2px, transparent 2px 4px, currentColor 4px)',
  },
  spare: { display: { default: 'inline', [screens.phone]: 'none' } },
  swatch: {
    width: space.medium,
    height: space.medium,
    flexShrink: 0,
  },
  track: {
    flexShrink: 0,
    width: { default: heights.large, [screens.phone]: heights.small },
    height: lines.bold,
    backgroundColor: colors.faint,
  },
  used: (width: string) => ({
    display: 'block',
    width,
    height: '100%',
    backgroundColor: 'currentColor',
  }),
  badge: {
    display: 'grid',
    placeItems: 'center',
    position: 'relative',
    width: heights.small,
    height: heights.small,
    flexShrink: 0,
    '::before': {
      content: '""',
      position: 'absolute',
      inset: 0,
      borderWidth: lines.thin,
      borderStyle: 'solid',
      borderColor: colors.strong,
      maskImage: `conic-gradient(at ${space.small} ${space.small}, transparent 75%, black 0)`,
      maskSize: `calc(100% - ${space.small}) calc(100% - ${space.small})`,
    },
  },
  // Coin logos are round, so the corners are filled with a zoomed-in bit of the logo's own edge.
  logo: (picture: string) => ({
    width: `calc(100% - 2 * ${lines.thin})`,
    height: `calc(100% - 2 * ${lines.thin})`,
    backgroundImage: `url("${picture}")`,
    backgroundSize: '4000%',
    backgroundPosition: '50% 6%',
  }),
})
