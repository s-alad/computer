import { serve } from '@hono/node-server'
import { serveStatic } from '@hono/node-server/serve-static'
import { fail, log } from '@salad/log/server'
import { Cron } from 'croner'
import { Hono } from 'hono'
import api, { daily } from './api'
import { settings } from './settings'

const app = new Hono()
  .route('/', api)
  .use(serveStatic({ root: './dist' }))
  .get('*', serveStatic({ path: './dist/index.html' }))
  .onError(fail)

serve({ fetch: app.fetch, port: Number(process.env['PORT']) })

new Cron(settings.daily.pattern, { timezone: settings.daily.timezone, catch: (error) => log.error({ action: 'daily', error }) }, daily)
