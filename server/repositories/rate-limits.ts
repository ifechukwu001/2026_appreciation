import { lt, sql } from 'drizzle-orm'
import { getDatabase } from '../database'
import { rateLimits } from '../database/schema'

interface RateLimitRow {
  hits: number
  resetAt: number
}

/**
 * Atomically increments a fixed-window counter and returns the new state.
 * Windows reset automatically when they have expired.
 */
export async function consumeRateLimitRow(
  key: string,
  windowMs: number,
  now: number,
): Promise<RateLimitRow> {
  const resetAt = now + windowMs
  const db = getDatabase()

  const row = await db
    .insert(rateLimits)
    .values({ key, hits: 1, resetAt, updatedAt: now })
    .onConflictDoUpdate({
      target: rateLimits.key,
      set: {
        hits: sql<number>`CASE WHEN ${rateLimits.resetAt} <= ${now} THEN 1 ELSE ${rateLimits.hits} + 1 END`,
        resetAt: sql<number>`CASE WHEN ${rateLimits.resetAt} <= ${now} THEN ${resetAt} ELSE ${rateLimits.resetAt} END`,
        updatedAt: now,
      },
    })
    .returning({ hits: rateLimits.hits, resetAt: rateLimits.resetAt })
    .get()

  if (!row) {
    throw new Error('Rate-limit update returned no row.')
  }

  return row
}

export async function resetRateLimitRow(key: string): Promise<void> {
  await getDatabase().delete(rateLimits).where(sql`${rateLimits.key} = ${key}`)
}

/** Removes windows that expired well in the past so the table stays small. */
export async function removeStaleRateLimits(olderThan: number): Promise<void> {
  await getDatabase().delete(rateLimits).where(lt(rateLimits.resetAt, olderThan))
}
