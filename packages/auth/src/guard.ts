import { jwk } from 'hono/jwk'

const auth = process.env['AUTH_URL']!

export const guard = jwk({
  jwks_uri: `${auth}/api/auth/jwks`,
  alg: ['EdDSA'],
  verification: { iss: auth, aud: process.env['ORIGIN']! },
})
