import { Pill } from '@salad/ui/pill'
import { Fragment } from 'react'
import { has, lit, type Part } from './filters'
import { sum } from './flows'
import { useFold } from './fold'
import { split } from './groups'
import { Group, List, Mask, Row, Section, Tree } from './list'
import { quantity } from './money'
import type { Asset } from './panel'
import { settings } from './settings'

type Account = Asset & { late: string | undefined }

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

export function Breakdown({
  accounts,
  kept,
  parts,
  whole,
  on,
  order,
  banked,
  edit,
}: {
  accounts: Account[]
  kept: Account[]
  parts: Part[]
  whole: number
  on: string[]
  order: string[]
  banked: boolean
  edit: (account: Account) => void
}) {
  const fold = useFold(false, 'opens')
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
              const banks = banked ? bundle(members, sign) : rank(members, keys, title, sign).map((row) => ({ name: title(row), rows: [row], amount: row.amount }))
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
              )
            })}
          </Section>
        )
      })}
    </List>
  )
}
