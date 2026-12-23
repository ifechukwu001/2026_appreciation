<script setup lang="ts">
import { OWNER_NAME } from '#shared/constants'
</script>

<template>
  <section id="closing" class="closing" aria-labelledby="closing-title">
    <div class="closing-inner container-luxe">
      <span class="closing-stamp" aria-hidden="true">A</span>

      <h2 id="closing-title" class="closing-title">
        Some years are remembered for what happened.
        <span>This one will be remembered for the people who made it mean something.</span>
      </h2>

      <p class="closing-copy">
        Thank you for being part of my 2026, and for making it feel like more than just a year.
      </p>

      <p class="closing-signature">
        {{ OWNER_NAME }}
      </p>

      <div class="closing-rule" aria-hidden="true" />

      <footer class="site-footer">
        <span class="site-footer-brand">{{ OWNER_NAME }}</span>
        <span class="site-footer-dot" aria-hidden="true">·</span>
        <span>2026 Appreciation</span>
      </footer>
    </div>
  </section>
</template>

<style scoped>
.closing {
  position: relative;
  padding-block: clamp(4rem, 8vw, 7rem) clamp(2rem, 4vw, 2.75rem);
  background: transparent;
  border-top: 1px solid var(--color-rule-gold);
}

.closing-inner {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
}

.closing-stamp {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 2.5rem;
  height: 2.5rem;
  margin-bottom: 1.65rem;
  color: var(--color-gold);
  border: 1px solid var(--color-rule-gold);
  border-radius: 1px;
  font-family: var(--font-display);
  font-size: 1.45rem;
  font-weight: 500;
  line-height: 1;
}

.closing-title {
  max-width: 54rem;
  font-family: var(--font-display);
  font-size: clamp(2.2rem, 4.6vw, 3.8rem);
  font-weight: 400;
  line-height: 1.1;
  letter-spacing: -0.02em;
  color: #b4abbe;
}

.closing-title span {
  display: block;
  margin-top: 0.3rem;
  color: var(--color-ivory);
  font-weight: 500;
}

.closing-copy {
  max-width: 32rem;
  margin-top: 1.5rem;
  font-size: 0.95rem;
  line-height: 1.72;
  color: #a59cac;
}

.closing-signature {
  margin-top: 1.35rem;
  font-family: var(--font-display);
  font-size: 1.7rem;
  font-style: italic;
  font-weight: 400;
  line-height: 1.2;
  color: var(--color-ivory);
}

.closing-rule {
  width: 3.5rem;
  height: 1px;
  margin-top: clamp(2.5rem, 6vw, 4rem);
  background: var(--color-gold);
  opacity: 0.6;
}

.site-footer {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.45rem 0.6rem;
  margin-top: 1.25rem;
  font-family: var(--font-sans);
  font-size: 0.8125rem;
  line-height: 1.55;
  color: #918a9d;
}

.site-footer-brand {
  color: #b9b0c1;
}

.site-footer-dot {
  color: var(--color-gold);
}
</style>
