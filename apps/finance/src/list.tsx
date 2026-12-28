import * as stylex from '@stylexjs/stylex'
import { looks, text, tones } from '@salad/ui/styles'
import { colors, fades, heights, icons, lights, lines, screens, space } from '@salad/ui/tokens.stylex'
import { use, type ReactNode } from 'react'
import { branded } from './client'
import { Icon } from './form'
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
      <Icon small path={open ? 'M5 9l7 7 7-7' : 'M9 5l7 7-7 7'} />
    </span>
  )

export const List = ({ children }: { children: ReactNode }) => <section {...stylex.props(styles.list)}>{children}</section>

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
    <Line pick={pick} style={[styles.group, styles.band]}>
      <span {...stylex.props(text.label, tones.quiet, styles.grow)}>{name}</span>
      <span {...stylex.props(text.figure)}>
        <Money amount={amount} />
      </span>
      <Caret open={open} />
    </Line>
    {open !== false && children}
  </div>
)

export const Inside = ({ children }: { children: ReactNode }) => <div {...stylex.props(styles.inside)}>{children}</div>

export function Group({
  name,
  amount = 0,
  fill,
  tone = 'ink',
  share,
  note,
  on,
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
  open?: boolean
  pick?: Pick
  children: ReactNode
}) {
  const pattern = fill !== undefined && [tones[tone], fills[fill % fills.length]]

  return (
    <div {...stylex.props(styles.part, pattern && styles.edged, on !== undefined && (on ? styles.chosen : styles.dim))}>
      {pattern && <i {...stylex.props(pattern, on && tones.accent, styles.edge)} />}
      {name && (
        <Line pick={pick} style={styles.group}>
          {pattern && <span {...stylex.props(pattern, styles.swatch)} />}
          <span {...stylex.props(text.action, looks.clip, styles.grow)}>{name}</span>
          {note}
          {typeof share === 'number' && <span {...stylex.props(text.label, tones.quiet, Boolean(note) && styles.spare)}>{(share * 100).toFixed(1)}%</span>}
          <span {...stylex.props(text.figure)}>
            <Money amount={amount} />
          </span>
          <Caret open={open} />
        </Line>
      )}
      {open !== false && <div {...stylex.props(open && styles.under)}>{children}</div>}
    </div>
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
  bare,
  open,
  pick,
}: {
  site?: string | null | undefined
  logo?: string | null | undefined
  name: string
  sub?: ReactNode
  digits?: ReactNode
  amount: number
  tone?: Tone
  bare?: boolean
  open?: boolean | undefined
  pick?: Pick
}) {
  const picture = logo ?? (site && branded(site))

  return (
    <Line pick={pick} style={styles.account}>
      {!bare && (
        <span {...stylex.props(text.note, tones.soft, styles.badge)}>
          {picture ? <img {...stylex.props(styles.logo(picture))} src={picture} alt="" /> : name.slice(0, 2)}
        </span>
      )}
      <span {...stylex.props(styles.lines, styles.grow)}>
        <span {...stylex.props(text.name, looks.clip)}>{name}</span>
        {(sub || digits) && (
          <span {...stylex.props(text.label, tones.quiet, styles.sub)}>
            <span {...stylex.props(looks.clip)}>{sub}</span>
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
  under: { paddingInlineEnd: `calc(${space.medium} + ${icons.small})` },
  hang: { marginInlineEnd: `calc(-1 * (${space.medium} + ${icons.small}))` },
  inside: { paddingInlineStart: `calc(${space.medium} + ${space.medium})` },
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
  band: {
    paddingInline: { default: space.large, [screens.phone]: space.medium },
    backgroundColor: colors.band,
  },
  part: {
    position: 'relative',
    paddingInline: { default: space.large, [screens.phone]: space.medium },
    boxShadow: `inset 0 ${lines.thin} 0 ${colors.band}`,
  },
  edged: { paddingInlineStart: { default: space.wide, [screens.phone]: `calc(${space.small} + ${space.medium})` } },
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
    height: heights.large,
  },
  member: {
    boxSizing: 'border-box',
    height: heights.medium,
  },
  indent: { paddingInlineStart: `calc(${heights.small} + ${space.medium})` },
  lines: {
    display: 'grid',
    gridTemplateColumns: 'minmax(0, 1fr)',
    gap: space.small,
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
  digits: {
    flexShrink: 0,
    whiteSpace: 'nowrap',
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
