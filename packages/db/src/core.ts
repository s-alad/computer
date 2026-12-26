import { sql } from 'drizzle-orm'
import { index, pgPolicy, pgSchema, primaryKey, text, timestamp } from 'drizzle-orm/pg-core'
import { user } from './schema'

const mine = sql`owner = current_setting('app.user')`

export const own = () => pgPolicy('own', { for: 'all', using: mine, withCheck: mine })

export const owner = () =>
  text('owner')
    .notNull()
    .references(() => user.id, { onDelete: 'cascade' })

export const core = pgSchema('core')

export const link = core.table(
  'link',
  {
    owner: owner(),
    source: text('source').notNull(),
    target: text('target').notNull(),
    created: timestamp('created').defaultNow().notNull(),
  },
  (table) => [
    primaryKey({ columns: [table.owner, table.source, table.target] }),
    index('link_target').on(table.owner, table.target),
    own(),
  ],
)
