import * as stylex from '@stylexjs/stylex'
import { fonts } from '@salad/fonts/fonts.stylex'
import { money } from './money'
import { settings } from './settings'
import { colors } from './theme.stylex'

type Account = { id: string; institution: string | null; name: string; mask: string | null; type: string; amount: number }

const sum = (accounts: Account[]) => accounts.reduce((total, { amount }) => total + amount, 0)

const group = (accounts: Account[]) =>
  [...new Set([...Object.keys(settings.labels), ...accounts.map(({ type }) => type)])]
    .map((type) => ({ type, rows: accounts.filter((account) => account.type === type) }))
    .filter(({ rows }) => rows.length)

export function Breakdown({ accounts, hidden }: { accounts: Account[]; hidden: boolean }) {
  const show = (amount: number) => (hidden ? <span {...stylex.props(styles.veil)} /> : money(amount))
  const assets = accounts.filter(({ amount }) => amount >= 0)
  const sections = [
    { name: 'Assets', tone: styles.ink, share: true, rows: assets },
    { name: 'Debts', tone: styles.warm, share: false, rows: accounts.filter(({ amount }) => amount < 0) },
  ].filter(({ rows }) => rows.length)

  return (
    <section {...stylex.props(styles.side)}>
      <div {...stylex.props(styles.bar, styles.ink)}>
        {group(assets).map(({ type, rows }, index) => (
          <span key={type} {...stylex.props(fills[index % fills.length], styles.share(sum(rows)))} />
        ))}
      </div>
      {sections.map(({ name, tone, share, rows }) => (
        <div key={name}>
          <div {...stylex.props(styles.row, styles.section)}>
            <span {...stylex.props(styles.label, styles.small, styles.quiet)}>{name}</span>
            <span {...stylex.props(styles.amount, styles.large)}>{show(sum(rows))}</span>
          </div>
          {group(rows).map(({ type, rows: members }, index) => (
            <div key={type}>
              <div {...stylex.props(styles.row, styles.group)}>
                <span {...stylex.props(styles.swatch, tone, fills[index % fills.length])} />
                <span {...stylex.props(styles.label, styles.bold, styles.grow)}>{settings.labels[type] ?? type}</span>
                {share && (
                  <span {...stylex.props(styles.amount, styles.small, styles.quiet)}>
                    {((sum(members) / sum(rows)) * 100).toFixed(1)}%
                  </span>
                )}
                <span {...stylex.props(styles.amount)}>{show(sum(members))}</span>
              </div>
              {members.map(({ id, institution, name, mask, amount }) => (
                <div key={id} {...stylex.props(styles.row, styles.account)}>
                  <span {...stylex.props(styles.badge)}>{(institution ?? name).slice(0, 2)}</span>
                  <span {...stylex.props(styles.name, styles.grow)}>
                    {institution}
                    <span {...stylex.props(styles.quiet, styles.gap)}>{name}</span>
                    <span {...stylex.props(styles.amount, styles.small, styles.quiet, styles.gap)}>
                      {mask && <span {...stylex.props(styles.dots)} />}
                      {mask}
                    </span>
                  </span>
                  <span {...stylex.props(styles.amount, styles.soft)}>{show(amount)}</span>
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
    height: '44px',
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
  gap: { marginLeft: '8px' },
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
    width: '24px',
    height: '24px',
    flexShrink: 0,
    boxSizing: 'border-box',
    borderWidth: '1px',
    borderStyle: 'solid',
    borderColor: colors.strong,
    color: colors.soft,
    fontFamily: fonts.mono,
    fontSize: '9px',
    textTransform: 'uppercase',
  },
  name: {
    fontSize: '17px',
    letterSpacing: '0.01em',
    whiteSpace: 'nowrap',
    overflow: 'hidden',
    textOverflow: 'ellipsis',
  },
})
