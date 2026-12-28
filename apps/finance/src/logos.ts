import { zValidator } from '@hono/zod-validator'
import { logo } from '@salad/db/finance'
import { inArray, within, type Tx } from '@salad/db/index'
import { Hono } from 'hono'
import type { JwtVariables } from 'hono/jwt'
import PQueue from 'p-queue'
import { z } from 'zod'
import { settings } from './settings'

const { url, api, token, limit } = settings.logo

const queue = new PQueue(limit)

const brands = z.object({ data: z.array(z.object({ name: z.string(), domain: z.string() })) })
const brand = z.object({ data: z.object({ domain: z.string() }) })

const ask = (path: string, query: Record<string, string>) =>
  fetch(`${api}/${path}?${new URLSearchParams(query)}`, { headers: { authorization: `Bearer ${process.env['LOGO']}` } })

const drawn = async (site: string) => (await fetch(`${url}/${site}?${new URLSearchParams({ token, fallback: '404' })}`)).status !== 404

async function website(name: string | undefined, given: string | undefined) {
  if (given && (await drawn(given))) return given
  if (!name) return null
  const response = await ask('merchant', { merchant: name })
  if (response.status === 404) return null
  const { domain } = brand.parse(await response.json()).data
  return (await drawn(domain)) ? domain : null
}

export async function find(owner: string, stores: Map<string, { name: string | undefined; given: string | undefined }>) {
  const known = await within(owner, (tx) => tx.select({ id: logo.id }).from(logo).where(inArray(logo.id, [...stores.keys()])))
  const found = await Promise.allSettled(
    [...stores]
      .filter(([id]) => !known.some((row) => row.id === id))
      .map(async ([id, { name, given }]) => ({ owner, id, site: await queue.add(() => website(name, given)) })),
  )
  return found.flatMap((result) => (result.status === 'fulfilled' ? [result.value] : []))
}

export async function fill(tx: Tx, rows: (typeof logo.$inferInsert)[]) {
  if (rows.length) await tx.insert(logo).values(rows).onConflictDoNothing()
}

export const logos = new Hono<{ Variables: JwtVariables<{ sub: string }> }>()
  .get('/logos', zValidator('query', z.object({ text: z.string().trim().min(1) })), async (c) => {
    const response = await ask('search', { q: c.req.valid('query').text, method: 'typeahead' })
    return c.json(brands.parse(await response.json()).data)
  })
  .put('/logos', zValidator('json', z.object({ id: z.string(), site: z.hostname().nullable() })), async (c) => {
    const owner = c.get('jwtPayload').sub
    const { id, site } = c.req.valid('json')
    await within(owner, (tx) =>
      tx.insert(logo).values({ owner, id, site }).onConflictDoUpdate({ target: [logo.owner, logo.id], set: { site } }),
    )
    return c.body(null, 204)
  })
