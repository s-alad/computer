import { zValidator } from '@hono/zod-validator'
import type { Signed } from '@salad/auth/guard'
import { account, connection } from '@salad/db/finance'
import { and, eq, excluded, isNotNull, isNull, within, type Tx } from '@salad/db/index'
import { Hono } from 'hono'
import { z } from 'zod'
import { record, signed } from './ledger'
import { register } from './logos'
import { pick, prices, search, wallet, type Holding } from './okx'
import { settings } from './settings'

const { kind, address: shape } = settings.okx

export async function keep(tx: Tx, owner: string, id: string, coins: Holding[]) {
  const [row] = await tx.update(connection).set({ synced: new Date() }).where(eq(connection.id, id)).returning({ address: connection.address })
  const mask = row?.address?.slice(-settings.okx.digits)
  await tx.update(account).set({ held: 0 }).where(eq(account.connection, id))
  if (coins.length)
    await tx
      .insert(account)
      .values(coins.map((coin) => ({ ...coin, owner, connection: id, type: kind, mask })))
      .onConflictDoUpdate({ target: [account.connection, account.coin], set: excluded('name', 'ticker', 'held', 'network', 'logo') })
  await register(tx, coins.map(({ logo }) => logo))
  const rows = await tx.select({ id: account.id, coin: account.coin }).from(account).where(eq(account.connection, id))
  await record(tx, rows.map((row) => ({ account: row.id, owner, amount: signed(kind, coins.find(({ coin }) => coin === row.coin)?.amount ?? 0) })))
}

export async function reprice(owner: string) {
  const typed = await within(owner, (tx) =>
    tx
      .select({ id: account.id, coin: account.coin, held: account.held })
      .from(account)
      .where(and(isNull(account.connection), isNotNull(account.coin))),
  )
  const found = await prices(typed.flatMap(({ coin }) => coin ?? []))
  return (tx: Tx) =>
    record(
      tx,
      typed.flatMap(({ id, coin, held }) => {
        const price = found.get(coin ?? '')
        return price ? [{ account: id, owner, amount: signed(kind, held! * price) }] : []
      }),
    )
}

const place = zValidator(
  'json',
  z.object({
    address: z
      .string()
      .regex(new RegExp(`^(${shape})$`))
      .transform((address) => (address.startsWith('0x') ? address.toLowerCase() : address)),
  }),
)

export const crypto = new Hono<Signed>()
  .get('/coins', zValidator('query', z.object({ text: z.string().trim().min(1) })), async (c) => c.json(await search(c.req.valid('query').text)))
  .post('/coins', zValidator('json', z.object({ coin: z.string(), amount: z.coerce.number().positive() })), async (c) => {
    const owner = c.get('jwtPayload').sub
    const { coin, amount } = c.req.valid('json')
    const found = await pick(coin)
    if (!found) return c.notFound()
    const { price, ...row } = found
    await within(owner, async (tx) => {
      const [added] = await tx
        .insert(account)
        .values({ owner, type: kind, coin, held: amount, ...row })
        .returning({ id: account.id })
      await register(tx, [row.logo])
      await record(tx, [{ account: added!.id, owner, amount: signed(kind, amount * price) }])
    })
    return c.body(null, 204)
  })
  .post('/wallets/look', place, async (c) => c.json(await wallet(c.req.valid('json').address)))
  .post('/wallets', place, async (c) => {
    const owner = c.get('jwtPayload').sub
    const { address } = c.req.valid('json')
    const coins = await wallet(address)
    const added = await within(owner, async (tx) => {
      const [row] = await tx.insert(connection).values({ owner, address }).onConflictDoNothing().returning({ id: connection.id })
      if (row) await keep(tx, owner, row.id, coins)
      return row
    })
    return c.body(null, added ? 204 : 409)
  })
  .delete('/wallets/:id', zValidator('param', z.object({ id: z.uuid() })), async (c) => {
    await within(c.get('jwtPayload').sub, (tx) =>
      tx.delete(connection).where(and(eq(connection.id, c.req.valid('param').id), isNotNull(connection.address))),
    )
    return c.body(null, 204)
  })
