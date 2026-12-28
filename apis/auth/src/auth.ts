import { db } from '@salad/db/index'
import { createAuth } from '@salad/auth/server'
import { log } from '@salad/log/server'

export const trustedOrigins = process.env['TRUSTED_ORIGINS']!.split(',')

export const auth = createAuth({
  db,
  trustedOrigins,
  rpID: process.env['AUTH_RPID']!,
  github: { clientId: process.env['GITHUB_CLIENT_ID']!, clientSecret: process.env['GITHUB_CLIENT_SECRET']! },
  logger: { log: (level, message, ...detail) => log[level]({ message, detail }) },
})
