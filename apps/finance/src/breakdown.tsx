import { Pill } from '@salad/ui/pill'
import { Fragment } from 'react'
import { sum } from './flows'
import { useFold } from './fold'
import { Bar, Group, List, Mask, Row, Section, Tree } from './list'
import { quantity } from './money'
import type { Asset } from './panel'
import { settings } from './settings'

type Account = Asset & { late: string | undefined }

const owed = ({ type }: Account) => settings.kinds[type]?.owed ?? false

const title = ({ institution, name }: Account) => institution ?? name

const linked = ({ connection, address }: Account) => connection && !address

const owned = (coins: Account[]) => `${quantity.format(coins.reduce((total, { held }) => total + (held ?? 0), 0))} ${coins[0]?.ticker}`

const line = ({ network, name }: Account) => network ?? name

const about = (account: Account) => {
  if (account.held) return owned([account])
  return linked(account) ? account.institution && account.name : account.context.split('\n')[0]
}

const digits = ({ face, mask, late, network }: Account) => (late ? <Pill tone="warm">{late}</Pill> : mask && <Mask bank={face} network={network} mask={mask} />)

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
  focus,
  order,
  banked,
  pick,
  edit,
}: {
  accounts: Account[]
  focus: string | undefined
  order: string[]
  banked: boolean
  pick: (type: string) => void
  edit: (account: Account) => void
}) {
  const fold = useFold(false, 'opens')
  const narrowed = focus !== undefined
  const keys = [...new Set([...order, ...Object.keys(settings.sorts)])]
  const bundle = (rows: Account[], sign: number) =>
    rank(
      [...new Set(rows.map(({ bundle }) => bundle))].map((key) => {
        const members = rank(
          rows.filter(({ bundle }) => bundle === key),
          order.length > 1 ? keys.toReversed() : keys,
          line,
          sign,
        )
        return { name: title(members[0]!), rows: members, amount: sum(members) }
      }),
      keys,
      ({ name }) => name,
      sign,
    )
  const sections = [
    { name: 'Assets', tone: 'ink' as const, sign: 1, rows: accounts.filter((account) => !owed(account)) },
    { name: 'Debts', tone: 'warm' as const, sign: -1, rows: accounts.filter(owed) },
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
  const named = (type: string) => settings.kinds[type]?.label ?? type

  return (
    <List>
      {split && (
        <Bar
          parts={sections.flatMap(({ tone, groups }) =>
            groups.map(({ type, size }, fill) => ({ key: type, label: named(type), size, fill, tone, faded: narrowed && type !== focus })),
          )}
          pick={pick}
        />
      )}
      {sections.map(({ name, tone, rows, groups }) => {
        const dim = narrowed && !groups.some(({ type }) => type === focus)
        return (
          <Section key={name} name={name} amount={sum(rows)} dim={dim} {...fold(name)}>
            {groups.map(({ type, size, rows: members, banks }, fill) => (
              <Group
                key={type}
                name={named(type)}
                amount={sum(members)}
                fill={fill}
                tone={tone}
                share={split && size / whole}
                on={narrowed && !dim ? type === focus : undefined}
                {...fold(type)}
              >
                {banks.map(({ name, rows, amount }) => {
                  const folded = fold(`${type} ${name}`, false)
                  const inner = rows.length > 1
                  const places = rows.map((account) => (
                    <Row
                      key={account.id}
                      inner={inner}
                      image={account.image}
                      name={inner ? line(account) : title(account)}
                      sub={inner ? account.held && owned([account]) : about(account)}
                      digits={digits(inner ? { ...account, network: null } : account)}
                      amount={account.amount}
                      tone={account.late === undefined ? 'soft' : 'quiet'}
                      pick={() => edit(account)}
                    />
                  ))
                  if (!inner) return places
                  return (
                    <Fragment key={rows[0]?.id}>
                      <Row image={rows[0]?.image} name={name} sub={rows[0]?.held && owned(rows)} digits={<Pill>{rows.length} {rows[0]?.held ? 'places' : 'accounts'}</Pill>} amount={amount} {...folded} />
                      {folded.open && <Tree>{places}</Tree>}
                    </Fragment>
                  )
                })}
              </Group>
            ))}
          </Section>
        )
      })}
    </List>
  )
}
