import { defineRailway, github, mongo, postgres, project, service } from 'railway/iac'

const source = github('s-alad/computer')
const apps = { index: 'salad.computer', todo: 'todo.salad.computer', paper: 'paper.salad.computer' }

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
    },
  })

  const sites = Object.keys(apps).map((name) =>
    service(name, {
      source,
      build: `pnpm --filter @salad/${name} build`,
      start: `pnpm --filter @salad/${name} start`,
    }),
  )

  const stocks = service('stocks', { source: github('s-alad/computer', { rootDirectory: 'apps/stocks' }) })

  return project('computer', { resources: [db, auth, ...sites, stocks, mongo('computer-store')] })
})
