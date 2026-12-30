import type { ReactNode } from 'react'
import { bunch, label, sum, type Kind, type Sort } from './flows'
import type { Fold } from './fold'
import { Bar, Group, Nest, Subgroup } from './list'

type Part = { key: string; amount: number }

export const Split = ({ parts, category, focus }: { parts: Part[]; category: string | undefined; focus: (key: string) => void }) =>
  parts.filter(({ amount }) => amount > 0).length > 1 && (
    <Bar parts={parts.map(({ key, amount }, fill) => ({ key, label: label(key), size: amount, fill, faded: Boolean(category) && key !== category }))} pick={focus} />
  )

export const Categories = <Row extends Sort & { amount: number }>({
  kind,
  rows,
  parts,
  category,
  few = false,
  fold,
  note,
  children,
}: {
  kind: Kind
  rows: Row[]
  parts: Part[]
  category: string | undefined
  few?: boolean
  fold: Fold
  note?: (key: string) => ReactNode
  children: (rows: Row[]) => ReactNode
}) =>
  bunch(rows, (row) => row.category).map(({ key, rows, amount }, index, { length }) => {
    const top = kind.key === 'out'
    const lit = top && key === category
    return (
      <Group
        key={key}
        name={label(key)}
        amount={amount}
        {...(!kind.closed && { fill: top ? parts.findIndex((part) => part.key === key) : index })}
        tone={kind.swatch}
        share={top && amount > 0 && amount / sum(parts)}
        note={top && note?.(key)}
        on={top && category ? lit : undefined}
        {...fold(`${kind.key} ${key}`, kind.closed || lit || length === 1)}
      >
        <Nest>
          {bunch(rows, (row) => row.kind).map(({ key: name, rows, amount }, _, { length }) => (
            <Subgroup key={name} name={label(name)} amount={amount} tone={kind.row} {...fold(`${kind.key} ${key} ${name}`, few || length === 1)}>
              {children(rows)}
            </Subgroup>
          ))}
        </Nest>
      </Group>
    )
  })
