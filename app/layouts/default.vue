<template>
  <div class="site-frame">
    <div class="site-content">
      <slot />
    </div>
  </div>
</template>

<style scoped>
.site-frame {
  position: relative;
  min-height: 100vh;
  background: var(--color-background);
}

.site-content {
  position: relative;
  min-height: 100vh;
}
</style>
