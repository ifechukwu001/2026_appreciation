<script setup lang="ts">
import { OWNER_NAME } from '#shared/constants'
import type { PublicBubblesPayload, PublicFeaturedPayload } from '#shared/types'
import FloatingBubbles from '~/components/landing/FloatingBubbles.vue'
import HeroSection from '~/components/landing/HeroSection.vue'
import FeaturedReplies from '~/components/landing/FeaturedReplies.vue'
import ClosingSection from '~/components/landing/ClosingSection.vue'

const EMPTY_BUBBLES: PublicBubblesPayload = {
  enabled: false,
  animated: false,
  reducedEffects: false,
  bubbles: [],
}

const EMPTY_FEATURED: PublicFeaturedPayload = {
  cardsEnabled: false,
  displayInitials: true,
  replies: [],
}

const { data: bubblesResponse } = await useFetch<{ data: PublicBubblesPayload }>('/api/public/bubbles', {
  key: 'public-bubbles',
})

const { data: featuredResponse } = await useFetch<{ data: PublicFeaturedPayload }>('/api/public/featured-replies', {
  key: 'public-featured',
})

const bubbles = computed(() => bubblesResponse.value?.data ?? EMPTY_BUBBLES)
const featured = computed(() => featuredResponse.value?.data ?? EMPTY_FEATURED)
const bubbleSeed = useState<number>('landing-bubble-seed', () => Math.floor(Math.random() * 0xFFFFFFFF))

const showBubbles = computed(() => bubbles.value.enabled && bubbles.value.bubbles.length > 0)
const showCards = computed(() => featured.value.cardsEnabled && featured.value.replies.length > 0)

const requestUrl = useRequestURL()
const canonicalUrl = new URL('/', requestUrl.origin).toString()
const shareImageUrl = new URL('/og-image.png', requestUrl.origin).toString()
const shareTitle = '2026 Appreciation'
const shareDescription = `A note from ${OWNER_NAME} for the people who made 2026 mean something.`
const shareImageAlt = `2026 Appreciation — To the people who made 2026 special, a note from ${OWNER_NAME}.`

useHead({
  title: 'A note for you',
})

useSeoMeta({
  description: 'A personal thank-you, written for the people who made 2026 mean something. Enter your access code to open your note.',
  ogTitle: shareTitle,
  ogDescription: shareDescription,
  ogType: 'website',
  ogUrl: canonicalUrl,
  ogSiteName: shareTitle,
  ogLocale: 'en_US',
  ogImage: shareImageUrl,
  ...(requestUrl.protocol === 'https:' ? { ogImageSecureUrl: shareImageUrl } : {}),
  ogImageWidth: 1200,
  ogImageHeight: 630,
  ogImageType: 'image/png',
  ogImageAlt: shareImageAlt,
  twitterCard: 'summary_large_image',
  twitterTitle: shareTitle,
  twitterDescription: shareDescription,
  twitterImage: shareImageUrl,
  twitterImageAlt: shareImageAlt,
})
</script>

<template>
  <div class="landing-page" :class="{ 'landing-page--calm': bubbles.reducedEffects }">
    <div v-if="showBubbles" class="landing-bubbles">
      <FloatingBubbles
        :bubbles="bubbles.bubbles"
        :featured-replies="featured.replies"
        :animated="bubbles.animated"
        :display-initials="featured.displayInitials"
        :seed="bubbleSeed"
      />
    </div>

    <div class="landing-content">
      <HeroSection />

      <FeaturedReplies
        v-if="showCards"
        :replies="featured.replies"
        :display-initials="featured.displayInitials"
      />

      <ClosingSection />
    </div>
  </div>
</template>

<style scoped>
.landing-page {
  position: relative;
  min-height: 100vh;
  background: var(--color-background);
}

/* The bubbles are a fixed, full-viewport layer. Only the page content scrolls. */
.landing-bubbles {
  position: fixed;
  inset: 0;
  z-index: 0;
  overflow: hidden;
  opacity: 0.88;
  pointer-events: none;
}

/*
 * Passive copy lets pointer events pass through to featured bubbles drifting
 * behind it. Interactive elements remain fully clickable above the bubble layer.
 */
.landing-content {
  position: relative;
  z-index: 1;
  pointer-events: none;
}

.landing-content :where(a, button, input, textarea, select, form, label) {
  pointer-events: auto;
}

.landing-page--calm :deep(*),
.landing-page--calm :deep(*::before),
.landing-page--calm :deep(*::after) {
  animation: none !important;
  transition: none !important;
}
</style>
