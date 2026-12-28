import type { useCharges, useStreams } from './client'
import { dues } from './dates'
import { settings } from './settings'

export type Charge = NonNullable<ReturnType<typeof useCharges>['data']>[number]
export type Stream = NonNullable<ReturnType<typeof useStreams>['data']>[number]
export type Paid = Pick<Charge, 'day' | 'memo' | 'name' | 'bank' | 'account' | 'mask' | 'amount'> & { pending?: boolean }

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

export const label = (name: string) => name.replaceAll('_', ' ')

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
  const live = streams.filter(({ hidden }) => !hidden)
  return {
    paid: live.flatMap((stream) => stream.paid.filter(({ day }) => day >= from && day <= to).map(({ day, amount }) => ({ stream, day, amount }))),
    due: live.flatMap((stream) => dues(stream.next, to, settings.every[stream.frequency]).map((day) => ({ stream, day, amount: stream.last }))),
  }
}

export const owed = (rows: Sized[]) => sum(rows.filter(({ amount }) => amount > 0))
