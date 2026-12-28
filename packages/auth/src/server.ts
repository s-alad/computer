import { betterAuth, type BetterAuthOptions } from 'better-auth'
import { jwt, openAPI } from 'better-auth/plugins'
import { getAuthenticatorName, passkey } from '@better-auth/passkey'
import { drizzleAdapter } from '@better-auth/drizzle-adapter'
import * as schema from '@salad/db/schema'
import type { Db } from '@salad/db/index'
import { settings } from './settings'

export interface AuthConfig {
  db: Db
  trustedOrigins: string[]
  rpID: string
  github: { clientId: string; clientSecret: string }
  logger: NonNullable<BetterAuthOptions['logger']>
}

export function createAuth(cfg: AuthConfig) {
  return betterAuth({
    database: drizzleAdapter(cfg.db, { provider: 'pg', schema }),
    trustedOrigins: cfg.trustedOrigins,
    logger: cfg.logger,
    advanced: { ipAddress: { ipAddressHeaders: ['x-real-ip'] } },
    socialProviders: { github: cfg.github },
    user: {
      validateUserInfo: ({ source }) =>
        settings.github.accepted.some((name) => name === source.oauth?.profile?.['login']) ? undefined : { error: 'refused' },
    },
    plugins: [
      passkey({
        rpID: cfg.rpID,
        rpName: 'salad.computer',
        registration: {
          afterVerification: async ({ verification }) => ({
            name: getAuthenticatorName(verification.registrationInfo?.aaguid) ?? 'Passkey',
          }),
        },
      }),
      openAPI(),
      jwt({ disableSettingJwtHeader: true }),
    ],
  })
}
