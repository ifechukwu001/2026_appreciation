<script setup lang="ts">
import { CircleAlert, RotateCcw } from '@lucide/vue'
import type { RecipientReplyHistoryItem } from '#shared/types'
import { formatPublicDate } from '#shared/utils/dates'

const props = defineProps<{
  replies: RecipientReplyHistoryItem[]
  error?: string
}>()

defineEmits<{
  retry: []
}>()

const hasContent = computed(() => props.replies.length > 0 || Boolean(props.error))

function badgeFor(reply: RecipientReplyHistoryItem): { label: string, modifier: string } {
  if (reply.isFeatured) {
    return { label: 'Featured on the wall', modifier: 'featured' }
  }
  if (reply.publicConsent) {
    return { label: 'Shared with permission', modifier: 'shared' }
  }
  return { label: 'Kept private', modifier: 'private' }
}
</script>

<template>
  <section v-if="hasContent" class="reply-history" aria-labelledby="history-title">
    <header class="history-head">
      <h2 id="history-title" class="history-title">
        Notes you’ve sent
      </h2>
    </header>

    <div v-if="error" class="alert alert-error history-error" role="alert">
      <CircleAlert :size="16" :stroke-width="1.8" aria-hidden="true" />
      <span class="history-error-text">{{ error }}</span>
      <button type="button" class="btn btn-secondary btn-sm" @click="$emit('retry')">
        <RotateCcw :size="13" :stroke-width="1.8" aria-hidden="true" />
        Try again
      </button>
    </div>

    <ol v-if="replies.length > 0" class="history-list">
      <li v-for="reply in replies" :key="reply.id" class="history-item">
        <div class="history-meta">
          <span class="history-badge" :class="`history-badge--${badgeFor(reply).modifier}`">
            {{ badgeFor(reply).label }}
          </span>
          <time class="history-date" :datetime="new Date(reply.createdAt).toISOString()">
            {{ formatPublicDate(reply.createdAt) }}
          </time>
        </div>
        <p class="history-message prose-note">
          {{ reply.message }}
        </p>
      </li>
    </ol>
  </section>
</template>

<style scoped>
.reply-history {
  max-width: 43rem;
  margin: clamp(2.5rem, 6vw, 4rem) auto 0;
  padding-top: clamp(1.75rem, 4vw, 2.5rem);
  border-top: 1px solid var(--color-rule);
}

.history-head {
  margin-bottom: 1.1rem;
}

.history-title {
  font-family: var(--font-display);
  font-size: clamp(1.9rem, 3.4vw, 2.4rem);
  font-weight: 500;
  line-height: 1.1;
  color: #f0e9e2;
}

.history-error {
  align-items: center;
  flex-wrap: wrap;
}

.history-error-text {
  flex: 1;
  min-width: 12rem;
}

.history-list {
  display: flex;
  flex-direction: column;
  gap: 0;
  margin: 0;
  padding: 0;
  list-style: none;
}

.history-item {
  position: relative;
  padding: 1.15rem 0 1.25rem 1.1rem;
  border-top: 1px solid var(--color-rule);
}

.history-item:first-child {
  border-top: 0;
}

.history-item::before {
  position: absolute;
  top: 1.35rem;
  bottom: 1.4rem;
  left: 0;
  width: 1px;
  background: var(--color-rule-gold);
  content: "";
}

.history-meta {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.5rem 0.75rem;
  margin-bottom: 0.6rem;
}

.history-badge {
  display: inline-flex;
  align-items: center;
  gap: 0.4rem;
  font-family: var(--font-sans);
  font-size: 0.8125rem;
  font-weight: 500;
  line-height: 1.45;
  white-space: nowrap;
}

.history-badge::before {
  width: 0.34rem;
  height: 0.34rem;
  background: currentColor;
  border-radius: 50%;
  content: "";
}

.history-badge--featured {
  color: var(--color-gold);
}

.history-badge--shared {
  color: #c8b0e3;
}

.history-badge--private {
  color: #a9a1b2;
}

.history-date {
  font-family: var(--font-sans);
  font-size: 0.8125rem;
  color: #918a9c;
}

.history-message {
  font-family: var(--font-display);
  font-size: 1.22rem;
  line-height: 1.55;
  color: #dcd5dc;
}
</style>
