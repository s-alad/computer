import { Pill } from '@salad/ui/pill'
import type { ReactNode } from 'react'
import { has, lit, type Part } from './filters'
import { sum } from './flows'
import { useFold } from './fold'
import { owned, split, type Account } from './groups'
import { Group, List, Mask, Row, Section, Tree } from './list'
import { settings } from './settings'
import { Each } from './stock'

const title = ({ institution, name }: Account) => institution ?? name

const linked = ({ connection, address }: Account) => connection && !address

const line = ({ place, network, name }: Account) => place ?? network ?? name

const about = (account: Account) => {
  if (account.held) return owned([account])
  if (account.security) return undefined
  return linked(account) ? account.institution && account.name : account.context.split('\n')[0]
}

const digits = ({ face, mask, late, network }: Account) => (late ? <Pill tone="warm">{late}</Pill> : mask && <Mask bank={face} network={network} mask={mask} />)

const rank = <Item extends { amount: number }>(items: Item[], keys: string[], name: (item: Item) => string, sign = 1) =>
  items.toSorted((a, b) =>
    keys.reduce((result, key) => result || (key === 'az' ? name(a).localeCompare(name(b)) : (b.amount - a.amount) * sign), 0),
  )

export function Breakdown({
  accounts,
  kept,
  parts,
  whole,
  on,
  order,
  banked,
  inside,
  edit,
}: {
  accounts: Account[]
  kept: Account[]
  parts: Part[]
  whole: number
  on: string[]
  order: string[]
  banked: boolean
  inside: (account: Account) => Account[]
  edit: (account: Account) => void
}) {
  const fold = useFold(false, 'opens')
  const keys = [...new Set([...order, ...Object.keys(settings.sorts)])]
  const bundle = (rows: Account[], sign: number) =>
    [...Map.groupBy(rows, ({ bundle }) => bundle)].map(([key, rows]) => {
      const members = rank(rows, order.length > 1 ? keys.toReversed() : keys, line, sign)
      return { key, name: title(members[0]!), rows: members, amount: sum(members) }
    })
  const few = <Item extends { amount: number }>(key: string, items: Item[], draw: (item: Item) => ReactNode, inner = false) => {
    const rest = items.slice(settings.stock.first)
    if (rest.length < 2) return items.map(draw)
    const folded = fold(`${key} more`, false)
    return [
      ...items.slice(0, settings.stock.first).map(draw),
      <Row key="more" bare inner={inner} name={`${rest.length} more`} amount={sum(rest)} {...folded} />,
      ...(folded.open ? rest.map(draw) : []),
    ]
  }
  const place = (account: Account) => (
    <Row
      key={account.id}
      inner
      name={line(account)}
      sub={account.held && owned([account])}
      digits={digits({ ...account, network: null })}
      amount={account.amount}
      tone={account.late === undefined ? 'soft' : 'quiet'}
      pick={() => edit(account)}
    />
  )
  const stock = (account: Account) => (
    <Row
      key={account.id}
      inner
      bare={false}
      image={account.image}
      name={account.name}
      sub={account.held && owned([account])}
      digits={account.held && <Each rows={[account]} />}
      amount={account.amount}
      tone={account.security ? 'soft' : 'quiet'}
      pick={() => edit(account)}
    />
  )
  const bank = ({ key, name, rows, amount }: ReturnType<typeof bundle>[number]) => {
    const first = rows[0]!
    const many = rows.length > 1
    const stocks = banked ? [] : inside(first).filter((row) => row !== first)
    const folded = fold(key, false)
    const opens = many || stocks.length > 0
    return [
      <Row
        key={key}
        image={first.image}
        name={name}
        sub={many ? first.held && owned(rows) : about(first)}
        digits={many ? <Pill>{rows.length} {first.held ? 'places' : 'accounts'}</Pill> : digits(first)}
        amount={amount}
        tone={many || first.late === undefined ? 'soft' : 'quiet'}
        {...(opens ? folded : { pick: () => edit(first) })}
      />,
      opens && folded.open && <Tree key={`${key} open`}>{many ? rows.map(place) : few(key, order[0] === 'az' ? rank(stocks, order, ({ name }) => name) : stocks, stock, true)}</Tree>,
    ]
  }

  return (
    <List>
      {split(accounts).map(({ name, tone, sign, rows, groups }) => {
        const mine = rows.filter((row) => kept.includes(row))
        const dim = !mine.length
        return rows.length > 0 && (
          <Section key={name} name={name} amount={sum(dim ? rows : mine)} dim={dim} {...fold(name)}>
            {groups.map(({ type, rows: members }) => {
              const { value, label, fill } = parts.find(({ value }) => value === `category:${type}`)!
              const amount = sum(members)
              const banks = rank(banked ? bundle(members.flatMap(inside), sign) : members.map((row) => ({ key: row.id, name: title(row), rows: [row], amount: row.amount })), keys, ({ name }) => name, sign)
              return (
                <Group
                  key={type}
                  name={label}
                  amount={amount}
                  fill={fill}
                  tone={tone}
                  share={whole > 0 && Math.max(amount * sign, 0) / whole}
                  on={has(on, 'category') && !dim ? lit(on, value) : undefined}
                  {...fold(type)}
                >
                  {banked ? few(type, banks, bank) : banks.map(bank)}
                </Group>
              )
            })}
          </Section>
        )
      })}
    </List>
  )
}
