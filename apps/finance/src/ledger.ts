import { balance } from '@salad/db/finance'
import { sql, type Tx } from '@salad/db/index'
import { settings } from './settings'

export const signed = (type: string, amount: number) => (amount * (settings.kinds[type]?.owed ? -1 : 1)).toFixed(2)

export const record = async (tx: Tx, rows: (typeof balance.$inferInsert)[]) => {
  if (!rows.length) return
  await tx
    .insert(balance)
    .values(rows)
    .onConflictDoUpdate({ target: [balance.account, balance.day], set: { amount: sql`excluded.amount` } })
}
