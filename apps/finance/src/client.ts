import { pass } from '@salad/auth/client'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { hc } from 'hono/client'
import type { Api } from './api'

export const { api } = hc<Api>('/', { headers: async () => ({ authorization: `Bearer ${await pass()}` }) })

export function useSave(mutationFn: () => Promise<unknown>, close: () => void) {
  const queries = useQueryClient()
  return useMutation({
    mutationFn,
    onSuccess: async () => {
      await queries.invalidateQueries({ queryKey: ['accounts'] })
      close()
    },
  })
}
