import * as stylex from '@stylexjs/stylex'
import { fonts } from '@salad/fonts/fonts.stylex'
import { use, type ReactNode } from 'react'
import { Icon } from './form'
import { money, Veil } from './money'
import { settings } from './settings'
import { tones } from './shared'
import { chosen, colors, fades, heights, sizes, space, text } from './theme.stylex'

export const Money = ({ amount }: { amount: number }) => (use(Veil).hidden ? <span {...stylex.props(styles.veil)} /> : money(amount))

type Tone = keyof typeof tones
type Pick = (() => void) | undefined

const Line = ({ pick, style, children }: { pick: Pick; style: stylex.StyleXStyles; children: ReactNode }) =>
  pick ? (
    <button onClick={pick} {...stylex.props(styles.plain, styles.row, style)}>
      {children}
    </button>
  ) : (
    <div {...stylex.props(styles.row, style)}>{children}</div>
  )

const Caret = ({ open }: { open: boolean | undefined }) =>
  open !== undefined && (
    <span {...stylex.props(styles.caret)}>
      <Icon small path={open ? 'M5 9l7 7 7-7' : 'M9 5l7 7-7 7'} />
    </span>
  )

export const List = ({ children }: { children: ReactNode }) => <section {...stylex.props(styles.list)}>{children}</section>

export const Focus = ({ on, children }: { on: boolean | undefined; children: ReactNode }) => (
  <div {...stylex.props(on !== undefined && (on ? styles.chosen : styles.dim))}>{children}</div>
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
          {...stylex.props(styles.plain, tones[tone], fills[fill % fills.length], styles.share(size), faded && styles.faded)}
        />
        ))}
    </div>
  )
}

export const Section = ({ name, amount, tone = 'ink', dim, open, pick }: { name: string; amount: number; tone?: Tone; dim?: boolean; open?: boolean; pick?: Pick }) => (
  <Line pick={pick} style={[styles.section, dim && styles.dim]}>
    <span {...stylex.props(styles.label, styles.small, styles.grow, tones.quiet)}>{name}</span>
    <span {...stylex.props(styles.amount, styles.large, tones[tone])}>
      <Money amount={amount} />
    </span>
    <Caret open={open} />
  </Line>
)

export const Inside = ({ children }: { children: ReactNode }) => <div {...stylex.props(styles.inside)}>{children}</div>

export function Group({
  name,
  amount,
  fill,
  tone = 'ink',
  share,
  note,
  inset,
  open,
  pick,
}: {
  name: string
  amount: number
  fill?: number
  tone?: Tone
  share?: number | false
  note?: ReactNode
  inset?: boolean
  open?: boolean
  pick?: Pick
}) {
  return (
    <Line pick={pick} style={[styles.group, inset && styles.inset]}>
      {fill !== undefined && <span {...stylex.props(styles.swatch, tones[tone], fills[fill % fills.length])} />}
      <span {...stylex.props(styles.label, styles.bold, styles.grow, styles.clip)}>{name}</span>
      {note}
      {typeof share === 'number' && <span {...stylex.props(styles.amount, styles.small, tones.quiet)}>{(share * 100).toFixed(1)}%</span>}
      <span {...stylex.props(styles.amount)}>
        <Money amount={amount} />
      </span>
      <Caret open={open} />
    </Line>
  )
}

export function Row({
  site,
  logo,
  name,
  sub,
  digits,
  amount,
  tone = 'soft',
  inset,
  bare,
  pick,
}: {
  site?: string | null | undefined
  logo?: string | null | undefined
  name: string
  sub?: ReactNode
  digits?: ReactNode
  amount: number
  tone?: Tone
  inset?: boolean
  bare?: boolean
  pick?: Pick
}) {
  const picture = logo ?? (site && `${settings.logo.url}/${site}?token=${settings.logo.token}`)

  return (
    <Line pick={pick} style={[styles.account, inset && styles.inset]}>
      {!bare && (
        <span {...stylex.props(styles.badge)}>
          {picture ? <img {...stylex.props(styles.logo(picture))} src={picture} alt="" /> : name.slice(0, 2)}
        </span>
      )}
      <span {...stylex.props(styles.lines, styles.grow)}>
        <span {...stylex.props(styles.name, styles.clip)}>{name}</span>
        {(sub || digits) && (
          <span {...stylex.props(styles.sub, styles.label, styles.small, tones.quiet)}>
            <span {...stylex.props(styles.clip)}>{sub}</span>
            {digits && <span {...stylex.props(styles.digits)}>{digits}</span>}
          </span>
        )}
      </span>
      <span {...stylex.props(styles.amount, tones[tone])}>
        <Money amount={amount} />
      </span>
    </Line>
  )
}

export const Member = ({
  name,
  digits,
  amount,
  indent,
  inset,
  pick,
}: {
  name: string
  digits?: ReactNode
  amount: number
  indent?: boolean
  inset?: boolean
  pick?: Pick
}) => (
  <Line pick={pick} style={[styles.member, inset && styles.inset, indent && (inset ? styles.deep : styles.indent), tones.quiet]}>
    <span {...stylex.props(styles.sub, styles.label, styles.small, styles.grow)}>
      <span {...stylex.props(styles.clip)}>{name}</span>
      {digits && <span {...stylex.props(styles.digits)}>{digits}</span>}
    </span>
    <span {...stylex.props(styles.amount)}>
      <Money amount={amount} />
    </span>
  </Line>
)

export const Mask = ({ mask }: { mask: string }) => (
  <>
    <span {...stylex.props(styles.dots)} />
    {mask}
  </>
)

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
    gap: space.choice,
    alignContent: 'start',
  },
  bar: {
    display: 'flex',
    gap: space.hair,
    height: heights.split,
    marginBottom: space.choice,
  },
  share: (amount: number) => ({
    flexGrow: amount,
    flexBasis: 0,
    minWidth: sizes.swatch,
  }),
  caret: {
    display: 'inline-flex',
    flexShrink: 0,
    color: colors.quiet,
  },
  inside: { paddingInlineStart: `calc(${sizes.swatch} + ${space.choice})` },
  row: {
    display: 'flex',
    alignItems: 'center',
    gap: space.choice,
  },
  plain: {
    width: '100%',
    padding: 0,
    borderWidth: 0,
    backgroundColor: 'transparent',
    color: 'inherit',
    fontFamily: 'inherit',
    textAlign: 'start',
    cursor: 'pointer',
  },
  faded: { opacity: fades.faint },
  dim: { opacity: fades.dim },
  chosen: {
    backgroundImage: chosen.fill,
    boxShadow: chosen.glow,
  },
  inset: { paddingInline: space.choice },
  section: {
    boxSizing: 'border-box',
    height: heights.button,
    borderTopWidth: sizes.line,
    borderTopStyle: 'solid',
    borderTopColor: colors.strong,
  },
  group: {
    boxSizing: 'border-box',
    height: heights.row,
    borderTopWidth: sizes.line,
    borderTopStyle: 'solid',
    borderTopColor: colors.faint,
  },
  account: {
    boxSizing: 'border-box',
    height: heights.coin,
  },
  member: {
    boxSizing: 'border-box',
    height: heights.row,
  },
  indent: { paddingInlineStart: `calc(${sizes.tile} + ${space.choice})` },
  deep: { paddingInlineStart: `calc(${sizes.tile} + 2 * ${space.choice})` },
  lines: {
    display: 'grid',
    gridTemplateColumns: 'minmax(0, 1fr)',
    gap: space.lines,
  },
  grow: {
    flexGrow: 1,
    minWidth: 0,
  },
  label: {
    fontFamily: fonts.mono,
    fontSize: text.group,
    textTransform: 'uppercase',
    letterSpacing: text.loose,
  },
  amount: {
    fontFamily: fonts.mono,
    fontSize: text.amount,
    letterSpacing: text.tight,
    whiteSpace: 'nowrap',
  },
  bold: { fontWeight: 700 },
  sub: {
    display: 'flex',
    alignItems: 'center',
    gap: space.button,
  },
  digits: {
    flexShrink: 0,
    whiteSpace: 'nowrap',
  },
  veil: {
    display: 'inline-block',
    width: sizes.veil,
    height: sizes.edge,
    verticalAlign: 'middle',
    backgroundImage: 'repeating-linear-gradient(90deg, currentColor 0 3px, transparent 3px 8px)',
  },
  dots: {
    display: 'inline-block',
    width: sizes.tick,
    height: space.hair,
    marginRight: space.tabs,
    verticalAlign: 'middle',
    backgroundImage: 'linear-gradient(90deg, currentColor 2px, transparent 2px 4px, currentColor 4px)',
  },
  large: { fontSize: text.figure },
  small: { fontSize: text.label },
  swatch: {
    width: sizes.swatch,
    height: sizes.swatch,
    flexShrink: 0,
  },
  track: {
    flexShrink: 0,
    width: sizes.gauge,
    height: sizes.rail,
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
    width: sizes.tile,
    height: sizes.tile,
    flexShrink: 0,
    color: colors.soft,
    fontFamily: fonts.mono,
    fontSize: text.badge,
    textTransform: 'uppercase',
    '::before': {
      content: '""',
      position: 'absolute',
      inset: 0,
      borderWidth: sizes.line,
      borderStyle: 'solid',
      borderColor: colors.strong,
      maskImage: `conic-gradient(at ${sizes.tick} ${sizes.tick}, transparent 75%, black 0)`,
      maskSize: `calc(100% - ${sizes.tick}) calc(100% - ${sizes.tick})`,
    },
  },
  // Coin logos are round, so the corners are filled with a zoomed-in bit of the logo's own edge.
  logo: (picture: string) => ({
    width: `calc(100% - 2 * ${sizes.line})`,
    height: `calc(100% - 2 * ${sizes.line})`,
    backgroundImage: `url("${picture}")`,
    backgroundSize: '4000%',
    backgroundPosition: '50% 6%',
  }),
  name: {
    fontSize: text.coin,
    letterSpacing: sizes.track,
  },
  clip: {
    whiteSpace: 'nowrap',
    overflow: 'hidden',
    textOverflow: 'ellipsis',
  },
})
