import { randomUUID } from 'node:crypto'
import type { H3Event } from 'h3'
import type { z } from 'zod'
import { RATE_LIMITS, SESSION_COOKIES, SESSION_TTL_MS } from '#shared/constants'
import type { adminLoginSchema } from '#shared/schemas'
import type { AdminSession } from '#shared/types'
import { findAdminByEmail, findAdminById } from '../repositories/admins'
import {
  findActiveRecipientBySessionTokenHash,
  findAdminBySessionTokenHash,
  insertSession,
  removeStaleSessions,
  revokeSessionByTokenHash,
} from '../repositories/sessions'
import { generateSessionToken, hashSessionToken } from '../utils/crypto'
import { AppError, unauthorized } from '../utils/errors'
import { verifyDummyPassword, verifyPassword } from '../utils/password'
import { buildRateLimitKey, clearRateLimit, consumeRateLimit } from './rate-limit'

export type SessionKind = 'admin' | 'recipient'

export interface RecipientSession {
  id: string
  name: string
}

function useSecureCookies(): boolean {
  return process.env.NODE_ENV === 'production'
}

function setSessionCookie(event: H3Event, kind: SessionKind, token: string, expiresAt: number): void {
  setCookie(event, SESSION_COOKIES[kind], token, {
    httpOnly: true,
    sameSite: 'lax',
    secure: useSecureCookies(),
    path: '/',
    expires: new Date(expiresAt),
    maxAge: Math.max(0, Math.floor((expiresAt - Date.now()) / 1000)),
  })
}

function clearSessionCookie(event: H3Event, kind: SessionKind): void {
  setCookie(event, SESSION_COOKIES[kind], '', {
    httpOnly: true,
    sameSite: 'lax',
    secure: useSecureCookies(),
    path: '/',
    expires: new Date(0),
    maxAge: 0,
  })
}

function readSessionToken(event: H3Event, kind: SessionKind): string | null {
  return getCookie(event, SESSION_COOKIES[kind]) || null
}

async function createSession(event: H3Event, kind: SessionKind, subjectId: string, ttlMs: number): Promise<void> {
  const now = Date.now()

  // Rotate: a browser only keeps one live session per kind.
  const existingToken = readSessionToken(event, kind)
  if (existingToken) {
    await revokeSessionByTokenHash(hashSessionToken(existingToken), now)
  }

  await removeStaleSessions(now)

  const token = generateSessionToken()
  const expiresAt = now + ttlMs

  await insertSession({
    id: randomUUID(),
    kind,
    subjectId,
    tokenHash: hashSessionToken(token),
    createdAt: now,
    expiresAt,
    revokedAt: null,
  })

  setSessionCookie(event, kind, token, expiresAt)
}

async function destroySession(event: H3Event, kind: SessionKind): Promise<void> {
  const token = readSessionToken(event, kind)
  if (token) {
    await revokeSessionByTokenHash(hashSessionToken(token), Date.now())
  }
  clearSessionCookie(event, kind)
}

export async function resolveAdminSession(event: H3Event): Promise<AdminSession | null> {
  const token = readSessionToken(event, 'admin')
  if (!token) {
    return null
  }

  const session = await findAdminBySessionTokenHash(hashSessionToken(token), Date.now())
  if (!session) {
    return null
  }

  // Guard against a session whose admin row no longer exists.
  const admin = await findAdminById(session.adminId)
  return admin ? { id: admin.id, email: admin.email } : null
}

export async function requireAdmin(event: H3Event): Promise<AdminSession> {
  const admin = await resolveAdminSession(event)
  if (!admin) {
    throw unauthorized('Your admin session has ended. Sign in again to continue.')
  }
  return admin
}

export async function resolveRecipientSession(event: H3Event): Promise<RecipientSession | null> {
  const token = readSessionToken(event, 'recipient')
  if (!token) {
    return null
  }

  const session = await findActiveRecipientBySessionTokenHash(hashSessionToken(token), Date.now())
  return session ? { id: session.recipientId, name: session.name } : null
}

export async function requireRecipient(event: H3Event): Promise<RecipientSession> {
  const recipient = await resolveRecipientSession(event)
  if (!recipient) {
    throw unauthorized('Reopen your letter with your access code to continue.')
  }
  return recipient
}

/** Establishes a fresh recipient session after a successful code validation. */
export async function startRecipientSession(event: H3Event, recipientId: string): Promise<void> {
  await createSession(event, 'recipient', recipientId, SESSION_TTL_MS.recipient)
}

export async function logoutAdmin(event: H3Event): Promise<void> {
  await destroySession(event, 'admin')
}

export async function logoutRecipient(event: H3Event): Promise<void> {
  await destroySession(event, 'recipient')
}

export async function loginAdmin(
  event: H3Event,
  input: z.infer<typeof adminLoginSchema>,
): Promise<AdminSession> {
  const ip = getClientAddress(event)
  const identityKey = buildRateLimitKey('admin-login-identity', input.email, ip)
  const ipKey = buildRateLimitKey('admin-login-ip', ip)
  const message = 'Too many sign-in attempts. Please wait a few minutes and try again.'

  await consumeRateLimit({
    key: identityKey,
    ...RATE_LIMITS.adminLoginPerIdentity,
    message,
  })
  await consumeRateLimit({
    key: ipKey,
    ...RATE_LIMITS.adminLoginPerIp,
    message,
  })

  const admin = await findAdminByEmail(input.email)

  if (!admin) {
    await verifyDummyPassword(input.password)
    throw new AppError(401, 'INVALID_CREDENTIALS', 'Email or password is incorrect.')
  }

  const passwordIsValid = await verifyPassword(admin.passwordHash, input.password)
  if (!passwordIsValid) {
    throw new AppError(401, 'INVALID_CREDENTIALS', 'Email or password is incorrect.')
  }

  await clearRateLimit(identityKey)
  await createSession(event, 'admin', admin.id, SESSION_TTL_MS.admin)

  return { id: admin.id, email: admin.email }
}
