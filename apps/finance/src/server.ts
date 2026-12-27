import { serve } from '@hono/node-server'
import { serveStatic } from '@hono/node-server/serve-static'
import { fail } from '@salad/log/server'
import { Hono } from 'hono'
import api from './api'

const app = new Hono()
  .route('/', api)
  .use(serveStatic({ root: './dist' }))
  .get('*', serveStatic({ path: './dist/index.html' }))
  .onError(fail)

serve({ fetch: app.fetch, port: Number(process.env['PORT']) })
