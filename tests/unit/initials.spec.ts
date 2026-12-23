import { describe, expect, it } from 'vitest'
import { getInitials } from '#shared/utils/initials'

describe('getInitials', () => {
  it('uses the first and last name', () => {
    expect(getInitials('Ifechukwu Ogidi')).toBe('IO')
    expect(getInitials('Ada Obi')).toBe('AO')
    expect(getInitials('Chinedu Eze')).toBe('CE')
    expect(getInitials('Mary Jane Watson')).toBe('MW')
  })

  it('handles a single name and surrounding whitespace', () => {
    expect(getInitials('Ada')).toBe('A')
    expect(getInitials('  Ifechukwu   Ogidi  ')).toBe('IO')
  })

  it('handles accented and non-Latin names', () => {
    expect(getInitials('Élodie Ñúñez')).toBe('ÉÑ')
    expect(getInitials('李 明')).toBe('李明')
  })

  it('finds letter-like characters after leading symbols', () => {
    expect(getInitials('🌟 Ada Lovelace')).toBe('AL')
  })

  it('has a safe fallback for an empty name', () => {
    expect(getInitials('   ')).toBe('•')
  })
})
