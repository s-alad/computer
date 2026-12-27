import * as stylex from '@stylexjs/stylex'
import { fonts } from '@salad/fonts/fonts.stylex'
import { money, quantity } from './money'
import type { Asset } from './panel'
import { settings } from './settings'
import { chosen, colors, sizes } from './theme.stylex'

type Account = Asset & { institution: string | null; site: string | null; mask: string | null; type: string }

const sum = (accounts: Account[]) => accounts.reduce((total, { amount }) => total + amount, 0)

const owed = ({ type }: Account) => settings.kinds[type]?.owed ?? false

const title = ({ institution, name }: Account) => institution ?? name

const bank = ({ institution, address }: Account) => institution ?? (address ? settings.wallet : settings.unlinked)

const linked = ({ connection, address }: Account) => connection && !address

const about = (account: Account) => {
  if (account.held) return `${quantity.format(Number(account.held))} ${account.ticker}`
  return linked(account) ? account.institution && account.name : settings.unlinked
}

const rank = <Item extends { amount: number }>(items: Item[], keys: string[], name: (item: Item) => string, sign = 1) =>
  items.toSorted((a, b) =>
    keys.reduce((result, key) => result || (key === 'az' ? name(a).localeCompare(name(b)) : (b.amount - a.amount) * sign), 0),
  )

const group = (accounts: Account[]) =>
  [...new Set([...Object.keys(settings.kinds), ...accounts.map(({ type }) => type)])]
    .map((type) => ({ type, rows: accounts.filter((account) => account.type === type) }))
    .filter(({ rows }) => rows.length)

export function Breakdown({
  accounts,
  hidden,
  focus,
  order,
  banked,
  pick,
  edit,
}: {
  accounts: Account[]
  hidden: boolean
  focus: string | undefined
  order: string[]
  banked: boolean
  pick: (type: string) => void
  edit: (account: Account) => void
}) {
  const show = (amount: number) => (hidden ? <span {...stylex.props(styles.veil)} /> : money(amount))
  const narrowed = focus !== undefined
  const keys = [...new Set([...order, ...Object.keys(settings.sorts)])]
  const bundle = (rows: Account[], sign: number) =>
    rank(
      [...new Set(rows.map(bank))].map((name) => {
        const members = rank(
          rows.filter((row) => bank(row) === name),
          order.length > 1 ? keys.toReversed() : keys,
          ({ name }) => name,
          sign,
        )
        return { name: members.length > 1 ? name : members.map(title).join(), rows: members, amount: sum(members) }
      }),
      keys,
      ({ name }) => name,
      sign,
    )
  const badge = (site: string | null | undefined, name: string) => (
    <span {...stylex.props(styles.badge)}>
      {site ? <img {...stylex.props(styles.logo)} src={`${settings.logo.url}/${site}?token=${settings.logo.token}`} alt="" /> : name.slice(0, 2)}
    </span>
  )
  const digits = (mask: string | null) =>
    mask && (
      <span {...stylex.props(styles.digits)}>
        <span {...stylex.props(styles.dots)} />
        {mask}
      </span>
    )
  const line = (account: Account) => {
    const { id, site, mask, amount } = account
    const Row = linked(account) ? 'div' : 'button'
    return (
      <Row key={id} onClick={linked(account) ? undefined : () => edit(account)} {...stylex.props(!linked(account) && styles.plain, styles.row, styles.account)}>
        {badge(site, title(account))}
        <span {...stylex.props(styles.lines, styles.grow)}>
          <span {...stylex.props(styles.name, styles.clip)}>{title(account)}</span>
          <span {...stylex.props(styles.sub, styles.label, styles.small, styles.quiet)}>
            <span {...stylex.props(styles.clip)}>{about(account)}</span>
            {digits(mask)}
          </span>
        </span>
        <span {...stylex.props(styles.amount, styles.soft)}>{show(amount)}</span>
      </Row>
    )
  }
  const sections = [
    { name: 'Assets', tone: styles.ink, sign: 1, rows: accounts.filter((account) => !owed(account)) },
    { name: 'Debts', tone: styles.warm, sign: -1, rows: accounts.filter(owed) },
  ]
    .filter(({ rows }) => rows.length)
    .map(({ sign, ...section }) => ({
      ...section,
      groups: group(section.rows).map((kind) => ({
        ...kind,
        banks: banked
          ? bundle(kind.rows, sign)
          : rank(kind.rows, keys, title, sign).map((row) => ({ name: title(row), rows: [row], amount: row.amount })),
        size: Math.max(sum(kind.rows) * sign, 0),
      })),
    }))
  const sizes = sections.flatMap(({ groups }) => groups.map(({ size }) => size))
  const whole = sizes.reduce((total, size) => total + size, 0)
  const split = sizes.filter(Boolean).length > 1

  return (
    <section {...stylex.props(styles.side)}>
      {split && (
        <div {...stylex.props(styles.bar)}>
          {sections.flatMap(({ tone, groups }) =>
            groups.map(({ type, size }, index) => (
              <button
                key={type}
                aria-label={settings.kinds[type]?.label ?? type}
                onClick={() => pick(type)}
                {...stylex.props(styles.plain, tone, fills[index % fills.length], styles.share(size), narrowed && type !== focus && styles.faded)}
              />
            )),
          )}
        </div>
      )}
      {sections.map(({ name, tone, rows, groups }) => (
        <div key={name}>
          <div {...stylex.props(styles.row, styles.section, narrowed && !groups.some(({ type }) => type === focus) && styles.dim)}>
            <span {...stylex.props(styles.label, styles.small, styles.quiet)}>{name}</span>
            <span {...stylex.props(styles.amount, styles.large)}>{show(sum(rows))}</span>
          </div>
          {groups.map(({ type, size, rows: members, banks }, index) => (
            <div key={type} {...stylex.props(narrowed && (type === focus ? styles.chosen : styles.dim))}>
              <button onClick={() => pick(type)} {...stylex.props(styles.plain, styles.row, styles.group, type === focus && styles.inset)}>
                <span {...stylex.props(styles.swatch, tone, fills[index % fills.length])} />
                <span {...stylex.props(styles.label, styles.bold, styles.grow)}>{settings.kinds[type]?.label ?? type}</span>
                {split && (
                  <span {...stylex.props(styles.amount, styles.small, styles.quiet)}>
                    {((size / whole) * 100).toFixed(1)}%
                  </span>
                )}
                <span {...stylex.props(styles.amount)}>{show(sum(members))}</span>
              </button>
              {banks.map(({ name, rows, amount }) => (
                <div key={rows[0]?.id} {...stylex.props(type === focus && styles.inset)}>
                  {rows.length > 1 && (
                    <div {...stylex.props(styles.row, styles.account)}>
                      {badge(rows[0]?.site, name)}
                      <span {...stylex.props(styles.name, styles.clip, styles.grow)}>{name}</span>
                      <span {...stylex.props(styles.amount, styles.soft)}>{show(amount)}</span>
                    </div>
                  )}
                  {rows.map((account) => {
                    if (rows.length === 1) return line(account)
                    const Row = linked(account) ? 'div' : 'button'
                    return (
                      <Row
                        key={account.id}
                        onClick={linked(account) ? undefined : () => edit(account)}
                        {...stylex.props(!linked(account) && styles.plain, styles.row, styles.member, styles.quiet)}
                      >
                        <span {...stylex.props(styles.sub, styles.label, styles.small, styles.grow)}>
                          <span {...stylex.props(styles.clip)}>{account.name}</span>
                          {digits(account.mask)}
                        </span>
                        <span {...stylex.props(styles.amount)}>{show(account.amount)}</span>
                      </Row>
                    )
                  })}
                </div>
              ))}
            </div>
          ))}
        </div>
      ))}
    </section>
  )
}

const pattern = stylex.create({
  solid: { backgroundColor: 'currentColor' },
  dots: {
    backgroundImage: 'radial-gradient(currentColor 1px, transparent 1.2px)',
    backgroundSize: '4px 4px',
  },
  lines: {
    backgroundImage: 'repeating-linear-gradient(135deg, currentColor 0 1px, transparent 1px 4px)',
  },
  grid: {
    backgroundImage:
      'linear-gradient(currentColor 1px, transparent 1px), linear-gradient(90deg, currentColor 1px, transparent 1px)',
    backgroundSize: '4px 4px',
  },
})

const fills = [pattern.solid, pattern.dots, pattern.lines, pattern.grid]

const styles = stylex.create({
  side: {
    display: 'grid',
    gridTemplateColumns: 'minmax(0, 1fr)',
    gap: '12px',
    alignContent: 'start',
  },
  bar: {
    display: 'flex',
    gap: '2px',
    height: '20px',
    marginBottom: '12px',
  },
  share: (amount: number) => ({
    flexGrow: amount,
    flexBasis: 0,
  }),
  row: {
    display: 'flex',
    alignItems: 'center',
    gap: '12px',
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
  faded: { opacity: 0.25 },
  dim: { opacity: 0.38 },
  chosen: {
    backgroundImage: chosen.fill,
    boxShadow: chosen.glow,
  },
  inset: { paddingInline: '12px' },
  section: {
    justifyContent: 'space-between',
    height: '44px',
    borderTopWidth: '1px',
    borderTopStyle: 'solid',
    borderTopColor: colors.strong,
  },
  group: {
    height: '40px',
    borderTopWidth: '1px',
    borderTopStyle: 'solid',
    borderTopColor: colors.faint,
  },
  account: {
    height: '56px',
  },
  member: {
    height: '40px',
    paddingInlineStart: `calc(${sizes.tile} + 12px)`,
  },
  lines: {
    display: 'grid',
    gridTemplateColumns: 'minmax(0, 1fr)',
    gap: '7px',
  },
  grow: {
    flexGrow: 1,
    minWidth: 0,
  },
  label: {
    fontFamily: fonts.mono,
    fontSize: '12px',
    textTransform: 'uppercase',
    letterSpacing: '0.12em',
  },
  amount: {
    fontFamily: fonts.mono,
    fontSize: '14px',
    letterSpacing: '0.02em',
    whiteSpace: 'nowrap',
  },
  bold: { fontWeight: 700 },
  sub: {
    display: 'flex',
    alignItems: 'center',
    gap: '8px',
  },
  digits: {
    flexShrink: 0,
    whiteSpace: 'nowrap',
  },
  veil: {
    display: 'inline-block',
    width: '35px',
    height: '3px',
    verticalAlign: 'middle',
    backgroundImage: 'repeating-linear-gradient(90deg, currentColor 0 3px, transparent 3px 8px)',
  },
  dots: {
    display: 'inline-block',
    width: '6px',
    height: '2px',
    marginRight: '4px',
    verticalAlign: 'middle',
    backgroundImage: 'linear-gradient(90deg, currentColor 2px, transparent 2px 4px, currentColor 4px)',
  },
  large: { fontSize: '15px' },
  small: { fontSize: '11px' },
  ink: { color: colors.ink },
  warm: { color: colors.warm },
  quiet: { color: colors.quiet },
  soft: { color: colors.soft },
  swatch: {
    width: '10px',
    height: '10px',
    flexShrink: 0,
  },
  badge: {
    display: 'grid',
    placeItems: 'center',
    position: 'relative',
    width: sizes.tile,
    height: sizes.tile,
    flexShrink: 0,
    color: colors.soft,
    fontFamily: fonts.mono,
    fontSize: '9px',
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
  logo: {
    width: `calc(100% - 2 * ${sizes.line})`,
    height: `calc(100% - 2 * ${sizes.line})`,
  },
  name: {
    fontSize: '17px',
    letterSpacing: '0.01em',
  },
  clip: {
    whiteSpace: 'nowrap',
    overflow: 'hidden',
    textOverflow: 'ellipsis',
  },
})
