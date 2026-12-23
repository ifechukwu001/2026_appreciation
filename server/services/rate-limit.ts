import { fingerprintRateLimitPart } from '../utils/crypto'
import { consumeRateLimitRow, removeStaleRateLimits, resetRateLimitRow } from '../repositories/rate-limits'
import { tooManyRequests } from '../utils/errors'

export interface RateLimitRule {
  key: string
  limit: number
  windowMs: number
  message?: string
}

const DAY_MS = 24 * 60 * 60 * 1000

/**
 * Builds a privacy-preserving key: every part is keyed-hashed before storage,
 * so raw IP addresses, email addresses and access codes never reach the table.
 */
export function buildRateLimitKey(scope: string, ...parts: string[]): string {
  return [scope, ...parts.map(part => fingerprintRateLimitPart(part))].join(':')
}

export async function consumeRateLimit(rule: RateLimitRule): Promise<{ hits: number; resetAt: number }> {
  const now = Date.now()
  const row = await consumeRateLimitRow(rule.key, rule.windowMs, now)

  // Opportunistic cleanup is cheap thanks to the reset_at index.
  await removeStaleRateLimits(now - DAY_MS)

  if (row.hits > rule.limit) {
    const retryAfterSeconds = Math.ceil((row.resetAt - now) / 1000)
    throw tooManyRequests(
      retryAfterSeconds,
      rule.message ?? 'Too many attempts just now. Please wait a little while and try again.',
    )
  }

  return row
}

export async function clearRateLimit(key: string): Promise<void> {
  await resetRateLimitRow(key)
}
