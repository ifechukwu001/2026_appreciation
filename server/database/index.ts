import { mkdirSync } from 'node:fs'
import { dirname, isAbsolute, resolve } from 'node:path'
import { createClient, type Client } from '@libsql/client'
import { drizzle, type LibSQLDatabase } from 'drizzle-orm/libsql'
import * as schema from './schema'

export type AppDatabase = LibSQLDatabase<typeof schema>

interface DatabaseConnection {
  db: AppDatabase
  client: Client
  url: string
  authToken: string | undefined
}

const globalForDatabase = globalThis as typeof globalThis & {
  __appreciationDatabase?: DatabaseConnection
}

const DEV_DATABASE_URL = 'file:./.data/appreciation.db'

function ensureLocalDatabaseDirectory(url: string): void {
  if (!url.startsWith('file:') || url.includes(':memory:')) {
    return
  }

  let filePath = url.slice('file:'.length).split('?')[0] ?? ''
  if (!filePath) {
    return
  }

  try {
    filePath = decodeURIComponent(filePath)
  }
  catch {
    // Keep the raw path if it is not URI encoded.
  }

  const absolutePath = isAbsolute(filePath) ? filePath : resolve(process.cwd(), filePath)
  mkdirSync(dirname(absolutePath), { recursive: true })
}

export function createDatabase(url: string, authToken?: string): { db: AppDatabase; client: Client } {
  ensureLocalDatabaseDirectory(url)
  const client = url.includes(':memory:')
    ? createClient({ url: ':memory:' })
    : createClient({ url, authToken: authToken || undefined })
  const db = drizzle(client, { schema })

  return { db, client }
}

/**
 * Returns the process-wide database connection. Server-only: never import this
 * file from client code, since it reads secret environment variables.
 */
export function getDatabase(): AppDatabase {
  const configuredUrl = process.env.TURSO_DATABASE_URL?.trim()
  const url = configuredUrl || DEV_DATABASE_URL
  const authToken = process.env.TURSO_AUTH_TOKEN?.trim() || undefined

  if (!configuredUrl && process.env.NODE_ENV === 'production' && !process.env.NUXT_TEST) {
    throw new Error('TURSO_DATABASE_URL is not configured.')
  }

  const existing = globalForDatabase.__appreciationDatabase
  if (existing && existing.url === url && existing.authToken === authToken) {
    return existing.db
  }

  if (existing) {
    existing.client.close()
  }

  const connection = createDatabase(url, authToken)
  globalForDatabase.__appreciationDatabase = {
    ...connection,
    url,
    authToken,
  }

  return connection.db
}
