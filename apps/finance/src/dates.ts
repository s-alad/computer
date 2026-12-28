import { settings } from './settings'

declare global {
  namespace Intl {
    interface Locale {
      getWeekInfo(): { firstDay: number }
    }
  }
}

export type Period = (typeof settings.periods)[keyof typeof settings.periods]
type Unit = 'day' | 'month'

const iso = (date: Date) => date.toISOString().slice(0, 10)

const week = new Intl.Locale(navigator.language).getWeekInfo().firstDay % 7

export const today = () => iso(new Date(Date.now() - new Date().getTimezoneOffset() * 60_000))

export function move(day: string, by: number, unit: Unit) {
  const date = new Date(day)
  if (unit === 'day') return iso(new Date(date.setUTCDate(date.getUTCDate() + by)))
  const end = new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth() + by + 1, 0))
  return iso(new Date(end.setUTCDate(Math.min(date.getUTCDate(), end.getUTCDate()))))
}

export function frame(period: Period, at: string) {
  const [count, unit] = settings.spans[period]
  const from = {
    week: move(at, -((new Date(at).getUTCDay() - week + 7) % 7), 'day'),
    month: `${at.slice(0, 7)}-01`,
    year: `${at.slice(0, 4)}-01-01`,
  }[period]
  return { from, to: move(move(from, count, unit), -1, 'day') }
}

export const days = (from: string, to: string) =>
  Array.from({ length: (Date.parse(to) - Date.parse(from)) / 86_400_000 + 1 }, (_, index) => move(from, index, 'day'))

export const slots = (period: Period, from: string, to: string) =>
  period === 'year' ? Array.from({ length: 12 }, (_, index) => move(from, index, 'month').slice(0, 7)) : days(from, to)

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

export const weekday = part({ weekday: 'short' })
export const month = part({ month: 'short' })
export const year = part({ year: 'numeric' })
export const number = part({ day: 'numeric' })
