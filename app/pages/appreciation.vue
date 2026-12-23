<script setup lang="ts">
import { LoaderCircle, LockKeyhole, LogOut } from '@lucide/vue'
import type {
  AppreciationMessagePayload,
  RecipientRepliesPayload,
  RecipientReplyHistoryItem,
} from '#shared/types'
import AppreciationLetter from '~/components/appreciation/AppreciationLetter.vue'
import ReplyForm from '~/components/appreciation/ReplyForm.vue'
import ReplyHistory from '~/components/appreciation/ReplyHistory.vue'

definePageMeta({
  middleware: 'recipient',
})

useHead({
  title: 'Your note',
})

useSeoMeta({
  robots: 'noindex, nofollow',
  description: 'A private appreciation note, written just for you.',
})

const messageState = useState<AppreciationMessagePayload | null>('appreciation-message', () => null)
const message = computed(() => messageState.value)

const requestFetch = useRequestFetch()
const { request } = useApi()

const {
  data: repliesData,
  error: repliesError,
  refresh: refreshReplies,
} = await useAsyncData('appreciation-replies', async () => {
  const response = await requestFetch<{ data: RecipientRepliesPayload }>('/api/appreciation/replies')
  return response.data
})

const replies = ref<RecipientReplyHistoryItem[]>([...(repliesData.value?.replies ?? [])])
const historyError = computed(() => repliesError.value ? 'We couldn’t load your earlier notes just now.' : '')
const closing = ref(false)

function onReplySubmitted(reply: RecipientReplyHistoryItem) {
  replies.value.unshift(reply)
}

async function retryHistory() {
  await refreshReplies()
  if (repliesData.value) {
    replies.value = [...repliesData.value.replies]
  }
}

async function closeLetter() {
  if (closing.value) {
    return
  }
  closing.value = true
  try {
    await request('/api/appreciation/logout', { method: 'POST' })
  }
  catch {
    // Leaving the page is still the right outcome if the network hiccups.
  }
  finally {
    messageState.value = null
    closing.value = false
    await navigateTo('/')
  }
}
</script>

<template>
  <main v-if="message" class="letter-page">
    <div class="letter-wrap">
      <header class="letter-top">
        <NuxtLink to="/" class="letter-brand" aria-label="2026 Appreciation home">
          <span class="letter-brand-glyph" aria-hidden="true">A</span>
          <span class="letter-brand-word">
            <span class="letter-brand-year">2026</span>
            <span class="letter-brand-name">Appreciation</span>
          </span>
        </NuxtLink>
        <span class="letter-private">
          <LockKeyhole :size="13" :stroke-width="1.8" aria-hidden="true" />
          <span class="letter-private-long">A private note, just for you</span>
          <span class="letter-private-short">Private note</span>
        </span>
      </header>

      <AppreciationLetter
        :name="message.recipient.name"
        :dedication="message.recipient.dedication"
        :image-url="message.recipient.imageUrl"
        :message="message.recipient.message"
      >
        <div class="letter-reply">
          <ReplyForm @submitted="onReplySubmitted" />
          <ReplyHistory
            :replies="replies"
            :error="historyError"
            @retry="retryHistory"
          />
        </div>

        <template #footer-actions>
          <button
            type="button"
            class="letter-close"
            :disabled="closing"
            title="Ends your private session on this device"
            @click="closeLetter"
          >
            <LoaderCircle v-if="closing" :size="13" class="spin" aria-hidden="true" />
            <LogOut v-else :size="13" :stroke-width="1.7" aria-hidden="true" />
            <span>{{ closing ? 'Closing…' : 'Close this letter' }}</span>
          </button>
        </template>
      </AppreciationLetter>
    </div>
  </main>

  <div v-else class="letter-loading" role="status" aria-live="polite">
    <LoaderCircle :size="22" class="spin" aria-hidden="true" />
    <span>Opening your letter…</span>
  </div>
</template>

<style scoped>
.letter-page {
  position: relative;
  min-height: 100vh;
  padding-bottom: clamp(2.5rem, 5vw, 4rem);
  background: var(--color-background);
}

.letter-wrap {
  width: 100%;
  max-width: 76rem;
  margin-inline: auto;
  padding: 1.15rem clamp(1rem, 4.5vw, 3.5rem) 0;
}

.letter-top {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 1rem;
  padding-top: clamp(0.25rem, 2vw, 1rem);
}

.letter-brand {
  display: inline-flex;
  align-items: center;
  gap: 0.65rem;
  color: var(--color-ivory);
  text-decoration: none;
}

.letter-brand-glyph {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 2.05rem;
  height: 2.05rem;
  color: var(--color-gold);
  border: 1px solid var(--color-rule-gold);
  border-radius: 1px;
  font-family: var(--font-display);
  font-size: 1.25rem;
  font-weight: 500;
  line-height: 1;
}

.letter-brand-word {
  display: inline-flex;
  align-items: baseline;
  gap: 0.5rem;
  white-space: nowrap;
}

.letter-brand-year {
  color: #b7aebf;
  font-family: var(--font-sans);
  font-size: 0.8125rem;
  font-weight: 500;
  letter-spacing: 0.08em;
}

.letter-brand-name {
  color: var(--color-ivory);
  font-family: var(--font-display);
  font-size: 1.35rem;
  font-weight: 500;
  line-height: 1;
}

.letter-private {
  display: inline-flex;
  align-items: center;
  gap: 0.4rem;
  font-family: var(--font-sans);
  font-size: 0.8125rem;
  font-weight: 400;
  line-height: 1.5;
  color: #a7a0b0;
  white-space: nowrap;
}

.letter-private-short {
  display: none;
}

.letter-private svg {
  color: #bba77d;
}

/* The letter sheet and sign-off styles live in AppreciationLetter.vue. */
.letter-reply {
  margin-top: clamp(3.5rem, 7vw, 5.5rem);
}

.letter-close {
  display: inline-flex;
  align-items: center;
  gap: 0.4rem;
  margin-top: 1.9rem;
  padding: 0.45rem 0.6rem;
  color: #918a9d;
  background: transparent;
  border: 0;
  border-radius: var(--radius-control);
  font-family: var(--font-sans);
  font-size: 0.8125rem;
  line-height: 1.5;
  cursor: pointer;
  transition:
    color 0.18s ease,
    background-color 0.18s ease;
}

.letter-close:hover:not(:disabled) {
  color: #ddd4e1;
  background: rgb(241 233 220 / 5%);
}

.letter-close:disabled {
  opacity: 0.6;
  cursor: wait;
}

.letter-loading {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 0.65rem;
  min-height: 100vh;
  color: #9991a4;
  font-size: 0.9rem;
}

.spin {
  animation: spin 0.9s linear infinite;
}

@keyframes spin {
  to {
    transform: rotate(360deg);
  }
}

@media (max-width: 560px) {
  .letter-private-long {
    display: none;
  }

  .letter-private-short {
    display: inline;
  }

  .letter-brand-name {
    font-size: 1.22rem;
  }
}
</style>
