import { ACCESS_CODE_MAX_LENGTH } from '../constants'

/**
 * Codes are forgiving about outer whitespace and letter case, while preserving
 * internal spaces, punctuation, accents and emoji.
 */
export function normalizeAccessCode(input: string): string {
  return input.normalize('NFC').trim().toLowerCase()
}

/** Counts user-perceived characters closely enough for UI limits (Unicode code points). */
export function accessCodeCharacterLength(input: string): number {
  return Array.from(input.normalize('NFC').trim()).length
}

export function isValidAccessCode(input: string): boolean {
  const length = accessCodeCharacterLength(input)
  return length >= 1 && length <= ACCESS_CODE_MAX_LENGTH
}

export type AccessCodeStrength = 'strong' | 'fair' | 'weak'

export interface AccessCodeStrengthResult {
  rating: AccessCodeStrength
  label: string
  hint: string
}

export function assessAccessCodeStrength(input: string): AccessCodeStrengthResult {
  const normalized = normalizeAccessCode(input)
  const length = Array.from(normalized).length
  const unique = new Set(Array.from(normalized)).size

  if (length >= 14 && unique >= 6) {
    return {
      rating: 'strong',
      label: 'Strong',
      hint: 'Hard to guess. Keep it somewhere safe or share it privately.',
    }
  }

  if (length >= 8 && unique >= 4) {
    return {
      rating: 'fair',
      label: 'Reasonable',
      hint: 'A longer phrase or a generated code would be harder to guess.',
    }
  }

  return {
    rating: 'weak',
    label: 'Easy to guess',
    hint: 'This still works, but short or repetitive codes are easier to guess. A longer phrase or generated code is safer.',
  }
}

/** Formats a generated code for display: ABCD-EFGH-JKLM. */
export function formatAccessCodeForDisplay(code: string): string {
  const compact = code.replace(/[^A-Z0-9]/gi, '').toUpperCase()
  return compact.replace(/(.{4})(?=.)/g, '$1-')
}
