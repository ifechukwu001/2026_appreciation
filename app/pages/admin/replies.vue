<script setup lang="ts">
import ReplyInbox from '~/components/admin/ReplyInbox.vue'

definePageMeta({
  layout: 'admin',
  middleware: 'admin',
})

useHead({
  title: 'Replies',
})
</script>

<template>
  <div class="replies-page">
    <header class="replies-head">
      <h1 class="admin-page-title">
        Replies
      </h1>
      <p class="admin-page-copy">
        Every note sent back to you, whether private or shared. Read them slowly. Only replies with explicit permission can be featured on the public wall, and you can take one down at any time.
      </p>
    </header>

    <ReplyInbox />
  </div>
</template>

<style scoped>
.replies-page {
  display: flex;
  flex-direction: column;
  gap: 1.25rem;
}

.replies-head {
  max-width: 46rem;
  padding-top: 0.35rem;
}
</style>
