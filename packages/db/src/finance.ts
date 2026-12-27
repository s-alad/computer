import { sql } from 'drizzle-orm'
import { numeric, pgRole, pgSchema, primaryKey, text, timestamp, unique, uuid } from 'drizzle-orm/pg-core'
import { own, owner } from './core'

export const role = pgRole('finance')

export const finance = pgSchema('finance')

export const connection = finance.table(
  'connection',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    owner: owner(),
    institution: text('institution'),
    site: text('site'),
    token: text('token'),
    address: text('address'),
    removed: text('removed')
      .array()
      .notNull()
      .default(sql`'{}'::text[]`),
    synced: timestamp('synced'),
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
    held: numeric('held'),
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
    amount: numeric('amount', { precision: 14, scale: 2 }).notNull(),
  },
  (table) => [primaryKey({ columns: [table.account, table.taken] }), own()],
)

export const owners = finance.view('owners').as((query) => query.selectDistinct({ owner: account.owner }).from(account))
