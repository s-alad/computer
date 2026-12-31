import { bunch, label, type Charge } from './flows'
import type { Tone } from './list'
import { route, useGo } from './route'

export type Facts = Pick<Charge, 'category' | 'card' | 'group' | 'name' | 'account' | 'mask' | 'amount'> & Partial<Pick<Charge, 'kind' | 'bank' | 'image' | 'memo' | 'pending' | 'other'>>
export type Part = { value: string; label: string; amount: number; fill: number; tone?: Tone; inside?: Part[]; image?: string | null | undefined; mask?: string | null }
export type Named = Pick<Part, 'value' | 'label'> & Partial<Part>
export type Groups = { label: string; parts: Named[]; late?: boolean }[]
export type Axis = 'category' | 'card'

const path = ({ category, kind }: Facts) => (kind ? `${category}/${kind}` : category)

const nested = (one: string, other: string) => `${one}/`.startsWith(`${other}/`) || `${other}/`.startsWith(`${one}/`)

const tests: Record<string, (row: Facts, key: string) => boolean> = {
  category: (row, key) => `${path(row)}/`.startsWith(`${key}/`),
  card: ({ card }, key) => card === key,
  store: ({ group }, key) => group === key,
  over: ({ amount }, key) => Math.abs(amount) > Number(key),
  under: ({ amount }, key) => Math.abs(amount) < Number(key),
  text: (row, key) =>
    [row.name, row.memo, row.account, row.other?.account, row.mask, label(path(row)), Math.abs(row.amount).toFixed(2), row.pending && 'pending'].join(' ').toLowerCase().includes(key.toLowerCase()),
}

export const cut = (filter: string) => {
  const [by = '', ...key] = filter.split(':')
  return { by, key: key.join(':') }
}

const passes = (row: Facts, on: string[]) => [...Map.groupBy(on, (filter) => cut(filter).by)].every(([by, same]) => same.some((filter) => tests[by]?.(row, cut(filter).key)))

export const has = (on: string[], axis: string) => on.some((filter) => cut(filter).by === axis)

export const searched = (on: string[]) => on.some((filter) => !['category', 'card'].includes(cut(filter).by))

export const lit = (on: string[], value: string) => on.some((filter) => nested(filter, value))

export function narrow<Row extends Facts>(rows: Row[], on: string[], axis: Axis = 'category') {
  const loose = rows.filter((row) => passes(row, on.filter((filter) => cut(filter).by !== axis)))
  return {
    loose,
    kept: loose.filter((row) => passes(row, on)),
    shown: loose.filter((row) => passes(row, on) || !lit(on, `${axis}:${row[axis]}`)),
  }
}

export function facets(rows: Facts[], order = rows) {
  const parts = (by: string, key: (row: Facts) => string, part: (row: Facts) => Pick<Part, 'label' | 'image' | 'mask'>) => {
    const ranks = bunch(order, key).map(({ key }) => key)
    return bunch(rows, key).map(({ key, rows, amount }) => ({ value: `${by}:${key}`, amount, fill: ranks.indexOf(key), ...part(rows.find(({ image }) => image) ?? rows[0]!), rows }))
  }
  return {
    category: parts('category', ({ category }) => category, ({ category }) => ({ label: label(category) })).map(({ rows, ...part }) => ({
      ...part,
      inside: bunch(rows.filter(({ kind }) => kind), path).map(({ key, amount }, index) => ({ value: `category:${key}`, label: label(key.split('/')[1]!), amount, fill: part.fill + index })),
    })),
    card: parts('card', ({ card }) => card, ({ account, bank, mask }) => ({ label: account, image: bank, mask })),
    store: parts('store', ({ group }) => group, ({ name, image }) => ({ label: name, image })),
  }
}

export const listed = (rows: Facts[], all: Facts[], name: string): Groups => {
  const { category, card } = facets(rows)
  return [
    { label: 'Category', parts: category },
    { label: 'Card', parts: card },
    { label: 'Kind', parts: category.flatMap(({ inside }) => inside), late: true },
    { label: name, parts: facets(all).store, late: true },
  ]
}

export function useFilters() {
  const { on = [] } = route.useSearch()
  const go = useGo()
  const set = (on: string[]) => go({ on: on.length ? on : undefined })
  return {
    on,
    flip: (filter: string) => set(on.includes(filter) ? on.filter((other) => other !== filter) : [...on.filter((other) => !nested(other, filter)), filter]),
    only: (axis: Axis, filter?: string) => set([...on.filter((other) => cut(other).by !== axis), ...(filter ? [filter] : [])]),
  }
}
