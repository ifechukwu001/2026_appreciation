import { describe, expect, it } from 'vitest'
import { deriveReplyStatus } from '#shared/utils/reply-status'

describe('deriveReplyStatus', () => {
  it('prefers featured over every other state', () => {
    expect(deriveReplyStatus({ isRead: true, isArchived: false, isFeatured: true })).toBe('featured')
    expect(deriveReplyStatus({ isRead: false, isArchived: true, isFeatured: true })).toBe('featured')
  })

  it('reports archived replies separately from read and unread ones', () => {
    expect(deriveReplyStatus({ isRead: true, isArchived: true, isFeatured: false })).toBe('archived')
    expect(deriveReplyStatus({ isRead: false, isArchived: true, isFeatured: false })).toBe('archived')
  })

  it('distinguishes new replies from read replies', () => {
    expect(deriveReplyStatus({ isRead: false, isArchived: false, isFeatured: false })).toBe('new')
    expect(deriveReplyStatus({ isRead: true, isArchived: false, isFeatured: false })).toBe('read')
  })
})
