import { db } from '@salad/db/index'
import { createAuth } from '@salad/auth/server'
import { log } from '@salad/log/server'

export const trustedOrigins = process.env['TRUSTED_ORIGINS']!.split(',')

export const auth = createAuth({
  db,
  trustedOrigins,
  rpID: process.env['AUTH_RPID']!,
  logger: { log: (level, message, ...detail) => log[level]({ message, detail }) },
})
