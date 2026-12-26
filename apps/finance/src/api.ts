import { zValidator } from '@hono/zod-validator'
import { guard } from '@salad/auth/guard'
import { open, seal } from '@salad/auth/seal'
import { account, balance, connection } from '@salad/db/finance'
import { desc, eq, isNull, lt, or, sql, within, type Tx } from '@salad/db/index'
import { Hono } from 'hono'
import type { JwtVariables } from 'hono/jwt'
import { Plaid, PlaidClient } from 'plaid'
import { z } from 'zod'
import { settings } from './settings'

const plaid = new PlaidClient({
  environment: process.env['PLAID_URL']!,
  clientId: process.env['PLAID_CLIENT_ID'],
  secret: process.env['PLAID_SECRET'],
})

const owed: Plaid.AccountType[] = [Plaid.AccountType.Credit, Plaid.AccountType.Loan]

const pull = (access: string) => plaid.accounts.get({ access_token: access })

async function store(tx: Tx, owner: string, id: string, pulled: Plaid.AccountBase[]) {
  await tx
    .update(connection)
    .set({ synced: sql`now()` })
    .where(eq(connection.id, id))
  const found = pulled.map(({ account_id: plaid, name, mask, type, balances }) => ({
    row: { plaid, name, mask, type, owner, connection: id },
    amount: ((balances.current ?? 0) * (owed.includes(type) ? -1 : 1)).toFixed(2),
  }))
  if (!found.length) return
  const amounts = new Map(found.map(({ row, amount }) => [row.plaid, amount]))
  const saved = await tx
    .insert(account)
    .values(found.map(({ row }) => row))
    .onConflictDoUpdate({ target: account.plaid, set: { name: sql`excluded.name`, mask: sql`excluded.mask` } })
    .returning({ id: account.id, plaid: account.plaid })
  await tx
    .insert(balance)
    .values(saved.map((row) => ({ account: row.id, owner, amount: amounts.get(row.plaid)! })))
    .onConflictDoUpdate({ target: [balance.account, balance.day], set: { amount: sql`excluded.amount` } })
}

const app = new Hono<{ Variables: JwtVariables<{ sub: string }> }>()
  .basePath('/api')
  .use(guard)
  .get('/accounts', async (c) => {
    const owner = c.get('jwtPayload').sub
    const stale = await within(owner, (tx) =>
      tx
        .select({ id: connection.id, token: connection.token })
        .from(connection)
        .where(or(isNull(connection.synced), lt(connection.synced, sql`now() - ${settings.stale}::interval`))),
    )
    const pulled = await Promise.allSettled(
      stale.map(async ({ id, token }) => ({ id, accounts: (await pull(await open(token))).accounts })),
    )
    return c.json(
      await within(owner, async (tx) => {
        await Promise.all(
          pulled.flatMap((pull) => (pull.status === 'fulfilled' ? [store(tx, owner, pull.value.id, pull.value.accounts)] : [])),
        )
        return tx
          .selectDistinctOn([balance.account], {
            id: account.id,
            institution: connection.institution,
            name: account.name,
            mask: account.mask,
            type: account.type,
            amount: balance.amount,
          })
          .from(balance)
          .innerJoin(account, eq(account.id, balance.account))
          .innerJoin(connection, eq(connection.id, account.connection))
          .orderBy(balance.account, desc(balance.day))
      }),
    )
  })
  .post('/link', async (c) => {
    const { link_token: token } = await plaid.link.createToken({
      user: { client_user_id: c.get('jwtPayload').sub },
      client_name: new URL(process.env['ORIGIN']!).hostname,
      language: settings.plaid.language,
      country_codes: [...settings.plaid.countries],
      products: [...settings.plaid.products],
      additional_consented_products: [...settings.plaid.consented],
    })
    return c.json({ token })
  })
  .post('/connect', zValidator('json', z.object({ token: z.string() })), async (c) => {
    const owner = c.get('jwtPayload').sub
    const { access_token: access } = await plaid.item.exchangePublicToken({ public_token: c.req.valid('json').token })
    const [{ accounts, item }, token] = await Promise.all([pull(access), seal(access)])
    await within(owner, async (tx) => {
      const [row] = await tx
        .insert(connection)
        .values({ owner, institution: item.institution_name, token })
        .returning({ id: connection.id })
      await store(tx, owner, row!.id, accounts)
    })
    return c.body(null, 204)
  })

export type Api = typeof app
export default app
