import type { Signed } from '@salad/auth/guard'
import { account, connection, terms } from '@salad/db/finance'
import { db, eq, within } from '@salad/db/index'
import { log } from '@salad/log/server'
import { Hono } from 'hono'
import { z } from 'zod'
import list from './cards.json'
import { settings } from './settings'

const { source, age, more } = settings.perks

const words = (text: string) =>
  [...new Set(text.replace(/(?<=[a-z])SM\b|[®™℠]/g, '').toLowerCase().match(/[a-z0-9]+/g))]
    .filter((word) => !settings.common.includes(word))
    .toSorted()
    .join(' ')

const index = <Card extends { bank: string; name: string }>(cards: Card[]) =>
  new Map(
    cards
      .toReversed()
      .map((card) => [words(`${card.bank} ${card.name}`), card] as const)
      .filter(([key]) => !cards.some(({ bank }) => words(bank) === key)),
  )

const known = index(list.cards)

export const pictures = list.cards.map(({ picture }) => picture)

export const match = (bank: string | null | undefined, name: string) => known.get(words(`${bank} ${name}`))?.picture

const listed = z.array(
  z
    .object({
      issuer: z.string().transform((text) => text.replaceAll('_', ' ')),
      name: z.string(),
      annualFee: z.number(),
      lastVerified: z.string(),
      earn: z
        .object({
          unit: z.string(),
          baseRate: z.number(),
          rates: z.array(z.object({ category: z.string(), rate: z.number(), channel: z.string(), merchants: z.string().default('') })),
        })
        .optional(),
      benefits: z.array(
        z.object({
          name: z.string(),
          value: z.number().nullable(),
          frequency: z.string(),
          alignment: z.string(),
          inApp: z.boolean(),
          matchKeywords: z.array(z.string()),
          descriptorExamples: z.array(z.string()).default([]),
          endDate: z.string().optional(),
        }),
      ),
    })
    .transform(({ issuer: bank, annualFee: fee, lastVerified: checked, ...card }) => ({ bank, fee, checked, ...card })),
)

async function read() {
  const { cards } = z.object({ cards: z.unknown() }).parse(await (await fetch(source)).json())
  listed.parse(cards)
  const row = { source, cards, taken: new Date() }
  await db.insert(terms).values(row).onConflictDoUpdate({ target: terms.source, set: row })
  return cards
}

async function catalog() {
  const [kept] = await db.select().from(terms)
  const cards =
    kept && Date.now() - kept.taken.getTime() < age
      ? kept.cards
      : await read().catch((error) => {
          log.error({ action: 'terms', error })
          return kept?.cards ?? []
        })
  return index([...listed.parse(cards), ...listed.parse(more)])
}

export const perks = new Hono<Signed>().get('/terms', async (c) => {
  const mine = await within(c.get('jwtPayload').sub, (tx) =>
    tx
      .select({ id: account.id, name: account.name, card: account.card, bank: connection.institution })
      .from(account)
      .innerJoin(connection, eq(connection.id, account.connection))
      .where(eq(account.type, settings.pair.card)),
  )
  const all = await catalog()
  return c.json(
    mine.flatMap(({ id, card, ...given }) => {
      const { bank, name } = list.cards.find(({ picture }) => picture === card) ?? given
      const found = all.get(words(`${bank} ${name}`))
      return found ? [{ ...found, id }] : []
    }),
  )
})
