import { zValidator } from '@hono/zod-validator'
import { guard, type Signed } from '@salad/auth/guard'
import { open, seal } from '@salad/auth/seal'
import { account, balance, connection, image, logo, owners } from '@salad/db/finance'
import { aliasedTable, and, db, desc, eq, excluded, inArray, isNotNull, isNull, or, sql, within, type SQL, type Tx } from '@salad/db/index'
import { fail, log, requests } from '@salad/log/server'
import { Hono } from 'hono'
import { Plaid, PlaidClient } from 'plaid'
import { z } from 'zod'
import { bills, budget, charges, settle } from './budget'
import { match, perks, pictures } from './cards'
import { crypto, keep, reprice } from './crypto'
import { holdings, stocks } from './holdings'
import { record, signed } from './ledger'
import { fill, images, logos, register } from './logos'
import { lookup } from './lookup'
import { prices, wallet } from './okx'
import { settings } from './settings'

const plaid = new PlaidClient({
  environment: process.env['PLAID_URL']!,
  clientId: process.env['PLAID_CLIENT_ID'],
  secret: process.env['PLAID_SECRET'],
})

const origin = new URL(process.env['ORIGIN']!)

const asset = z.object({ id: z.uuid() })

const words = z.object({ name: z.string().trim().min(1), context: z.string().trim() })

const count = z.coerce.number().nonnegative()

const thing = words.extend({ site: z.hostname().nullable(), amount: count, cents: count.optional() })

const kind = z
  .string()
  .trim()
  .toLowerCase()
  .min(1)
  .max(settings.name.long)
  .transform((text) => Object.keys(settings.kinds).find((key) => settings.kinds[key]?.label.toLowerCase() === text) ?? text)

const named = (timeZone: string) => Intl.DateTimeFormat('en', { timeZone }).resolvedOptions().timeZone

const bundle = sql<string>`coalesce(${connection.institution}, ${account.logo}, ${account.coin}, ${account.id}::text)`

const face = aliasedTable(image, 'face')

const manual = (id: string) => and(eq(account.id, id), isNull(account.connection))

async function pull(access: string) {
  const [{ accounts, item }, { status }] = await Promise.all([
    plaid.accounts.get({ access_token: access }),
    plaid.item.get({ access_token: access }),
  ])
  const read = status?.transactions?.last_successful_update
  return { accounts, item, synced: read ? new Date(read) : null }
}

async function store(tx: Tx, owner: string, id: string, { accounts, item, synced }: Awaited<ReturnType<typeof pull>>) {
  const [bank] = await tx.update(connection).set({ synced }).where(eq(connection.id, id)).returning({ removed: connection.removed })
  const found = accounts
    .filter(({ account_id: plaid }) => !bank?.removed.includes(plaid))
    .map(({ account_id: plaid, name, official_name: official, mask, type, balances }) => ({
      row: { plaid, name: (type === settings.pair.card && official) || name, mask, type, owner, connection: id },
      amount: signed(type, balances.current ?? 0),
    }))
  if (!found.length) return
  const amounts = new Map(found.map(({ row, amount }) => [row.plaid, amount]))
  const saved = await tx
    .insert(account)
    .values(found.map(({ row }) => ({ ...row, card: match(item.institution_name, row.name) })))
    .onConflictDoUpdate({ target: account.plaid, set: { ...excluded('name', 'mask'), card: sql`coalesce(${account.card}, excluded.card)` } })
    .returning({ id: account.id, plaid: account.plaid, card: account.card })
  await register(tx, saved.map(({ card }) => card))
  await record(tx, saved.map((row) => ({ account: row.id, owner, amount: amounts.get(row.plaid!)! })))
}

async function sync(owner: string) {
  const banks = await within(owner, (tx) => tx.select().from(connection))
  const jobs = banks.flatMap((bank) => {
    const { id, token, address } = bank
    const found = address ? undefined : open(token!).then(pull)
    const reads = found
      ? [
          found.then((found) => (tx: Tx) => store(tx, owner, id, found)),
          found.then(({ item }) => (item.products?.includes('investments') ? holdings(plaid, owner, bank) : async () => {})),
          charges(plaid, owner, bank),
          bills(plaid, owner, bank),
        ]
      : [wallet(address!).then((coins) => (tx: Tx) => keep(tx, owner, id, coins))]
    return reads.map((read) => ({ bank, read }))
  })
  const results = await Promise.allSettled([...jobs.map(({ read }) => read), reprice(owner)])
  await within(owner, async (tx) => {
    for (const result of results) if (result.status === 'fulfilled') await result.value(tx)
    await settle(tx)
  })
  const failed = results.flatMap((result, index) => (result.status === 'rejected' ? [{ bank: jobs[index]?.bank, error: result.reason }] : []))
  if (failed.length) log.error({ action: 'sync', failed: failed.map(({ bank, error }) => ({ connection: bank?.id, institution: bank?.institution, error })) })
  return failed
}

export async function daily() {
  const everyone = await db.select().from(owners)
  await Promise.all(everyone.map(({ owner }) => sync(owner)))
}

const linked = z.object({
  token: z.string(),
  bank: z.string(),
  masks: z.array(z.string()),
})

const app = new Hono<Signed>()
  .basePath('/api')
  .use(requests)
  .route('/', images)
  .use(guard)
  .route('/', crypto)
  .route('/', budget)
  .route('/', logos)
  .route('/', perks)
  .route('/', stocks)
  .get('/accounts', async (c) => {
    return c.json(
      await within(c.get('jwtPayload').sub, (tx) => {
        const latest = tx.select({ amount: balance.amount }).from(balance).where(eq(balance.account, account.id)).orderBy(desc(balance.taken)).limit(1).as('latest')
        return tx
          .select({
            id: account.id,
            connection: account.connection,
            institution: connection.institution,
            bundle,
            site: logo.site,
            name: account.name,
            mask: account.mask,
            type: account.type,
            ticker: account.ticker,
            coin: account.coin,
            held: account.held,
            cents: account.cents,
            network: account.network,
            image: image.id,
            card: account.card,
            face: face.id,
            context: account.context,
            address: connection.address,
            amount: latest.amount,
            synced: connection.synced,
          })
          .from(account)
          .innerJoinLateral(latest, sql`true`)
          .leftJoin(connection, eq(connection.id, account.connection))
          .leftJoin(logo, eq(logo.id, bundle))
          .leftJoin(image, eq(image.source, sql`case when ${logo.id} is null then ${account.logo} else ${logo.site} end`))
          .leftJoin(face, eq(face.source, account.card))
          .where(or(isNull(account.connection), sql`${account.held} is distinct from 0`))
          .orderBy(account.id)
      }),
    )
  })
  .get('/history', zValidator('query', z.object({ zone: z.string().transform(named) })), async (c) =>
    c.json(
      await within(c.get('jwtPayload').sub, async (tx) => {
        const { rows: zones } = await tx.execute<{ name: string }>(sql`select name from pg_timezone_names where name ~ '^[A-Z].+/'`)
        const zone = zones.find(({ name }) => named(name) === c.req.valid('query').zone)!.name
        const day = (time: SQL) => sql`date_trunc('day', ${time} at time zone ${zone})`
        const first = day(sql`min(${balance.taken})`)
        const { rows } = await tx.execute<{ account: string; since: string; amounts: number[] }>(sql`
          select held.id as account, to_char(min(series.day), 'YYYY-MM-DD') as since, array_agg(latest.amount::float8 order by series.day) as amounts
          from generate_series((select ${first} from ${balance}), ${day(sql`now()`)}, interval '1 day') as series(day)
          cross join (
            select ${account.id} as id,
              case when ${account.connection} is null or ${first} = min(${first}) over (partition by ${account.connection}) then ${first} end as first
            from ${account} join ${balance} on ${balance.account} = ${account.id}
            group by ${account.id}
          ) as held
          cross join lateral (
            select ${balance.amount} as amount from ${balance}
            where ${balance.account} = held.id and ${balance.taken} < (greatest(series.day, held.first) + interval '1 day') at time zone ${zone}
            order by ${balance.taken} desc limit 1
          ) as latest
          group by held.id order by since
        `)
        return rows
      }),
    ),
  )
  .post('/refresh', async (c) => {
    const expired = (await sync(c.get('jwtPayload').sub)).flatMap(({ bank, error }) =>
      bank && error instanceof Plaid.BadRequestError && error.body?.error_code === settings.plaid.expired ? [bank] : [],
    )
    return c.json([...new Set(expired)].map(({ id, institution }) => ({ connection: id, institution })))
  })
  .post('/link', zValidator('json', z.object({ connection: z.uuid().optional() })), async (c) => {
    const owner = c.get('jwtPayload').sub
    const { connection: id } = c.req.valid('json')
    const [bank] = id ? await within(owner, (tx) => tx.select({ token: connection.token }).from(connection).where(eq(connection.id, id))) : []
    if (id && !bank?.token) return c.body(null, 404)
    const { link_token: token } = await plaid.link.createToken({
      user: { client_user_id: owner },
      client_name: origin.hostname,
      ...(origin.protocol === 'https:' && { redirect_uri: origin.origin }),
      language: settings.plaid.language,
      country_codes: [...settings.plaid.countries],
      ...(bank?.token
        ? { access_token: await open(bank.token) }
        : { products: [...settings.plaid.products], additional_consented_products: [...settings.plaid.consented] }),
    })
    return c.json({ token })
  })
  .post('/connect', zValidator('json', linked), async (c) => {
    const owner = c.get('jwtPayload').sub
    const { bank, masks, token: code } = c.req.valid('json')
    const held = await within(owner, (tx) =>
      tx
        .select({ id: account.id })
        .from(account)
        .innerJoin(connection, eq(connection.id, account.connection))
        .where(and(eq(connection.institution, bank), inArray(account.mask, masks))),
    )
    if (held.length) return c.body(null, 409)
    const { access_token: access } = await plaid.item.exchangePublicToken({ public_token: code })
    const token = await seal(access)
    const [row] = await within(owner, (tx) => tx.insert(connection).values({ owner, institution: bank, token }).returning({ id: connection.id }))
    const found = await pull(access)
    await within(owner, (tx) => store(tx, owner, row!.id, found))
    const { institution } = await plaid.institutions.getById({
      institution_id: found.item.institution_id!,
      country_codes: [...settings.plaid.countries],
      options: { include_optional_metadata: true },
    })
    const { url } = institution
    if (url) await within(owner, (tx) => fill(tx, [{ owner, id: bank, site: new URL(url).hostname }]))
    return c.body(null, 204)
  })
  .post('/lookup', zValidator('json', words), async (c) => {
    const { name, context } = c.req.valid('json')
    return c.json(await lookup(name, context))
  })
  .post(
    '/assets',
    zValidator('json', thing.extend({ type: kind })),
    async (c) => {
      const owner = c.get('jwtPayload').sub
      const { amount, cents, site, ...row } = c.req.valid('json')
      await within(owner, async (tx) => {
        const [added] = await tx
          .insert(account)
          .values({ owner, ...row, ...(cents !== undefined && { ticker: row.type, held: amount, cents }) })
          .returning({ id: account.id })
        if (site) await fill(tx, [{ owner, id: added!.id, site }])
        await record(tx, [{ account: added!.id, owner, amount: signed(row.type, (amount * (cents ?? 100)) / 100) }])
      })
      return c.body(null, 204)
    },
  )
  .put('/assets/:id', zValidator('param', asset), zValidator('json', thing.partial()), async (c) => {
    const owner = c.get('jwtPayload').sub
    const { id } = c.req.valid('param')
    const { amount, cents, site, ...text } = c.req.valid('json')
    const [row] = await within(owner, (tx) => tx.select({ type: account.type, coin: account.coin, cents: account.cents }).from(account).where(manual(id)))
    const price = row?.coin && amount !== undefined ? (await prices([row.coin])).get(row.coin) : (cents ?? row?.cents ?? 100) / 100
    if (!row || price === undefined) return c.notFound()
    await within(owner, async (tx) => {
      const mine = {
        ...text,
        ...((row.coin || row.cents) && amount !== undefined && { held: amount }),
        ...(cents !== undefined && { cents }),
      }
      if (Object.keys(mine).length) await tx.update(account).set(mine).where(manual(id))
      if (site) await fill(tx, [{ owner, id, site }])
      if (amount !== undefined) await record(tx, [{ account: id, owner, amount: signed(row.type, amount * price) }])
    })
    return c.body(null, 204)
  })
  .put('/cards/:id', zValidator('param', asset), zValidator('json', z.object({ card: z.enum(pictures).nullable() })), async (c) => {
    const { card } = c.req.valid('json')
    await within(c.get('jwtPayload').sub, async (tx) => {
      await tx.update(account).set({ card }).where(eq(account.id, c.req.valid('param').id))
      await register(tx, [card])
    })
    return c.body(null, 204)
  })
  .delete('/assets/:id', zValidator('param', asset), async (c) => {
    const owner = c.get('jwtPayload').sub
    const { id } = c.req.valid('param')
    const bank = await within(owner, async (tx) => {
      const [row] = await tx
        .select({ id: connection.id, token: connection.token, plaid: account.plaid })
        .from(account)
        .innerJoin(connection, eq(connection.id, account.connection))
        .where(and(eq(account.id, id), isNotNull(connection.token)))
      return row && { ...row, last: (await tx.$count(account, eq(account.connection, row.id))) === 1 }
    })
    if (bank?.last) await plaid.item.remove({ access_token: await open(bank.token!) }).catch((error) => log.error({ action: 'remove', error }))
    await within(owner, async (tx) => {
      if (!bank) {
        await tx.delete(logo).where(eq(logo.id, id))
        return tx.delete(account).where(manual(id))
      }
      if (bank.last) return tx.delete(connection).where(eq(connection.id, bank.id))
      await tx.delete(account).where(eq(account.id, id))
      return tx
        .update(connection)
        .set({ removed: sql`array_append(${connection.removed}, ${bank.plaid})` })
        .where(eq(connection.id, bank.id))
    })
    return c.body(null, 204)
  })
  .onError(fail)

export type Api = typeof app
export default app
