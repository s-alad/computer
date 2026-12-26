import { sql } from 'drizzle-orm'
import pg from 'pg'
import { db } from './index'

const logins = { finance: process.env['FINANCE_DB_PASSWORD']! }

await Promise.all(
  Object.entries(logins).map(([role, password]) =>
    db.execute(sql.raw(`alter role ${role} login password ${pg.escapeLiteral(password)}`)),
  ),
)
await db.$client.end()
