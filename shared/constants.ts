import type { WallSettings } from './types'

export const APP_NAME = '2026 Appreciation'
export const OWNER_NAME = 'Ifechukwu Ogidi'

export const SESSION_COOKIES = {
  admin: 'appreciation_admin_session',
  recipient: 'appreciation_recipient_session',
} as const

export const SESSION_TTL_MS = {
  admin: 12 * 60 * 60 * 1000,
  recipient: 30 * 24 * 60 * 60 * 1000,
} as const

export const GENERATED_CODE_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'
export const GENERATED_CODE_LENGTH = 12
export const ACCESS_CODE_MAX_LENGTH = 128

export const RECIPIENT_NAME_MAX_LENGTH = 100
export const DEDICATION_MAX_LENGTH = 160
export const DEFAULT_RECIPIENT_DEDICATION = 'Because you made this year mean something.'
export const IMAGE_URL_MAX_LENGTH = 1000
export const MESSAGE_MAX_LENGTH = 20_000
export const REPLY_MESSAGE_MAX_LENGTH = 3_000

export const ADMIN_PASSWORD_MIN_LENGTH = 12
export const ADMIN_PASSWORD_MAX_LENGTH = 128

export const DEFAULT_PAGE_SIZE = 20
export const MAX_PAGE_SIZE = 50
export const SEARCH_MAX_LENGTH = 100

export const RATE_LIMITS = {
  validatePerCode: { limit: 6, windowMs: 10 * 60 * 1000 },
  validatePerIp: { limit: 25, windowMs: 10 * 60 * 1000 },
  replyPerRecipient: { limit: 6, windowMs: 10 * 60 * 1000 },
  replyPerIp: { limit: 15, windowMs: 10 * 60 * 1000 },
  adminLoginPerIdentity: { limit: 6, windowMs: 15 * 60 * 1000 },
  adminLoginPerIp: { limit: 20, windowMs: 15 * 60 * 1000 },
} as const

/** Initial values, also used as a fallback if the settings row is missing. */
export const DEFAULT_WALL_SETTINGS: WallSettings = {
  publicWallEnabled: true,
  bubblesEnabled: true,
  featuredCardsEnabled: true,
  displayInitials: true,
  bubbleAnimationsEnabled: true,
  reducedEffects: false,
  maxVisibleBubbles: 40,
  maxFeaturedBubbles: 6,
}

export const WALL_LIMITS = {
  maxVisibleBubbles: { min: 0, max: 64 },
  maxFeaturedBubbles: { min: 0, max: 12 },
} as const

/** Upper bound on rows returned by the public featured wall query. */
export const PUBLIC_WALL_FEATURE_LIMIT = 50

/** Maximum number of featured cards rendered on the landing page. */
export const PUBLIC_FEATURED_CARD_LIMIT = 6

/** Maximum number of recipient replies returned on the recipient history endpoint. */
export const RECIPIENT_HISTORY_LIMIT = 50
