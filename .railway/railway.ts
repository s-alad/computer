import { defineRailway, github, postgres, preserve, project, service } from 'railway/iac'

const source = github('s-alad/computer')
const apps = {
  index: 'salad.computer',
  todo: 'todo.salad.computer',
  paper: 'paper.salad.computer',
  stocks: 'stocks.salad.computer',
  finance: 'finance.salad.computer',
}
const site = (name: keyof typeof apps, env = {}) =>
  service(name, {
    source,
    build: `pnpm --filter @salad/${name} build`,
    start: `pnpm --filter @salad/${name} start`,
    env: { ORIGIN: `https://${apps[name]}`, ...env },
  })

export default defineRailway(() => {
  const db = postgres('postgres')

  const auth = service('auth', {
    source,
    start: 'pnpm --filter @salad/api-auth start',
    preDeploy: ['pnpm --filter @salad/db db:migrate', 'pnpm --filter @salad/db db:logins'],
    env: {
      DATABASE_URL: db.env.DATABASE_URL,
      BETTER_AUTH_SECRET: { generator: '${{secret(64)}}', isSealed: true },
      BETTER_AUTH_URL: 'https://auth.salad.computer',
      AUTH_RPID: apps.index,
      TRUSTED_ORIGINS: Object.values(apps).map((host) => `https://${host}`).join(','),
      FINANCE_DB_PASSWORD: { generator: '${{secret(48, "abcdef0123456789")}}', isSealed: true },
    },
  })

  const finance = site('finance', {
    DATABASE_URL: `postgresql://finance:${auth.env.FINANCE_DB_PASSWORD}@${db.env.PGHOST}:${db.env.PGPORT}/${db.env.PGDATABASE}`,
    BETTER_AUTH_URL: auth.env.BETTER_AUTH_URL,
    SEAL_KEY: { generator: '${{secret(64)}}', isSealed: true },
    PLAID_URL: 'https://production.plaid.com',
    PLAID_CLIENT_ID: preserve(),
    PLAID_SECRET: preserve(),
  })

  const sites = (['index', 'todo', 'paper', 'stocks'] as const).map((name) => site(name))

  return project('computer', { resources: [db, auth, finance, ...sites] })
})
