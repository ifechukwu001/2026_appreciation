import { describe, expect, it } from 'vitest'
import { hashPassword, verifyDummyPassword, verifyPassword } from '../../server/utils/password'

describe('admin password hashing', () => {
  it('produces Argon2id hashes that verify only the correct password', async () => {
    const passwordHash = await hashPassword('Correct-Horse-Battery-2026!')

    expect(passwordHash).toMatch(/^\$argon2id\$/)
    expect(passwordHash).not.toContain('Correct-Horse-Battery-2026!')
    expect(await verifyPassword(passwordHash, 'Correct-Horse-Battery-2026!')).toBe(true)
    expect(await verifyPassword(passwordHash, 'correct-horse-battery-2026!')).toBe(false)
    expect(await verifyPassword(passwordHash, 'something-else')).toBe(false)
  })

  it('salts every hash so equal passwords do not share a digest', async () => {
    const first = await hashPassword('Repeated-Password-2026!')
    const second = await hashPassword('Repeated-Password-2026!')

    expect(first).not.toBe(second)
    expect(await verifyPassword(first, 'Repeated-Password-2026!')).toBe(true)
    expect(await verifyPassword(second, 'Repeated-Password-2026!')).toBe(true)
  })

  it('returns false instead of throwing for malformed stored hashes', async () => {
    expect(await verifyPassword('not-a-hash', 'anything')).toBe(false)
    expect(await verifyPassword('', 'anything')).toBe(false)
  })

  it('has a working dummy verification path for unknown admin emails', async () => {
    await expect(verifyDummyPassword('some-password')).resolves.toBeUndefined()
  })
})
