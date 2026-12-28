import { getRouteApi } from '@salad/state/router'
import { useSyncExternalStore } from 'react'
import { frame, neighbor, shift, single, titled, today, type Span } from './dates'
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
  const now = today()
  const { span = settings.span, at: asked = now } = route.useSearch()
  const held = (day: string) => [since ?? '', day, now].toSorted()[1]!
  const at = held(asked)
  const [rolling, roll] = useKept('rolling')
  const go = useGo()
  const { from, to } = frame(span, at, since ?? now, rolling)
  const day = single(span) ? at : undefined
  const stretch = (at: string) => (day ? { from: at, to: at } : frame(span, at, at, rolling))
  const step = (by: number, open: boolean) => {
    const near = shift(span, at, by)
    if (!near) return
    const next = open ? held(near) : near
    return { name: neighbor(stretch(next), stretch(at)), go: open ? () => go({ at: next }) : undefined }
  }
  const prior = shift(span, at, -1, true)
  return {
    span,
    rolling,
    roll,
    now,
    from,
    to,
    day,
    before: prior ? frame(span, prior, prior, rolling) : undefined,
    pick: (span: Span) => go({ span, at: undefined }),
    dates: {
      name: titled(day ? { from: day, to: day } : { from, to }),
      earlier: step(-1, (day ?? from) > (since ?? now)),
      later: step(1, (day ?? to) < now),
    },
  }
}
