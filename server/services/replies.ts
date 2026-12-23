import { randomUUID } from 'node:crypto'
import type { H3Event } from 'h3'
import { and, eq } from 'drizzle-orm'
import type { z } from 'zod'
import { RATE_LIMITS } from '#shared/constants'
import type { replyCreateSchema, replyListQuerySchema, replyUpdateSchema } from '#shared/schemas'
import type {
  AdminReply,
  AdminReplyListPayload,
  RecipientRepliesPayload,
  RecipientReplyCreatedPayload,
} from '#shared/types'
import { getDatabase } from '../database'
import { publicFeatures, replies } from '../database/schema'
import {
  findAdminReplyById,
  getReplyCounts,
  insertReply,
  listAdminReplyRows,
  listRecipientReplies,
  updateReplyState,
} from '../repositories/replies'
import { conflict, notFound } from '../utils/errors'
import { buildRateLimitKey, consumeRateLimit } from './rate-limit'

type ReplyCreateInput = z.infer<typeof replyCreateSchema>
type ReplyListQuery = z.infer<typeof replyListQuerySchema>
type ReplyUpdateInput = z.infer<typeof replyUpdateSchema>

const CONSENT_REQUIRED_MESSAGE = 'This reply cannot be featured because the recipient did not give permission for it to be shared publicly.'

export async function createRecipientReply(
  event: H3Event,
  recipientId: string,
  input: ReplyCreateInput,
): Promise<RecipientReplyCreatedPayload> {
  const ip = getClientAddress(event)
  const recipientKey = buildRateLimitKey('reply-recipient', recipientId)
  const ipKey = buildRateLimitKey('reply-ip', ip)
  const rateLimitMessage = 'You’re sending notes quickly. Please wait a moment before sending another.'

  await consumeRateLimit({
    key: recipientKey,
    ...RATE_LIMITS.replyPerRecipient,
    message: rateLimitMessage,
  })
  await consumeRateLimit({
    key: ipKey,
    ...RATE_LIMITS.replyPerIp,
    message: rateLimitMessage,
  })

  const now = Date.now()
  const id = randomUUID()

  await insertReply({
    id,
    recipientId,
    message: input.message,
    publicConsent: input.publicConsent ? 1 : 0,
    isRead: 0,
    isArchived: 0,
    createdAt: now,
  })

  return {
    reply: {
      id,
      message: input.message,
      publicConsent: input.publicConsent,
      isFeatured: false,
      createdAt: now,
    },
  }
}

export async function getRecipientReplies(recipientId: string): Promise<RecipientRepliesPayload> {
  return { replies: await listRecipientReplies(recipientId) }
}

export async function listAdminReplies(query: ReplyListQuery): Promise<AdminReplyListPayload> {
  const [{ rows, total }, counts] = await Promise.all([
    listAdminReplyRows({
      q: query.q,
      status: query.status,
      page: query.page,
      limit: query.limit,
    }),
    getReplyCounts(),
  ])

  return {
    replies: rows,
    pagination: {
      page: query.page,
      limit: query.limit,
      total,
      totalPages: Math.max(1, Math.ceil(total / query.limit)),
    },
    counts,
  }
}

async function requireAdminReply(id: string): Promise<AdminReply> {
  const reply = await findAdminReplyById(id)
  if (!reply) {
    throw notFound('That reply no longer exists.')
  }
  return reply
}

export async function getAdminReply(id: string): Promise<AdminReply> {
  return requireAdminReply(id)
}

export async function updateAdminReply(id: string, input: ReplyUpdateInput): Promise<AdminReply> {
  const reply = await requireAdminReply(id)
  const db = getDatabase()

  switch (input.action) {
    case 'mark_read':
      await updateReplyState(id, { isRead: 1 })
      break
    case 'mark_unread':
      if (reply.isArchived) {
        throw conflict('REPLY_ARCHIVED', 'Restore this reply before marking it as unread.')
      }
      if (reply.isFeatured) {
        throw conflict('REPLY_FEATURED', 'Remove this reply from the public wall before marking it as unread.')
      }
      await updateReplyState(id, { isRead: 0 })
      break
    case 'archive':
      await db.transaction(async (tx) => {
        await tx
          .update(replies)
          .set({ isArchived: 1, isRead: 1 })
          .where(eq(replies.id, id))
        await tx
          .update(publicFeatures)
          .set({ isActive: 0 })
          .where(and(eq(publicFeatures.replyId, id), eq(publicFeatures.isActive, 1)))
      })
      break
    case 'unarchive':
      await updateReplyState(id, { isArchived: 0, isRead: 1 })
      break
  }

  return requireAdminReply(id)
}

export async function featureAdminReply(id: string): Promise<AdminReply> {
  const db = getDatabase()

  try {
    await db.transaction(async (tx) => {
      const reply = await tx
        .select({
          id: replies.id,
          publicConsent: replies.publicConsent,
          isArchived: replies.isArchived,
        })
        .from(replies)
        .where(eq(replies.id, id))
        .get()

      if (!reply) {
        throw notFound('That reply no longer exists.')
      }
      if (reply.publicConsent !== 1) {
        throw conflict('CONSENT_REQUIRED', CONSENT_REQUIRED_MESSAGE)
      }
      if (reply.isArchived === 1) {
        throw conflict('REPLY_ARCHIVED', 'Restore this reply from the archive before featuring it.')
      }

      const existing = await tx
        .select()
        .from(publicFeatures)
        .where(eq(publicFeatures.replyId, id))
        .get()

      if (!existing) {
        await tx.insert(publicFeatures).values({
          id: randomUUID(),
          replyId: id,
          isActive: 1,
          featuredAt: Date.now(),
        })
      }
      else if (existing.isActive !== 1) {
        await tx
          .update(publicFeatures)
          .set({ isActive: 1, featuredAt: Date.now() })
          .where(eq(publicFeatures.id, existing.id))
      }

      await tx.update(replies).set({ isRead: 1 }).where(eq(replies.id, id))
    })
  }
  catch (error) {
    // The database trigger is the final safety net if application checks fail.
    if (error instanceof Error && /public consent required/i.test(error.message)) {
      throw conflict('CONSENT_REQUIRED', CONSENT_REQUIRED_MESSAGE)
    }
    throw error
  }

  return requireAdminReply(id)
}

export async function unfeatureAdminReply(id: string): Promise<AdminReply> {
  await requireAdminReply(id)

  await getDatabase()
    .update(publicFeatures)
    .set({ isActive: 0 })
    .where(and(eq(publicFeatures.replyId, id), eq(publicFeatures.isActive, 1)))

  return requireAdminReply(id)
}
