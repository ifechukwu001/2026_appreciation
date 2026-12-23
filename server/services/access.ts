import { randomUUID } from 'node:crypto'
import type { H3Event } from 'h3'
import { RATE_LIMITS } from '#shared/constants'
import { findRecipientByCodeHash, insertAccessLog } from '../repositories/recipients'
import { hashAccessCode } from '../utils/crypto'
import { AppError } from '../utils/errors'
import { startRecipientSession } from './auth'
import { buildRateLimitKey, clearRateLimit, consumeRateLimit } from './rate-limit'

const GENERIC_CODE_ERROR = 'We couldn’t match that access code. Please check it and try again.'

/**
 * Validates a normalized access code, applies both rate limits, records only
 * successful openings, and establishes a recipient session. Missing, inactive
 * and wrong codes are deliberately indistinguishable to the caller.
 */
export async function validateAccessCodeAndOpen(
  event: H3Event,
  normalizedCode: string,
): Promise<{ validated: true }> {
  const ip = getClientAddress(event)
  const codeKey = buildRateLimitKey('validate-code', normalizedCode)
  const ipKey = buildRateLimitKey('validate-ip', ip)
  const rateLimitMessage = 'Too many attempts just now. Please wait a few minutes and try again.'

  await consumeRateLimit({
    key: codeKey,
    ...RATE_LIMITS.validatePerCode,
    message: rateLimitMessage,
  })
  await consumeRateLimit({
    key: ipKey,
    ...RATE_LIMITS.validatePerIp,
    message: rateLimitMessage,
  })

  const recipient = await findRecipientByCodeHash(hashAccessCode(normalizedCode))

  if (!recipient || recipient.isActive !== 1) {
    throw new AppError(401, 'CODE_NOT_RECOGNIZED', GENERIC_CODE_ERROR)
  }

  const now = Date.now()
  await insertAccessLog({
    id: randomUUID(),
    recipientId: recipient.id,
    accessedAt: now,
  })

  // A successful opening should not count against the code's own failure budget.
  await clearRateLimit(codeKey)
  await startRecipientSession(event, recipient.id)

  return { validated: true }
}
