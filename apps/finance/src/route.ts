import { getRouteApi } from '@salad/state/router'
import { useSyncExternalStore } from 'react'
import { cells, frame, monthly, neighbor, shift, single, titled, today, type Span } from './dates'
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

export function usePeriod(since?: string | null) {
  const now = today()
  const { span = settings.span, at: asked = now } = route.useSearch()
  const held = (day: string) => [since ?? '', day, now].toSorted()[1]!
  const at = held(asked)
  const [rolling, roll] = useKept('rolling')
  const [calendar, draw] = useKept('calendar')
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
  const grid = cells(from, to)
  const prior = shift(span, at, -1, true)
  return {
    span,
    rolling,
    roll,
    calendar,
    show: (picture: string) => draw(picture === 'calendar'),
    now,
    from,
    to,
    day,
    grid,
    daily: grid[0]!.length === now.length,
    before: prior ? frame(span, prior, prior, rolling) : undefined,
    turn: (span: Span) => go({ span, at: undefined }),
    leap: (key: string) => go({ span: settings.span, at: monthly(key).to }),
    dates: {
      name: titled(day ? { from: day, to: day } : { from, to }),
      earlier: step(-1, (day ?? from) > (since ?? now)),
      later: step(1, (day ?? to) < now),
    },
  }
}
