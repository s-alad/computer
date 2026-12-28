import { getRouteApi } from '@salad/state/router'
import { useSyncExternalStore } from 'react'
import { frame, shift, today, type Span } from './dates'
import { settings } from './settings'

export const route = getRouteApi('/{-$lens}')

export function useGo() {
  const navigate = route.useNavigate()
  return (change: ReturnType<typeof route.useSearch>) => navigate({ search: (old) => ({ ...old, ...change }), resetScroll: false })
}

const heard = new Set<() => void>()
const hear = (notify: () => void) => {
  heard.add(notify)
  return () => void heard.delete(notify)
}

function useKept(name: string) {
  const on = useSyncExternalStore(hear, () => localStorage.getItem(name) === 'true')
  const keep = (next: boolean) => {
    localStorage.setItem(name, String(next))
    heard.forEach((notify) => notify())
  }
  return [on, keep] as const
}

export function useCalendar() {
  const [calendar, keep] = useKept('calendar')
  return [calendar, (picture: string) => keep(picture === 'calendar')] as const
}

export function usePeriod(since?: string | null) {
  const { span = settings.span, at = today() } = route.useSearch()
  const [rolling, roll] = useKept('rolling')
  const go = useGo()
  const now = today()
  const { from, to } = frame(span, at, since ?? now, rolling)
  const back = shift(span, at, -1)
  return {
    span,
    rolling,
    roll,
    now,
    from,
    to,
    before: back ? frame(span, back, back, rolling) : undefined,
    pick: (span: Span) => go({ span }),
    earlier: back && from > (since ?? now) ? () => go({ at: back }) : undefined,
    later: back && to < now ? () => go({ at: shift(span, at, 1) }) : undefined,
  }
}
