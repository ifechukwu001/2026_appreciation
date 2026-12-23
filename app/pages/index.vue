<script setup lang="ts">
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

useHead({
  title: 'A note for you',
})

useSeoMeta({
  description: 'A personal thank-you, written for the people who made 2026 mean something. Enter your access code to open your note.',
  ogTitle: '2026 Appreciation',
  ogDescription: 'Some people make a year mean something. This is a note for one of them.',
  ogType: 'website',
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
