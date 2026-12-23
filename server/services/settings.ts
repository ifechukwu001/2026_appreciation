import type { z } from 'zod'
import { DEFAULT_WALL_SETTINGS } from '#shared/constants'
import { wallSettingsSchema, type wallSettingsUpdateSchema } from '#shared/schemas'
import type { WallSettings } from '#shared/types'
import { findSettingsRow, upsertSettingsRow, type SettingsRow } from '../repositories/settings'

function rowToSettings(row: SettingsRow): WallSettings {
  return {
    publicWallEnabled: row.publicWallEnabled === 1,
    bubblesEnabled: row.bubblesEnabled === 1,
    featuredCardsEnabled: row.featuredCardsEnabled === 1,
    displayInitials: row.displayInitials === 1,
    bubbleAnimationsEnabled: row.bubbleAnimationsEnabled === 1,
    reducedEffects: row.reducedEffects === 1,
    maxVisibleBubbles: row.maxVisibleBubbles,
    maxFeaturedBubbles: row.maxFeaturedBubbles,
  }
}

function settingsToRow(settings: WallSettings, updatedAt: number): SettingsRow {
  return {
    id: 1,
    publicWallEnabled: settings.publicWallEnabled ? 1 : 0,
    bubblesEnabled: settings.bubblesEnabled ? 1 : 0,
    featuredCardsEnabled: settings.featuredCardsEnabled ? 1 : 0,
    displayInitials: settings.displayInitials ? 1 : 0,
    bubbleAnimationsEnabled: settings.bubbleAnimationsEnabled ? 1 : 0,
    reducedEffects: settings.reducedEffects ? 1 : 0,
    maxVisibleBubbles: settings.maxVisibleBubbles,
    maxFeaturedBubbles: settings.maxFeaturedBubbles,
    updatedAt,
  }
}

/**
 * Reads wall settings from the database on every call so admin changes apply
 * immediately on every server instance, without a redeploy.
 */
export async function getWallSettings(): Promise<WallSettings> {
  const row = await findSettingsRow()
  if (!row) {
    return { ...DEFAULT_WALL_SETTINGS }
  }

  const parsed = wallSettingsSchema.safeParse(rowToSettings(row))
  if (!parsed.success) {
    console.error('[settings] Stored wall settings were invalid; using defaults.')
    return { ...DEFAULT_WALL_SETTINGS }
  }

  return parsed.data
}

export async function updateWallSettings(
  input: z.infer<typeof wallSettingsUpdateSchema>,
): Promise<WallSettings> {
  const current = await getWallSettings()
  const merged = wallSettingsSchema.parse({ ...current, ...input })
  await upsertSettingsRow(settingsToRow(merged, Date.now()))
  return merged
}
