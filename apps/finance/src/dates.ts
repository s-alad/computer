import { settings } from './settings'

declare global {
  namespace Intl {
    interface Locale {
      getWeekInfo(): { firstDay: number }
    }
  }
}

export type Span = keyof typeof settings.spans
type Unit = 'day' | 'month'

const table: Record<Span, { step?: readonly [number, Unit]; shown?: readonly [number, Unit]; start?: string }> = settings.spans

export const spans = Object.keys(table).map((name) => [name, name]) as [string, Span][]

const iso = (date: Date) => date.toISOString().slice(0, 10)

const week = new Intl.Locale(navigator.language).getWeekInfo().firstDay % 7

export const today = () => iso(new Date(Date.now() - new Date().getTimezoneOffset() * 60_000))

export function move(day: string, by: number, unit: Unit) {
  const date = new Date(day)
  if (unit === 'day') return iso(new Date(date.setUTCDate(date.getUTCDate() + by)))
  const end = new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth() + by + 1, 0))
  return iso(new Date(end.setUTCDate(Math.min(date.getUTCDate(), end.getUTCDate()))))
}

const first = (day: string) => `${day.slice(0, 7)}-01`

export const monthly = (day: string) => ({ from: first(day), to: move(move(first(day), 1, 'month'), -1, 'day') })

const weekly = (day: string) => {
  const from = move(day, -((new Date(day).getUTCDay() - week + 7) % 7), 'day')
  return { from, to: move(from, 6, 'day') }
}

export function frame(span: Span, at: string, since = at, rolling = false) {
  const { step, shown = step, start } = table[span]
  if (!shown) return { from: first(since), to: monthly(today()).to }
  if (rolling && !start) return { from: move(move(at, -shown[0], shown[1]), 1, 'day'), to: at }
  if (shown[1] === 'day') return weekly(at)
  return { from: start ? `${at.slice(0, 4)}-01-01` : move(first(at), 1 - shown[0], 'month'), to: monthly(at).to }
}

export const shift = (span: Span, at: string, by: number, whole = false) => {
  const { step, shown = step } = table[span]
  const [count, unit] = (whole ? shown : step) ?? []
  return count && unit && move(at, by * count, unit)
}

export const single = (span: Span) => Boolean(table[span].shown)

export const days = (from: string, to: string) =>
  Array.from({ length: (Date.parse(to) - Date.parse(from)) / 86_400_000 + 1 }, (_, index) => move(from, index, 'day'))

const months = (from: string, to: string) =>
  Array.from({ length: (Number(to.slice(0, 4)) - Number(from.slice(0, 4))) * 12 + Number(to.slice(5, 7)) - Number(from.slice(5, 7)) + 1 }, (_, index) =>
    move(first(from), index, 'month').slice(0, 7),
  )

export const slots = (from: string, to: string) => (days(from, to).length > settings.fine.bars ? months(from, to) : days(from, to))

export const cells = (from: string, to: string) =>
  days(from, to).length > settings.fine.cells ? months(from, to) : days(weekly(from).from, weekly(to).to)

export function marks(keys: string[]) {
  const { labels, cells, week } = settings.fine
  if (keys[0]?.length !== today().length) return keys.flatMap((key, index) => (index % Math.ceil(keys.length / labels) ? [] : [{ index, label: month(`${key}-01`) }]))
  if (keys.length <= week) return keys.map((key, index) => ({ index, label: weekday(key) }))
  if (keys.length <= cells) return keys.flatMap((key, index) => (index % week ? [] : [{ index, label: number(key) }]))
  return keys.flatMap((key, index) => (key.endsWith('-01') ? [{ index, label: month(key) }] : []))
}

export const dues = (next: string | null, to: string, every: readonly [number, Unit] | undefined, turn = 0): string[] => {
  const day = next && every ? move(next, turn * every[0], every[1]) : next
  if (!day || day > to) return []
  return every ? [day, ...dues(next, to, every, turn + 1)] : [day]
}

const relative = new Intl.RelativeTimeFormat(undefined, { style: 'narrow' })

export const ago = (time: number) => {
  if (!Number.isFinite(time)) return ''
  const minutes = Math.round((time - Date.now()) / 60000)
  if (minutes > -60) return relative.format(minutes, 'minute')
  return minutes > -1440 ? relative.format(Math.round(minutes / 60), 'hour') : relative.format(Math.round(minutes / 1440), 'day')
}

const part = (options: Intl.DateTimeFormatOptions) => {
  const format = new Intl.DateTimeFormat(undefined, { ...options, timeZone: 'UTC' })
  return (day: string) => format.format(new Date(day))
}

const date = new Intl.DateTimeFormat(undefined, { day: 'numeric', month: 'short', timeZone: 'UTC' })

export const short = (day: string) => {
  const parts = date.formatToParts(new Date(day))
  return ['day', 'month'].map((type) => parts.find((part) => part.type === type)?.value).join(' ')
}

export const dated = (day: string, other: string) => (day.slice(0, 4) === other.slice(0, 4) ? short(day) : `${short(day)} ${day.slice(0, 4)}`)

export type Range = { from: string; to: string }

const whole = ({ from, to }: Range) => from === monthly(from).from && to === monthly(from).to

export const named = (range: Range) => (whole(range) ? month(range.from) : short(range.from))

export const neighbor = (range: Range, beside: Range) => {
  if (whole(range)) return long(range.from)
  return short(range.from) === short(beside.from) ? dated(range.from, beside.from) : short(range.from)
}

export const titled = (range: Range, { from, to }: Range = range) => {
  if (whole(range)) return full(range.from)
  return from === to ? `${weekday(from)} ${short(from)}` : `${dated(from, to)} to ${dated(to, from)}`
}

export const weekday = part({ weekday: 'short' })
export const month = part({ month: 'short' })
const long = part({ month: 'long' })
const full = part({ month: 'long', year: 'numeric' })
export const number = part({ day: 'numeric' })
