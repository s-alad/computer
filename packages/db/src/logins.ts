import pg from 'pg'
import { db, sql } from './index'

await db.execute(sql.raw(`alter role finance login password ${pg.escapeLiteral(process.env['FINANCE_DB_PASSWORD']!)}`))
await db.$client.end()
