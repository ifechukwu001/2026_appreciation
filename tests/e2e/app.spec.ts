import { randomUUID } from 'node:crypto'
import { rmSync } from 'node:fs'
import { resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { createClient } from '@libsql/client'
import { setup, url as testUrl } from '@nuxt/test-utils/e2e'
import { beforeAll, describe, expect, it } from 'vitest'
import {
  DEFAULT_RECIPIENT_DEDICATION,
  DEFAULT_WALL_SETTINGS,
  SESSION_COOKIES,
} from '#shared/constants'
import type {
  AdminDashboardPayload,
  AdminRecipientDetail,
  AdminRecipientListPayload,
  AdminRecipientMutationPayload,
  AdminReply,
  AdminReplyListPayload,
  AdminSession,
  AppreciationMessagePayload,
  PublicBubblesPayload,
  PublicFeaturedPayload,
  RecipientRepliesPayload,
  RecipientReplyCreatedPayload,
  WallSettings,
} from '#shared/types'
import { runMigrations } from '../../server/database/migrate'
import { hashPassword } from '../../server/utils/password'

const rootDir = fileURLToPath(new URL('../..', import.meta.url))
const dbFile = resolve(rootDir, '.data/e2e-test.db')
const dbUrl = 'file:./.data/e2e-test.db'
const E2E_PEPPER = 'e2e-test-pepper-that-is-long-enough-for-tests'
const ADMIN_EMAIL = 'e2e-admin@example.com'
const ADMIN_PASSWORD = 'E2E-Admin-Password-2026!'
const GENERATED_CODE_PATTERN = /^[A-HJ-NP-Z2-9]{4}-[A-HJ-NP-Z2-9]{4}-[A-HJ-NP-Z2-9]{4}$/

for (const suffix of ['', '-shm', '-wal']) {
  rmSync(`${dbFile}${suffix}`, { force: true })
}

process.env.TURSO_DATABASE_URL = dbUrl
process.env.ACCESS_CODE_PEPPER = E2E_PEPPER
delete process.env.TURSO_AUTH_TOKEN

await runMigrations({ url: dbUrl })

const seedClient = createClient({ url: dbUrl })
await seedClient.execute({
  sql: 'INSERT INTO admin_users (id, email, password_hash, created_at) VALUES (?, ?, ?, ?)',
  args: [randomUUID(), ADMIN_EMAIL, await hashPassword(ADMIN_PASSWORD), Date.now()],
})
seedClient.close()

await setup({
  rootDir,
  port: 3210,
  build: true,
  server: true,
  setupTimeout: 240_000,
  env: {
    NODE_ENV: 'test',
    NUXT_TEST: '1',
    TURSO_DATABASE_URL: dbUrl,
    ACCESS_CODE_PEPPER: E2E_PEPPER,
  },
})

interface ApiErrorShape {
  code: string
  message: string
  fieldErrors?: Record<string, string[]>
}

interface ApiResult<T> {
  status: number
  data: T | null
  error: ApiErrorShape | null
  setCookies: string[]
  text: string
  headers: Headers
}

interface RequestOptions {
  method?: 'GET' | 'POST' | 'PATCH' | 'DELETE'
  body?: unknown
  cookie?: string
  headers?: Record<string, string>
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null
}

async function api<T>(path: string, options: RequestOptions = {}): Promise<ApiResult<T>> {
  const headers: Record<string, string> = { ...options.headers }
  if (options.body !== undefined) {
    headers['content-type'] = 'application/json'
  }
  if (options.cookie) {
    headers.cookie = options.cookie
  }

  const response = await fetch(testUrl(path), {
    method: options.method ?? 'GET',
    headers,
    body: options.body === undefined ? undefined : JSON.stringify(options.body),
    redirect: 'manual',
  })
  const text = await response.text()

  let parsed: unknown
  try {
    parsed = JSON.parse(text)
  }
  catch {
    parsed = undefined
  }

  let data: T | null = null
  let error: ApiErrorShape | null = null

  if (isRecord(parsed)) {
    if ('data' in parsed) {
      data = parsed.data as T
    }
    if (isRecord(parsed.error)) {
      error = parsed.error as unknown as ApiErrorShape
    }
  }

  const setCookies = typeof response.headers.getSetCookie === 'function'
    ? response.headers.getSetCookie()
    : []

  return {
    status: response.status,
    data,
    error,
    setCookies,
    text,
    headers: response.headers,
  }
}

interface CookieInfo {
  pair: string
  raw: string
}

function readCookie(result: { setCookies: string[] }, name: string): CookieInfo | null {
  const raw = result.setCookies.find(cookie => cookie.startsWith(`${name}=`))
  if (!raw) {
    return null
  }
  return { pair: raw.split(';')[0]!, raw }
}

async function loginAdmin(): Promise<ApiResult<{ admin: AdminSession }>> {
  return api<{ admin: AdminSession }>('/api/admin/auth/login', {
    method: 'POST',
    body: { email: ADMIN_EMAIL, password: ADMIN_PASSWORD },
  })
}

function requireCookie(result: { setCookies: string[] }, name: string): CookieInfo {
  const cookie = readCookie(result, name)
  expect(cookie, `expected a ${name} cookie`).not.toBeNull()
  return cookie!
}

async function createRecipient(adminCookie: string, overrides: Record<string, unknown> = {}) {
  return api<AdminRecipientMutationPayload>('/api/admin/recipients', {
    method: 'POST',
    cookie: adminCookie,
    body: {
      name: 'Test Recipient',
      message: 'A personal message.\n\nA second paragraph that keeps its line breaks.',
      imageUrl: null,
      isActive: true,
      accessCodeChange: { mode: 'generate' },
      ...overrides,
    },
  })
}

async function validateCode(code: string) {
  return api<{ validated: true }>('/api/public/validate-code', {
    method: 'POST',
    body: { accessCode: code },
  })
}

async function openLetter(adminCookie: string, overrides: Record<string, unknown> = {}) {
  const created = await createRecipient(adminCookie, overrides)
  expect(created.status).toBe(201)
  const payload = created.data!
  const manualChange = overrides.accessCodeChange as { mode?: string, value?: string } | undefined
  const rawCode = payload.issuedAccessCode
    ?? (manualChange?.mode === 'manual' ? manualChange.value : undefined)
  expect(rawCode, 'expected the test recipient to have a usable access code').toBeTruthy()

  const validated = await validateCode(rawCode!.trim().toLowerCase())
  expect(validated.status).toBe(200)

  return {
    recipient: payload.recipient,
    code: rawCode!,
    cookie: requireCookie(validated, SESSION_COOKIES.recipient),
  }
}

async function postReply(cookie: string, message: string, publicConsent?: boolean) {
  const body: Record<string, unknown> = { message }
  if (publicConsent !== undefined) {
    body.publicConsent = publicConsent
  }
  return api<RecipientReplyCreatedPayload>('/api/appreciation/replies', {
    method: 'POST',
    cookie,
    body,
  })
}

let adminCookie = ''

beforeAll(async () => {
  const login = await loginAdmin()
  expect(login.status).toBe(200)
  adminCookie = requireCookie(login, SESSION_COOKIES.admin).pair
})

describe('admin authentication and session security', () => {
  it('protects admin APIs and establishes an HTTP-only session on valid credentials', async () => {
    const anonymous = await api('/api/admin/dashboard')
    expect(anonymous.status).toBe(401)
    expect(anonymous.error?.code).toBe('UNAUTHORIZED')

    const wrongPassword = await api('/api/admin/auth/login', {
      method: 'POST',
      body: { email: ADMIN_EMAIL, password: 'definitely-the-wrong-password' },
    })
    expect(wrongPassword.status).toBe(401)
    expect(wrongPassword.error).toEqual({
      code: 'INVALID_CREDENTIALS',
      message: 'Email or password is incorrect.',
    })

    const unknownEmail = await api('/api/admin/auth/login', {
      method: 'POST',
      body: { email: 'nobody@example.com', password: 'whatever-password-123' },
    })
    expect(unknownEmail.status).toBe(401)
    expect(unknownEmail.error?.message).toBe(wrongPassword.error?.message)
    expect(unknownEmail.error?.code).toBe(wrongPassword.error?.code)

    const login = await loginAdmin()
    expect(login.status).toBe(200)
    expect(login.data?.admin).toEqual({ id: expect.any(String), email: ADMIN_EMAIL })
    expect(login.text).not.toMatch(/passwordHash|password_hash|\$argon2id\$/)

    const cookie = requireCookie(login, SESSION_COOKIES.admin)
    expect(cookie.raw).toMatch(/HttpOnly/i)
    expect(cookie.raw).toMatch(/SameSite=Lax/i)
    expect(cookie.raw).toMatch(/Path=\//i)
    expect(cookie.raw).toMatch(/Max-Age=43\d{3}/i)
    // The e2e server is a production build, where session cookies are Secure.
    expect(cookie.raw).toMatch(/Secure/i)

    const session = await api<{ admin: AdminSession }>('/api/admin/auth/session', {
      cookie: cookie.pair,
    })
    expect(session.status).toBe(200)
    expect(session.data?.admin.email).toBe(ADMIN_EMAIL)

    const adminPage = await fetch(testUrl('/admin'), { headers: { cookie: cookie.pair } })
    expect(adminPage.status).toBe(200)
    expect(await adminPage.text()).toContain('Your appreciation')

    const anonymousPage = await fetch(testUrl('/admin'), { redirect: 'manual' })
    expect(anonymousPage.status).toBe(302)
    expect(anonymousPage.headers.get('location')).toBe('/admin/login')

    const logout = await api<{ loggedOut: true }>('/api/admin/auth/logout', {
      method: 'POST',
      cookie: cookie.pair,
    })
    expect(logout.status).toBe(200)
    expect(readCookie(logout, SESSION_COOKIES.admin)?.raw).toMatch(/Max-Age=0/i)

    const afterLogout = await api('/api/admin/dashboard', { cookie: cookie.pair })
    expect(afterLogout.status).toBe(401)

    // The original test session is separate and remains valid.
    const stillValid = await api('/api/admin/dashboard', { cookie: adminCookie })
    expect(stillValid.status).toBe(200)
  })
})

describe('recipient management and access codes', () => {
  it('accepts any custom code, normalizes it for matching, and enforces uniqueness', async () => {
    const customCode = '  Our Trip 2026!  '
    const created = await createRecipient(adminCookie, {
      name: 'Custom Code Person',
      accessCodeChange: { mode: 'manual', value: customCode },
    })
    expect(created.status).toBe(201)
    expect(created.data?.issuedAccessCode).toBeNull()
    expect(created.data?.recipient.initials).toBe('CP')
    expect(created.text).not.toMatch(/code_hash|codeHash|argon2/)

    const duplicate = await createRecipient(adminCookie, {
      name: 'Duplicate Person',
      accessCodeChange: { mode: 'manual', value: 'our trip 2026!' },
    })
    expect(duplicate.status).toBe(409)
    expect(duplicate.error?.code).toBe('CODE_IN_USE')

    const validated = await validateCode('OUR TRIP 2026!')
    expect(validated.status).toBe(200)
    expect(validated.data?.validated).toBe(true)

    const sessionCookie = requireCookie(validated, SESSION_COOKIES.recipient)
    expect(sessionCookie.raw).toMatch(/HttpOnly/i)
    expect(sessionCookie.raw).toMatch(/SameSite=Lax/i)
    expect(sessionCookie.raw).toMatch(/Path=\//i)
    expect(sessionCookie.raw).toMatch(/Max-Age=259\d{4}/i)
    expect(sessionCookie.raw).toMatch(/Secure/i)

    const message = await api<AppreciationMessagePayload>('/api/appreciation/message', {
      cookie: sessionCookie.pair,
    })
    expect(message.status).toBe(200)
    expect(message.data?.recipient.name).toBe('Custom Code Person')
    expect(message.data?.recipient.dedication).toBe(DEFAULT_RECIPIENT_DEDICATION)

    const nonexistent = await api('/api/admin/recipients/00000000-0000-4000-8000-000000000000', {
      cookie: adminCookie,
    })
    expect(nonexistent.status).toBe(404)

    const invalidId = await api('/api/admin/recipients/not-a-uuid', { cookie: adminCookie })
    expect(invalidId.status).toBe(422)
  })

  it('generates strong codes, reveals them once, and invalidates old codes and sessions on regeneration', async () => {
    const created = await createRecipient(adminCookie, {
      name: 'Generated Code Person',
      message: 'First version of the note.',
    })
    expect(created.status).toBe(201)

    const firstCode = created.data!.issuedAccessCode!
    expect(firstCode).toMatch(GENERATED_CODE_PATTERN)
    const recipientId = created.data!.recipient.id

    // Reading the recipient again never returns the raw code or its hash.
    const detail = await api<{ recipient: AdminRecipientDetail }>(`/api/admin/recipients/${recipientId}`, {
      cookie: adminCookie,
    })
    expect(detail.status).toBe(200)
    expect(detail.text).not.toContain(firstCode)
    expect(detail.text).not.toMatch(/code_hash|codeHash/)

    const firstOpen = await validateCode(firstCode)
    expect(firstOpen.status).toBe(200)
    const oldSession = requireCookie(firstOpen, SESSION_COOKIES.recipient).pair

    const regenerated = await api<AdminRecipientMutationPayload>(`/api/admin/recipients/${recipientId}`, {
      method: 'PATCH',
      cookie: adminCookie,
      body: {
        name: 'Generated Code Person Updated',
        message: 'Updated note with a photo.',
        imageUrl: 'https://images.example.com/portrait.jpg',
        accessCodeChange: { mode: 'generate' },
      },
    })
    expect(regenerated.status).toBe(200)

    const secondCode = regenerated.data!.issuedAccessCode!
    expect(secondCode).toMatch(GENERATED_CODE_PATTERN)
    expect(secondCode).not.toBe(firstCode)

    const oldCodeAttempt = await validateCode(firstCode)
    expect(oldCodeAttempt.status).toBe(401)

    const oldSessionAttempt = await api<AppreciationMessagePayload>('/api/appreciation/message', {
      cookie: oldSession,
    })
    expect(oldSessionAttempt.status).toBe(401)

    const newOpen = await validateCode(secondCode)
    expect(newOpen.status).toBe(200)
    const newSession = requireCookie(newOpen, SESSION_COOKIES.recipient).pair

    const message = await api<AppreciationMessagePayload>('/api/appreciation/message', {
      cookie: newSession,
    })
    expect(message.status).toBe(200)
    expect(message.data?.recipient).toEqual({
      name: 'Generated Code Person Updated',
      dedication: DEFAULT_RECIPIENT_DEDICATION,
      imageUrl: 'https://images.example.com/portrait.jpg',
      message: 'Updated note with a photo.',
    })

    const customDedication = await api<AdminRecipientMutationPayload>(`/api/admin/recipients/${recipientId}`, {
      method: 'PATCH',
      cookie: adminCookie,
      body: { dedication: '  Because you showed up for me.  ' },
    })
    expect(customDedication.status).toBe(200)
    expect(customDedication.data?.recipient.dedication).toBe('Because you showed up for me.')

    const updatedMessage = await api<AppreciationMessagePayload>('/api/appreciation/message', {
      cookie: newSession,
    })
    expect(updatedMessage.data?.recipient.dedication).toBe('Because you showed up for me.')

    const overlongDedication = await api(`/api/admin/recipients/${recipientId}`, {
      method: 'PATCH',
      cookie: adminCookie,
      body: { dedication: 'a'.repeat(161) },
    })
    expect(overlongDedication.status).toBe(422)
    expect(overlongDedication.error?.fieldErrors?.dedication?.[0]).toMatch(/160/)

    const clearedDedication = await api<AdminRecipientMutationPayload>(`/api/admin/recipients/${recipientId}`, {
      method: 'PATCH',
      cookie: adminCookie,
      body: { dedication: '   ' },
    })
    expect(clearedDedication.status).toBe(200)
    expect(clearedDedication.data?.recipient.dedication).toBeNull()

    const invalidImage = await api(`/api/admin/recipients/${recipientId}`, {
      method: 'PATCH',
      cookie: adminCookie,
      body: { imageUrl: 'http://insecure.example.com/photo.jpg' },
    })
    expect(invalidImage.status).toBe(422)
    expect(invalidImage.error?.fieldErrors?.imageUrl?.[0]).toMatch(/https/i)

    const oldDetail = await api<{ recipient: AdminRecipientDetail }>(`/api/admin/recipients/${recipientId}`, {
      cookie: adminCookie,
    })
    expect(oldDetail.data?.recipient.openCount).toBe(2)
    expect(oldDetail.data?.recipient.accessLogs).toHaveLength(2)
  })

  it('rejects the same generic error for unknown and inactive recipients and ends their sessions', async () => {
    const created = await createRecipient(adminCookie, {
      name: 'Inactive Person',
      accessCodeChange: { mode: 'manual', value: 'inactive-person-code' },
    })
    expect(created.status).toBe(201)
    const recipientId = created.data!.recipient.id

    const before = await validateCode('inactive-person-code')
    expect(before.status).toBe(200)
    const session = requireCookie(before, SESSION_COOKIES.recipient).pair

    const deactivated = await api<AdminRecipientMutationPayload>(`/api/admin/recipients/${recipientId}`, {
      method: 'PATCH',
      cookie: adminCookie,
      body: { isActive: false },
    })
    expect(deactivated.status).toBe(200)
    expect(deactivated.data?.recipient.isActive).toBe(false)

    const blockedSession = await api<AppreciationMessagePayload>('/api/appreciation/message', {
      cookie: session,
    })
    expect(blockedSession.status).toBe(401)

    const inactiveAttempt = await validateCode('inactive-person-code')
    const unknownAttempt = await validateCode('a-code-that-was-never-issued')

    expect(inactiveAttempt.status).toBe(401)
    expect(unknownAttempt.status).toBe(401)
    expect(inactiveAttempt.error).toEqual(unknownAttempt.error)
    expect(inactiveAttempt.error?.code).toBe('CODE_NOT_RECOGNIZED')
    expect(inactiveAttempt.error?.message).not.toMatch(/inactive|disabled|exist/i)
  })
})

describe('recipient appreciation experience', () => {
  it('publishes WhatsApp and Open Graph metadata for the landing page only', async () => {
    const origin = testUrl('/')
    const expectedImage = new URL('/og-image.png', origin).toString()
    const landing = await fetch(origin)
    expect(landing.status).toBe(200)
    const html = await landing.text()

    const headEnd = html.indexOf('</head>')
    expect(headEnd).toBeGreaterThan(0)
    const head = html.slice(0, headEnd)
    const metaTags = [...head.matchAll(/<meta\s+[^>]*>/g)].map(match => match[0])
    const metaContent = (attribute: 'name' | 'property', key: string) => {
      const tag = metaTags.find(candidate => candidate.includes(`${attribute}="${key}"`))
      return tag?.match(/content="([^"]*)"/)?.[1]
    }

    expect(metaContent('property', 'og:title')).toBe('2026 Appreciation')
    expect(metaContent('property', 'og:description')).toBe('A note from Ifechukwu Ogidi for the people who made 2026 mean something.')
    expect(metaContent('property', 'og:type')).toBe('website')
    expect(metaContent('property', 'og:url')).toBe(new URL('/', origin).toString())
    expect(metaContent('property', 'og:site_name')).toBe('2026 Appreciation')
    expect(metaContent('property', 'og:locale')).toBe('en_US')
    expect(metaContent('property', 'og:image')).toBe(expectedImage)
    expect(metaContent('property', 'og:image:width')).toBe('1200')
    expect(metaContent('property', 'og:image:height')).toBe('630')
    expect(metaContent('property', 'og:image:type')).toBe('image/png')
    expect(metaContent('property', 'og:image:alt')).toContain('Ifechukwu Ogidi')
    expect(metaContent('name', 'twitter:card')).toBe('summary_large_image')
    expect(metaContent('name', 'twitter:title')).toBe('2026 Appreciation')
    expect(metaContent('name', 'twitter:image')).toBe(expectedImage)

    // WhatsApp only reads tags in the first 300 KB of the HTML.
    expect(html.slice(0, 300 * 1024)).toContain('property="og:image"')

    const imageResponse = await fetch(expectedImage)
    expect(imageResponse.status).toBe(200)
    expect(imageResponse.headers.get('content-type')).toContain('image/png')
    const imageBytes = new Uint8Array(await imageResponse.arrayBuffer())
    const imageView = new DataView(imageBytes.buffer)
    expect(imageBytes.byteLength).toBeLessThan(600_000)
    expect(imageView.getUint32(16)).toBe(1200)
    expect(imageView.getUint32(20)).toBe(630)

    const adminLogin = await fetch(testUrl('/admin/login'))
    expect(adminLogin.status).toBe(200)
    const adminHtml = await adminLogin.text()
    expect(adminHtml).not.toContain('property="og:')
    expect(adminHtml).not.toContain('name="twitter:')
  })

  it('opens only the authenticated recipient’s letter and keeps private content out of public output', async () => {
    const alpha = await openLetter(adminCookie, {
      name: 'Private Name Alpha',
      message: 'A private letter for Alpha only.\n\nSecond line preserved.\n\nThird paragraph.',
      imageUrl: null,
      accessCodeChange: { mode: 'manual', value: 'alpha private code' },
    })
    const beta = await openLetter(adminCookie, {
      name: 'Private Name Beta',
      message: 'Beta’s message that should never appear for Alpha.',
      imageUrl: null,
      accessCodeChange: { mode: 'manual', value: 'beta private code' },
    })

    const alphaMessage = await api<AppreciationMessagePayload>('/api/appreciation/message', {
      cookie: alpha.cookie.pair,
    })
    expect(alphaMessage.status).toBe(200)
    expect(alphaMessage.data?.recipient.message).toBe('A private letter for Alpha only.\n\nSecond line preserved.\n\nThird paragraph.')
    expect(alphaMessage.text).not.toContain('Private Name Beta')
    expect(alphaMessage.text).not.toContain('Beta’s message')

    const betaMessage = await api<AppreciationMessagePayload>('/api/appreciation/message', {
      cookie: beta.cookie.pair,
    })
    expect(betaMessage.data?.recipient.name).toBe('Private Name Beta')
    expect(betaMessage.text).not.toContain('Private Name Alpha')

    const noSession = await api('/api/appreciation/message')
    expect(noSession.status).toBe(401)

    const adminWithRecipientCookie = await api('/api/admin/recipients', { cookie: alpha.cookie.pair })
    expect(adminWithRecipientCookie.status).toBe(401)

    const pageWithoutSession = await fetch(testUrl('/appreciation'), { redirect: 'manual' })
    expect(pageWithoutSession.status).toBe(302)
    expect(pageWithoutSession.headers.get('location')).toBe('/')

    const pageWithSession = await fetch(testUrl('/appreciation'), {
      headers: { cookie: alpha.cookie.pair },
      redirect: 'manual',
    })
    expect(pageWithSession.status).toBe(200)
    const pageHtml = await pageWithSession.text()
    expect(pageHtml).toContain('Private Name Alpha')
    expect(pageHtml).toContain('A private letter for Alpha only.')
    expect(pageHtml).not.toContain('Private Name Beta')
    expect(pageHtml).not.toContain('property="og:')
    expect(pageHtml).not.toContain('name="twitter:')

    // Landing page and public payloads never include private names, messages or codes.
    const landing = await fetch(testUrl('/'))
    expect(landing.status).toBe(200)
    const landingHtml = await landing.text()
    expect(landingHtml).toContain('To the people who made')
    expect(landingHtml).not.toContain('Private Name Alpha')
    expect(landingHtml).not.toContain('Alpha only')
    expect(landingHtml).not.toContain('alpha private code')

    const publicBubbles = await api<PublicBubblesPayload>('/api/public/bubbles')
    const publicFeatured = await api<PublicFeaturedPayload>('/api/public/featured-replies')
    const publicText = `${publicBubbles.text}${publicFeatured.text}`
    expect(publicText).not.toContain('Private Name')
    expect(publicText).not.toContain('Alpha only')
    expect(publicText).not.toContain(alpha.recipient.id)
    expect(publicText).not.toContain('alpha private code')
    expect(publicText).not.toMatch(/recipientId|recipientName|accessCode|codeHash/)

    const detail = await api<{ recipient: AdminRecipientDetail }>(`/api/admin/recipients/${alpha.recipient.id}`, {
      cookie: adminCookie,
    })
    expect(detail.data?.recipient.openCount).toBe(1)

    const refetch = await api<AppreciationMessagePayload>('/api/appreciation/message', {
      cookie: alpha.cookie.pair,
    })
    expect(refetch.status).toBe(200)

    const detailAfterRefetch = await api<{ recipient: AdminRecipientDetail }>(`/api/admin/recipients/${alpha.recipient.id}`, {
      cookie: adminCookie,
    })
    expect(detailAfterRefetch.data?.recipient.openCount).toBe(1)
  })

  it('stores multiple replies separately, keeps consent optional and per reply, and scopes history', async () => {
    const { recipient, cookie } = await openLetter(adminCookie, {
      name: 'Reply Writer',
      message: 'I would love to hear what you remember too.',
      accessCodeChange: { mode: 'manual', value: 'reply writer code' },
    })

    const emptyHistory = await api<RecipientRepliesPayload>('/api/appreciation/replies', {
      cookie: cookie.pair,
    })
    expect(emptyHistory.status).toBe(200)
    expect(emptyHistory.data?.replies).toEqual([])

    const privateReply = await postReply(cookie.pair, '  A private memory.\nWith a second line.  ')
    expect(privateReply.status).toBe(201)
    expect(privateReply.data?.reply.message).toBe('A private memory.\nWith a second line.')
    expect(privateReply.data?.reply.publicConsent).toBe(false)
    expect(privateReply.data?.reply.isFeatured).toBe(false)

    const sharedReply = await postReply(cookie.pair, 'You may share this one publicly.', true)
    expect(sharedReply.status).toBe(201)
    expect(sharedReply.data?.reply.publicConsent).toBe(true)

    // Sending another reply without the checkbox must not inherit prior consent.
    const thirdReply = await postReply(cookie.pair, 'One more private thought.')
    expect(thirdReply.status).toBe(201)
    expect(thirdReply.data?.reply.publicConsent).toBe(false)

    const ids = new Set([
      privateReply.data!.reply.id,
      sharedReply.data!.reply.id,
      thirdReply.data!.reply.id,
    ])
    expect(ids.size).toBe(3)

    const history = await api<RecipientRepliesPayload>('/api/appreciation/replies', {
      cookie: cookie.pair,
    })
    expect(history.status).toBe(200)
    expect(history.data?.replies).toHaveLength(3)
    expect(history.data?.replies.map(reply => reply.id).sort()).toEqual([...ids].sort())
    expect(history.data?.replies.filter(reply => reply.publicConsent)).toHaveLength(1)

    requireEmpty(await postReply(cookie.pair, '   '))

    const other = await openLetter(adminCookie, {
      name: 'Other Writer',
      message: 'A separate letter.',
      accessCodeChange: { mode: 'manual', value: 'other writer code' },
    })
    const otherHistory = await api<RecipientRepliesPayload>('/api/appreciation/replies', {
      cookie: other.cookie.pair,
    })
    expect(otherHistory.data?.replies).toEqual([])

    const adminCookieAttempt = await api('/api/appreciation/replies', { cookie: adminCookie })
    expect(adminCookieAttempt.status).toBe(401)

    const detail = await api<{ recipient: AdminRecipientDetail }>(`/api/admin/recipients/${recipient.id}`, {
      cookie: adminCookie,
    })
    expect(detail.data?.recipient.replies).toHaveLength(3)
    expect(detail.data?.recipient.replyCount).toBe(3)
    expect(detail.data?.recipient.replies.every(reply => reply.isRead === false)).toBe(true)
  })
})

describe('reply moderation and public wall controls', () => {
  it('only features consented replies, reflects features publicly, and removes them on request', async () => {
    const c = await openLetter(adminCookie, {
      name: 'Consent Case',
      message: 'A note for the consent test.',
      accessCodeChange: { mode: 'manual', value: 'consent case code' },
    })
    const d = await openLetter(adminCookie, {
      name: 'Second Sharer',
      message: 'Another note for the public wall.',
      accessCodeChange: { mode: 'manual', value: 'second sharer code' },
    })

    const cPrivate = await postReply(c.cookie.pair, 'C private reply that must never be public.', false)
    const cPublic = await postReply(c.cookie.pair, 'C consented reply for the wall.', true)
    const dPublic = await postReply(d.cookie.pair, 'D consented reply for the wall.', true)
    expect(cPrivate.status).toBe(201)
    expect(cPublic.status).toBe(201)
    expect(dPublic.status).toBe(201)

    const privateId = cPrivate.data!.reply.id
    const cPublicId = cPublic.data!.reply.id
    const dPublicId = dPublic.data!.reply.id

    // Database-level trigger: even a direct insert cannot feature a reply without consent.
    const rawClient = createClient({ url: dbUrl })
    try {
      await expect(rawClient.execute({
        sql: 'INSERT INTO public_features (id, reply_id, is_active, featured_at) VALUES (?, ?, 1, ?)',
        args: [randomUUID(), privateId, Date.now()],
      })).rejects.toThrow(/public consent required/i)
    }
    finally {
      rawClient.close()
    }

    const featurePrivate = await api(`/api/admin/replies/${privateId}/feature`, {
      method: 'POST',
      cookie: adminCookie,
    })
    expect(featurePrivate.status).toBe(409)
    expect(featurePrivate.error?.code).toBe('CONSENT_REQUIRED')

    const afterFailedFeature = await api<AdminReplyListPayload>('/api/admin/replies?limit=50', {
      cookie: adminCookie,
    })
    expect(afterFailedFeature.status).toBe(200)
    expect(afterFailedFeature.data?.counts.featured).toBe(0)

    const featureC = await api<{ reply: AdminReply }>(`/api/admin/replies/${cPublicId}/feature`, {
      method: 'POST',
      cookie: adminCookie,
    })
    expect(featureC.status).toBe(200)
    expect(featureC.data?.reply).toMatchObject({
      status: 'featured',
      isFeatured: true,
      isRead: true,
      publicConsent: true,
    })
    expect(featureC.data?.reply.featuredAt).toEqual(expect.any(Number))

    const featureD = await api<{ reply: AdminReply }>(`/api/admin/replies/${dPublicId}/feature`, {
      method: 'POST',
      cookie: adminCookie,
    })
    expect(featureD.status).toBe(200)
    expect(featureD.data?.reply.isFeatured).toBe(true)

    const publicFeatured = await api<PublicFeaturedPayload>('/api/public/featured-replies')
    expect(publicFeatured.status).toBe(200)
    expect(publicFeatured.data?.cardsEnabled).toBe(true)
    expect(publicFeatured.data?.displayInitials).toBe(true)
    expect(publicFeatured.data?.replies.map(reply => reply.message).sort()).toEqual([
      'C consented reply for the wall.',
      'D consented reply for the wall.',
    ])
    for (const reply of publicFeatured.data!.replies) {
      expect(Object.keys(reply).sort()).toEqual(['featuredAt', 'id', 'initials', 'message'])
      expect(reply.initials).toMatch(/^[A-Z]{2}$/)
    }
    expect(JSON.stringify(publicFeatured.data)).not.toContain('C private reply')
    expect(JSON.stringify(publicFeatured.data)).not.toContain('Consent Case')
    expect(JSON.stringify(publicFeatured.data)).not.toContain('Second Sharer')

    const publicBubbles = await api<PublicBubblesPayload>('/api/public/bubbles')
    expect(publicBubbles.status).toBe(200)
    expect(publicBubbles.data?.enabled).toBe(true)
    const featuredBubbles = publicBubbles.data!.bubbles.filter(bubble => bubble.featured)
    expect(featuredBubbles).toHaveLength(2)
    expect(featuredBubbles.map(bubble => bubble.initials).sort()).toEqual(['CC', 'SS'])
    for (const bubble of publicBubbles.data!.bubbles) {
      expect(Object.keys(bubble).sort()).toEqual(['featureId', 'featured', 'id', 'initials'])
      expect(bubble.id).not.toContain(c.recipient.id)
    }
    expect(publicBubbles.text).not.toContain(c.recipient.id)
    expect(publicBubbles.text).not.toContain('Consent Case')

    const landing = await fetch(testUrl('/'))
    const landingHtml = await landing.text()
    expect(landingHtml).toContain('C consented reply for the wall.')
    expect(landingHtml).toContain('A little love,')
    expect(landingHtml).toContain('returned.')
    expect(landingHtml).not.toContain('C private reply')
    expect(landingHtml).not.toContain('Consent Case')
    expect(landingHtml).not.toContain('Second Sharer')

    const detailC = await api<{ recipient: AdminRecipientDetail }>(`/api/admin/recipients/${c.recipient.id}`, {
      cookie: adminCookie,
    })
    expect(detailC.data?.recipient.featuredCount).toBe(1)
    expect(detailC.data?.recipient.replies.find(reply => reply.id === cPublicId)?.status).toBe('featured')

    // A featured reply cannot be silently marked unread.
    const unreadFeatured = await api(`/api/admin/replies/${cPublicId}`, {
      method: 'PATCH',
      cookie: adminCookie,
      body: { action: 'mark_unread' },
    })
    expect(unreadFeatured.status).toBe(409)
    expect(unreadFeatured.error?.code).toBe('REPLY_FEATURED')

    const filtered = await api<AdminReplyListPayload>('/api/admin/replies?status=featured&limit=50', {
      cookie: adminCookie,
    })
    expect(filtered.status).toBe(200)
    expect(filtered.data?.replies.every(reply => reply.status === 'featured')).toBe(true)
    expect(filtered.data?.replies.map(reply => reply.id)).toEqual(expect.arrayContaining([cPublicId, dPublicId]))
    expect(filtered.data?.counts.featured).toBe(2)

    // Archiving a featured reply removes it from the wall at the same time.
    const archived = await api<{ reply: AdminReply }>(`/api/admin/replies/${cPublicId}`, {
      method: 'PATCH',
      cookie: adminCookie,
      body: { action: 'archive' },
    })
    expect(archived.status).toBe(200)
    expect(archived.data?.reply).toMatchObject({
      status: 'archived',
      isArchived: true,
      isFeatured: false,
      isRead: true,
    })

    const afterArchive = await api<PublicFeaturedPayload>('/api/public/featured-replies')
    expect(afterArchive.data?.replies.map(reply => reply.message)).toEqual(['D consented reply for the wall.'])

    const featureArchived = await api(`/api/admin/replies/${cPublicId}/feature`, {
      method: 'POST',
      cookie: adminCookie,
    })
    expect(featureArchived.status).toBe(409)
    expect(featureArchived.error?.code).toBe('REPLY_ARCHIVED')

    const archivedList = await api<AdminReplyListPayload>('/api/admin/replies?status=archived', {
      cookie: adminCookie,
    })
    expect(archivedList.data?.replies.map(reply => reply.id)).toContain(cPublicId)
    expect(archivedList.data?.counts.archived).toBeGreaterThanOrEqual(1)

    const search = await api<AdminReplyListPayload>('/api/admin/replies?q=Consent%20Case&status=all', {
      cookie: adminCookie,
    })
    expect(search.data?.replies.every(reply => reply.recipientName.includes('Consent Case'))).toBe(true)

    const restored = await api<{ reply: AdminReply }>(`/api/admin/replies/${cPublicId}`, {
      method: 'PATCH',
      cookie: adminCookie,
      body: { action: 'unarchive' },
    })
    expect(restored.data?.reply).toMatchObject({ status: 'read', isArchived: false, isFeatured: false, isRead: true })

    const reFeatured = await api<{ reply: AdminReply }>(`/api/admin/replies/${cPublicId}/feature`, {
      method: 'POST',
      cookie: adminCookie,
    })
    expect(reFeatured.data?.reply.status).toBe('featured')

    const unfeatured = await api<{ reply: AdminReply }>(`/api/admin/replies/${cPublicId}/feature`, {
      method: 'DELETE',
      cookie: adminCookie,
    })
    expect(unfeatured.status).toBe(200)
    expect(unfeatured.data?.reply).toMatchObject({ status: 'read', isFeatured: false })
    expect(unfeatured.data?.reply.featuredAt).toBeNull()

    const afterRemoval = await api<PublicFeaturedPayload>('/api/public/featured-replies')
    expect(afterRemoval.data?.replies.map(reply => reply.id)).not.toContain(cPublicId)
    expect(afterRemoval.data?.replies.map(reply => reply.message)).toEqual(['D consented reply for the wall.'])

    // A private reply can still be read and marked, but never appears publicly.
    const markRead = await api<{ reply: AdminReply }>(`/api/admin/replies/${privateId}`, {
      method: 'PATCH',
      cookie: adminCookie,
      body: { action: 'mark_read' },
    })
    expect(markRead.data?.reply).toMatchObject({ status: 'read', isRead: true })
    const markUnread = await api<{ reply: AdminReply }>(`/api/admin/replies/${privateId}`, {
      method: 'PATCH',
      cookie: adminCookie,
      body: { action: 'mark_unread' },
    })
    expect(markUnread.data?.reply).toMatchObject({ status: 'new', isRead: false })

    const inbox = await api<AdminReplyListPayload>('/api/admin/replies?limit=50', { cookie: adminCookie })
    expect(inbox.data?.counts).toMatchObject({
      featured: 1,
      archived: 0,
    })

    const dashboard = await api<AdminDashboardPayload>('/api/admin/dashboard', { cookie: adminCookie })
    const allRecipients = await api<AdminRecipientListPayload>('/api/admin/recipients?limit=50', { cookie: adminCookie })
    const activeRecipients = await api<AdminRecipientListPayload>('/api/admin/recipients?status=active&limit=50', { cookie: adminCookie })
    const stats = dashboard.data!.stats
    expect(stats.totalRecipients).toBe(allRecipients.data!.pagination.total)
    expect(stats.activeRecipients).toBe(activeRecipients.data!.pagination.total)
    expect(stats.totalOpenings).toBe(allRecipients.data!.recipients.reduce((sum, person) => sum + person.openCount, 0))
    expect(stats.totalReplies).toBe(inbox.data!.counts.all)
    expect(stats.featuredReplies).toBe(inbox.data!.counts.featured)
    expect(stats.unreadReplies).toBe(inbox.data!.counts.new)
    expect(stats.unreadReplies).toBeGreaterThanOrEqual(1)
    expect(dashboard.data!.recentUnread.every(reply => reply.status === 'new')).toBe(true)

    // Leave two active public features (C and D) for the settings checks below.
    const featureCAgain = await api<{ reply: AdminReply }>(`/api/admin/replies/${cPublicId}/feature`, {
      method: 'POST',
      cookie: adminCookie,
    })
    expect(featureCAgain.status).toBe(200)
    expect(featureCAgain.data?.reply.isFeatured).toBe(true)
  })

  it('applies wall settings dynamically: limits, initials, cards, bubbles, animations and the master switch', async () => {
    const patchSettings = (body: Partial<WallSettings>) => api<WallSettings>('/api/admin/settings', {
      method: 'PATCH',
      cookie: adminCookie,
      body,
    })

    const initial = await api<WallSettings>('/api/admin/settings', { cookie: adminCookie })
    expect(initial.status).toBe(200)
    expect(initial.data).toEqual(DEFAULT_WALL_SETTINGS)

    const invalid = await patchSettings({ maxVisibleBubbles: 2, maxFeaturedBubbles: 4 })
    expect(invalid.status).toBe(422)
    expect(invalid.error?.fieldErrors?.maxFeaturedBubbles?.[0]).toMatch(/cannot exceed/i)

    const outOfRange = await patchSettings({ maxVisibleBubbles: 65 })
    expect(outOfRange.status).toBe(422)
    expect(outOfRange.error?.fieldErrors?.maxVisibleBubbles?.[0]).toBeTruthy()

    const limited = await patchSettings({ maxVisibleBubbles: 3, maxFeaturedBubbles: 1 })
    expect(limited.status).toBe(200)
    expect(limited.data).toMatchObject({ maxVisibleBubbles: 3, maxFeaturedBubbles: 1 })

    const limitedBubbles = await api<PublicBubblesPayload>('/api/public/bubbles')
    expect(limitedBubbles.data?.bubbles).toHaveLength(3)
    expect(limitedBubbles.data?.bubbles.filter(bubble => bubble.featured)).toHaveLength(1)

    const hiddenInitials = await patchSettings({
      maxFeaturedBubbles: 2,
      displayInitials: false,
      maxVisibleBubbles: 3,
    })
    expect(hiddenInitials.status).toBe(200)

    const bubblesWithHiddenInitials = await api<PublicBubblesPayload>('/api/public/bubbles')
    expect(bubblesWithHiddenInitials.data?.bubbles).toHaveLength(3)
    expect(bubblesWithHiddenInitials.data?.bubbles.filter(bubble => bubble.featured)).toHaveLength(2)
    // Bubbles always keep their initials; the setting only hides them on cards/previews.
    expect(bubblesWithHiddenInitials.data?.bubbles.every(bubble => /^[A-Z]{2}$/.test(bubble.initials))).toBe(true)

    const hiddenInitialsCards = await api<PublicFeaturedPayload>('/api/public/featured-replies')
    expect(hiddenInitialsCards.data?.displayInitials).toBe(false)
    expect(hiddenInitialsCards.data?.replies.length).toBeGreaterThan(0)
    expect(hiddenInitialsCards.data?.replies.every(reply => reply.initials === null)).toBe(true)

    const reduced = await patchSettings({
      bubbleAnimationsEnabled: false,
      reducedEffects: true,
      displayInitials: true,
    })
    expect(reduced.status).toBe(200)
    const reducedBubbles = await api<PublicBubblesPayload>('/api/public/bubbles')
    expect(reducedBubbles.data?.animated).toBe(false)
    expect(reducedBubbles.data?.reducedEffects).toBe(true)

    const cardsOff = await patchSettings({ featuredCardsEnabled: false })
    expect(cardsOff.status).toBe(200)
    const cardsOffFeatured = await api<PublicFeaturedPayload>('/api/public/featured-replies')
    expect(cardsOffFeatured.data?.cardsEnabled).toBe(false)
    // Replies remain available for featured bubble previews while the wall is on.
    expect(cardsOffFeatured.data?.replies.length).toBeGreaterThan(0)

    const landingWithoutCards = await (await fetch(testUrl('/'))).text()
    expect(landingWithoutCards).not.toContain('A little love,')
    expect(landingWithoutCards).not.toContain('Shared with permission')

    const bubblesOff = await patchSettings({ bubblesEnabled: false, featuredCardsEnabled: true })
    expect(bubblesOff.status).toBe(200)
    const bubblesOffPayload = await api<PublicBubblesPayload>('/api/public/bubbles')
    expect(bubblesOffPayload.data).toEqual({
      enabled: false,
      animated: false,
      reducedEffects: true,
      bubbles: [],
    })
    const cardsBackOn = await api<PublicFeaturedPayload>('/api/public/featured-replies')
    expect(cardsBackOn.data?.cardsEnabled).toBe(true)
    expect(cardsBackOn.data?.replies.length).toBeGreaterThan(0)

    const wallOff = await patchSettings({ publicWallEnabled: false })
    expect(wallOff.status).toBe(200)
    expect((await api<PublicBubblesPayload>('/api/public/bubbles')).data?.enabled).toBe(false)
    expect((await api<PublicBubblesPayload>('/api/public/bubbles')).data?.bubbles).toEqual([])
    expect((await api<PublicFeaturedPayload>('/api/public/featured-replies')).data).toEqual({
      cardsEnabled: false,
      displayInitials: true,
      replies: [],
    })

    const landingWithWallOff = await (await fetch(testUrl('/'))).text()
    expect(landingWithWallOff).toContain('To the people who made')
    expect(landingWithWallOff).not.toContain('A little love,')
    expect(landingWithWallOff).not.toContain('D consented reply for the wall.')

    const restored = await patchSettings({ ...DEFAULT_WALL_SETTINGS })
    expect(restored.status).toBe(200)
    expect(restored.data).toEqual(DEFAULT_WALL_SETTINGS)

    // Settings are read from the database on each request, not cached in memory.
    const persisted = await api<WallSettings>('/api/admin/settings', { cookie: adminCookie })
    expect(persisted.data).toEqual(DEFAULT_WALL_SETTINGS)
  })
})

describe('rate limiting and final guardrails', () => {
  it('rate-limits repeated failed access-code attempts without leaking details', async () => {
    const failed: ApiResult<{ validated: true }>[] = []
    for (let attempt = 0; attempt < 6; attempt += 1) {
      failed.push(await validateCode('definitely-not-a-real-code-for-rate-limit'))
    }

    expect(failed.every(result => result.status === 401)).toBe(true)
    expect(failed.every(result => result.error?.message === failed[0]!.error?.message)).toBe(true)
    expect(failed[0]!.error?.message).not.toMatch(/rate|attempt|inactive|exist/i)

    const blocked = await validateCode('definitely-not-a-real-code-for-rate-limit')
    expect(blocked.status).toBe(429)
    expect(blocked.error?.code).toBe('RATE_LIMITED')
    expect(blocked.error?.message).toMatch(/wait/i)
    expect(Number(blocked.headers.get('retry-after'))).toBeGreaterThan(0)
    expect(blocked.text).not.toMatch(/sqlite|stack|at .*node_modules/i)
  })

  it('rate-limits a recipient flooding replies while keeping normal replies available', async () => {
    const { cookie } = await openLetter(adminCookie, {
      name: 'Rate Limit Writer',
      message: 'A letter for testing reply limits.',
      accessCodeChange: { mode: 'manual', value: 'rate limit writer code' },
    })

    for (let index = 0; index < 6; index += 1) {
      const reply = await postReply(cookie.pair, `Reply number ${index + 1}.`, index % 2 === 0)
      expect(reply.status).toBe(201)
    }

    const blocked = await postReply(cookie.pair, 'This one is one too many.', false)
    expect(blocked.status).toBe(429)
    expect(blocked.error?.code).toBe('RATE_LIMITED')
    expect(Number(blocked.headers.get('retry-after'))).toBeGreaterThan(0)

    const history = await api<RecipientRepliesPayload>('/api/appreciation/replies', {
      cookie: cookie.pair,
    })
    expect(history.data?.replies).toHaveLength(6)
  })

  it('returns a safe validation error for malformed or missing input', async () => {
    const invalidJson = await fetch(testUrl('/api/public/validate-code'), {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: '{ not json',
    })
    expect(invalidJson.status).toBe(400)
    const invalidJsonBody = await invalidJson.json() as { error: ApiErrorShape }
    expect(invalidJsonBody.error.code).toBe('INVALID_BODY')

    const missingCode = await api('/api/public/validate-code', { method: 'POST', body: {} })
    expect(missingCode.status).toBe(422)
    expect(missingCode.error?.fieldErrors?.accessCode?.[0]).toBeTruthy()

    const invalidSettings = await api('/api/admin/settings', {
      method: 'PATCH',
      cookie: adminCookie,
      body: {},
    })
    expect(invalidSettings.status).toBe(422)
    expect(invalidSettings.error?.code).toBe('VALIDATION_ERROR')
  })

  it('rejects cross-origin state changes and adds production security headers', async () => {
    const crossOrigin = await api('/api/public/validate-code', {
      method: 'POST',
      body: { accessCode: 'cross-origin-attempt' },
      headers: {
        origin: 'https://evil.example',
        'sec-fetch-site': 'cross-site',
      },
    })
    expect(crossOrigin.status).toBe(403)
    expect(crossOrigin.error?.code).toBe('CROSS_ORIGIN_REQUEST')

    const sameOriginUrl = new URL(testUrl('/'))
    const sameOrigin = await api<{ validated: true }>('/api/public/validate-code', {
      method: 'POST',
      body: { accessCode: 'same-origin-allowed' },
      headers: {
        origin: sameOriginUrl.origin,
        'sec-fetch-site': 'same-origin',
      },
    })
    // Origin is accepted; the unknown code then fails with the normal generic error.
    expect(sameOrigin.status).toBe(401)
    expect(sameOrigin.error?.code).toBe('CODE_NOT_RECOGNIZED')

    const page = await fetch(testUrl('/'))
    expect(page.headers.get('x-content-type-options')).toBe('nosniff')
    expect(page.headers.get('x-frame-options')).toBe('DENY')
    expect(page.headers.get('referrer-policy')).toBe('strict-origin-when-cross-origin')
    expect(page.headers.get('content-security-policy')).toContain('frame-ancestors \'none\'')
  })
})

function requireEmpty(result: ApiResult<unknown>): void {
  expect(result.status).toBe(422)
  expect(result.error?.code).toBe('VALIDATION_ERROR')
}
