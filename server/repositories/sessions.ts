import { and, eq, gt, isNotNull, isNull, lte, or } from 'drizzle-orm'
import { getDatabase } from '../database'
import { adminUsers, recipients, sessions } from '../database/schema'

export type SessionRow = typeof sessions.$inferSelect

export async function insertSession(session: SessionRow): Promise<void> {
  await getDatabase().insert(sessions).values(session)
}

export async function findAdminBySessionTokenHash(tokenHash: string, now: number) {
  return getDatabase()
    .select({
      sessionId: sessions.id,
      adminId: adminUsers.id,
      email: adminUsers.email,
    })
    .from(sessions)
    .innerJoin(adminUsers, eq(adminUsers.id, sessions.subjectId))
    .where(and(
      eq(sessions.tokenHash, tokenHash),
      eq(sessions.kind, 'admin'),
      isNull(sessions.revokedAt),
      gt(sessions.expiresAt, now),
    ))
    .get()
}

export async function findActiveRecipientBySessionTokenHash(tokenHash: string, now: number) {
  return getDatabase()
    .select({
      sessionId: sessions.id,
      recipientId: recipients.id,
      name: recipients.name,
    })
    .from(sessions)
    .innerJoin(recipients, eq(recipients.id, sessions.subjectId))
    .where(and(
      eq(sessions.tokenHash, tokenHash),
      eq(sessions.kind, 'recipient'),
      eq(recipients.isActive, 1),
      isNull(sessions.revokedAt),
      gt(sessions.expiresAt, now),
    ))
    .get()
}

/** Ends every live session for a subject (for example after a code change). */
export async function revokeSessionsForSubject(
  kind: 'admin' | 'recipient',
  subjectId: string,
  now: number,
): Promise<void> {
  await getDatabase()
    .update(sessions)
    .set({ revokedAt: now })
    .where(and(
      eq(sessions.kind, kind),
      eq(sessions.subjectId, subjectId),
      isNull(sessions.revokedAt),
      gt(sessions.expiresAt, now),
    ))
}

export async function revokeSessionByTokenHash(tokenHash: string, now: number): Promise<void> {
  await getDatabase()
    .update(sessions)
    .set({ revokedAt: now })
    .where(and(eq(sessions.tokenHash, tokenHash), isNull(sessions.revokedAt)))
}

export async function removeStaleSessions(now: number): Promise<void> {
  await getDatabase()
    .delete(sessions)
    .where(or(lte(sessions.expiresAt, now), isNotNull(sessions.revokedAt)))
}
