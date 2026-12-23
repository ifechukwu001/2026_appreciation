import { sql } from 'drizzle-orm'
import { check, index, integer, sqliteTable, text } from 'drizzle-orm/sqlite-core'

export const adminUsers = sqliteTable('admin_users', {
  id: text('id').primaryKey(),
  email: text('email').notNull().unique(),
  passwordHash: text('password_hash').notNull(),
  createdAt: integer('created_at').notNull(),
})

export const recipients = sqliteTable('recipients', {
  id: text('id').primaryKey(),
  name: text('name').notNull(),
  dedication: text('dedication'),
  codeHash: text('code_hash').notNull().unique(),
  imageUrl: text('image_url'),
  message: text('message').notNull(),
  isActive: integer('is_active').notNull().default(1),
  createdAt: integer('created_at').notNull(),
  updatedAt: integer('updated_at').notNull(),
}, table => [
  index('recipients_created_at_idx').on(table.createdAt),
  index('recipients_is_active_idx').on(table.isActive),
  check('recipients_is_active_check', sql`${table.isActive} IN (0, 1)`),
])

export const replies = sqliteTable('replies', {
  id: text('id').primaryKey(),
  recipientId: text('recipient_id')
    .notNull()
    .references(() => recipients.id, { onDelete: 'cascade' }),
  message: text('message').notNull(),
  publicConsent: integer('public_consent').notNull().default(0),
  isRead: integer('is_read').notNull().default(0),
  isArchived: integer('is_archived').notNull().default(0),
  createdAt: integer('created_at').notNull(),
}, table => [
  index('replies_recipient_created_idx').on(table.recipientId, table.createdAt),
  index('replies_created_at_idx').on(table.createdAt),
  index('replies_inbox_idx').on(table.isArchived, table.isRead),
  check('replies_public_consent_check', sql`${table.publicConsent} IN (0, 1)`),
  check('replies_is_read_check', sql`${table.isRead} IN (0, 1)`),
  check('replies_is_archived_check', sql`${table.isArchived} IN (0, 1)`),
])

export const publicFeatures = sqliteTable('public_features', {
  id: text('id').primaryKey(),
  replyId: text('reply_id')
    .notNull()
    .unique()
    .references(() => replies.id, { onDelete: 'cascade' }),
  isActive: integer('is_active').notNull().default(1),
  featuredAt: integer('featured_at').notNull(),
}, table => [
  index('public_features_active_featured_idx').on(table.isActive, table.featuredAt),
  check('public_features_is_active_check', sql`${table.isActive} IN (0, 1)`),
])

export const accessLogs = sqliteTable('access_logs', {
  id: text('id').primaryKey(),
  recipientId: text('recipient_id')
    .notNull()
    .references(() => recipients.id, { onDelete: 'cascade' }),
  accessedAt: integer('accessed_at').notNull(),
}, table => [
  index('access_logs_recipient_accessed_idx').on(table.recipientId, table.accessedAt),
  index('access_logs_accessed_at_idx').on(table.accessedAt),
])

export const sessions = sqliteTable('sessions', {
  id: text('id').primaryKey(),
  kind: text('kind').notNull(),
  subjectId: text('subject_id').notNull(),
  tokenHash: text('token_hash').notNull().unique(),
  createdAt: integer('created_at').notNull(),
  expiresAt: integer('expires_at').notNull(),
  revokedAt: integer('revoked_at'),
}, table => [
  index('sessions_subject_idx').on(table.kind, table.subjectId),
  index('sessions_expires_at_idx').on(table.expiresAt),
  check('sessions_kind_check', sql`${table.kind} IN ('admin', 'recipient')`),
])

export const rateLimits = sqliteTable('rate_limits', {
  key: text('key').primaryKey(),
  hits: integer('hits').notNull(),
  resetAt: integer('reset_at').notNull(),
  updatedAt: integer('updated_at').notNull(),
}, table => [
  index('rate_limits_reset_at_idx').on(table.resetAt),
])

export const applicationSettings = sqliteTable('application_settings', {
  id: integer('id').primaryKey(),
  publicWallEnabled: integer('public_wall_enabled').notNull().default(1),
  bubblesEnabled: integer('bubbles_enabled').notNull().default(1),
  featuredCardsEnabled: integer('featured_cards_enabled').notNull().default(1),
  displayInitials: integer('display_initials').notNull().default(1),
  bubbleAnimationsEnabled: integer('bubble_animations_enabled').notNull().default(1),
  reducedEffects: integer('reduced_effects').notNull().default(0),
  maxVisibleBubbles: integer('max_visible_bubbles').notNull().default(40),
  maxFeaturedBubbles: integer('max_featuredBubbles').notNull().default(6),
  updatedAt: integer('updated_at').notNull(),
}, table => [
  check('application_settings_singleton_check', sql`${table.id} = 1`),
  check('application_settings_public_wall_check', sql`${table.publicWallEnabled} IN (0, 1)`),
  check('application_settings_bubbles_check', sql`${table.bubblesEnabled} IN (0, 1)`),
  check('application_settings_cards_check', sql`${table.featuredCardsEnabled} IN (0, 1)`),
  check('application_settings_initials_check', sql`${table.displayInitials} IN (0, 1)`),
  check('application_settings_animations_check', sql`${table.bubbleAnimationsEnabled} IN (0, 1)`),
  check('application_settings_reduced_effects_check', sql`${table.reducedEffects} IN (0, 1)`),
  check('application_settings_visible_limit_check', sql`${table.maxVisibleBubbles} BETWEEN 0 AND 64`),
  check('application_settings_featured_limit_check', sql`${table.maxFeaturedBubbles} BETWEEN 0 AND 12 AND ${table.maxFeaturedBubbles} <= ${table.maxVisibleBubbles}`),
])
