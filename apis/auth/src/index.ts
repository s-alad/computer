import { serve } from '@hono/node-server'
import { fail, intake, log, logger, requests } from '@salad/log/server'
import { Hono } from 'hono'
import { cors } from 'hono/cors'
import { auth, trustedOrigins } from './auth'

const app = new Hono()
app.use('/api/*', cors({ origin: trustedOrigins, credentials: true }))
app.use(requests)
app.get('/api/pass', async (c) => {
  const origin = c.req.header('origin')
  const session = await auth.api.getSession({ headers: c.req.raw.headers })
  if (!session || !origin || !trustedOrigins.includes(origin)) return c.body(null, 401)
  logger().set({ userId: session.user.id })
  return c.json(await auth.api.signJWT({ body: { payload: { sub: session.user.id, aud: origin } } }))
})
app.use('/api/log', async (c, next) => {
  const session = await auth.api.getSession({ headers: c.req.raw.headers })
  if (session) logger().set({ userId: session.user.id })
  await next()
})
app.route('/api/log', intake)
app.all('/api/auth/*', (c) => auth.handler(c.req.raw))
app.onError(fail)

serve({ fetch: app.fetch, port: 3001 }, (info) => log.info({ message: `auth on :${info.port}` }))
