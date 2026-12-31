import { authClient, pass } from '@salad/auth/client'
import { log } from '@salad/log/client'
import { keepPreviousData, MutationCache, QueryCache, QueryClient, useMutation, useQuery } from '@salad/state/query'
import { saved as done, toast } from '@salad/ui/toast'
import { DetailedError, hc, parseResponse } from 'hono/client'
import type { Api } from './api'
import type { Joined } from './flows'
import kinds from './kinds.json'
import { settings } from './settings'

const report = (error: Error) => log.error({ action: 'query', message: error.message, error })

export const queries = new QueryClient({
  queryCache: new QueryCache({ onError: report }),
  mutationCache: new MutationCache({ onError: report }),
  defaultOptions: { queries: { staleTime: Infinity } },
})

const token = () => queries.fetchQuery({ queryKey: ['pass'], queryFn: pass, staleTime: settings.pass, gcTime: settings.pass })

export const { api } = hc<Api>('/', { headers: async () => ({ authorization: `Bearer ${await token()}` }) })

export const branded = (site: string) => `${settings.logo.url}/${site}?token=${settings.logo.token}`

export const saved = (image: string) => `/api/images/${image}`

const useUser = () => authClient.useSession().data?.user.id

export const useFresh = () => useQuery({ queryKey: ['fresh', useUser()], queryFn: () => parseResponse(api.refresh.$post()), refetchOnWindowFocus: 'always' })

function useStored<Data>(read: () => Promise<Data>, ...keys: string[]) {
  const user = useUser()
  const fresh = useFresh()
  return useQuery({ queryKey: ['stored', user, fresh.dataUpdatedAt, ...keys], queryFn: read, placeholderData: keepPreviousData })
}

export const useAccounts = () => useStored(() => parseResponse(api.accounts.$get()), 'accounts')

export const useHoldings = () => useStored(() => parseResponse(api.holdings.$get()), 'holdings')

export function useHistory() {
  const { timeZone: zone } = Intl.DateTimeFormat().resolvedOptions()
  return useStored(() => parseResponse(api.history.$get({ query: { zone } })), 'history')
}

export const useTerms = () => useStored(() => parseResponse(api.terms.$get()), 'terms')

export const useCharges = () => useStored(() => parseResponse(api.charges.$get()), 'charges')

export const useStreams = () => useStored(() => parseResponse(api.streams.$get()), 'streams')

export const useTargets = () => useStored(() => parseResponse(api.targets.$get()), 'targets')

const known = Object.entries(kinds).flatMap(([category, list]) => list.map((kind) => ({ category, kind })))

export const useCategories = () => useStored(async () => [...known, ...(await parseResponse(api.categories.$get()))], 'categories')

export const answer = (rows: Joined[], linked: boolean | null) => () =>
  parseResponse(api.pairs.$put({ json: { pairs: rows.map(({ id, other }) => ({ source: id, target: other.id })), linked } }))

export const partner = (rows: Pick<Joined, 'id'>[], other: string | null) => () => parseResponse(api.charges.$put({ json: { of: rows.map(({ id }) => id), other } }))

export function useSave<Input = void>(mutationFn: (input: Input) => Promise<unknown>, close: () => void) {
  return useMutation({
    mutationFn,
    onSuccess: async () => {
      await queries.invalidateQueries({ queryKey: ['stored'] })
      close()
    },
    onError: (error) => toast(error instanceof DetailedError && error.statusCode === 409 ? settings.notes.twice : undefined),
  })
}

export function useEdit(close = () => {}) {
  const save = useSave((run: () => Promise<unknown>) => run(), () => {})
  return <Old>(run: () => Promise<Old>, undo: (old: Old) => Promise<unknown>, note?: (old: Old) => string) =>
    save.mutateAsync(run).then(
      (old) => {
        close()
        done(() => save.mutate(() => undo(old as Old)), note?.(old as Old))
      },
      () => {},
    )
}
