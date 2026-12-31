import type { Signed } from '@salad/auth/guard'
import { open } from '@salad/auth/seal'
import { holding, image, logo } from '@salad/db/finance'
import { desc, eq, inArray, sql, within, type Tx } from '@salad/db/index'
import { Hono } from 'hono'
import type { Plaid, PlaidClient } from 'plaid'
import { held, type Bank } from './budget'
import { sum } from './flows'
import { register } from './logos'
import { settings } from './settings'

const { cash, crypto, funds, extra } = settings.stock

const called = ({ name, ticker_symbol: ticker, type, subtype }: Plaid.Security) => {
  if (type === cash) return 'Cash'
  const parts = (name ?? ticker ?? 'Unknown').split(' - ')
  return (funds.includes(subtype ?? '') ? parts.at(-1)! : parts[0]!).replace(extra, '')
}

const drawn = ({ ticker_symbol: ticker, type }: Plaid.Security) => (ticker && type !== cash ? `${type === crypto ? 'crypto' : 'ticker'}/${ticker}` : null)

export async function holdings(plaid: PlaidClient, owner: string, { id, token }: Bank) {
  const { holdings, securities } = await plaid.investments.getHoldings({ access_token: await open(token!) })
  return async (tx: Tx) => {
    const accounts = await held(tx, id)
    const rows = [...Map.groupBy(holdings, ({ account_id: account, security_id: security }) => `${account} ${security}`).values()].flatMap((same) => {
      const { account_id: plaid, security_id: security } = same[0]!
      const account = accounts.get(plaid)
      const found = securities.find(({ security_id: id }) => id === security)
      if (!account || !found) return []
      const paid = same.flatMap(({ cost_basis: amount }) => (amount === null ? [] : { amount }))
      return {
        account,
        owner,
        security,
        name: called(found),
        ticker: found.type === cash ? null : found.ticker_symbol,
        held: found.type === cash ? null : same.reduce((total, { quantity }) => total + (quantity ?? 0), 0),
        amount: sum(same.map(({ institution_value: amount }) => ({ amount: amount ?? 0 }))),
        paid: paid.length === same.length ? sum(paid) : null,
        logo: drawn(found),
      }
    })
    if (!rows.length) return
    await tx.delete(holding).where(inArray(holding.account, rows.map(({ account }) => account)))
    await tx.insert(holding).values(rows)
    await register(tx, rows.map(({ logo }) => logo))
  }
}

export const stocks = new Hono<Signed>().get('/holdings', async (c) =>
  c.json(
    await within(c.get('jwtPayload').sub, (tx) =>
      tx
        .select({
          account: holding.account,
          security: holding.security,
          name: holding.name,
          ticker: holding.ticker,
          held: holding.held,
          amount: holding.amount,
          paid: holding.paid,
          site: logo.site,
          image: image.id,
        })
        .from(holding)
        .leftJoin(logo, eq(logo.id, holding.security))
        .leftJoin(image, eq(image.source, sql`case when ${logo.id} is null then ${holding.logo} else ${logo.site} end`))
        .orderBy(desc(holding.amount)),
    ),
  ),
)
