import * as stylex from '@stylexjs/stylex'
import { Icon } from '@salad/ui/icon'
import { Pill, type Tap } from '@salad/ui/pill'
import { looks, text, tones } from '@salad/ui/styles'
import { colors, heights, icons, letters, lights, lines, motion, screens, space } from '@salad/ui/tokens.stylex'
import { Children, createContext, use, type ReactNode } from 'react'
import { saved } from './client'
import { short } from './dates'
import { lit, type Part } from './filters'
import { sum, type Joined, type Paid } from './flows'
import { money, Veil } from './money'
import { settings } from './settings'
import { chart } from './theme.stylex'

export const Money = ({ amount }: { amount: number }) => (use(Veil).hidden ? <span {...stylex.props(styles.veil)} /> : money(amount))

export type Tone = keyof typeof tones
type Pick = (() => void) | undefined

function Line({ pick, open, amount, style, children }: { pick: Pick; open: boolean | undefined; amount?: number; style: stylex.StyleXStyles; children: ReactNode }) {
  const Tag = pick ? 'button' : 'div'
  return (
    <Tag onClick={pick} {...stylex.props(pick && [looks.plain, styles.press], styles.columns, style)}>
      {children}
      {amount !== undefined && (
        <span {...stylex.props(text.figure, styles.amount)}>
          <Money amount={amount} />
        </span>
      )}
      <Caret open={open} />
    </Tag>
  )
}

const Caret = ({ open }: { open: boolean | undefined }) =>
  open !== undefined && (
    <span {...stylex.props(styles.caret)}>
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

export const Swatch = ({ fill, tone = 'ink' }: { fill: number; tone?: Tone | undefined }) => <span {...stylex.props(tones[tone], fills[fill % fills.length], styles.swatch)} />

export function Bar({ parts, on = [], flip }: { parts: Part[]; on?: string[]; flip?: (value: string) => void }) {
  const Tag = flip ? 'button' : 'span'
  const some = parts.some(({ value }) => lit(on, value))
  const first = ({ label }: Part) => label.split(' ')[0]

  return (
    <div {...stylex.props(styles.bar)}>
      {parts.map((part) => {
        const open = some && lit(on, part.value)
        return (
          <div key={part.value} {...stylex.props(styles.piece, styles.share(some && !open ? 0 : part.amount))}>
            {(open && part.inside?.[1] ? part.inside : [part]).map(({ value, label, amount, fill }) => (
              <Tag
                key={value}
                aria-label={label}
                onClick={flip && (() => flip(value))}
                {...stylex.props(looks.plain, tones[part.tone ?? 'ink'], fills[fill % fills.length], styles.share(amount), styles.segment, some && !lit(on, value) && looks.dim)}
              >
                <span {...stylex.props(styles.names)}>
                  <i {...stylex.props(styles.stop)} />
                  <span {...stylex.props(text.note, tones.ink, styles.name, styles.full)}>{label}</span>
                  <span {...stylex.props(text.note, tones.ink, styles.name, styles.brief)}>{label.split(' ')[parts.some((other) => other !== part && first(other) === first(part)) ? 1 : 0]}</span>
                </span>
              </Tag>
            ))}
          </div>
        )
      })}
    </div>
  )
}

export const Sections = ({ children }: { children: ReactNode }) => <div {...stylex.props(styles.sections)}>{children}</div>

export const Section = ({
  name,
  amount,
  tone = 'ink',
  dim,
  note,
  open,
  pick,
  children,
}: {
  name: string
  amount?: number
  tone?: Tone
  dim?: boolean
  note?: ReactNode
  open?: boolean
  pick?: Pick
  children: ReactNode
}) => {
  const listed = use(Listed)
  return (
    <div {...stylex.props(tones[tone], listed ? styles.columns : styles.table, styles.sheet, dim && looks.dim)}>
      <Line pick={pick} open={listed ? open : undefined} {...(amount !== undefined && { amount })} style={[styles.group, useSides(), styles.band]}>
        <span {...stylex.props(text.label, tones.quiet, styles.first)}>{name}</span>
        <span {...stylex.props(styles.pills, amount === undefined ? styles.wide : styles.first)}>
          {note}
          {!listed && <Caret open={open} />}
        </span>
      </Line>
      {open !== false && children}
    </div>
  )
}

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
    <div {...stylex.props(styles.columns, styles.part, useSides(), on !== undefined && (on ? looks.chosen : looks.dim))}>
      {pattern && <i {...stylex.props(pattern, on && tones.accent, styles.edge)} />}
      {name && (
        <Line pick={pick} open={open} amount={amount} style={styles.group}>
          <span {...stylex.props(styles.lead)}>
            {fill !== undefined && <Swatch fill={fill} tone={tone} />}
            <span {...stylex.props(text.action, looks.clip)}>{name}</span>
          </span>
          <span {...stylex.props(styles.pills)}>
            {note}
            {typeof share === 'number' && <Pie share={share} />}
          </span>
        </Line>
      )}
      {open !== false && <div {...stylex.props(styles.columns, styles.body, !name && styles.alone, use(Listed) && styles.deep)}>{children}</div>}
    </div>
  )
}

export const Tree = ({ style = styles.opened, children }: { style?: stylex.StyleXStyles; children: ReactNode }) => (
  <div {...stylex.props(styles.columns, styles.tree, style)}>
    {Children.map(children, (child) => (
      <div {...stylex.props(styles.columns, looks.branch, styles.hung)}>{child}</div>
    ))}
  </div>
)

export const Subgroup = ({ name, amount, tone, open, pick, children }: { name: string; amount: number; tone: Tone; open: boolean; pick: Pick; children: ReactNode }) => (
  <>
    <Line pick={pick} open={open} amount={amount} style={[styles.group, tones[tone]]}>
      <span {...stylex.props(text.label, looks.clip, styles.first)}>{name}</span>
    </Line>
    {open && <Tree style={styles.stores}>{children}</Tree>}
  </>
)

export const Badge = ({ picture, name, large }: { picture: string | null | undefined; name: string; large?: boolean }) => (
  <span {...stylex.props(text.note, tones.soft, styles.badge, large && styles.large)}>
    {picture ? <img loading="lazy" {...stylex.props(styles.logo(picture))} src={picture} alt="" /> : name.slice(0, 2)}
  </span>
)

export function Row({
  image,
  name,
  sub,
  digits,
  amount,
  tone = 'soft',
  inner = false,
  bare = inner,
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
  inner?: boolean
  open?: boolean | undefined
  pick?: Pick
}) {
  const title = <span {...stylex.props(text.name, inner && [styles.minor, tones.soft], bare || !sub ? styles.bare : looks.clip)}>{name}</span>
  const figure = (
    <span {...stylex.props(text.figure, tones[tone])}>
      <Money amount={amount} />
    </span>
  )

  return (
    <Line pick={pick} open={open} style={[styles.account, inner && styles.inner]}>
      <span {...stylex.props(styles.lead, styles.whole)}>
        {!bare && <Badge picture={image && saved(image)} name={name} />}
        {sub && digits && !inner ? (
          <span {...stylex.props(styles.lines)}>
            <span {...stylex.props(styles.pair)}>
              {title}
              {figure}
            </span>
            <span {...stylex.props(text.label, tones.quiet, styles.pair, styles.small)}>
              <span {...stylex.props(looks.clip)}>{sub}</span>
              <span {...stylex.props(styles.pills)}>{digits}</span>
            </span>
          </span>
        ) : (
          <>
            <span {...stylex.props(styles.lines)}>
              {title}
              {sub && <span {...stylex.props(text.label, tones.quiet, looks.clip)}>{sub}</span>}
            </span>
            <span {...stylex.props(styles.side)}>
              <span {...stylex.props(text.name)}>{figure}</span>
              {digits}
            </span>
          </>
        )}
      </span>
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
        {pending && <Pending />}
        {mask && <Mask bank={bank} mask={mask} />}
      </>
    }
    amount={amount}
    tone={pending ? 'quiet' : 'soft'}
    pick={pick}
  />
)

export function Pair({ rows, worded, pick }: { rows: Joined[]; worded?: boolean; pick?: Pick }) {
  const { other, ...first } = rows[0]!
  const mine = { ...first, memo: first.memo ?? first.name }
  const amount = sum(rows)
  const [from, to] = first.came ? [other, mine] : [mine, other]

  return (
    <div {...stylex.props(styles.columns, styles.joined)}>
      {[{ ...from, amount: -amount }, { ...to, amount }].map(({ id, bank, account, mask, day, memo, amount }, side) => (
        <div key={id} {...stylex.props(styles.columns, side === 0 && styles.trail)}>
          <Row
            image={bank}
            name={account}
            sub={
              <>
                <span {...stylex.props(tones.soft)}>{day ? short(day) : 'Picked by you'}</span> {worded && memo}
              </>
            }
            digits={rows.length > 1 ? <Pill>{rows.length} charges</Pill> : mask && <Mask mask={mask} />}
            amount={amount}
            tone={worded ? 'soft' : 'quiet'}
            pick={pick}
          />
        </div>
      ))}
    </div>
  )
}

export const Mask = ({ bank, network, mask, ...tap }: Tap & { bank?: string | null; network?: string | null; mask: string }) => (
  <Pill image={bank && saved(bank)} {...tap}>
    {network && <span {...stylex.props(styles.network)}>{network}</span>}
    <span {...stylex.props(styles.dots)} />
    {mask}
  </Pill>
)

export const Pending = () => <Pill tone="warm">Pending</Pill>

export const Track = ({ share, tone = 'soft', style }: { share: number; tone?: Tone; style?: stylex.StyleXStyles }) => (
  <i {...stylex.props(styles.track, style)}>
    <i {...stylex.props(styles.used(`${Math.max(0, Math.min(share, 1)) * 100}%`), tones[share > 1 ? 'warm' : tone])} />
  </i>
)

const spots = settings.pie
  .flatMap((wide, row) => Array.from({ length: wide }, (_, index) => ({ x: index - (wide - 1) / 2, up: (settings.pie.length - 1) / 2 - row })))
  .map((spot) => ({ ...spot, turn: (Math.atan2(spot.x, spot.up) + 2 * Math.PI) % (2 * Math.PI) }))
  .toSorted((a, b) => a.turn - b.turn)

const squares = (some: typeof spots) => some.map(({ x, up }) => `M${x * 3 - 1} ${-up * 3 - 1}h2v2h-2z`).join('')

function Pie({ share }: { share: number }) {
  const lit = Math.max(Math.round(share * spots.length), Math.sign(share))

  return (
    <svg role="img" aria-label={`${(share * 100).toFixed(1)}%`} viewBox="-10 -10 20 20" {...stylex.props(tones.soft, styles.pie)}>
      <path d={squares(spots.slice(0, lit))} fill="currentColor" />
      <path d={squares(spots.slice(lit))} {...stylex.props(styles.unlit)} />
    </svg>
  )
}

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
    gridTemplateColumns: { default: `minmax(0, 1fr) auto auto calc(${icons.small} + ${space.large})`, [screens.phone]: `minmax(0, 1fr) auto auto ${space.wide}` },
    columnGap: space.medium,
    rowGap: space.small,
    alignContent: 'start',
  },
  sections: {
    display: { default: 'grid', ':empty': 'none' },
    gridTemplateColumns: 'minmax(0, 1fr)',
    gap: space.small,
  },
  table: {
    display: 'grid',
    gridTemplateColumns: `minmax(0, 1fr) auto auto ${space.tiny}`,
    columnGap: space.medium,
  },
  columns: {
    display: 'grid',
    gridColumn: '1 / -1',
    gridTemplateColumns: 'subgrid',
    alignItems: 'center',
  },
  lead: {
    display: 'flex',
    alignItems: 'center',
    gap: space.medium,
    minWidth: 0,
  },
  first: {
    gridColumn: '1 / 3',
    gridRow: 1,
  },
  whole: { gridColumn: '1 / 4' },
  wide: {
    gridColumn: '1 / 4',
    gridRow: 1,
  },
  pills: {
    display: 'flex',
    alignItems: 'center',
    justifySelf: 'end',
    flexShrink: 0,
    gap: space.small,
  },
  amount: {
    gridColumn: 3,
    justifySelf: 'end',
  },
  bar: {
    display: 'flex',
    gap: space.hair,
    height: heights.medium,
  },
  piece: {
    display: 'flex',
    gap: space.hair,
    transitionProperty: 'flex-grow',
    transitionDuration: motion.speed,
    transitionTimingFunction: motion.ease,
  },
  share: (amount: number) => ({
    flexGrow: amount,
    flexBasis: 0,
    minWidth: space.medium,
  }),
  segment: {
    containerType: 'inline-size',
    overflow: 'hidden',
    textAlign: 'start',
  },
  names: {
    display: 'flex',
    flexWrap: 'wrap',
    height: chart.chip,
    overflow: 'hidden',
    marginBottom: `calc(${heights.medium} - ${chart.chip})`,
  },
  stop: { height: chart.chip },
  name: {
    paddingInline: space.tiny,
    lineHeight: chart.chip,
    whiteSpace: 'nowrap',
    backgroundColor: colors.ground,
  },
  full: { display: { default: 'inline', [chart.slim]: 'none' } },
  brief: { display: { default: 'none', [chart.slim]: 'inline' } },
  caret: {
    gridColumn: 4,
    display: 'inline-flex',
    color: colors.quiet,
  },
  body: {
    display: { default: 'grid', ':empty': 'none' },
    paddingBottom: space.small,
  },
  alone: { paddingTop: space.small },
  tree: { paddingBottom: space.small },
  opened: { marginInlineStart: space.large },
  stores: { marginInlineStart: { default: space.tiny, [screens.phone]: `calc(-1 * (${space.large} + ${space.tiny}))` } },
  hung: {
    paddingInlineStart: `calc(${space.medium} + ${space.small})`,
    '::before': { top: { default: 0, ':first-child': `calc(-1 * ${space.small})` } },
  },
  inner: {
    minHeight: heights.large,
    paddingBlock: space.tiny,
    paddingInlineStart: space.small,
  },
  minor: { fontSize: letters.figure },
  press: {
    width: '100%',
    color: 'inherit',
    textAlign: 'start',
  },
  sheet: { backgroundColor: colors.sheet },
  sides: { paddingInlineStart: space.large },
  listed: { paddingInlineStart: { default: space.wide, [screens.phone]: `calc(${space.small} + ${space.medium})` } },
  band: { backgroundColor: colors.band },
  part: {
    position: 'relative',
    boxShadow: `inset 0 ${lines.thin} 0 ${colors.band}`,
  },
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
  joined: { paddingBottom: { default: space.small, ':last-child': 0 } },
  trail: {
    position: 'relative',
    '::before': {
      content: '""',
      position: 'absolute',
      insetInlineStart: `calc((${heights.small} - ${space.tiny}) / 2)`,
      top: `calc(50% + ${heights.small} / 2 + ${space.tiny})`,
      width: space.tiny,
      height: `calc(100% - ${heights.small} - 2 * ${space.tiny})`,
      backgroundImage: `linear-gradient(${colors.quiet}, ${colors.accent})`,
      maskImage: `linear-gradient(black ${space.tiny}, transparent 0)`,
      maskSize: `100% ${space.small}`,
    },
  },
  bare: { overflowWrap: 'anywhere' },
  lines: {
    display: 'grid',
    gridTemplateColumns: 'minmax(0, 1fr)',
    flexGrow: 1,
    gap: space.tiny,
  },
  side: {
    display: 'grid',
    justifyItems: 'end',
    flexShrink: 0,
    gap: space.tiny,
  },
  pair: {
    display: 'flex',
    alignItems: 'baseline',
    justifyContent: 'space-between',
    gap: space.medium,
  },
  small: {
    alignItems: 'center',
    minHeight: `calc(${letters.note} + 2 * ${space.tiny})`,
  },
  network: { marginInlineEnd: space.small },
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
  pie: {
    flexShrink: 0,
    width: chart.pie,
    height: chart.pie,
    shapeRendering: 'crispEdges',
  },
  unlit: { fill: lights.tint },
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
  large: {
    width: heights.medium,
    height: heights.medium,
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
