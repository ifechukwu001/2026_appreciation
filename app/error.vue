<script setup lang="ts">
import type { NuxtError } from '#app'
import { ArrowLeft, RotateCcw } from '@lucide/vue'
import { OWNER_NAME } from '#shared/constants'

const props = defineProps<{
  error: NuxtError
}>()

const isNotFound = computed(() => props.error.statusCode === 404)
const isRetryable = computed(() => !isNotFound.value)
const retryTarget = computed(() => (props.error.statusCode === 503 ? '/appreciation' : '/'))

useHead({
  title: isNotFound.value ? 'Page not found' : 'A brief pause',
})

useSeoMeta({
  robots: 'noindex, nofollow',
})

function goHome() {
  clearError({ redirect: '/' })
}

function retry() {
  clearError({ redirect: retryTarget.value })
}
</script>

<template>
  <main class="error-page">
    <div class="error-sheet">
      <p class="error-code" aria-hidden="true">
        {{ isNotFound ? '404' : 'Paused' }}
      </p>

      <h1 class="error-title">
        {{ isNotFound ? 'This page isn’t part of your note.' : 'We couldn’t open this page just now.' }}
      </h1>

      <p class="error-copy">
        {{ isNotFound
          ? 'The address may be mistyped, or the page may have moved. Your note is still waiting exactly where you left it.'
          : 'Something interrupted things for a moment. Nothing you wrote has been lost. Please try again shortly.' }}
      </p>

      <div class="error-actions">
        <button v-if="isRetryable" type="button" class="btn btn-gold btn-lg" @click="retry">
          <RotateCcw :size="16" :stroke-width="1.8" aria-hidden="true" />
          Try again
        </button>
        <button type="button" class="btn btn-secondary btn-lg" @click="goHome">
          <ArrowLeft :size="16" :stroke-width="1.8" aria-hidden="true" />
          Back to the beginning
        </button>
      </div>

      <footer class="error-foot">
        <span class="error-foot-rule" aria-hidden="true" />
        <span>{{ OWNER_NAME }} · 2026 Appreciation</span>
      </footer>
    </div>
  </main>
</template>

<style scoped>
.error-page {
  display: flex;
  align-items: center;
  justify-content: center;
  min-height: 100vh;
  padding: clamp(2rem, 7vw, 5rem) 1.25rem;
  background: var(--color-background);
  color: var(--color-ivory);
}

.error-sheet {
  width: 100%;
  max-width: 38rem;
  padding: clamp(1.75rem, 5vw, 3rem);
  background: var(--color-paper);
  border: 1px solid var(--color-rule);
  border-top: 2px solid var(--color-gold);
  border-radius: var(--radius-sheet);
}

.error-code {
  margin-bottom: 1.1rem;
  color: var(--color-gold);
  font-family: var(--font-sans);
  font-size: 0.8125rem;
  font-weight: 500;
  letter-spacing: 0.08em;
  line-height: 1.4;
}

.error-title {
  font-family: var(--font-display);
  font-size: clamp(2.3rem, 6vw, 3.5rem);
  font-weight: 500;
  line-height: 1.02;
  letter-spacing: -0.022em;
  color: var(--color-ivory);
  text-wrap: balance;
}

.error-copy {
  max-width: 29rem;
  margin-top: 1rem;
  color: #aba2b5;
  font-size: 0.9375rem;
  line-height: 1.7;
}

.error-actions {
  display: flex;
  flex-wrap: wrap;
  gap: 0.65rem;
  margin-top: 1.75rem;
}

.error-foot {
  display: flex;
  align-items: center;
  gap: 0.75rem;
  margin-top: 2.25rem;
  padding-top: 1.1rem;
  color: #938a9d;
  font-family: var(--font-sans);
  font-size: 0.8125rem;
  line-height: 1.5;
}

.error-foot-rule {
  width: 2rem;
  height: 1px;
  background: var(--color-rule-gold);
}
</style>
