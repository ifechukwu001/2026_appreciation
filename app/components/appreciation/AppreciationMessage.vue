<script setup lang="ts">
defineProps<{
  message: string
}>()
</script>

<template>
  <section class="letter-message" aria-label="Your appreciation message">
    <div class="message-rule" aria-hidden="true" />

    <p class="message-body prose-note">
      {{ message }}
    </p>
  </section>
</template>

<style scoped>
.letter-message {
  max-width: 45rem;
  margin-inline: auto;
}

.message-rule {
  width: 3rem;
  height: 1px;
  margin: 0 auto clamp(1.75rem, 4vw, 2.4rem);
  background: var(--color-gold);
  opacity: 0.55;
}

.message-body {
  font-family: var(--font-display);
  font-size: clamp(1.34rem, 2.1vw, 1.64rem);
  font-weight: 400;
  line-height: 1.74;
  letter-spacing: 0.002em;
  color: #ebe3d9;
  animation: fade-up 0.85s var(--ease-luxe) 0.3s backwards;
}

.message-body::first-letter {
  float: left;
  margin: 0.1em 0.13em 0 0;
  color: var(--color-gold);
  font-size: 3.45em;
  font-weight: 500;
  line-height: 0.76;
}

@media (prefers-reduced-motion: reduce) {
  .message-body {
    animation: none;
  }
}

@media (min-width: 768px) {
  .message-body {
    line-height: 1.78;
  }
}
</style>
