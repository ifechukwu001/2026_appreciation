import { and, count, eq, sql } from 'drizzle-orm'
import type { AdminDashboardPayload } from '#shared/types'
import { getDatabase } from '../database'
import { accessLogs, publicFeatures, recipients, replies } from '../database/schema'
import { listAdminReplyRows } from '../repositories/replies'

export async function getAdminDashboard(): Promise<AdminDashboardPayload> {
  const db = getDatabase()

  const [recipientRow] = await db
    .select({
      total: count(),
      active: sql<number>`COALESCE(SUM(CASE WHEN ${recipients.isActive} = 1 THEN 1 ELSE 0 END), 0)`.mapWith(Number),
    })
    .from(recipients)

  const [openingRow] = await db
    .select({ total: count() })
    .from(accessLogs)

  const [replyRow] = await db
    .select({
      total: count(),
      unread: sql<number>`COALESCE(SUM(CASE WHEN ${replies.isRead} = 0 AND ${replies.isArchived} = 0 THEN 1 ELSE 0 END), 0)`.mapWith(Number),
      featured: sql<number>`COALESCE(SUM(CASE WHEN ${publicFeatures.id} IS NOT NULL THEN 1 ELSE 0 END), 0)`.mapWith(Number),
    })
    .from(replies)
    .leftJoin(
      publicFeatures,
      and(eq(publicFeatures.replyId, replies.id), eq(publicFeatures.isActive, 1)),
    )

  const recentUnread = await listAdminReplyRows({
    status: 'new',
    page: 1,
    limit: 5,
  })

  return {
    stats: {
      totalRecipients: Number(recipientRow?.total ?? 0),
      activeRecipients: Number(recipientRow?.active ?? 0),
      totalOpenings: Number(openingRow?.total ?? 0),
      totalReplies: Number(replyRow?.total ?? 0),
      unreadReplies: Number(replyRow?.unread ?? 0),
      featuredReplies: Number(replyRow?.featured ?? 0),
    },
    recentUnread: recentUnread.rows,
  }
}
