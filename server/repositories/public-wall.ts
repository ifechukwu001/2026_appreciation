import { and, desc, eq } from 'drizzle-orm'
import { getDatabase } from '../database'
import { publicFeatures, recipients, replies } from '../database/schema'

export interface ActivePublicFeatureRow {
  featureId: string
  recipientId: string
  recipientName: string
  message: string
  featuredAt: number
}

/**
 * The only query that feeds public response content. Consent, active feature
 * status, a non-archived reply and an active recipient are all required.
 */
export async function listActivePublicFeatures(limit: number): Promise<ActivePublicFeatureRow[]> {
  return getDatabase()
    .select({
      featureId: publicFeatures.id,
      recipientId: recipients.id,
      recipientName: recipients.name,
      message: replies.message,
      featuredAt: publicFeatures.featuredAt,
    })
    .from(publicFeatures)
    .innerJoin(replies, eq(replies.id, publicFeatures.replyId))
    .innerJoin(recipients, eq(recipients.id, replies.recipientId))
    .where(and(
      eq(publicFeatures.isActive, 1),
      eq(replies.publicConsent, 1),
      eq(replies.isArchived, 0),
      eq(recipients.isActive, 1),
    ))
    .orderBy(desc(publicFeatures.featuredAt), desc(publicFeatures.id))
    .limit(limit)
}
