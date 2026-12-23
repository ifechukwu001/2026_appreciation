import { z } from 'zod'
import {
  ACCESS_CODE_MAX_LENGTH,
  ADMIN_PASSWORD_MAX_LENGTH,
  ADMIN_PASSWORD_MIN_LENGTH,
  DEFAULT_PAGE_SIZE,
  DEDICATION_MAX_LENGTH,
  IMAGE_URL_MAX_LENGTH,
  MAX_PAGE_SIZE,
  MESSAGE_MAX_LENGTH,
  RECIPIENT_NAME_MAX_LENGTH,
  REPLY_MESSAGE_MAX_LENGTH,
  SEARCH_MAX_LENGTH,
  WALL_LIMITS,
} from './constants'
import { normalizeAccessCode } from './utils/access-code'

export const idSchema = z.uuid('This identifier is not valid.')

export const emailSchema = z
  .string()
  .trim()
  .toLowerCase()
  .max(254, 'Email addresses can be at most 254 characters.')
  .pipe(z.email('Enter a valid email address.'))

/**
 * Accepts any non-empty text up to 128 characters. The output is the
 * normalized form used for hashing and uniqueness checks.
 */
export const accessCodeSchema = z
  .string({ error: 'Enter your access code.' })
  .max(512, 'That access code is too long.')
  .transform(value => value.normalize('NFC').trim())
  .refine(value => Array.from(value).length >= 1, 'Enter your access code.')
  .refine(
    value => Array.from(value).length <= ACCESS_CODE_MAX_LENGTH,
    `Access codes can be at most ${ACCESS_CODE_MAX_LENGTH} characters.`,
  )
  .transform(value => normalizeAccessCode(value))

export const validateAccessCodeSchema = z.object({
  accessCode: accessCodeSchema,
})

const httpsImageUrlSchema = z
  .string()
  .trim()
  .max(IMAGE_URL_MAX_LENGTH, `Image URLs can be at most ${IMAGE_URL_MAX_LENGTH} characters.`)
  .superRefine((value, ctx) => {
    try {
      const url = new URL(value)
      if (url.protocol !== 'https:' || !url.hostname) {
        ctx.addIssue({ code: 'custom', message: 'Image URLs must start with https://.' })
      }
      else if (url.username || url.password) {
        ctx.addIssue({ code: 'custom', message: 'Image URLs cannot contain a username or password.' })
      }
    }
    catch {
      ctx.addIssue({ code: 'custom', message: 'Enter a valid https:// image URL.' })
    }
  })

/** Empty strings, null and undefined all mean "no image". */
export const optionalImageUrlSchema = z.preprocess((value) => {
  if (typeof value === 'string') {
    const trimmed = value.trim()
    return trimmed === '' ? null : trimmed
  }
  return value ?? null
}, z.union([httpsImageUrlSchema, z.null()]))

export const accessCodeChangeSchema = z.discriminatedUnion('mode', [
  z.object({ mode: z.literal('generate') }),
  z.object({
    mode: z.literal('manual'),
    value: z
      .string({ error: 'Enter the access code you want to use.' })
      .max(512, 'That access code is too long.')
      .transform(value => value.normalize('NFC').trim())
      .refine(value => Array.from(value).length >= 1, 'Enter the access code you want to use.')
      .refine(
        value => Array.from(value).length <= ACCESS_CODE_MAX_LENGTH,
        `Access codes can be at most ${ACCESS_CODE_MAX_LENGTH} characters.`,
      )
      .transform(value => normalizeAccessCode(value)),
  }),
])

export const recipientNameSchema = z
  .string()
  .trim()
  .min(1, 'Enter the recipient’s name.')
  .max(RECIPIENT_NAME_MAX_LENGTH, `Names can be at most ${RECIPIENT_NAME_MAX_LENGTH} characters.`)

export const recipientMessageSchema = z
  .string()
  .trim()
  .min(1, 'Write an appreciation message.')
  .max(MESSAGE_MAX_LENGTH, `Messages can be at most ${MESSAGE_MAX_LENGTH.toLocaleString('en-US')} characters.`)

export const recipientDedicationSchema = z.preprocess((value) => {
  if (typeof value === 'string') {
    const trimmed = value.trim()
    return trimmed === '' ? null : trimmed
  }
  return value ?? null
}, z.union([
  z.string().max(DEDICATION_MAX_LENGTH, `Keep the line beneath their name to ${DEDICATION_MAX_LENGTH} characters or fewer.`),
  z.null(),
]))

export const recipientCreateSchema = z.object({
  name: recipientNameSchema,
  dedication: recipientDedicationSchema.optional(),
  accessCodeChange: accessCodeChangeSchema.optional(),
  imageUrl: optionalImageUrlSchema,
  message: recipientMessageSchema,
  isActive: z.boolean().default(true),
})

export const recipientUpdateSchema = z.object({
  name: recipientNameSchema.optional(),
  dedication: recipientDedicationSchema.optional(),
  accessCodeChange: accessCodeChangeSchema.optional(),
  imageUrl: optionalImageUrlSchema.optional(),
  message: recipientMessageSchema.optional(),
  isActive: z.boolean().optional(),
}).refine(value => Object.keys(value).length > 0, 'Provide at least one field to update.')

export const replyCreateSchema = z.object({
  message: z
    .string()
    .trim()
    .min(1, 'Write a few words before sending.')
    .max(REPLY_MESSAGE_MAX_LENGTH, `Replies can be at most ${REPLY_MESSAGE_MAX_LENGTH.toLocaleString('en-US')} characters.`),
  publicConsent: z.boolean().default(false),
})

export const replyUpdateSchema = z.object({
  action: z.enum(['mark_read', 'mark_unread', 'archive', 'unarchive']),
})

export const adminLoginSchema = z.object({
  email: emailSchema,
  password: z.string().min(1, 'Enter your password.').max(ADMIN_PASSWORD_MAX_LENGTH, 'That password is too long.'),
})

export const adminPasswordSchema = z
  .string()
  .min(ADMIN_PASSWORD_MIN_LENGTH, `Use at least ${ADMIN_PASSWORD_MIN_LENGTH} characters for the admin password.`)
  .max(ADMIN_PASSWORD_MAX_LENGTH, `Admin passwords can be at most ${ADMIN_PASSWORD_MAX_LENGTH} characters.`)

const wallSettingsFields = {
  publicWallEnabled: z.boolean(),
  bubblesEnabled: z.boolean(),
  featuredCardsEnabled: z.boolean(),
  displayInitials: z.boolean(),
  bubbleAnimationsEnabled: z.boolean(),
  reducedEffects: z.boolean(),
  maxVisibleBubbles: z
    .number()
    .int('Use a whole number.')
    .min(WALL_LIMITS.maxVisibleBubbles.min, `Choose at least ${WALL_LIMITS.maxVisibleBubbles.min} visible bubbles.`)
    .max(WALL_LIMITS.maxVisibleBubbles.max, `Choose at most ${WALL_LIMITS.maxVisibleBubbles.max} visible bubbles.`),
  maxFeaturedBubbles: z
    .number()
    .int('Use a whole number.')
    .min(WALL_LIMITS.maxFeaturedBubbles.min, `Choose at least ${WALL_LIMITS.maxFeaturedBubbles.min} featured bubbles.`)
    .max(WALL_LIMITS.maxFeaturedBubbles.max, `Choose at most ${WALL_LIMITS.maxFeaturedBubbles.max} featured bubbles.`),
}

export const wallSettingsSchema = z.object(wallSettingsFields).superRefine((settings, ctx) => {
  if (settings.maxFeaturedBubbles > settings.maxVisibleBubbles) {
    ctx.addIssue({
      code: 'custom',
      path: ['maxFeaturedBubbles'],
      message: 'Featured bubbles cannot exceed the total number of visible bubbles.',
    })
  }
})

export const wallSettingsUpdateSchema = z
  .object(wallSettingsFields)
  .partial()
  .refine(value => Object.keys(value).length > 0, 'Choose at least one setting to update.')

const pageSchema = z.coerce.number().int().min(1).max(100_000).default(1)
const limitSchema = z.coerce.number().int().min(1).max(MAX_PAGE_SIZE).default(DEFAULT_PAGE_SIZE)

const searchQuerySchema = z
  .preprocess(
    value => (typeof value === 'string' ? value.trim() : value),
    z.string().max(SEARCH_MAX_LENGTH, `Search terms can be at most ${SEARCH_MAX_LENGTH} characters.`).optional(),
  )
  .transform(value => value || undefined)

export const recipientListQuerySchema = z.object({
  page: pageSchema,
  limit: limitSchema,
  q: searchQuerySchema,
  status: z.enum(['all', 'active', 'inactive']).default('all'),
})

export const replyListQuerySchema = z.object({
  page: pageSchema,
  limit: limitSchema,
  q: searchQuerySchema,
  status: z.enum(['all', 'new', 'read', 'featured', 'archived']).default('all'),
})
