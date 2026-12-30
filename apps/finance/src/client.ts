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

export const useFresh = () => useQuery({ queryKey: ['fresh', useUser()], queryFn: () => parseResponse(api.refresh.$post()) })

function useStored<Data>(name: string, read: () => Promise<Data>, ...keys: string[]) {
  const user = useUser()
  const fresh = useFresh()
  return useQuery({ queryKey: [name, user, ...keys, fresh.dataUpdatedAt], queryFn: read, placeholderData: keepPreviousData })
}

export const useAccounts = () =>
  useStored('accounts', async () => (await parseResponse(api.accounts.$get())).map((row) => ({ ...row, amount: Number(row.amount) })))

export function useHistory() {
  const accounts = useAccounts()
  const { timeZone: zone } = Intl.DateTimeFormat().resolvedOptions()
  return useQuery({
    queryKey: ['history', useUser(), accounts.dataUpdatedAt],
    queryFn: async () => (await parseResponse(api.history.$get({ query: { zone } }))).map((row) => ({ ...row, amount: Number(row.amount) })),
    enabled: accounts.isSuccess,
    placeholderData: keepPreviousData,
  })
}

export const useCharges = (from: string, to: string) =>
  useStored('charges', async () => (await parseResponse(api.charges.$get({ query: { from, to } }))).map((row) => ({ ...row, amount: Number(row.amount), came: Number(row.amount) < 0 })), from, to)

export const useStreams = () =>
  useStored(
    'charges',
    async () => (await parseResponse(api.streams.$get())).map((row) => ({ ...row, last: Number(row.last), average: Number(row.average) })),
    'streams',
  )

export const useTargets = () =>
  useStored('targets', async () => {
    const { since, targets } = await parseResponse(api.targets.$get())
    return { since, targets: targets.map((row) => ({ ...row, amount: Number(row.amount) })) }
  })

const known = Object.entries(kinds).flatMap(([category, list]) => list.map((kind) => ({ category, kind })))

export const useCategories = () => useStored('charges', async () => [...known, ...(await parseResponse(api.categories.$get()))], 'categories')

export const answer = (rows: Joined[], linked: boolean | null) => () =>
  parseResponse(api.pairs.$put({ json: { pairs: rows.map(({ id, other }) => ({ source: id, target: other.id })), linked } }))

export const partner = (rows: Pick<Joined, 'id'>[], other: string | null) => () => parseResponse(api.charges.$put({ json: { of: rows.map(({ id }) => id), other } }))

export function useSave<Input = void>(mutationFn: (input: Input) => Promise<unknown>, close: () => void, name = 'accounts') {
  const queries = useQueryClient()
  return useMutation({
    mutationFn,
    onSuccess: async () => {
      await queries.invalidateQueries({ queryKey: [name] })
      close()
    },
    onError: (error) => toast(error instanceof DetailedError && error.statusCode === 409 ? settings.notes.twice : undefined),
  })
}

type Run = () => Promise<unknown>

export function useEdit(name?: string, close = () => {}) {
  const save = useSave((run: Run) => run(), () => {}, name)
  return (run: Run, undo: Run, note?: () => string) =>
    save.mutateAsync(run).then(
      () => {
        close()
        done(() => save.mutate(undo), note?.())
      },
      () => {},
    )
}
