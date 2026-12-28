import { getRouteApi } from '@salad/state/router'
import { useState } from 'react'
import { frame, shift, today, type Span } from './dates'
import { settings } from './settings'

export const route = getRouteApi('/{-$lens}')

export function useGo() {
  const navigate = route.useNavigate()
  return (change: ReturnType<typeof route.useSearch>) => navigate({ search: (old) => ({ ...old, ...change }), resetScroll: false })
}

export function useCalendar() {
  const [calendar, setCalendar] = useState(localStorage.getItem('calendar') === 'true')
  const show = (picture: string) => {
    localStorage.setItem('calendar', String(picture === 'calendar'))
    setCalendar(picture === 'calendar')
  }
  return [calendar, show] as const
}

export function usePeriod(since?: string | null) {
  const { span = settings.span, at = today() } = route.useSearch()
  const go = useGo()
  const now = today()
  const { from, to } = frame(span, at, since ?? now)
  const back = shift(span, at, -1)
  return {
    span,
    now,
    from,
    to,
    before: back ? frame(span, back) : undefined,
    pick: (span: Span) => go({ span }),
    earlier: back && from > (since ?? now) ? () => go({ at: back }) : undefined,
    later: back && to < now ? () => go({ at: shift(span, at, 1) }) : undefined,
  }
}
