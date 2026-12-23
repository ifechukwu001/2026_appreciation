import { eq } from 'drizzle-orm'
import { getDatabase } from '../database'
import { adminUsers } from '../database/schema'

export type AdminUserRow = typeof adminUsers.$inferSelect

export async function findAdminByEmail(email: string): Promise<AdminUserRow | undefined> {
  return getDatabase().select().from(adminUsers).where(eq(adminUsers.email, email)).get()
}

export async function findAdminById(id: string): Promise<AdminUserRow | undefined> {
  return getDatabase().select().from(adminUsers).where(eq(adminUsers.id, id)).get()
}

export async function insertAdmin(admin: typeof adminUsers.$inferInsert): Promise<void> {
  await getDatabase().insert(adminUsers).values(admin)
}
