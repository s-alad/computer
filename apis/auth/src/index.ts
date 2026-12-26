import { serve } from '@hono/node-server'
import { Hono } from 'hono'
import { cors } from 'hono/cors'
import { auth, trustedOrigins } from './auth'

const app = new Hono()
app.use('/api/*', cors({ origin: trustedOrigins, credentials: true }))
app.get('/api/pass', async (c) => {
  const origin = c.req.header('origin')
  const session = await auth.api.getSession({ headers: c.req.raw.headers })
  if (!session || !origin || !trustedOrigins.includes(origin)) return c.body(null, 401)
  return c.json(await auth.api.signJWT({ body: { payload: { sub: session.user.id, aud: origin } } }))
})
app.all('/api/auth/*', (c) => auth.handler(c.req.raw))

serve({ fetch: app.fetch, port: 3001 }, (info) => {
  console.log(`auth on :${info.port}`)
})
