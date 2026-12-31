import type { useHoldings } from './client'
import type { Part } from './filters'
import { sum } from './flows'
import { quantity } from './money'
import type { Asset } from './panel'
import { settings } from './settings'

type Held = Pick<Asset, 'type' | 'amount'>
type Holding = NonNullable<ReturnType<typeof useHoldings>['data']>[number]

export type Account = Asset & Partial<Pick<Holding, 'security' | 'paid'>> & { late?: string | undefined; place?: string }

const owed = ({ type }: Held) => settings.kinds[type]?.owed ?? false

export const split = <Row extends Held>(accounts: Row[]) =>
  [
    { name: 'Assets', tone: 'ink' as const, sign: 1, rows: accounts.filter((account) => !owed(account)) },
    { name: 'Debts', tone: 'warm' as const, sign: -1, rows: accounts.filter(owed) },
  ].map((section) => ({
    ...section,
    groups: [...new Set([...Object.keys(settings.kinds), ...section.rows.map(({ type }) => type)])]
      .map((type) => ({ type, rows: section.rows.filter((account) => account.type === type) }))
      .filter(({ rows }) => rows.length),
  }))

export const pieces = (accounts: Held[]): Part[] =>
  split(accounts).flatMap(({ tone, sign, groups }) => groups.map(({ type, rows }, fill) => ({ value: `category:${type}`, label: settings.kinds[type]?.label ?? type, amount: Math.max(sum(rows) * sign, 0), fill, tone })))

export const opened = (holdings: Holding[]) => (account: Account): Account[] => {
  const mine = account.amount ? holdings.filter((holding) => holding.account === account.id) : []
  const rest = account.amount - sum(mine)
  return mine.length
    ? [
        ...mine.toSorted((a, b) => Number(a.held === null) - Number(b.held === null)).map((holding) => ({
          ...account,
          ...holding,
          id: `${account.id} ${holding.security}`,
          bundle: holding.security,
          institution: null,
          place: account.name,
          face: account.image,
        })),
        ...(rest >= 1 ? [{ ...account, institution: null, image: null, name: 'Not listed', amount: rest, bundle: account.id }] : []),
      ]
    : [account]
}

export const count = (rows: Account[]) => rows.reduce((total, { held }) => total + (held ?? 0), 0)

export const owned = (rows: Account[]) => `${quantity.format(count(rows))} ${rows[0]?.ticker ?? 'shares'}`

export const things = (rows: Account[]) =>
  [...Map.groupBy(rows, ({ id, bundle, held, security }) => (security || held !== null ? bundle : id))].map(([key, rows]) => ({ key, rows, name: rows[0]!.name, image: rows[0]!.image, amount: Math.abs(sum(rows)) }))
