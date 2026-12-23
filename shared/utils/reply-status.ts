import type { ReplyStatus } from '../types'

/**
 * Status is derived, never stored, so consent, reading, archiving and featuring
 * cannot drift out of sync. An active feature always takes precedence.
 */
export function deriveReplyStatus(input: { isRead: boolean; isArchived: boolean; isFeatured: boolean }): ReplyStatus {
  if (input.isFeatured) {
    return 'featured'
  }
  if (input.isArchived) {
    return 'archived'
  }
  return input.isRead ? 'read' : 'new'
}
