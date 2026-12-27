import { pass } from '@salad/auth/client'
import { hc } from 'hono/client'
import type { Api } from './api'

export const { api } = hc<Api>('/', { headers: async () => ({ authorization: `Bearer ${await pass()}` }) })
