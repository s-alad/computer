import { getRouteApi } from '@salad/state/router'
import { useState } from 'react'
import { cells, frame, monthly, neighbor, shift, single, titled, today, type Span } from './dates'
import { settings } from './settings'

export const route = getRouteApi('/{-$lens}')

export function useGo() {
  const navigate = route.useNavigate()
  return (change: ReturnType<typeof route.useSearch>) => navigate({ search: (old) => ({ ...old, ...change }), resetScroll: false })
}

export function usePeriod(since?: string | null) {
  const now = today()
  const { span = settings.span, at: asked = now } = route.useSearch()
  const held = (day: string) => [since ?? '', day, now].toSorted()[1]!
  const at = held(asked)
  const [calendar, setCalendar] = useState(localStorage.getItem('calendar') === 'true')
  const go = useGo()
  const { from, to } = frame(span, at, since ?? now)
  const day = single(span) ? at : undefined
  const stretch = (at: string) => (day ? { from: at, to: at } : frame(span, at))
  const step = (by: number, open: boolean) => {
    const near = shift(span, at, by)
    if (!near) return
    const next = open ? held(near) : near
    return { name: neighbor(stretch(next), stretch(at)), go: open ? () => go({ at: next }) : undefined }
  }
  const grid = cells(from, to)
  const daily = grid[0]!.length === now.length
  const leap = (key: string) => go({ span: settings.span, at: monthly(key).to })
  const prior = shift(span, at, -1, true)
  return {
    span,
    calendar,
    show: (picture: string) => {
      localStorage.setItem('calendar', String(picture === 'calendar'))
      setCalendar(picture === 'calendar')
    },
    now,
    from,
    to,
    day,
    grid,
    daily,
    before: prior ? frame(span, prior) : undefined,
    turn: (span: Span) => go({ span, at: undefined }),
    leap,
    pick: day ? (key: string) => go({ at: key }) : daily ? undefined : leap,
    dates: {
      name: titled(day ? { from: day, to: day } : { from, to }),
      earlier: step(-1, (day ?? from) > (since ?? now)),
      later: step(1, (day ?? to) < now),
    },
  }
}
