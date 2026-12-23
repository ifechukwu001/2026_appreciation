<script setup lang="ts">
import { OWNER_NAME } from '#shared/constants'
import AppreciationHeader from './AppreciationHeader.vue'
import AppreciationMessage from './AppreciationMessage.vue'

withDefaults(defineProps<{
  name: string
  dedication: string | null
  imageUrl: string | null
  message: string
  preview?: boolean
}>(), {
  preview: false,
})
</script>

<template>
  <article class="letter-sheet" :class="{ 'letter-sheet--preview': preview }">
    <AppreciationHeader
      :name="name"
      :dedication="dedication"
      :image-url="imageUrl"
    />

    <AppreciationMessage :message="message" />

    <slot />

    <footer class="letter-footer">
      <div class="signoff">
        <span class="signoff-rule" aria-hidden="true" />
        <p class="signoff-text">
          With gratitude, always.
        </p>
        <p class="signoff-name">
          {{ OWNER_NAME }}
        </p>
        <p class="signoff-year">
          2026
        </p>
      </div>

      <slot name="footer-actions" />
    </footer>
  </article>
</template>

<style scoped>
/* The letter itself: one flat sheet of aubergine paper on the dark desk. */
.letter-sheet {
  position: relative;
  margin-top: clamp(1.5rem, 3vw, 2.5rem);
  padding: clamp(2.2rem, 4.2vw, 3.6rem) clamp(1.25rem, 5.5vw, 4.75rem) clamp(2.2rem, 5vw, 3.5rem);
  background: var(--color-paper);
  border: 1px solid var(--color-rule);
  border-top: 2px solid var(--color-gold);
  border-radius: var(--radius-sheet);
}

.letter-sheet--preview {
  margin-top: 0;
}

.letter-sheet > :deep(.letter-message) {
  margin-top: clamp(2.25rem, 4.4vw, 3.4rem);
}

.letter-footer {
  display: flex;
  flex-direction: column;
  align-items: center;
  margin-top: clamp(3.5rem, 7vw, 5.5rem);
  padding-top: clamp(1.75rem, 4vw, 2.5rem);
  border-top: 1px solid var(--color-rule);
  text-align: center;
}

.signoff {
  display: flex;
  flex-direction: column;
  align-items: center;
}

.signoff-rule {
  width: 2.25rem;
  height: 1px;
  margin-bottom: 1rem;
  background: var(--color-gold);
  opacity: 0.6;
}

.signoff-text {
  font-family: var(--font-display);
  font-size: clamp(1.5rem, 2.6vw, 1.9rem);
  font-weight: 400;
  font-style: italic;
  line-height: 1.2;
  color: #ebe3d8;
}

.signoff-name {
  margin-top: 0.35rem;
  font-family: var(--font-display);
  font-size: 1.55rem;
  font-weight: 500;
  line-height: 1.25;
  letter-spacing: -0.01em;
  color: var(--color-ivory);
}

.signoff-year {
  margin-top: 0.3rem;
  font-family: var(--font-sans);
  font-size: 0.8125rem;
  font-weight: 500;
  letter-spacing: 0.08em;
  color: var(--color-gold);
}

@media (max-width: 560px) {
  .letter-sheet {
    padding: 2rem 1.25rem 2.2rem;
  }
}
</style>
