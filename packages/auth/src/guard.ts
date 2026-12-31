import { getJwks } from 'better-auth/oauth2'
import { jwk } from 'hono/jwk'
import type { JwtVariables } from 'hono/jwt'

export type Signed = { Variables: JwtVariables<{ sub: string }> }

const auth = process.env['BETTER_AUTH_URL']!

export const guard = jwk({
  keys: async (c) => (await getJwks(c.req.header('authorization')!.split(' ')[1]!, { jwksFetch: `${auth}/api/auth/jwks` })).keys,
  alg: ['EdDSA'],
  verification: { iss: auth, aud: process.env['ORIGIN']! },
})
