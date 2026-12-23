<script setup lang="ts">
import { PUBLIC_FEATURED_CARD_LIMIT } from '#shared/constants'
import type { PublicFeaturedReply } from '#shared/types'
import { formatPublicDate } from '#shared/utils/dates'

const props = defineProps<{
  replies: PublicFeaturedReply[]
  displayInitials: boolean
}>()

const visibleReplies = computed(() => props.replies.slice(0, PUBLIC_FEATURED_CARD_LIMIT))

function authorLabel(reply: PublicFeaturedReply): string {
  return props.displayInitials && reply.initials ? `From ${reply.initials}` : 'From a friend'
}
</script>

<template>
  <section v-if="visibleReplies.length > 0" class="featured-wall" aria-labelledby="featured-wall-title">
    <div class="container-luxe">
      <header class="wall-head">
        <h2 id="featured-wall-title" class="wall-title">
          A little love, returned.
        </h2>
        <p class="wall-sub">
          Some of the notes that found their way back to me, shared here with their blessing.
        </p>
      </header>

      <div class="wall-letters">
        <article
          v-for="reply in visibleReplies"
          :key="reply.id"
          class="note-entry"
        >
          <header class="note-meta">
            <span v-if="displayInitials && reply.initials" class="note-seal" aria-hidden="true">
              {{ reply.initials }}
            </span>
            <span v-else class="note-seal note-seal--neutral" aria-hidden="true">A</span>
            <span class="note-author">{{ authorLabel(reply) }}</span>
            <time class="note-date" :datetime="new Date(reply.featuredAt).toISOString()">
              {{ formatPublicDate(reply.featuredAt) }}
            </time>
          </header>

          <p class="note-body prose-note">
            {{ reply.message }}
          </p>
        </article>
      </div>
    </div>
  </section>
</template>

<style scoped>
.featured-wall {
  padding-block: clamp(4rem, 8vw, 7rem);
  background: transparent;
  border-top: 1px solid var(--color-rule);
}

.wall-head {
  max-width: 44rem;
}

.wall-title {
  font-family: var(--font-display);
  font-size: clamp(2.8rem, 5.4vw, 4.5rem);
  font-weight: 500;
  line-height: 0.98;
  letter-spacing: -0.022em;
  color: var(--color-ivory);
}

.wall-sub {
  margin-top: 1rem;
  max-width: 35rem;
  font-size: 0.95rem;
  line-height: 1.7;
  color: #a59cac;
}

.wall-letters {
  margin-top: clamp(2.5rem, 5vw, 3.75rem);
  columns: 1;
  column-gap: clamp(2rem, 4vw, 4rem);
}

.note-entry {
  display: block;
  padding-top: 1rem;
  margin-bottom: clamp(2rem, 4vw, 2.75rem);
  border-top: 1px solid var(--color-rule);
  break-inside: avoid;
}

.note-meta {
  display: flex;
  align-items: center;
  gap: 0.65rem;
  margin-bottom: 0.9rem;
}

.note-seal {
  display: inline-flex;
  flex: 0 0 auto;
  align-items: center;
  justify-content: center;
  width: 2.05rem;
  height: 2.05rem;
  color: #f0e8dc;
  background: #241431;
  border: 1px solid rgb(214 180 106 / 42%);
  border-radius: 999px;
  font-family: var(--font-display);
  font-size: 1rem;
  font-weight: 500;
  line-height: 1;
  letter-spacing: 0.01em;
}

.note-seal--neutral {
  color: var(--color-gold);
}

.note-author {
  color: #c1b8c8;
  font-family: var(--font-sans);
  font-size: 0.8125rem;
  font-weight: 500;
  line-height: 1.4;
  white-space: nowrap;
}

.note-date {
  margin-left: auto;
  color: #918a9d;
  font-family: var(--font-sans);
  font-size: 0.8125rem;
  line-height: 1.4;
  white-space: nowrap;
}

.note-body {
  font-family: var(--font-display);
  font-size: clamp(1.32rem, 1.8vw, 1.46rem);
  font-weight: 400;
  line-height: 1.52;
  color: #ebe3d8;
}

@media (min-width: 680px) {
  .wall-letters {
    columns: 2;
  }
}

@media (min-width: 1100px) {
  .wall-letters {
    columns: 3;
  }
}
</style>
