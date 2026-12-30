import { zValidator } from '@hono/zod-validator'
import { open } from '@salad/auth/seal'
import { account, connection, image, logo, merchant, pair, stream, target, transaction } from '@salad/db/finance'
import { aliasedTable, and, between, desc, eq, gt, inArray, isNotNull, isNull, max, min, ne, not, notInArray, or, sql, within, type SQL, type SQLWrapper, type Tx } from '@salad/db/index'
import { log } from '@salad/log/server'
import { Hono } from 'hono'
import type { JwtVariables } from 'hono/jwt'
import type { Plaid, PlaidClient } from 'plaid'
import { z } from 'zod'
import { code } from './flows'
import { fill, find } from './logos'
import { settings } from './settings'

type Own = Pick<typeof transaction.$inferSelect, 'category' | 'kind' | 'counted'>
type Bank = { id: string; token: string | null; cursor: string | null }

const excluded = (...columns: string[]) => Object.fromEntries(columns.map((column) => [column, sql.raw(`excluded."${column}"`)]))

const held = async (tx: Tx, bank: string) =>
  new Map((await tx.select({ id: account.id, plaid: account.plaid }).from(account).where(eq(account.connection, bank))).map(({ id, plaid }) => [plaid, id]))

async function pages(plaid: PlaidClient, access: string, cursor: string | null): Promise<Plaid.TransactionsSyncResponse[]> {
  const page = await plaid.transactions.sync({ access_token: access, count: settings.plaid.page, ...(cursor && { cursor }) })
  return page.has_more ? [page, ...(await pages(plaid, access, page.next_cursor))] : [page]
}

const given = ({ website, counterparties }: Plaid.Transaction) => (website ?? counterparties[0]?.website)?.split('/')[0]

const store = ({ merchant_name: name, counterparties }: Plaid.Transaction) => name ?? counterparties.find(({ type }) => !settings.plaid.apps.includes(type))?.name

const payee = (charge: Plaid.Transaction) => charge.merchant_entity_id ?? store(charge) ?? charge.name

const called = sql<string | null>`coalesce(${transaction.label}, (select named.label from ${stream} as named where ${transaction.id} = any(named.charges) and named.label is not null limit 1))`

const detail = sql<string>`regexp_replace(substr(${transaction.fine}, length(${transaction.broad}) + 2), '^OTHER_.*', ${settings.uncategorized})`
const category = sql<string>`coalesce(${transaction.category}, ${merchant.category}, ${transaction.broad}, ${settings.uncategorized})`
const kind = sql<string>`coalesce(case when ${transaction.category} is null then ${merchant.kind} else ${transaction.kind} end, case when ${category} = ${transaction.broad} then ${detail} end, ${settings.uncategorized})`

const habits = (tx: Tx, least = 2) =>
  tx
    .select({
      account: account.plaid,
      merchant: transaction.merchant,
      came: sql<boolean>`${transaction.amount} < 0`.as('came'),
      low: sql`min(abs(${transaction.amount}))`.mapWith(Number),
      high: sql`max(abs(${transaction.amount}))`.mapWith(Number),
      label: called.as('called'),
      category: transaction.category,
      kind: transaction.kind,
      counted: transaction.counted,
    })
    .from(transaction)
    .innerJoin(account, eq(account.id, transaction.account))
    .where(and(eq(transaction.merchant, transaction.memo), or(isNotNull(called), isNotNull(transaction.category))))
    .groupBy(account.plaid, transaction.merchant, sql`came`, sql`called`, transaction.category, transaction.kind, transaction.counted)
    .having(sql`count(*) >= ${least}`)
    .orderBy(desc(max(transaction.day)))

const follow = (known: Awaited<ReturnType<typeof habits>>, { account, merchant, amount }: { account: string | null; merchant: string; amount: number }) =>
  known
    .filter((habit) => habit.account === account && habit.merchant === merchant && habit.came === amount < 0)
    .filter(({ low, high }) => {
      const room = low === high ? 1 : settings.near
      return Math.abs(amount) >= low / room && Math.abs(amount) <= high * room
    })
    .map(({ label, category, kind, counted }) => ({ label, category, kind, counted }))[0]

async function charges(plaid: PlaidClient, owner: string, { id, token, cursor }: Bank) {
  const read = await pages(plaid, await open(token!), cursor)
  const found = [...new Map(read.flatMap(({ added, modified }) => [...added, ...modified]).map((charge) => [charge.transaction_id, charge])).values()]
  const sites = await find(
    owner,
    new Map(
      found.flatMap((charge) => {
        const shop = { name: store(charge), given: given(charge) }
        return shop.name || shop.given ? [[payee(charge), shop]] : []
      }),
    ),
  )
  return async (tx: Tx) => {
    await fill(tx, sites)
    const accounts = await held(tx, id)
    const corrected = await tx
      .select({ id: transaction.id, category: transaction.category, kind: transaction.kind, counted: transaction.counted, label: transaction.label, other: transaction.other })
      .from(transaction)
      .where(inArray(transaction.id, found.flatMap(({ pending_transaction_id: pending }) => pending ?? [])))
    const kept = new Map(corrected.map(({ id, ...mine }) => [id, mine]))
    const known = await habits(tx)
    const rows = found.flatMap((charge) => {
      const mine = accounts.get(charge.account_id)
      if (!mine) return []
      return {
        ...(kept.get(charge.pending_transaction_id ?? '') ?? follow(known, { account: charge.account_id, merchant: payee(charge), amount: charge.amount })),
        id: charge.transaction_id,
        owner,
        account: mine,
        day: charge.authorized_date ?? charge.date,
        amount: String(charge.amount),
        name: store(charge) ?? charge.name,
        memo: store(charge) === charge.name ? null : charge.name,
        merchant: payee(charge),
        broad: charge.personal_finance_category?.primary,
        fine: charge.personal_finance_category?.detailed,
        pending: charge.pending,
      }
    })
    if (rows.length)
      await tx
        .insert(transaction)
        .values(rows)
        .onConflictDoUpdate({ target: transaction.id, set: excluded('account', 'day', 'amount', 'name', 'memo', 'merchant', 'broad', 'fine', 'pending') })
    await tx.delete(transaction).where(inArray(transaction.id, read.flatMap(({ removed }) => removed.map(({ transaction_id: gone }) => gone))))
    await tx.update(connection).set({ cursor: read.at(-1)?.next_cursor }).where(eq(connection.id, id))
  }
}

async function bills(plaid: PlaidClient, owner: string, { id, token }: Bank) {
  const { inflow_streams: incoming, outflow_streams: outgoing } = await plaid.transactions.getRecurring({ access_token: await open(token!) })
  return async (tx: Tx) => {
    const accounts = await held(tx, id)
    const rows = [...incoming, ...outgoing].flatMap((found) => {
      const mine = accounts.get(found.account_id)
      if (!mine || !found.is_active) return []
      return {
        id: found.stream_id,
        owner,
        account: mine,
        name: found.merchant_name || found.description,
        frequency: found.frequency,
        last: String(found.last_amount.amount),
        average: String(found.average_amount.amount),
        next: found.predicted_next_date,
        charges: found.transaction_ids,
      }
    })
    if (rows.length)
      await tx
        .insert(stream)
        .values(rows)
        .onConflictDoUpdate({ target: stream.id, set: excluded('account', 'name', 'frequency', 'last', 'average', 'next', 'charges') })
    await tx.delete(stream).where(and(inArray(stream.account, [...accounts.values()]), notInArray(stream.id, rows.map((row) => row.id))))
  }
}

const settle = (tx: Tx) => {
  const usual = tx
    .select({ charges: stream.charges, category: transaction.category, kind: transaction.kind, counted: transaction.counted })
    .from(stream)
    .innerJoin(transaction, sql`${transaction.id} = any(${stream.charges})`)
    .where(isNotNull(transaction.category))
    .groupBy(stream.id, transaction.category, transaction.kind, transaction.counted)
    .having(sql`count(*) * 2 >= cardinality(${stream.charges})`)
    .as('usual')
  return tx
    .update(transaction)
    .set({ category: usual.category, kind: usual.kind, counted: usual.counted })
    .from(usual)
    .where(and(sql`${transaction.id} = any(${usual.charges})`, isNull(transaction.category), isNull(transaction.counted)))
}

export async function track(plaid: PlaidClient, owner: string) {
  const banks = await within(owner, (tx) =>
    tx.select({ id: connection.id, token: connection.token, cursor: connection.cursor }).from(connection).where(isNotNull(connection.token)),
  )
  const jobs = banks.flatMap((bank) => [charges, bills].map((read) => ({ connection: bank.id, save: read(plaid, owner, bank) })))
  const read = await Promise.allSettled(jobs.map(({ save }) => save))
  const failed = read.flatMap((result, index) => (result.status === 'rejected' ? [{ connection: jobs[index]?.connection, error: result.reason }] : []))
  if (failed.length) log.error({ action: 'track', failed })
  await within(owner, async (tx) => {
    await Promise.all(read.flatMap((result) => (result.status === 'fulfilled' ? [result.value(tx)] : [])))
    await settle(tx)
  })
}

const site = (label: SQLWrapper, merchant = label) =>
  sql<string | null>`(select ${logo.site} from ${logo} where ${logo.id} in (${label}, ${merchant}) order by ${logo.id} = ${label} desc nulls last limit 1)`

const drawn = (label: SQLWrapper, merchant = label) =>
  sql<string | null>`(select ${image.id} from ${image} where ${image.source} = ${site(label, merchant)})`

const moved = ({ broad, fine }: Pick<typeof transaction, 'broad' | 'fine'>) =>
  or(inArray(broad, [...settings.uncounted.categories]), inArray(fine, [...settings.uncounted.categories]))

const counted = sql<boolean>`coalesce(${transaction.counted}, ${merchant.counted}, (${or(moved(transaction), inArray(account.type, [...settings.uncounted.accounts]))}) is not true)`
const own = { category: transaction.category, kind: transaction.kind, counted: transaction.counted }

const into = aliasedTable(transaction, 'into')
const there = aliasedTable(account, 'there')
const bank = aliasedTable(connection, 'bank')

const words = ({ memo, name }: Pick<typeof transaction, 'memo' | 'name'>) => sql<string>`coalesce(${memo}, ${name})`

const mentions = (charge: Pick<typeof transaction, 'memo' | 'name'>, institution: SQLWrapper) => sql`' ' || ${words(charge)} || ' ' ilike '% ' || ${institution} || ' %'`

const matches = async (tx: Tx) => {
  const found = await tx
    .select({
      source: transaction.id,
      other: {
        id: into.id,
        day: into.day,
        memo: words(into),
        account: there.name,
        mask: there.mask,
        bank: drawn(bank.institution),
        linked: sql<boolean>`${pair.linked} is true`,
      },
      backed: or(
        and(eq(there.type, settings.pair.card), inArray(into.fine, [...settings.uncounted.categories])),
        mentions(transaction, bank.institution),
        mentions(into, connection.institution),
      )!.mapWith(Boolean),
      fits: sql`greatest(count(*) over (partition by ${transaction.id}), count(*) over (partition by ${into.id}))`.mapWith(Number),
    })
    .from(transaction)
    .innerJoin(account, eq(account.id, transaction.account))
    .innerJoin(connection, eq(connection.id, account.connection))
    .innerJoin(
      into,
      and(
        ne(into.account, transaction.account),
        sql`${into.amount} = -${transaction.amount}`,
        sql`abs(${into.day} - ${transaction.day}) <= ${settings.pair.days}`,
      ),
    )
    .innerJoin(there, eq(there.id, into.account))
    .innerJoin(bank, eq(bank.id, there.connection))
    .leftJoin(pair, and(eq(pair.source, transaction.id), eq(pair.target, into.id)))
    .where(
      and(
        gt(transaction.amount, '0'),
        moved(transaction),
        moved(into),
        not(transaction.pending),
        not(into.pending),
        isNull(transaction.other),
        isNull(into.other),
        sql`${pair.linked} is not false`,
      ),
    )
  const picked = await tx
    .select({
      source: transaction.id,
      other: {
        id: account.id,
        day: sql<null>`null`,
        memo: sql<null>`null`,
        account: account.name,
        mask: account.mask,
        bank: drawn(sql`coalesce(${connection.institution}, ${account.id}::text)`),
        linked: sql<boolean>`true`,
      },
    })
    .from(transaction)
    .innerJoin(account, eq(account.id, transaction.other))
    .leftJoin(connection, eq(connection.id, account.connection))
  return [...picked, ...found.filter(({ other, backed, fits }) => other.linked || (backed && fits === 1))]
}

const named = z.string().trim().max(settings.name.long).optional()
const rule = z.object({
  category: z.string().nullish(),
  kind: named
    .unwrap()
    .min(1)
    .transform(code)
    .nullish(),
  counted: z.boolean().nullish(),
  label: named,
})

export const budget = new Hono<{ Variables: JwtVariables<{ sub: string }> }>()
  .get('/charges', zValidator('query', z.object({ from: z.iso.date(), to: z.iso.date() })), async (c) => {
    const { from, to } = c.req.valid('query')
    const [found, rows] = await within(c.get('jwtPayload').sub, async (tx) => [
      await matches(tx),
      await tx
        .select({
          id: transaction.id,
          day: transaction.day,
          amount: transaction.amount,
          name: transaction.name,
          memo: transaction.memo,
          merchant: transaction.merchant,
          site: site(called, transaction.merchant),
          image: drawn(called, transaction.merchant),
          pending: transaction.pending,
          mask: account.mask,
          account: account.name,
          bank: drawn(connection.institution),
          category,
          kind,
          counted,
          own,
          rule: { category: merchant.category, kind: merchant.kind, counted: merchant.counted },
          given: merchant.label,
          label: called,
        })
        .from(transaction)
        .innerJoin(account, eq(account.id, transaction.account))
        .innerJoin(connection, eq(connection.id, account.connection))
        .leftJoin(merchant, eq(merchant.id, transaction.merchant))
        .where(between(transaction.day, from, to))
        .orderBy(desc(transaction.day), desc(transaction.amount)),
    ])
    const others = new Map(found.map(({ source, other }) => [source, other]))
    const linked = new Set(found.flatMap(({ other }) => (other.linked ? other.id : [])))
    return c.json(
      rows
        .filter(({ id }) => !linked.has(id))
        .map(({ given, ...row }) => {
          const other = others.get(row.id) ?? null
          return {
            ...row,
            name: row.label ?? given ?? row.name,
            group: row.label ?? row.merchant,
            label: row.label ?? given,
            counted: row.counted && !other?.linked,
            other,
          }
        }),
    )
  })
  .put('/charges', zValidator('json', rule.extend({ of: z.union([z.array(z.string()), z.string()]), alike: z.boolean().optional(), other: z.uuid().nullish() })), async (c) => {
    const { of, alike, label, ...mine } = c.req.valid('json')
    const changed = await within(c.get('jwtPayload').sub, async (tx) => {
      const pick = (where: SQL | undefined) =>
        tx
          .select({ id: transaction.id, name: called, account: account.plaid, merchant: transaction.merchant, amount: transaction.amount })
          .from(transaction)
          .innerJoin(account, eq(account.id, transaction.account))
          .where(where)
      const save = async (ids: string[]) => {
        if (label !== undefined) await tx.update(stream).set({ label: label || null }).where(sql`${stream.charges} && ${sql.param(ids)}`)
        await tx
          .update(transaction)
          .set({
            ...mine,
            ...(label !== undefined && { label: sql`case when exists (select from ${stream} where ${transaction.id} = any(${stream.charges})) then null else ${label || null} end` }),
          })
          .where(inArray(transaction.id, ids))
        return ids
      }
      const picked = await pick(Array.isArray(of) ? inArray(transaction.id, of) : eq(called, of))
      const ids = await save(picked.map(({ id }) => id))
      const [old, ...others] = new Set(picked.map(({ name, merchant }) => name ?? (alike ? merchant : null)))
      const next = label || (alike && picked[0]?.merchant)
      if (alike && label) {
        const known = (await habits(tx, 1)).filter((habit) => habit.label === label)
        const unnamed = await pick(and(inArray(transaction.merchant, known.map(({ merchant }) => merchant)), isNull(called), isNull(transaction.category), isNull(transaction.counted)))
        ids.push(...(await save(unnamed.filter((row) => follow(known, { ...row, amount: Number(row.amount) })).map(({ id }) => id))))
      }
      if (next && old && !others.length)
        await tx
          .update(logo)
          .set({ id: next })
          .where(
            and(
              eq(logo.id, old),
              sql`not exists (select from ${logo} as taken where taken.id = ${next})`,
              sql`not exists (select from ${transaction} where coalesce(${called}, ${transaction.merchant}) = ${old})`,
            ),
          )
      return ids
    })
    return c.json(changed)
  })
  .put('/pairs', zValidator('json', z.object({ pairs: z.array(z.object({ source: z.string(), target: z.string() })).min(1), linked: z.boolean().nullable() })), async (c) => {
    const owner = c.get('jwtPayload').sub
    const { pairs, linked } = c.req.valid('json')
    await within(owner, (tx) =>
      linked === null
        ? tx.delete(pair).where(or(...pairs.map(({ source, target }) => and(eq(pair.source, source), eq(pair.target, target)))))
        : tx
            .insert(pair)
            .values(pairs.map((halves) => ({ ...halves, owner, linked })))
            .onConflictDoUpdate({ target: [pair.source, pair.target], set: { linked } }),
    )
    return c.body(null, 204)
  })
  .put('/merchants', zValidator('json', rule.extend({ id: z.string() })), async (c) => {
    const owner = c.get('jwtPayload').sub
    const { id, label, ...rest } = c.req.valid('json')
    const mine = { ...rest, ...(label !== undefined && { label: label || null }) }
    await within(owner, (tx) =>
      tx
        .insert(merchant)
        .values({ owner, id, ...mine })
        .onConflictDoUpdate({ target: [merchant.owner, merchant.id], set: mine }),
    )
    return c.body(null, 204)
  })
  .get('/categories', async (c) =>
    c.json(
      await within(c.get('jwtPayload').sub, (tx) =>
        tx.selectDistinct({ category, kind }).from(transaction).leftJoin(merchant, eq(merchant.id, transaction.merchant)),
      ),
    ),
  )
  .get('/streams', async (c) =>
    c.json(
      await within(c.get('jwtPayload').sub, (tx) => {
        const newest = tx
          .select({ merchant: transaction.merchant, label: sql<string | null>`${merchant.label}`.as('named'), category: category.as('category'), kind: kind.as('kind'), counted: counted.as('counted') })
          .from(transaction)
          .leftJoin(merchant, eq(merchant.id, transaction.merchant))
          .where(sql`${transaction.id} = any(${stream.charges})`)
          .orderBy(desc(transaction.day))
          .limit(1)
          .as('newest')
        return tx
          .select({
            id: stream.id,
            name: sql<string>`coalesce(${stream.label}, ${newest.label}, ${stream.name})`,
            label: stream.label,
            frequency: stream.frequency,
            last: stream.last,
            average: stream.average,
            next: stream.next,
            hidden: stream.hidden,
            category: newest.category,
            kind: newest.kind,
            counted: newest.counted,
            mask: account.mask,
            account: account.name,
            bank: drawn(connection.institution),
            group: sql<string>`coalesce(${stream.label}, ${newest.merchant})`,
            site: site(stream.label, newest.merchant),
            image: drawn(stream.label, newest.merchant),
            paid: sql<{ id: string; day: string; amount: number; memo: string | null; own: Own }[]>`(
              select json_agg(json_build_object('id', ${transaction.id}, 'day', ${transaction.day}, 'amount', ${transaction.amount}, 'memo', ${transaction.memo}, 'own', json_build_object('category', ${own.category}, 'kind', ${own.kind}, 'counted', ${own.counted})) order by ${transaction.day} desc)
              from ${transaction} where ${transaction.id} = any(${stream.charges})
            )`,
          })
          .from(stream)
          .innerJoin(account, eq(account.id, stream.account))
          .innerJoin(connection, eq(connection.id, account.connection))
          .innerJoinLateral(newest, sql`true`)
      }),
    ),
  )
  .put('/streams', zValidator('json', z.object({ id: z.string(), hidden: z.boolean().optional(), label: named })), async (c) => {
    const { id, hidden, label } = c.req.valid('json')
    await within(c.get('jwtPayload').sub, async (tx) => {
      const [changed] = await tx
        .update(stream)
        .set({ ...(hidden !== undefined && { hidden }), ...(label !== undefined && { label: label || null }) })
        .where(eq(stream.id, id))
        .returning({ charges: stream.charges })
      if (label !== undefined) await tx.update(transaction).set({ label: null }).where(inArray(transaction.id, changed?.charges ?? []))
    })
    return c.body(null, 204)
  })
  .get('/targets', async (c) =>
    c.json(
      await within(c.get('jwtPayload').sub, async (tx) => {
        const [first] = await tx.select({ day: min(transaction.day) }).from(transaction)
        return { since: first?.day ?? null, targets: await tx.select({ category: target.category, amount: target.amount }).from(target) }
      }),
    ),
  )
  .put('/targets', zValidator('json', z.object({ category: z.string().nullable(), amount: z.coerce.number().nonnegative() })), async (c) => {
    const owner = c.get('jwtPayload').sub
    const { category, amount } = c.req.valid('json')
    await within(owner, async (tx) => {
      await tx.delete(target).where(sql`${target.category} is not distinct from ${category}`)
      if (amount) await tx.insert(target).values({ owner, category, amount: String(amount) })
    })
    return c.body(null, 204)
  })
