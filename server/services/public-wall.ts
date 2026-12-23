import { randomInt } from 'node:crypto'
import { PUBLIC_WALL_FEATURE_LIMIT } from '#shared/constants'
import type { PublicBubble, PublicBubblesPayload, PublicFeaturedPayload } from '#shared/types'
import { getInitials } from '#shared/utils/initials'
import { listActiveRecipientNames } from '../repositories/recipients'
import { listActivePublicFeatures } from '../repositories/public-wall'
import { getWallSettings } from './settings'

function shuffle<T>(items: T[]): T[] {
  const copy = [...items]

  for (let index = copy.length - 1; index > 0; index -= 1) {
    const swapIndex = randomInt(index + 1)
    const current = copy[index] as T
    copy[index] = copy[swapIndex] as T
    copy[swapIndex] = current
  }

  return copy
}

/**
 * Public bubble data contains only initials, a rendering key, a featured flag
 * and (for featured bubbles) the public feature identifier. Recipient IDs,
 * names, messages and replies are never included.
 */
export async function getPublicBubblesPayload(): Promise<PublicBubblesPayload> {
  const settings = await getWallSettings()

  if (!settings.publicWallEnabled || !settings.bubblesEnabled || settings.maxVisibleBubbles <= 0) {
    return { enabled: false, animated: false, reducedEffects: settings.reducedEffects, bubbles: [] }
  }

  const [features, activeRecipients] = await Promise.all([
    listActivePublicFeatures(PUBLIC_WALL_FEATURE_LIMIT),
    listActiveRecipientNames(),
  ])

  const featuredCap = Math.min(settings.maxFeaturedBubbles, settings.maxVisibleBubbles, features.length)

  const featuredBubbles: PublicBubble[] = features.slice(0, featuredCap).map(feature => ({
    id: `feature-${feature.featureId}`,
    initials: getInitials(feature.recipientName),
    featured: true,
    featureId: feature.featureId,
  }))

  // Ordinary bubbles are drawn independently with replacement, so initials may
  // repeat and the mix never falls into a fixed roster or ordering.
  const ordinarySlots = Math.max(0, settings.maxVisibleBubbles - featuredBubbles.length)
  const ordinaryBubbles: PublicBubble[] = []

  if (activeRecipients.length > 0) {
    for (let index = 0; index < ordinarySlots; index += 1) {
      const recipient = activeRecipients[randomInt(activeRecipients.length)]!
      ordinaryBubbles.push({
        id: `bubble-${index}`,
        initials: getInitials(recipient.name),
        featured: false,
        featureId: null,
      })
    }
  }

  return {
    enabled: true,
    animated: settings.bubbleAnimationsEnabled && !settings.reducedEffects,
    reducedEffects: settings.reducedEffects,
    bubbles: shuffle([...featuredBubbles, ...ordinaryBubbles]),
  }
}

/**
 * Featured content is always filtered by explicit consent and active state.
 * Initials are omitted entirely when the admin has turned off public initials
 * for cards and previews (bubbles keep their initials separately).
 */
export async function getPublicFeaturedRepliesPayload(): Promise<PublicFeaturedPayload> {
  const settings = await getWallSettings()

  if (!settings.publicWallEnabled) {
    return {
      cardsEnabled: false,
      displayInitials: settings.displayInitials,
      replies: [],
    }
  }

  const features = await listActivePublicFeatures(PUBLIC_WALL_FEATURE_LIMIT)

  return {
    cardsEnabled: settings.featuredCardsEnabled,
    displayInitials: settings.displayInitials,
    replies: features.map(feature => ({
      id: feature.featureId,
      initials: settings.displayInitials ? getInitials(feature.recipientName) : null,
      message: feature.message,
      featuredAt: feature.featuredAt,
    })),
  }
}
