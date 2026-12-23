<script setup lang="ts">
import { getInitials } from '#shared/utils/initials'

const props = defineProps<{
  name: string
  dedication: string | null
  imageUrl: string | null
}>()

const imageFailed = ref(false)

const showImage = computed(() => Boolean(props.imageUrl))
const initials = computed(() => getInitials(props.name))

watch(() => props.imageUrl, () => {
  imageFailed.value = false
})
</script>

<template>
  <header class="note-header" :class="{ 'has-image': showImage }">
    <div class="note-header-copy">
      <h1 class="note-name note-rise" style="--rise-delay: 0.05s">
        {{ name }}
      </h1>

      <p v-if="dedication" class="note-dedication note-rise" style="--rise-delay: 0.16s">
        {{ dedication }}
      </p>
    </div>

    <figure v-if="showImage" class="note-portrait note-rise" style="--rise-delay: 0.24s">
      <div class="portrait-frame">
        <img
          v-if="!imageFailed"
          :src="imageUrl!"
          :alt="`A photograph of ${name}`"
          width="480"
          height="600"
          loading="lazy"
          decoding="async"
          referrerpolicy="no-referrer"
          @error="imageFailed = true"
        >
        <div v-else class="portrait-fallback" role="img" :aria-label="`Initials ${initials}`">
          <span>{{ initials }}</span>
        </div>
      </div>
    </figure>
  </header>
</template>

<style scoped>
.note-header {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: clamp(1.9rem, 4vw, 2.75rem);
  text-align: center;
}

.note-header-copy {
  min-width: 0;
  max-width: 48rem;
}

.note-name {
  font-family: var(--font-display);
  font-size: clamp(3.35rem, 12vw, 5.25rem);
  font-weight: 500;
  line-height: 0.94;
  letter-spacing: -0.026em;
  color: var(--color-ivory);
  text-wrap: balance;
  overflow-wrap: anywhere;
}

.note-dedication {
  margin: 1rem auto 0;
  max-width: 28rem;
  font-family: var(--font-sans);
  font-size: 0.95rem;
  line-height: 1.65;
  color: #aba2b5;
}

/* A physical print tucked into the letter: rectangular, flat, slightly askew. */
.note-portrait {
  flex: 0 0 auto;
  width: clamp(13.5rem, 50vw, 16.5rem);
  margin: 0;
  transform: rotate(-1.25deg);
}

.portrait-frame {
  aspect-ratio: 4 / 5;
  padding: 0.42rem;
  overflow: hidden;
  background: #0c0812;
  border: 1px solid rgb(241 233 220 / 26%);
  border-radius: 1px;
  box-shadow: 9px 10px 0 rgb(0 0 0 / 28%);
}

.portrait-frame img,
.portrait-fallback {
  width: 100%;
  height: 100%;
}

.portrait-frame img {
  object-fit: cover;
  object-position: center;
  background: #15101b;
}

.portrait-fallback {
  display: flex;
  align-items: center;
  justify-content: center;
  color: var(--color-gold);
  background: #241431;
  font-family: var(--font-display);
  font-size: 4rem;
  font-weight: 500;
  line-height: 1;
}

.note-rise {
  animation: fade-up 0.8s var(--ease-luxe) backwards;
  animation-delay: var(--rise-delay, 0s);
}

@media (prefers-reduced-motion: reduce) {
  .note-rise {
    animation: none;
  }
}

@media (min-width: 860px) {
  .note-header {
    flex-direction: row;
    align-items: center;
    justify-content: space-between;
    gap: clamp(2.5rem, 6vw, 5rem);
    text-align: left;
  }

  .note-header:not(.has-image) {
    flex-direction: column;
    justify-content: center;
    text-align: center;
  }

  .note-header.has-image .note-header-copy {
    flex: 1;
    max-width: 40rem;
  }

  .note-header.has-image .note-name {
    font-size: clamp(4.4rem, 7.6vw, 6.8rem);
  }

  .note-header.has-image .note-dedication {
    margin-inline: 0;
  }

  .note-portrait {
    width: clamp(14.5rem, 23vw, 18rem);
  }
}
</style>
