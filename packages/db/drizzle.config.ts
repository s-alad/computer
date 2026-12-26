import { defineConfig } from 'drizzle-kit'

export default defineConfig({
  out: './drizzle',
  schema: ['./src/schema.ts', './src/core.ts', './src/finance.ts'],
  dialect: 'postgresql',
  dbCredentials: { url: process.env['DATABASE_URL']! },
  entities: { roles: true },
})
