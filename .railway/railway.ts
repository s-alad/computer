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
    start: `pnpm --silent --filter @salad/${name} start`,
    env: { ORIGIN: `https://${apps[name]}`, ...env },
  })

export default defineRailway(() => {
  const db = postgres('postgres')

  const auth = service('auth', {
    source,
    start: 'pnpm --silent --filter @salad/api-auth start',
    preDeploy: 'pnpm --silent --filter @salad/db db:migrate && pnpm --silent --filter @salad/db db:logins',
    env: {
      DATABASE_URL: db.env.DATABASE_URL,
      BETTER_AUTH_SECRET: preserve(),
      BETTER_AUTH_URL: 'https://auth.salad.computer',
      AUTH_RPID: apps.index,
      GITHUB_CLIENT_ID: preserve(),
      GITHUB_CLIENT_SECRET: preserve(),
      TRUSTED_ORIGINS: Object.values(apps).map((host) => `https://${host}`).join(','),
      FINANCE_DB_PASSWORD: preserve(),
    },
  })

  const finance = site('finance', {
    DATABASE_URL: `postgresql://finance:${auth.env.FINANCE_DB_PASSWORD}@${db.env.PGHOST}:${db.env.PGPORT}/${db.env.PGDATABASE}`,
    BETTER_AUTH_URL: auth.env.BETTER_AUTH_URL,
    SEAL_KEY: preserve(),
    PLAID_URL: 'https://production.plaid.com',
    PLAID_CLIENT_ID: preserve(),
    PLAID_SECRET: preserve(),
    OKX_API_KEY: preserve(),
    OKX_SECRET_KEY: preserve(),
    OKX_PASSPHRASE: preserve(),
    ZERION_API_KEY: preserve(),
    PARALLEL: preserve(),
    LOGO: preserve(),
  })

  const sites = (['index', 'todo', 'paper', 'stocks'] as const).map((name) => site(name))

  return project('computer', { resources: [db, auth, finance, ...sites] })
})
