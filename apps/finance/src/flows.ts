import type { useCharges, useStreams } from './client'
import { dues } from './dates'
import { settings } from './settings'

export type Charge = NonNullable<ReturnType<typeof useCharges>['data']>[number]
export type Joined = Charge & { other: NonNullable<Charge['other']> }
export type Sort = Pick<Charge, 'category' | 'kind'>
export type Bill = ReturnType<typeof bills>['paid'][number]
export type Stream = NonNullable<ReturnType<typeof useStreams>['data']>[number]
export type Paid = Pick<Charge, 'day' | 'memo' | 'name' | 'bank' | 'account' | 'mask' | 'amount'> & { pending?: boolean }

export const kinds = [
  { name: 'Out', key: 'out', swatch: 'ink', word: 'charges', row: 'soft', charge: 'soft', closed: false },
  { name: 'In', key: 'in', swatch: 'accent', word: 'deposits', row: 'soft', charge: 'accent', closed: false },
  { name: 'Not counted', key: 'moved', swatch: 'quiet', word: 'charges', row: 'quiet', charge: 'quiet', closed: true },
] as const

export type Kind = (typeof kinds)[number]

type Sized = { amount: number }

export const sum = (rows: Sized[]) => rows.reduce((total, { amount }) => total + amount, 0)

export const running = (amounts: number[]) => amounts.reduce<number[]>((sums, amount) => [...sums, (sums.at(-1) ?? 0) + amount], [])

export const scale = (amounts: number[]) => {
  const sizes = amounts.filter((amount) => amount > 0)
  const low = Math.min(...sizes)
  const span = Math.log(Math.max(...sizes) / low)
  return (amount: number) => (span ? Math.log(amount / low) / span : 1)
}

export const each = (rows: (Sized & { day: string })[], keys: string[]) => keys.map((key) => sum(rows.filter(({ day }) => day.startsWith(key))))

export const bunch = <Row extends Sized>(rows: Row[], key: (row: Row) => string) =>
  [...rows.reduce((groups, row) => groups.set(key(row), [...(groups.get(key(row)) ?? []), row]), new Map<string, Row[]>())]
    .map(([key, rows]) => ({ key, rows, amount: sum(rows) }))
    .toSorted((a, b) => b.amount - a.amount)

export const joined = (rows: Charge[], linked: boolean) => rows.filter((row): row is Joined => row.other?.linked === linked)

export const label = (name: string) => name.replaceAll('_', ' ')

export const code = (text: string) => text.toUpperCase().replaceAll('&', ' AND ').replaceAll(/[\s-]+/g, '_')

export const moved = (category: string) => settings.uncounted.categories.some((name) => name === category)

export function piles(rows: Charge[]) {
  const runs = rows
    .toSorted((a, b) => a.amount - b.amount)
    .reduce<Charge[][]>((runs, row) => {
      const last = runs.at(-1)
      return last && row.amount <= last.at(-1)!.amount * settings.near ? [...runs.slice(0, -1), [...last, row]] : [...runs, [row]]
    }, [])
  const similar = runs.flatMap((run) => {
    const same = run.map(({ amount }) => run.filter((row) => row.amount === amount)).toSorted((a, b) => b.length - a.length)[0]!
    if (same.length > run.length / 2) return same.length > 1 ? [same] : []
    return run.length > 2 ? [run] : []
  })
  return similar.map((pile) => rows.filter((row) => pile.includes(row))).toSorted((a, b) => rows.indexOf(a[0]!) - rows.indexOf(b[0]!))
}

export const sentence = (name: string) => label(name).charAt(0) + label(name).slice(1).toLowerCase()

export function sides(rows: Charge[]) {
  const counted = rows.filter(({ counted }) => counted)
  return {
    out: counted.filter(({ category }) => category !== settings.income),
    in: counted.filter(({ category }) => category === settings.income).map((row) => ({ ...row, amount: -row.amount })),
    moved: rows.filter(({ counted }) => !counted).map((row) => ({ ...row, amount: Math.abs(row.amount) })),
  }
}

export function bills(streams: Stream[], from: string, to: string) {
  const live = streams.filter(({ hidden, counted }) => counted && !hidden)
  const bill = (stream: Stream, day: string, amount: number, due = false) => ({ stream, day, amount, due, category: stream.category, kind: stream.kind })
  return {
    paid: live.flatMap((stream) => stream.paid.filter(({ day }) => day >= from && day <= to).map(({ day, amount }) => bill(stream, day, amount))),
    due: live.flatMap((stream) => dues(stream.next, to, settings.every[stream.frequency]).map((day) => bill(stream, day, stream.last, true))),
    moved: streams.filter((stream) => !live.includes(stream)).map((stream) => bill(stream, stream.paid[0]!.day, Math.abs(stream.last))),
  }
}

export const owed = (rows: Sized[]) => sum(rows.filter(({ amount }) => amount > 0))
