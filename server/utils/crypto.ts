import { createHash, createHmac, randomBytes } from 'node:crypto'
import { GENERATED_CODE_ALPHABET, GENERATED_CODE_LENGTH } from '#shared/constants'
import { formatAccessCodeForDisplay, normalizeAccessCode } from '#shared/utils/access-code'

const ACCESS_CODE_ALPHABET_LENGTH = 32

function getAccessCodePepper(): string {
  const pepper = process.env.ACCESS_CODE_PEPPER?.trim()
  if (!pepper || pepper.length < 16) {
    throw new Error('ACCESS_CODE_PEPPER is missing or too short.')
  }
  return pepper
}

/**
 * Generates a 12-character code (60 bits of entropy). Because 256 is divisible
 * by 32, taking each byte modulo the alphabet length is unbiased.
 */
export function generateAccessCode(): string {
  if (GENERATED_CODE_ALPHABET.length !== ACCESS_CODE_ALPHABET_LENGTH) {
    throw new Error('Generated access-code alphabet must contain exactly 32 characters.')
  }
  const bytes = randomBytes(GENERATED_CODE_LENGTH)
  let compact = ''

  for (let index = 0; index < GENERATED_CODE_LENGTH; index += 1) {
    compact += GENERATED_CODE_ALPHABET[bytes[index]! % ACCESS_CODE_ALPHABET_LENGTH]
  }

  return formatAccessCodeForDisplay(compact)
}

/**
 * Keyed hash of the normalized code. A fast deterministic hash is appropriate
 * because generated codes carry 60 bits of entropy and validation must be able
 * to look the digest up directly. The pepper protects weak custom codes if the
 * database is ever exposed.
 */
export function hashAccessCode(code: string): string {
  return createHmac('sha256', getAccessCodePepper())
    .update(normalizeAccessCode(code), 'utf8')
    .digest('hex')
}

export function generateSessionToken(): string {
  return randomBytes(32).toString('base64url')
}

export function hashSessionToken(token: string): string {
  return createHash('sha256').update(token, 'utf8').digest('hex')
}

/** Keyed, non-reversible fingerprint used for rate-limit keys. */
export function fingerprintRateLimitPart(value: string): string {
  return createHmac('sha256', getAccessCodePepper())
    .update(value, 'utf8')
    .digest('base64url')
    .slice(0, 24)
}
