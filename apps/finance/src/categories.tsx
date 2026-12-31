import type { ReactNode } from 'react'
import { has, lit, type Part } from './filters'
import { bunch, label, owed, type Charge, type Kind, type Sort } from './flows'
import type { Fold } from './fold'
import { Group, Subgroup } from './list'

export const Cards = <Row extends Pick<Charge, 'card' | 'account' | 'amount'>>({ kind, rows, parts, on, fold, children }: { kind: Kind; rows: Row[]; parts: Part[]; on: string[]; fold: Fold; children: (rows: Row[]) => ReactNode }) =>
  bunch(rows, ({ card }) => card).map(({ key, rows, amount }, index, { length }) => {
    const value = `card:${key}`
    const chosen = lit(on, value)
    return (
      <Group
        key={key}
        name={rows[0]!.account}
        amount={amount}
        {...(!kind.closed && { fill: parts.find((part) => part.value === value)?.fill ?? index })}
        tone={kind.swatch}
        share={kind.key === 'out' && amount > 0 && amount / owed(parts)}
        on={has(on, 'card') ? chosen : undefined}
        {...fold(`${kind.key} ${key}`, chosen || length === 1)}
      >
        {children(rows)}
      </Group>
    )
  })

export const Categories = <Row extends Sort & { amount: number }>({
  kind,
  rows,
  parts,
  on,
  fold,
  note,
  children,
}: {
  kind: Kind
  rows: Row[]
  parts: Part[]
  on: string[]
  fold: Fold
  note?: (key: string) => ReactNode
  children: (rows: Row[]) => ReactNode
}) =>
  bunch(rows, (row) => row.category).map(({ key, rows, amount }, index, { length }) => {
    const top = kind.key === 'out'
    const value = `category:${key}`
    const chosen = lit(on, value)
    return (
      <Group
        key={key}
        name={label(key)}
        amount={amount}
        {...(!kind.closed && { fill: top ? parts.find((part) => part.value === value)!.fill : index })}
        tone={kind.swatch}
        share={top && amount > 0 && amount / owed(parts)}
        note={top && note?.(key)}
        on={has(on, 'category') ? chosen : undefined}
        {...fold(`${kind.key} ${key}`, kind.closed || chosen || length === 1)}
      >
        {bunch(rows, (row) => row.kind).map(({ key: name, rows, amount }, _, { length }) => (
          <Subgroup key={name} name={label(name)} amount={amount} tone={kind.row} {...fold(`${kind.key} ${key} ${name}`, length === 1)}>
            {children(rows)}
          </Subgroup>
        ))}
      </Group>
    )
  })
