import { and, count, desc, eq, isNotNull, isNull, like, or, sql } from 'drizzle-orm'
import { RECIPIENT_HISTORY_LIMIT } from '#shared/constants'
import type {
  AdminReply,
  RecipientReplyHistoryItem,
  ReplyCounts,
  ReplyStatusFilter,
} from '#shared/types'
import { getInitials } from '#shared/utils/initials'
import { deriveReplyStatus } from '#shared/utils/reply-status'
import { getDatabase } from '../database'
import { publicFeatures, recipients, replies } from '../database/schema'

export type ReplyRow = typeof replies.$inferSelect
export type PublicFeatureRow = typeof publicFeatures.$inferSelect

const activeFeatureJoin = and(
  eq(publicFeatures.replyId, replies.id),
  eq(publicFeatures.isActive, 1),
)

const adminReplyColumns = {
  id: replies.id,
  recipientId: replies.recipientId,
  recipientName: recipients.name,
  message: replies.message,
  publicConsent: replies.publicConsent,
  isRead: replies.isRead,
  isArchived: replies.isArchived,
  createdAt: replies.createdAt,
  featureId: publicFeatures.id,
  featuredAt: publicFeatures.featuredAt,
}

interface AdminReplyJoinedRow {
  id: string
  recipientId: string
  recipientName: string
  message: string
  publicConsent: number
  isRead: number
  isArchived: number
  createdAt: number
  featureId: string | null
  featuredAt: number | null
}

function mapAdminReplyRow(row: AdminReplyJoinedRow): AdminReply {
  const isFeatured = row.featureId !== null
  const isRead = row.isRead === 1
  const isArchived = row.isArchived === 1

  return {
    id: row.id,
    recipientId: row.recipientId,
    recipientName: row.recipientName,
    recipientInitials: getInitials(row.recipientName),
    message: row.message,
    publicConsent: row.publicConsent === 1,
    isRead,
    isArchived,
    status: deriveReplyStatus({ isRead, isArchived, isFeatured }),
    isFeatured,
    featuredAt: isFeatured ? row.featuredAt : null,
    createdAt: row.createdAt,
  }
}

function adminListConditions(q: string | undefined, status: ReplyStatusFilter) {
  const conditions = []

  if (q) {
    conditions.push(or(
      like(replies.message, `%${q}%`),
      like(recipients.name, `%${q}%`),
    ))
  }

  switch (status) {
    case 'new':
      conditions.push(eq(replies.isRead, 0), eq(replies.isArchived, 0), isNull(publicFeatures.id))
      break
    case 'read':
      conditions.push(eq(replies.isRead, 1), eq(replies.isArchived, 0), isNull(publicFeatures.id))
      break
    case 'featured':
      conditions.push(isNotNull(publicFeatures.id))
      break
    case 'archived':
      conditions.push(eq(replies.isArchived, 1), isNull(publicFeatures.id))
      break
    case 'all':
      break
  }

  return conditions.length > 0 ? and(...conditions) : undefined
}

export async function listAdminReplyRows(options: {
  q?: string
  status: ReplyStatusFilter
  page: number
  limit: number
}): Promise<{ rows: AdminReply[]; total: number }> {
  const db = getDatabase()
  const where = adminListConditions(options.q, options.status)

  const rows = await db
    .select(adminReplyColumns)
    .from(replies)
    .innerJoin(recipients, eq(recipients.id, replies.recipientId))
    .leftJoin(publicFeatures, activeFeatureJoin)
    .where(where)
    .orderBy(desc(replies.createdAt), desc(replies.id))
    .limit(options.limit)
    .offset((options.page - 1) * options.limit)

  const [totalRow] = await db
    .select({ value: count() })
    .from(replies)
    .innerJoin(recipients, eq(recipients.id, replies.recipientId))
    .leftJoin(publicFeatures, activeFeatureJoin)
    .where(where)

  return {
    rows: rows.map(mapAdminReplyRow),
    total: Number(totalRow?.value ?? 0),
  }
}

export async function getReplyCounts(): Promise<ReplyCounts> {
  const db = getDatabase()

  const [row] = await db
    .select({
      all: count(),
      new: sql<number>`COALESCE(SUM(CASE WHEN ${replies.isRead} = 0 AND ${replies.isArchived} = 0 AND ${publicFeatures.id} IS NULL THEN 1 ELSE 0 END), 0)`.mapWith(Number),
      read: sql<number>`COALESCE(SUM(CASE WHEN ${replies.isRead} = 1 AND ${replies.isArchived} = 0 AND ${publicFeatures.id} IS NULL THEN 1 ELSE 0 END), 0)`.mapWith(Number),
      featured: sql<number>`COALESCE(SUM(CASE WHEN ${publicFeatures.id} IS NOT NULL THEN 1 ELSE 0 END), 0)`.mapWith(Number),
      archived: sql<number>`COALESCE(SUM(CASE WHEN ${replies.isArchived} = 1 AND ${publicFeatures.id} IS NULL THEN 1 ELSE 0 END), 0)`.mapWith(Number),
    })
    .from(replies)
    .leftJoin(publicFeatures, activeFeatureJoin)

  return {
    all: Number(row?.all ?? 0),
    new: Number(row?.new ?? 0),
    read: Number(row?.read ?? 0),
    featured: Number(row?.featured ?? 0),
    archived: Number(row?.archived ?? 0),
  }
}

export async function findAdminReplyById(id: string): Promise<AdminReply | undefined> {
  const row = await getDatabase()
    .select(adminReplyColumns)
    .from(replies)
    .innerJoin(recipients, eq(recipients.id, replies.recipientId))
    .leftJoin(publicFeatures, activeFeatureJoin)
    .where(eq(replies.id, id))
    .get()

  return row ? mapAdminReplyRow(row) : undefined
}

export async function listAdminRepliesByRecipient(recipientId: string, limit = 50): Promise<AdminReply[]> {
  const rows = await getDatabase()
    .select(adminReplyColumns)
    .from(replies)
    .innerJoin(recipients, eq(recipients.id, replies.recipientId))
    .leftJoin(publicFeatures, activeFeatureJoin)
    .where(eq(replies.recipientId, recipientId))
    .orderBy(desc(replies.createdAt), desc(replies.id))
    .limit(limit)

  return rows.map(mapAdminReplyRow)
}

export async function insertReply(row: ReplyRow): Promise<void> {
  await getDatabase().insert(replies).values(row)
}

export async function updateReplyState(
  id: string,
  patch: Partial<Pick<ReplyRow, 'isRead' | 'isArchived'>>,
): Promise<void> {
  await getDatabase().update(replies).set(patch).where(eq(replies.id, id))
}

export async function listRecipientReplies(recipientId: string): Promise<RecipientReplyHistoryItem[]> {
  const rows = await getDatabase()
    .select({
      id: replies.id,
      message: replies.message,
      publicConsent: replies.publicConsent,
      createdAt: replies.createdAt,
      featureId: publicFeatures.id,
    })
    .from(replies)
    .leftJoin(publicFeatures, activeFeatureJoin)
    .where(eq(replies.recipientId, recipientId))
    .orderBy(desc(replies.createdAt), desc(replies.id))
    .limit(RECIPIENT_HISTORY_LIMIT)

  return rows.map(row => ({
    id: row.id,
    message: row.message,
    publicConsent: row.publicConsent === 1,
    isFeatured: row.featureId !== null,
    createdAt: row.createdAt,
  }))
}
