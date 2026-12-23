<script setup lang="ts">
useHead({
  titleTemplate: title => (title ? `${title} · 2026 Appreciation` : '2026 Appreciation'),
})
</script>

<template>
  <div>
    <NuxtRouteAnnouncer />
    <NuxtLoadingIndicator color="#d6b46a" :height="2" />
    <NuxtLayout>
      <NuxtPage />
    </NuxtLayout>
  </div>
</template>
