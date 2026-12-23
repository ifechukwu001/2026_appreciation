import { describe, expect, it } from 'vitest'
import {
  accessCodeSchema,
  adminLoginSchema,
  adminPasswordSchema,
  emailSchema,
  optionalImageUrlSchema,
  recipientCreateSchema,
  recipientUpdateSchema,
  replyCreateSchema,
  replyListQuerySchema,
  replyUpdateSchema,
  validateAccessCodeSchema,
  wallSettingsSchema,
  wallSettingsUpdateSchema,
} from '#shared/schemas'
import { DEFAULT_WALL_SETTINGS } from '#shared/constants'

describe('access code schemas', () => {
  it('normalizes any non-empty text for validation requests', () => {
    const parsed = validateAccessCodeSchema.parse({ accessCode: '  Thank YOU 2026  ' })
    expect(parsed.accessCode).toBe('thank you 2026')
  })

  it('accepts emoji and punctuation and rejects blank or overlong values', () => {
    expect(accessCodeSchema.parse('  🌙 for you!  ')).toBe('🌙 for you!')
    expect(accessCodeSchema.safeParse('   ').success).toBe(false)
    expect(accessCodeSchema.safeParse('').success).toBe(false)
    expect(accessCodeSchema.safeParse('a'.repeat(128)).success).toBe(true)
    expect(accessCodeSchema.safeParse('a'.repeat(129)).success).toBe(false)
    expect(accessCodeSchema.safeParse('😀'.repeat(128)).success).toBe(true)
    expect(accessCodeSchema.safeParse('😀'.repeat(129)).success).toBe(false)
    expect(accessCodeSchema.safeParse(undefined).success).toBe(false)
    expect(accessCodeSchema.safeParse(12345).success).toBe(false)
  })
})

describe('image URL validation', () => {
  it('accepts https URLs and treats empty values as no image', () => {
    expect(optionalImageUrlSchema.parse('https://images.example.com/ada.jpg')).toBe('https://images.example.com/ada.jpg')
    expect(optionalImageUrlSchema.parse('')).toBeNull()
    expect(optionalImageUrlSchema.parse('   ')).toBeNull()
    expect(optionalImageUrlSchema.parse(null)).toBeNull()
    expect(optionalImageUrlSchema.parse(undefined)).toBeNull()
  })

  it('rejects insecure, malformed, credentialed and non-network URLs', () => {
    const rejected = [
      'http://images.example.com/ada.jpg',
      'javascript:alert(1)',
      'data:image/png;base64,AAAA',
      'ftp://example.com/ada.jpg',
      'not a url',
      'https://user:secret@example.com/ada.jpg',
      `https://example.com/${'a'.repeat(1000)}`,
    ]

    for (const value of rejected) {
      expect(optionalImageUrlSchema.safeParse(value).success, value).toBe(false)
    }
  })
})

describe('recipient schemas', () => {
  it('normalizes a manual access code and defaults the recipient to active', () => {
    const parsed = recipientCreateSchema.parse({
      name: '  Ada Obi  ',
      message: '  Thank you for everything.  ',
      imageUrl: '',
      accessCodeChange: { mode: 'manual', value: '  Our Trip 2026  ' },
    })

    expect(parsed).toMatchObject({
      name: 'Ada Obi',
      message: 'Thank you for everything.',
      imageUrl: null,
      isActive: true,
      accessCodeChange: { mode: 'manual', value: 'our trip 2026' },
    })
  })

  it('requires a name and message, and allows generated-code mode', () => {
    expect(recipientCreateSchema.safeParse({ name: '', message: 'Hello', imageUrl: null }).success).toBe(false)
    expect(recipientCreateSchema.safeParse({ name: 'Ada', message: '   ', imageUrl: null }).success).toBe(false)
    expect(recipientCreateSchema.parse({
      name: 'Ada',
      message: 'Hello',
      imageUrl: null,
      accessCodeChange: { mode: 'generate' },
    }).accessCodeChange).toEqual({ mode: 'generate' })
  })

  it('normalizes and limits the optional dedication line', () => {
    expect(recipientCreateSchema.parse({
      name: 'Ada',
      message: 'Hello',
      imageUrl: null,
      dedication: '  Because you made this year mean something.  ',
    }).dedication).toBe('Because you made this year mean something.')
    expect(recipientCreateSchema.parse({
      name: 'Ada',
      message: 'Hello',
      imageUrl: null,
      dedication: '   ',
    }).dedication).toBeNull()
    expect(recipientCreateSchema.safeParse({
      name: 'Ada',
      message: 'Hello',
      imageUrl: null,
      dedication: 'a'.repeat(161),
    }).success).toBe(false)
  })

  it('requires at least one field on update and allows clearing the image', () => {
    expect(recipientUpdateSchema.safeParse({}).success).toBe(false)
    expect(recipientUpdateSchema.parse({ imageUrl: '' }).imageUrl).toBeNull()
    expect(recipientUpdateSchema.parse({ dedication: '  A custom line.  ' }).dedication).toBe('A custom line.')
    expect(recipientUpdateSchema.parse({ isActive: false })).toEqual({ isActive: false })
  })
})

describe('reply schemas', () => {
  it('keeps public consent optional and off by default', () => {
    const parsed = replyCreateSchema.parse({ message: '  A memory I keep coming back to.  ' })
    expect(parsed.publicConsent).toBe(false)
    expect(parsed.message).toBe('A memory I keep coming back to.')
  })

  it('validates reply length and moderation actions', () => {
    expect(replyCreateSchema.safeParse({ message: '' }).success).toBe(false)
    expect(replyCreateSchema.safeParse({ message: 'a'.repeat(3000) }).success).toBe(true)
    expect(replyCreateSchema.safeParse({ message: 'a'.repeat(3001) }).success).toBe(false)
    expect(replyCreateSchema.safeParse({ message: 'Hi', publicConsent: 'yes' }).success).toBe(false)

    for (const action of ['mark_read', 'mark_unread', 'archive', 'unarchive']) {
      expect(replyUpdateSchema.safeParse({ action }).success).toBe(true)
    }
    expect(replyUpdateSchema.safeParse({ action: 'feature' }).success).toBe(false)
  })
})

describe('query and auth schemas', () => {
  it('coerces pagination with safe defaults and limits', () => {
    expect(replyListQuerySchema.parse({})).toEqual({ page: 1, limit: 20, q: undefined, status: 'all' })
    expect(replyListQuerySchema.parse({ page: '3', limit: '50', q: '  Ada  ', status: 'featured' })).toEqual({
      page: 3,
      limit: 50,
      q: 'Ada',
      status: 'featured',
    })
    expect(replyListQuerySchema.safeParse({ limit: '51' }).success).toBe(false)
    expect(replyListQuerySchema.safeParse({ page: '0' }).success).toBe(false)
    expect(replyListQuerySchema.safeParse({ page: '1.5' }).success).toBe(false)
    expect(replyListQuerySchema.safeParse({ status: 'deleted' }).success).toBe(false)
  })

  it('normalizes admin emails and enforces password length', () => {
    expect(emailSchema.parse('  Admin@Example.COM ')).toBe('admin@example.com')
    expect(emailSchema.safeParse('not-an-email').success).toBe(false)
    expect(adminPasswordSchema.safeParse('short').success).toBe(false)
    expect(adminPasswordSchema.safeParse('a'.repeat(12)).success).toBe(true)
    expect(adminPasswordSchema.safeParse('a'.repeat(129)).success).toBe(false)
    expect(adminLoginSchema.safeParse({ email: 'admin@example.com', password: '' }).success).toBe(false)
  })
})

describe('public wall settings schema', () => {
  it('accepts the defaults', () => {
    expect(wallSettingsSchema.parse(DEFAULT_WALL_SETTINGS)).toEqual(DEFAULT_WALL_SETTINGS)
  })

  it('rejects out-of-range limits and fractional values', () => {
    expect(wallSettingsSchema.safeParse({ ...DEFAULT_WALL_SETTINGS, maxVisibleBubbles: 65 }).success).toBe(false)
    expect(wallSettingsSchema.safeParse({ ...DEFAULT_WALL_SETTINGS, maxVisibleBubbles: -1 }).success).toBe(false)
    expect(wallSettingsSchema.safeParse({ ...DEFAULT_WALL_SETTINGS, maxFeaturedBubbles: 13 }).success).toBe(false)
    expect(wallSettingsSchema.safeParse({ ...DEFAULT_WALL_SETTINGS, maxVisibleBubbles: 2.5 }).success).toBe(false)
  })

  it('rejects more featured bubbles than total bubbles', () => {
    const result = wallSettingsSchema.safeParse({
      ...DEFAULT_WALL_SETTINGS,
      maxVisibleBubbles: 4,
      maxFeaturedBubbles: 5,
    })

    expect(result.success).toBe(false)
    if (!result.success) {
      expect(result.error.issues[0]?.path).toEqual(['maxFeaturedBubbles'])
    }
  })

  it('allows partial updates but requires at least one field', () => {
    expect(wallSettingsUpdateSchema.parse({ bubblesEnabled: false })).toEqual({ bubblesEnabled: false })
    expect(wallSettingsUpdateSchema.safeParse({}).success).toBe(false)
    expect(wallSettingsUpdateSchema.safeParse({ publicWallEnabled: 'yes' }).success).toBe(false)
  })
})
