import { afterEach, describe, expect, it } from 'vitest'
import {
  fingerprintRateLimitPart,
  generateAccessCode,
  generateSessionToken,
  hashAccessCode,
  hashSessionToken,
} from '../../server/utils/crypto'

const ORIGINAL_PEPPER = process.env.ACCESS_CODE_PEPPER

afterEach(() => {
  process.env.ACCESS_CODE_PEPPER = ORIGINAL_PEPPER
})

describe('generated access codes', () => {
  it('produces readable, unambiguous 12-character codes', () => {
    const code = generateAccessCode()
    expect(code).toMatch(/^[A-HJ-NP-Z2-9]{4}-[A-HJ-NP-Z2-9]{4}-[A-HJ-NP-Z2-9]{4}$/)
    expect(code).not.toMatch(/[IO01]/)
  })

  it('does not repeat across a large sample', () => {
    const codes = new Set(Array.from({ length: 300 }, () => generateAccessCode()))
    expect(codes.size).toBe(300)
  })
})

describe('access code hashing', () => {
  it('is deterministic for equivalent normalized codes', () => {
    const first = hashAccessCode('  Thank YOU 2026  ')
    const second = hashAccessCode('thank you 2026')

    expect(first).toBe(second)
    expect(first).toMatch(/^[a-f0-9]{64}$/)
    expect(first).not.toContain('thank')
  })

  it('distinguishes different codes, including internal punctuation', () => {
    expect(hashAccessCode('thank you 2026')).not.toBe(hashAccessCode('thank you 2027'))
    expect(hashAccessCode('for ada!')).not.toBe(hashAccessCode('for ada?'))
  })

  it('depends on the server pepper', () => {
    const first = hashAccessCode('our trip')
    process.env.ACCESS_CODE_PEPPER = 'a-different-test-pepper-value'
    expect(hashAccessCode('our trip')).not.toBe(first)
  })

  it('fails safely when the pepper is missing or too short', () => {
    process.env.ACCESS_CODE_PEPPER = ''
    expect(() => hashAccessCode('ada')).toThrow(/ACCESS_CODE_PEPPER/)
    process.env.ACCESS_CODE_PEPPER = 'short'
    expect(() => hashAccessCode('ada')).toThrow(/ACCESS_CODE_PEPPER/)
  })

  it('keys rate-limit fingerprints instead of storing raw values', () => {
    const fingerprint = fingerprintRateLimitPart('203.0.113.10')
    expect(fingerprint).toHaveLength(24)
    expect(fingerprint).not.toContain('203.0.113.10')
    expect(fingerprintRateLimitPart('203.0.113.10')).toBe(fingerprint)
    expect(fingerprintRateLimitPart('203.0.113.11')).not.toBe(fingerprint)
  })
})

describe('session tokens', () => {
  it('generates high-entropy tokens and stores only their SHA-256 hash', () => {
    const first = generateSessionToken()
    const second = generateSessionToken()

    expect(first).not.toBe(second)
    expect(first.length).toBeGreaterThanOrEqual(42)
    expect(hashSessionToken(first)).toMatch(/^[a-f0-9]{64}$/)
    expect(hashSessionToken(first)).not.toContain(first)
    expect(hashSessionToken(first)).toBe(hashSessionToken(first))
  })
})
