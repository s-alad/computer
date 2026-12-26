import { defineRailway, github, postgres, preserve, project, service } from 'railway/iac'

const source = github('s-alad/computer')
const apps = {
  index: 'salad.computer',
  todo: 'todo.salad.computer',
  paper: 'paper.salad.computer',
  stocks: 'stocks.salad.computer',
  finance: 'finance.salad.computer',
}
const site = (name: string, env = {}) =>
  service(name, {
    source,
    build: `pnpm --filter @salad/${name} build`,
    start: `pnpm --filter @salad/${name} start`,
    env,
  })

export default defineRailway(() => {
  const db = postgres('postgres')

  const auth = service('auth', {
    source,
    start: 'pnpm --filter @salad/api-auth start',
    preDeploy: 'pnpm --filter @salad/db db:migrate',
    env: {
      DATABASE_URL: db.env.DATABASE_URL,
      BETTER_AUTH_SECRET: { generator: '${{secret(64)}}', isSealed: true },
      BETTER_AUTH_URL: 'https://auth.salad.computer',
      AUTH_RPID: 'salad.computer',
      TRUSTED_ORIGINS: Object.values(apps).map((host) => `https://${host}`).join(','),
      FINANCE_DB_PASSWORD: { generator: '${{secret(48, "abcdef0123456789")}}', isSealed: true },
    },
  })

  const finance = site('finance', {
    DATABASE_URL: 'postgresql://finance:${{auth.FINANCE_DB_PASSWORD}}@${{postgres.PGHOST}}:${{postgres.PGPORT}}/${{postgres.PGDATABASE}}',
    AUTH_URL: auth.env.BETTER_AUTH_URL,
    ORIGIN: `https://${apps.finance}`,
    SEAL_KEY: { generator: '${{secret(64)}}', isSealed: true },
    PLAID_URL: 'https://production.plaid.com',
    PLAID_CLIENT_ID: preserve(),
    PLAID_SECRET: preserve(),
  })

  const sites = ['index', 'todo', 'paper', 'stocks'].map((name) => site(name))

  return project('computer', { resources: [db, auth, finance, ...sites] })
})
