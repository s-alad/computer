import { createAuthClient } from 'better-auth/react'
import { passkeyClient } from '@better-auth/passkey/client'

const url = import.meta.env.DEV ? 'http://auth.salad.localhost:3001' : 'https://auth.salad.computer'

export const authClient = createAuthClient({ baseURL: url, plugins: [passkeyClient()] })

export async function enter() {
  const res = await authClient.signIn.passkey()
  if (res?.error) await authClient.passkey.addPasskey({ createSession: true })
}

export const pass = () =>
  fetch(`${url}/api/pass`, { credentials: 'include' })
    .then((res) => res.json() as Promise<{ token: string }>)
    .then(({ token }) => token)
