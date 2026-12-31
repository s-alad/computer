import { zValidator } from '@hono/zod-validator'
import type { Signed } from '@salad/auth/guard'
import { image, logo } from '@salad/db/finance'
import { db, eq, inArray, sql, within, type Tx } from '@salad/db/index'
import { Hono } from 'hono'
import PQueue from 'p-queue'
import { z } from 'zod'
import { settings } from './settings'

const { url, api, token, limit, file, kept, later } = settings.logo

const queue = new PQueue(limit)

const brands = z.object({ data: z.array(z.object({ name: z.string(), domain: z.string() })) })
const brand = z.object({ data: z.object({ domain: z.string() }) })
const picture = z.object({ data: z.object({ url: z.url() }) })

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

async function download(source: string) {
  if (URL.canParse(source)) return fetch(source)
  const [name, by = 'domain'] = source.split('/').toReversed()
  const response = await ask('brands/logo', { [by]: name! })
  if (response.status !== 200) return response
  return fetch(`${picture.parse(await response.json()).data.url}?${new URLSearchParams(file)}`)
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

export async function register(tx: Tx, sources: (string | null)[]) {
  const found = sources.flatMap((source) => (source ? [{ source }] : []))
  if (found.length) await tx.insert(image).values(found).onConflictDoNothing()
}

export async function fill(tx: Tx, rows: (typeof logo.$inferInsert)[]) {
  if (!rows.length) return
  const added = await tx.insert(logo).values(rows).onConflictDoNothing().returning({ site: logo.site })
  await register(tx, added.map(({ site }) => site))
}

export const images = new Hono().get('/images/:id', zValidator('param', z.object({ id: z.uuid() })), async (c) => {
  const mine = eq(image.id, c.req.valid('param').id)
  const [saved] = await db.select().from(image).where(mine)
  if (!saved) return c.notFound()
  if (!saved.file) {
    const found = await queue.add(() => download(saved.source))
    if (found.status === 404) await db.delete(image).where(mine)
    if (found.status !== 200) {
      c.header('cache-control', later)
      return c.redirect(URL.canParse(saved.source) ? saved.source : `${url}/${saved.source}?token=${token}`)
    }
    saved.type = found.headers.get('content-type')
    saved.file = new Uint8Array(await found.arrayBuffer())
    await db.update(image).set(saved).where(mine)
  }
  return c.body(saved.file, 200, { 'content-type': saved.type!, 'cache-control': kept })
})

export const logos = new Hono<Signed>()
  .get('/logos', zValidator('query', z.object({ text: z.string().trim().min(1) })), async (c) => {
    const response = await ask('search', { q: c.req.valid('query').text, method: 'typeahead' })
    return c.json(brands.parse(await response.json()).data)
  })
  .put('/logos', zValidator('json', z.object({ id: z.string(), site: z.hostname().nullable().optional() })), async (c) => {
    const owner = c.get('jwtPayload').sub
    const { id, site } = c.req.valid('json')
    await within(owner, async (tx) => {
      if (site === undefined) await tx.delete(logo).where(eq(logo.id, id))
      else await tx.insert(logo).values({ owner, id, site }).onConflictDoUpdate({ target: [logo.owner, logo.id], set: { site } })
      if (site) await tx.insert(image).values({ source: site }).onConflictDoUpdate({ target: image.source, set: { id: sql`gen_random_uuid()`, file: null } })
    })
    return c.body(null, 204)
  })
