import { sql } from 'drizzle-orm'
import { boolean, customType, date, jsonb, numeric, pgRole, pgSchema, primaryKey, text, timestamp, unique, uuid } from 'drizzle-orm/pg-core'
import { own, owner } from './core'

export const role = pgRole('finance')

export const finance = pgSchema('finance')

export const connection = finance.table(
  'connection',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    owner: owner(),
    institution: text('institution'),
    token: text('token'),
    address: text('address'),
    removed: text('removed')
      .array()
      .notNull()
      .default(sql`'{}'::text[]`),
    synced: timestamp('synced'),
    cursor: text('cursor'),
  },
  (table) => [unique().on(table.owner, table.address), own()],
)

export const account = finance.table(
  'account',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    owner: owner(),
    connection: uuid('connection').references(() => connection.id, { onDelete: 'cascade' }),
    plaid: text('plaid').unique(),
    name: text('name').notNull(),
    mask: text('mask'),
    type: text('type').notNull(),
    coin: text('coin'),
    ticker: text('ticker'),
    held: numeric('held', { mode: 'number' }),
    cents: numeric('cents', { mode: 'number' }),
    network: text('network'),
    logo: text('logo'),
    card: text('card'),
    context: text('context').notNull().default(''),
  },
  (table) => [unique().on(table.connection, table.coin), own()],
)

export const balance = finance.table(
  'balance',
  {
    account: uuid('account')
      .notNull()
      .references(() => account.id, { onDelete: 'cascade' }),
    owner: owner(),
    taken: timestamp('taken', { withTimezone: true }).defaultNow().notNull(),
    amount: numeric('amount', { precision: 14, scale: 2, mode: 'number' }).notNull(),
  },
  (table) => [primaryKey({ columns: [table.account, table.taken] }), own()],
)

export const holding = finance.table(
  'holding',
  {
    account: uuid('account')
      .notNull()
      .references(() => account.id, { onDelete: 'cascade' }),
    owner: owner(),
    security: text('security').notNull(),
    name: text('name').notNull(),
    ticker: text('ticker'),
    held: numeric('held', { mode: 'number' }),
    amount: numeric('amount', { precision: 14, scale: 2, mode: 'number' }).notNull(),
    paid: numeric('paid', { precision: 14, scale: 2, mode: 'number' }),
    logo: text('logo'),
  },
  (table) => [primaryKey({ columns: [table.account, table.security] }), own()],
)

export const transaction = finance.table(
  'transaction',
  {
    id: text('id').primaryKey(),
    owner: owner(),
    account: uuid('account')
      .notNull()
      .references(() => account.id, { onDelete: 'cascade' }),
    day: date('day').notNull(),
    amount: numeric('amount', { precision: 14, scale: 2, mode: 'number' }).notNull(),
    name: text('name').notNull(),
    memo: text('memo'),
    merchant: text('merchant').notNull(),
    broad: text('broad'),
    fine: text('fine'),
    pending: boolean('pending').notNull(),
    category: text('category'),
    kind: text('kind'),
    counted: boolean('counted'),
    label: text('label'),
    other: uuid('other').references(() => account.id, { onDelete: 'set null' }),
  },
  () => [own()],
)

export const pair = finance.table(
  'pair',
  {
    owner: owner(),
    source: text('source')
      .notNull()
      .references(() => transaction.id, { onDelete: 'cascade' }),
    target: text('target')
      .notNull()
      .references(() => transaction.id, { onDelete: 'cascade' }),
    linked: boolean('linked').notNull(),
  },
  (table) => [primaryKey({ columns: [table.source, table.target] }), own()],
)

export const merchant = finance.table(
  'merchant',
  {
    owner: owner(),
    id: text('id').notNull(),
    category: text('category'),
    kind: text('kind'),
    counted: boolean('counted'),
    label: text('label'),
  },
  (table) => [primaryKey({ columns: [table.owner, table.id] }), own()],
)

export const logo = finance.table(
  'logo',
  {
    owner: owner(),
    id: text('id').notNull(),
    site: text('site'),
  },
  (table) => [primaryKey({ columns: [table.owner, table.id] }), own()],
)

export const image = finance.table('image', {
  id: uuid('id').primaryKey().defaultRandom(),
  source: text('source').notNull().unique(),
  type: text('type'),
  file: customType<{ data: Uint8Array<ArrayBuffer> }>({ dataType: () => 'bytea' })('file'),
})

export const terms = finance.table('terms', {
  source: text('source').primaryKey(),
  taken: timestamp('taken', { withTimezone: true }).notNull(),
  cards: jsonb('cards').notNull(),
})

export const stream = finance.table(
  'stream',
  {
    id: text('id').primaryKey(),
    owner: owner(),
    account: uuid('account')
      .notNull()
      .references(() => account.id, { onDelete: 'cascade' }),
    name: text('name').notNull(),
    frequency: text('frequency').notNull(),
    last: numeric('last', { precision: 14, scale: 2, mode: 'number' }).notNull(),
    average: numeric('average', { precision: 14, scale: 2, mode: 'number' }).notNull(),
    next: date('next'),
    charges: text('charges').array().notNull(),
    hidden: boolean('hidden').notNull().default(false),
  },
  () => [own()],
)

export const target = finance.table(
  'target',
  {
    owner: owner(),
    category: text('category'),
    amount: numeric('amount', { precision: 14, scale: 2, mode: 'number' }).notNull(),
  },
  (table) => [unique().on(table.owner, table.category).nullsNotDistinct(), own()],
)

export const owners = finance.view('owners').as((query) => query.selectDistinct({ owner: account.owner }).from(account))
