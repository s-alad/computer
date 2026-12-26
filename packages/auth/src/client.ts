import { createAuthClient } from 'better-auth/react'
import { passkeyClient } from '@better-auth/passkey/client'

export const authClient = createAuthClient({
  baseURL: import.meta.env.DEV ? 'http://auth.salad.localhost:3001' : 'https://auth.salad.computer',
  plugins: [passkeyClient()],
})
