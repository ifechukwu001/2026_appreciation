import { runMigrations } from '../server/database/migrate'

import { loadDotEnv } from '../scripts/load-env'

loadDotEnv()

try {
  await runMigrations()
  console.log('Database migrations applied.')
}
catch (error) {
  console.error('Database migration failed:', error instanceof Error ? error.message : error)
  process.exitCode = 1
}
