<script setup lang="ts">
import { ExternalLink } from '@lucide/vue'
import PublicWallSettings from '~/components/admin/PublicWallSettings.vue'

definePageMeta({
  layout: 'admin',
  middleware: 'admin',
})

useHead({
  title: 'Public wall settings',
})
</script>

<template>
  <div class="settings-page">
    <header class="settings-head">
      <div class="settings-head-text">
        <h1 class="admin-page-title">
          Public wall settings
        </h1>
        <p class="admin-page-copy">
          Shape what visitors meet on your landing page: floating initials, shared replies and how much movement the wall uses. Every change is stored in your database and takes effect the next time the page loads.
        </p>
      </div>

      <a href="/" target="_blank" rel="noopener" class="btn btn-gold-outline settings-preview">
        <ExternalLink :size="16" :stroke-width="1.8" aria-hidden="true" />
        Preview public page
      </a>
    </header>

    <PublicWallSettings />
  </div>
</template>

<style scoped>
.settings-page {
  display: flex;
  flex-direction: column;
  gap: 1.3rem;
}

.settings-head {
  display: flex;
  flex-direction: column;
  gap: 1rem;
  max-width: 62rem;
}

.settings-head-text {
  padding-top: 0.35rem;
}

.settings-preview {
  align-self: flex-start;
}

@media (min-width: 760px) {
  .settings-head {
    flex-direction: row;
    align-items: flex-end;
    justify-content: space-between;
    gap: 2rem;
  }

  .settings-preview {
    align-self: flex-end;
    margin-bottom: 0.2rem;
  }
}
</style>
