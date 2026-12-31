import type { Asset } from './panel'
import type { Part } from './filters'
import { sum } from './flows'
import { settings } from './settings'

type Held = Pick<Asset, 'type' | 'amount'>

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
