<script setup lang="ts">
import { OWNER_NAME } from '#shared/constants'
import AccessCodeForm from './AccessCodeForm.vue'
</script>

<template>
  <section class="hero" aria-labelledby="hero-title">
    <header class="hero-nav container-luxe">
      <NuxtLink to="/" class="brand" aria-label="2026 Appreciation home">
        <span class="brand-stamp" aria-hidden="true">A</span>
        <span class="brand-word">
          <span class="brand-year">2026</span>
          <span class="brand-name">Appreciation</span>
        </span>
      </NuxtLink>

      <p class="hero-byline">
        <span class="hero-byline-long">A note from {{ OWNER_NAME }}</span>
        <span class="hero-byline-short">From {{ OWNER_NAME }}</span>
      </p>
    </header>

    <div class="hero-inner container-luxe">
      <h1 id="hero-title" class="hero-title hero-reveal hero-reveal--title">
        <span class="hero-title-line">To the people who made</span>{{ ' ' }}<span class="hero-title-line"><em>2026</em> special<span class="hero-title-dot" aria-hidden="true">.</span></span>
      </h1>

      <div class="hero-lower">
        <div class="hero-copy">
          <div class="hero-intro hero-reveal hero-reveal--intro">
            <p>This year came with its own stories, lessons, challenges and beautiful moments. You were part of my journey.</p>
            <p>I wanted to appreciate you with something personal, not generic.</p>
            <p class="hero-invite">
              <span>I have something special for you.</span>
              Enter your access code below to uncover it.
            </p>
          </div>

          <div class="hero-reveal hero-reveal--form">
            <AccessCodeForm />
          </div>
        </div>
      </div>
    </div>
  </section>
</template>

<style scoped>
.hero {
  position: relative;
  display: flex;
  flex-direction: column;
  padding-bottom: clamp(2.5rem, 6vw, 4rem);
}

.hero-nav {
  position: relative;
  z-index: 2;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 1rem;
  padding-top: clamp(1rem, 2.4vh, 1.75rem);
}

.brand {
  display: inline-flex;
  align-items: center;
  gap: 0.7rem;
  color: var(--color-ivory);
  text-decoration: none;
}

.brand-stamp {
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

.brand-word {
  display: inline-flex;
  align-items: baseline;
  gap: 0.55rem;
  white-space: nowrap;
}

.brand-year {
  color: #b7aebf;
  font-family: var(--font-sans);
  font-size: 0.8125rem;
  font-weight: 500;
  letter-spacing: 0.08em;
}

.brand-name {
  color: var(--color-ivory);
  font-family: var(--font-display);
  font-size: 1.4rem;
  font-weight: 500;
  line-height: 1;
}

.hero-byline {
  color: #b2a8bc;
  font-family: var(--font-sans);
  font-size: 0.8125rem;
  line-height: 1.45;
  text-align: right;
}

.hero-byline-short {
  display: none;
}

.hero-inner {
  position: relative;
  z-index: 2;
}

.hero-title {
  margin-top: clamp(2.6rem, 7.5vh, 4rem);
  font-family: var(--font-display);
  font-size: clamp(3.05rem, 12.4vw, 4.7rem);
  font-weight: 500;
  line-height: 0.93;
  letter-spacing: -0.03em;
  color: var(--color-ivory);
  text-wrap: balance;
}

.hero-title-line {
  display: inline;
}

.hero-title em {
  color: var(--color-gold);
  font-weight: 500;
  font-style: normal;
}

.hero-title-dot {
  color: var(--color-gold);
}

.hero-lower {
  display: flex;
  flex-direction: column;
  gap: clamp(2rem, 5vw, 3rem);
  margin-top: clamp(2.15rem, 5vh, 3rem);
}

.hero-copy {
  width: 100%;
  min-width: 0;
  max-width: 39rem;
}

.hero-intro {
  display: grid;
  gap: 0.8rem;
  max-width: 37rem;
  font-size: 1rem;
  line-height: 1.72;
  color: #aba2b5;
}

.hero-intro p:first-child {
  color: #e1d9e5;
}

.hero-invite {
  margin-top: 0.15rem;
  padding-left: 0.95rem;
  border-left: 1px solid var(--color-rule-gold);
  color: #b8afc0;
}

.hero-invite span {
  display: block;
  margin-bottom: 0.08rem;
  color: var(--color-ivory);
  font-weight: 500;
}

.hero-reveal {
  animation: fade-up 0.8s var(--ease-luxe) backwards;
}

.hero-reveal--title {
  animation-delay: 0.04s;
}

.hero-reveal--intro {
  animation-delay: 0.16s;
}

.hero-reveal--form {
  margin-top: clamp(1.5rem, 3vh, 2rem);
  animation-delay: 0.24s;
}

@media (max-width: 480px) {
  .hero-byline-long {
    display: none;
  }

  .hero-byline-short {
    display: inline;
  }
}

@media (min-width: 1024px) {
  /* The hero occupies one laptop viewport, keeping the access-code card in view. */
  .hero {
    min-height: 100svh;
    padding-bottom: clamp(1.5rem, 3.2vh, 2.5rem);
  }

  .hero-inner {
    display: flex;
    flex: 1;
    flex-direction: column;
  }

  .hero-title {
    margin-top: clamp(1.5rem, 4.2vh, 3.1rem);
    font-size: clamp(4.2rem, min(7.3vw, 12.2vh), 7.2rem);
    line-height: 0.9;
    letter-spacing: -0.034em;
  }

  .hero-title-line {
    display: block;
  }

  .hero-lower {
    position: relative;
    flex: 1;
    display: block;
    margin-top: clamp(1.2rem, 3vh, 2.25rem);
  }

  .hero-intro {
    gap: clamp(0.45rem, 1vh, 0.7rem);
    line-height: 1.62;
  }

  .hero-reveal--form {
    margin-top: clamp(1rem, 2.3vh, 1.6rem);
  }
}
</style>
