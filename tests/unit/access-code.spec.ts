import { describe, expect, it } from 'vitest'
import {
  accessCodeCharacterLength,
  assessAccessCodeStrength,
  formatAccessCodeForDisplay,
  isValidAccessCode,
  normalizeAccessCode,
} from '#shared/utils/access-code'

describe('access code helpers', () => {
  it('ignores outer whitespace and letter case while preserving inner characters', () => {
    expect(normalizeAccessCode('  Thank YOU 2026  ')).toBe('thank you 2026')
    expect(normalizeAccessCode('Our  trip!')).toBe('our  trip!')
    expect(normalizeAccessCode('🌙 for you')).toBe('🌙 for you')
  })

  it('normalizes equivalent Unicode compositions', () => {
    const composed = 'Café'
    const decomposed = 'Cafe\u0301'
    expect(normalizeAccessCode(composed)).toBe(normalizeAccessCode(decomposed))
  })

  it('accepts any non-empty text up to 128 characters', () => {
    expect(isValidAccessCode('a')).toBe(true)
    expect(isValidAccessCode('  Our trip 2026!  ')).toBe(true)
    expect(isValidAccessCode('😀')).toBe(true)
    expect(isValidAccessCode('😀'.repeat(128))).toBe(true)

    expect(isValidAccessCode('')).toBe(false)
    expect(isValidAccessCode('   ')).toBe(false)
    expect(isValidAccessCode('😀'.repeat(129))).toBe(false)
  })

  it('counts Unicode code points rather than UTF-16 units', () => {
    expect(accessCodeCharacterLength('😀')).toBe(1)
    expect(accessCodeCharacterLength('  thank you  ')).toBe(9)
  })

  it('rates short or repetitive codes as weak without rejecting them', () => {
    expect(assessAccessCodeStrength('ada').rating).toBe('weak')
    expect(assessAccessCodeStrength('aaaaaaaaaa').rating).toBe('weak')
    expect(assessAccessCodeStrength('')).toMatchObject({ rating: 'weak', label: 'Easy to guess' })
  })

  it('rates moderate passphrases as fair and longer ones as strong', () => {
    expect(assessAccessCodeStrength('summer2026').rating).toBe('fair')
    expect(assessAccessCodeStrength('Thank you 2026').rating).toBe('strong')
    expect(assessAccessCodeStrength('ABCD-EFGH-JKLM').rating).toBe('strong')
  })

  it('formats generated codes in readable groups of four', () => {
    expect(formatAccessCodeForDisplay('ABCDEFGHJKLM')).toBe('ABCD-EFGH-JKLM')
    expect(formatAccessCodeForDisplay('abcd-efgh-jklm')).toBe('ABCD-EFGH-JKLM')
    expect(formatAccessCodeForDisplay('ABC')).toBe('ABC')
  })
})
