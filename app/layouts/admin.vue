<script setup lang="ts">
import { Menu } from '@lucide/vue'
import type { AdminSession } from '#shared/types'

const adminSession = useState<AdminSession | null>('admin-session', () => null)
const sidebarOpen = ref(false)
const signingOut = ref(false)
const route = useRoute()
const { request } = useApi()

watch(() => route.fullPath, () => {
  sidebarOpen.value = false
})

async function signOut() {
  if (signingOut.value) {
    return
  }
  signingOut.value = true
  try {
    await request('/api/admin/auth/logout', { method: 'POST' })
  }
  catch {
    // Even if the request fails, the local session state is cleared below.
  }
  finally {
    adminSession.value = null
    signingOut.value = false
    await navigateTo('/admin/login')
  }
}
</script>

<template>
  <div class="admin-shell">
    <AdminSidebar
      :open="sidebarOpen"
      :email="adminSession?.email"
      :signing-out="signingOut"
      @close="sidebarOpen = false"
      @sign-out="signOut"
    />

    <div class="admin-main">
      <header class="admin-mobile-bar">
        <button
          type="button"
          class="admin-menu-btn"
          aria-label="Open admin navigation"
          :aria-expanded="sidebarOpen"
          @click="sidebarOpen = true"
        >
          <Menu :size="20" aria-hidden="true" />
        </button>
        <NuxtLink to="/admin" class="admin-mobile-brand">
          <span class="admin-mobile-mark">A</span>
          <span>2026 Appreciation</span>
        </NuxtLink>
        <span class="admin-mobile-spacer" />
      </header>

      <main class="admin-content">
        <slot />
      </main>
    </div>
  </div>
</template>

<style scoped>
.admin-shell {
  display: flex;
  min-height: 100vh;
  background: var(--color-background);
  color: var(--color-ivory);
  font-family: var(--font-admin);
}

.admin-main {
  display: flex;
  flex: 1;
  flex-direction: column;
  min-width: 0;
}

.admin-mobile-bar {
  position: sticky;
  top: 0;
  z-index: 30;
  display: flex;
  align-items: center;
  justify-content: space-between;
  height: 3.75rem;
  padding: 0 1rem;
  background: #0a0710;
  border-bottom: 1px solid var(--color-rule);
}

.admin-menu-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 2.5rem;
  height: 2.5rem;
  color: var(--color-ivory);
  background: transparent;
  border: 1px solid var(--color-rule);
  border-radius: var(--radius-control);
  cursor: pointer;
}

.admin-menu-btn:hover {
  border-color: var(--color-rule-gold);
}

.admin-mobile-brand {
  display: inline-flex;
  align-items: center;
  gap: 0.55rem;
  color: var(--color-ivory);
  font-family: var(--font-sans);
  font-size: 0.875rem;
  font-weight: 500;
  text-decoration: none;
}

.admin-mobile-mark {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 1.85rem;
  height: 1.85rem;
  color: var(--color-gold);
  border: 1px solid var(--color-rule-gold);
  border-radius: 1px;
  font-family: var(--font-display);
  font-size: 1.1rem;
  font-weight: 500;
  line-height: 1;
}

.admin-mobile-spacer {
  width: 2.5rem;
}

.admin-content {
  width: 100%;
  max-width: 82rem;
  margin-inline: auto;
  padding: clamp(1.25rem, 3.2vw, 2.75rem);
}

@media (min-width: 1024px) {
  .admin-mobile-bar {
    display: none;
  }

  .admin-content {
    padding: 2.6rem clamp(2rem, 3.6vw, 3.5rem) 4rem;
  }
}
</style>
