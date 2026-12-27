import { zValidator } from '@hono/zod-validator'
import { initLogger, log } from 'evlog'
import { evlog, getLogger, useLogger } from 'evlog/hono'
import { Hono, type ErrorHandler } from 'hono'
import { bodyLimit } from 'hono/body-limit'
import { every } from 'hono/combine'
import { createMiddleware } from 'hono/factory'
import { HTTPException } from 'hono/http-exception'
import type { JwtVariables } from 'hono/jwt'
import { z } from 'zod'
import { settings } from './settings'

initLogger({ env: { service: process.env['npm_package_name']! }, redact: settings.redact })

export { log, useLogger as logger }

export const requests = every(
  evlog({
    enrich: ({ event, request, response, headers }) => {
      event['requestId'] = headers?.[settings.railway.request] ?? event['requestId']
      event['message'] ??= `${request?.method} ${request?.path} ${response?.status}`
    },
  }),
  createMiddleware<{ Variables: Partial<JwtVariables<{ sub: string }>> }>(async (c, next) => {
    await next()
    const user = c.get('jwtPayload')?.sub
    if (user) useLogger().set({ userId: user })
  }),
)

export const fail: ErrorHandler = (error) => {
  if (error instanceof HTTPException) {
    getLogger()?.setLevel('warn')
    return error.getResponse()
  }
  if (!getLogger()) log.error({ message: error.message, error })
  return new Response(null, { status: 500 })
}

export const intake = new Hono().post(
  '/',
  bodyLimit({ maxSize: settings.browser.bytes }),
  zValidator('json', z.looseObject({ level: z.enum(['debug', 'info', 'warn', 'error']), message: z.string().optional() })),
  (c) => {
    const { level, ...client } = c.req.valid('json')
    const request = useLogger()
    request.setLevel(level)
    request.set({ client, message: client.message })
    return c.body(null, 204)
  },
)
