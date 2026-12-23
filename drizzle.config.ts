import { defineConfig } from 'drizzle-kit'
import { loadDotEnv } from './scripts/load-env'

loadDotEnv()

export default defineConfig({
  schema: './server/database/schema.ts',
  out: './server/database/migrations',
  dialect: 'turso',
  dbCredentials: {
    url: process.env.TURSO_DATABASE_URL ?? 'file:./.data/appreciation.db',
    authToken: process.env.TURSO_AUTH_TOKEN || undefined,
  },
  strict: true,
  verbose: true,
})
