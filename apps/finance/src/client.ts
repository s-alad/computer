import { authClient, pass } from '@salad/auth/client'
import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@salad/state/query'
import { saved as done, toast } from '@salad/ui/toast'
import { DetailedError, hc, parseResponse } from 'hono/client'
import type { Api } from './api'
import type { Joined } from './flows'
import kinds from './kinds.json'
import { settings } from './settings'

export const { api } = hc<Api>('/', { headers: async () => ({ authorization: `Bearer ${await pass()}` }) })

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

export function useHistory() {
  const { timeZone: zone } = Intl.DateTimeFormat().resolvedOptions()
  return useStored(() => parseResponse(api.history.$get({ query: { zone } })), 'history')
}

export const useCharges = (from: string, to: string) => useStored(() => parseResponse(api.charges.$get({ query: { from, to } })), 'charges', from, to)

export const useStreams = () => useStored(() => parseResponse(api.streams.$get()), 'streams')

export const useTargets = () => useStored(() => parseResponse(api.targets.$get()), 'targets')

const known = Object.entries(kinds).flatMap(([category, list]) => list.map((kind) => ({ category, kind })))

export const useCategories = () => useStored(async () => [...known, ...(await parseResponse(api.categories.$get()))], 'categories')

export const answer = (rows: Joined[], linked: boolean | null) => () =>
  parseResponse(api.pairs.$put({ json: { pairs: rows.map(({ id, other }) => ({ source: id, target: other.id })), linked } }))

export const partner = (rows: Pick<Joined, 'id'>[], other: string | null) => () => parseResponse(api.charges.$put({ json: { of: rows.map(({ id }) => id), other } }))

export function useSave<Input = void>(mutationFn: (input: Input) => Promise<unknown>, close: () => void) {
  const queries = useQueryClient()
  return useMutation({
    mutationFn,
    onSuccess: async () => {
      await queries.invalidateQueries({ queryKey: ['stored'] })
      close()
    },
    onError: (error) => toast(error instanceof DetailedError && error.statusCode === 409 ? settings.notes.twice : undefined),
  })
}

type Run = () => Promise<unknown>

export function useEdit(close = () => {}) {
  const save = useSave((run: Run) => run(), () => {})
  return (run: Run, undo: Run, note?: () => string) =>
    save.mutateAsync(run).then(
      () => {
        close()
        done(() => save.mutate(undo), note?.())
      },
      () => {},
    )
}
