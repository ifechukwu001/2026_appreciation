import { fileURLToPath } from 'node:url'
import { migrate } from 'drizzle-orm/libsql/migrator'
import { createDatabase } from './index'

interface MigrationOptions {
  url?: string
  authToken?: string
  migrationsFolder?: string
}

export const DEFAULT_MIGRATIONS_FOLDER = fileURLToPath(new URL('./migrations', import.meta.url))

export async function runMigrations(options: MigrationOptions = {}): Promise<void> {
  const url = options.url ?? process.env.TURSO_DATABASE_URL?.trim() ?? 'file:./.data/appreciation.db'
  const authToken = options.authToken ?? process.env.TURSO_AUTH_TOKEN?.trim() ?? undefined
  const { db, client } = createDatabase(url, authToken)

  try {
    await migrate(db, { migrationsFolder: options.migrationsFolder ?? DEFAULT_MIGRATIONS_FOLDER })
  }
  finally {
    client.close()
  }
}
