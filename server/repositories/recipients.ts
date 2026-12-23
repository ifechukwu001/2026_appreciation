import { and, asc, count, desc, eq, like, sql } from 'drizzle-orm'
import type { RecipientStatusFilter } from '#shared/types'
import { getDatabase } from '../database'
import { accessLogs, recipients } from '../database/schema'

export type RecipientRow = typeof recipients.$inferSelect

export interface RecipientSummaryRow {
  id: string
  name: string
  imageUrl: string | null
  isActive: number
  createdAt: number
  updatedAt: number
  openCount: number
  replyCount: number
  featuredCount: number
}

const summaryColumns = {
  id: recipients.id,
  name: recipients.name,
  imageUrl: recipients.imageUrl,
  isActive: recipients.isActive,
  createdAt: recipients.createdAt,
  updatedAt: recipients.updatedAt,
  openCount: sql<number>`(SELECT COUNT(*) FROM access_logs WHERE access_logs.recipient_id = "recipients"."id")`.mapWith(Number),
  replyCount: sql<number>`(SELECT COUNT(*) FROM replies WHERE replies.recipient_id = "recipients"."id")`.mapWith(Number),
  featuredCount: sql<number>`(SELECT COUNT(*) FROM public_features INNER JOIN replies AS feature_replies ON feature_replies.id = public_features.reply_id WHERE public_features.is_active = 1 AND feature_replies.recipient_id = "recipients"."id")`.mapWith(Number),
}

function listConditions(q: string | undefined, status: RecipientStatusFilter) {
  const conditions = []

  if (q) {
    conditions.push(like(recipients.name, `%${q}%`))
  }
  if (status === 'active') {
    conditions.push(eq(recipients.isActive, 1))
  }
  else if (status === 'inactive') {
    conditions.push(eq(recipients.isActive, 0))
  }

  return conditions.length > 0 ? and(...conditions) : undefined
}

export async function listRecipientRows(options: {
  q?: string
  status: RecipientStatusFilter
  page: number
  limit: number
}): Promise<{ rows: RecipientSummaryRow[]; total: number }> {
  const db = getDatabase()
  const where = listConditions(options.q, options.status)

  const rows = await db
    .select(summaryColumns)
    .from(recipients)
    .where(where)
    .orderBy(desc(recipients.createdAt), desc(recipients.id))
    .limit(options.limit)
    .offset((options.page - 1) * options.limit)

  const [totalRow] = await db
    .select({ value: count() })
    .from(recipients)
    .where(where)

  return { rows, total: Number(totalRow?.value ?? 0) }
}

export async function findRecipientSummaryRowById(id: string): Promise<RecipientSummaryRow | undefined> {
  return getDatabase()
    .select(summaryColumns)
    .from(recipients)
    .where(eq(recipients.id, id))
    .get()
}

export async function findRecipientById(id: string): Promise<RecipientRow | undefined> {
  return getDatabase().select().from(recipients).where(eq(recipients.id, id)).get()
}

export async function findRecipientByCodeHash(codeHash: string): Promise<RecipientRow | undefined> {
  return getDatabase().select().from(recipients).where(eq(recipients.codeHash, codeHash)).get()
}

export async function insertRecipient(row: RecipientRow): Promise<void> {
  await getDatabase().insert(recipients).values(row)
}

export type RecipientUpdatePatch = Partial<Pick<
  RecipientRow,
  'name' | 'dedication' | 'codeHash' | 'imageUrl' | 'message' | 'isActive' | 'updatedAt'
>>

export async function updateRecipientRow(id: string, patch: RecipientUpdatePatch): Promise<void> {
  await getDatabase().update(recipients).set(patch).where(eq(recipients.id, id))
}

export async function deleteRecipientRow(id: string): Promise<void> {
  await getDatabase().delete(recipients).where(eq(recipients.id, id))
}

export async function listAccessLogsByRecipient(id: string, limit = 50) {
  return getDatabase()
    .select({ id: accessLogs.id, accessedAt: accessLogs.accessedAt })
    .from(accessLogs)
    .where(eq(accessLogs.recipientId, id))
    .orderBy(desc(accessLogs.accessedAt), desc(accessLogs.id))
    .limit(limit)
}

export async function insertAccessLog(row: typeof accessLogs.$inferInsert): Promise<void> {
  await getDatabase().insert(accessLogs).values(row)
}

/** Minimal active-recipient list used to build public initials bubbles. */
export async function listActiveRecipientNames(): Promise<Array<{ id: string; name: string }>> {
  return getDatabase()
    .select({ id: recipients.id, name: recipients.name })
    .from(recipients)
    .where(eq(recipients.isActive, 1))
    .orderBy(asc(recipients.createdAt), asc(recipients.id))
}
