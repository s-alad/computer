import { createAuthClient } from 'better-auth/react'
import { passkeyClient } from '@better-auth/passkey/client'
import { url } from './url'

export const authClient = createAuthClient({ baseURL: url, plugins: [passkeyClient()] })

export const github = () => {
  const page = `${location.origin}${location.pathname}`
  return authClient.signIn.social({ provider: 'github', callbackURL: page, errorCallbackURL: page })
}

export const pass = () =>
  fetch(`${url}/api/pass`, { credentials: 'include' })
    .then((res) => res.json() as Promise<{ token: string }>)
    .then(({ token }) => token)
