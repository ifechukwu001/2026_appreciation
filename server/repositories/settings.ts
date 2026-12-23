import { eq } from 'drizzle-orm'
import { getDatabase } from '../database'
import { applicationSettings } from '../database/schema'

export type SettingsRow = typeof applicationSettings.$inferSelect

export async function findSettingsRow(): Promise<SettingsRow | undefined> {
  return getDatabase()
    .select()
    .from(applicationSettings)
    .where(eq(applicationSettings.id, 1))
    .get()
}

export async function upsertSettingsRow(row: SettingsRow): Promise<void> {
  await getDatabase()
    .insert(applicationSettings)
    .values(row)
    .onConflictDoUpdate({
      target: applicationSettings.id,
      set: {
        publicWallEnabled: row.publicWallEnabled,
        bubblesEnabled: row.bubblesEnabled,
        featuredCardsEnabled: row.featuredCardsEnabled,
        displayInitials: row.displayInitials,
        bubbleAnimationsEnabled: row.bubbleAnimationsEnabled,
        reducedEffects: row.reducedEffects,
        maxVisibleBubbles: row.maxVisibleBubbles,
        maxFeaturedBubbles: row.maxFeaturedBubbles,
        updatedAt: row.updatedAt,
      },
    })
}
