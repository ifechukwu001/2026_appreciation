import { optionalImageUrlSchema } from '#shared/schemas'
import type { LetterPreview } from '#shared/types'

/**
 * Normalizes the admin form's current values the same way the saved letter
 * is normalized, without rejecting incomplete work in progress.
 */
export function normalizeLetterPreview(input: LetterPreview): LetterPreview {
  const image = optionalImageUrlSchema.safeParse(input.imageUrl)

  return {
    name: input.name.trim(),
    dedication: input.dedication?.trim() || null,
    imageUrl: image.success ? image.data : null,
    message: input.message.trim(),
  }
}
