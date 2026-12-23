<script setup lang="ts">
import { OWNER_NAME } from '#shared/constants'
import {
  ExternalLink,
  Inbox,
  LayoutDashboard,
  LoaderCircle,
  LogOut,
  SlidersHorizontal,
  UsersRound,
  X,
} from '@lucide/vue'

const props = defineProps<{
  open: boolean
  email?: string
  signingOut?: boolean
}>()

defineEmits<{
  close: []
  'sign-out': []
}>()

const route = useRoute()

const links = [
  { label: 'Dashboard', to: '/admin', icon: LayoutDashboard, exact: true },
  { label: 'Recipients', to: '/admin/recipients', icon: UsersRound, exact: false },
  { label: 'Replies', to: '/admin/replies', icon: Inbox, exact: true },
]

const publicLinks = [
  { label: 'Public wall', to: '/admin/settings', icon: SlidersHorizontal, exact: true },
]

function isActive(to: string, exact: boolean): boolean {
  if (exact) {
    return route.path === to
  }
  return route.path === to || route.path.startsWith(`${to}/`)
}

watch(() => props.open, (open) => {
  if (import.meta.client) {
    document.body.style.overflow = open ? 'hidden' : ''
  }
})

onBeforeUnmount(() => {
  if (import.meta.client) {
    document.body.style.overflow = ''
  }
})
</script>

<template>
  <Transition name="backdrop">
    <button
      v-if="open"
      type="button"
      class="sidebar-backdrop"
      aria-label="Close admin navigation"
      tabindex="-1"
      @click="$emit('close')"
    />
  </Transition>

  <aside class="admin-sidebar" :class="{ 'is-open': open }" aria-label="Admin navigation">
    <div class="sidebar-head">
      <NuxtLink to="/admin" class="sidebar-brand" @click="$emit('close')">
        <span class="sidebar-brand-stamp" aria-hidden="true">A</span>
        <span class="sidebar-brand-text">
          <span class="sidebar-brand-name">2026 Appreciation</span>
          <span class="sidebar-brand-sub">{{ OWNER_NAME }}</span>
        </span>
      </NuxtLink>

      <button type="button" class="sidebar-close" aria-label="Close admin navigation" @click="$emit('close')">
        <X :size="18" aria-hidden="true" />
      </button>
    </div>

    <nav class="sidebar-nav" aria-label="Admin sections">
      <p class="sidebar-label">
        Studio
      </p>
      <NuxtLink
        v-for="link in links"
        :key="link.to"
        :to="link.to"
        class="side-link"
        :class="{ 'is-active': isActive(link.to, link.exact) }"
        :aria-current="isActive(link.to, link.exact) ? 'page' : undefined"
        @click="$emit('close')"
      >
        <component :is="link.icon" :size="17" :stroke-width="1.7" aria-hidden="true" />
        <span>{{ link.label }}</span>
      </NuxtLink>

      <p class="sidebar-label sidebar-label--spaced">
        Public experience
      </p>
      <NuxtLink
        v-for="link in publicLinks"
        :key="link.to"
        :to="link.to"
        class="side-link"
        :class="{ 'is-active': isActive(link.to, link.exact) }"
        :aria-current="isActive(link.to, link.exact) ? 'page' : undefined"
        @click="$emit('close')"
      >
        <component :is="link.icon" :size="17" :stroke-width="1.7" aria-hidden="true" />
        <span>{{ link.label }}</span>
      </NuxtLink>

      <a href="/" target="_blank" rel="noopener" class="side-link side-link--muted" @click="$emit('close')">
        <ExternalLink :size="16" :stroke-width="1.7" aria-hidden="true" />
        <span>Preview public page</span>
      </a>
    </nav>

    <div class="sidebar-foot">
      <div class="admin-chip">
        <span class="admin-chip-avatar" aria-hidden="true">A</span>
        <span class="admin-chip-text">
          <span class="admin-chip-caption">Signed in as</span>
          <span class="admin-chip-email">{{ email || 'Administrator' }}</span>
        </span>
      </div>

      <button type="button" class="side-link side-link--signout" :disabled="signingOut" @click="$emit('sign-out')">
        <LoaderCircle v-if="signingOut" :size="16" class="spin" aria-hidden="true" />
        <LogOut v-else :size="16" :stroke-width="1.7" aria-hidden="true" />
        <span>{{ signingOut ? 'Signing out…' : 'Sign out' }}</span>
      </button>
    </div>
  </aside>
</template>

<style scoped>
.sidebar-backdrop {
  position: fixed;
  inset: 0;
  z-index: 40;
  padding: 0;
  background: rgb(4 3 6 / 78%);
  border: 0;
}

.admin-sidebar {
  position: fixed;
  top: 0;
  bottom: 0;
  left: 0;
  z-index: 50;
  display: flex;
  flex-direction: column;
  width: min(18rem, 86vw);
  background: #0c0812;
  border-right: 1px solid var(--color-rule);
  transform: translateX(-104%);
  transition: transform 0.28s var(--ease-luxe);
  font-family: var(--font-admin);
}

.admin-sidebar.is-open {
  transform: translateX(0);
}

.sidebar-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 1rem;
  padding: 1.25rem 1rem 1.1rem;
  border-bottom: 1px solid var(--color-rule);
}

.sidebar-brand {
  display: inline-flex;
  align-items: center;
  gap: 0.7rem;
  min-width: 0;
  color: var(--color-ivory);
  text-decoration: none;
}

.sidebar-brand-stamp {
  display: inline-flex;
  flex: 0 0 auto;
  align-items: center;
  justify-content: center;
  width: 2.1rem;
  height: 2.1rem;
  color: var(--color-gold);
  border: 1px solid var(--color-rule-gold);
  border-radius: 1px;
  font-family: var(--font-display);
  font-size: 1.25rem;
  font-weight: 500;
  line-height: 1;
}

.sidebar-brand-text {
  display: flex;
  flex-direction: column;
  min-width: 0;
  line-height: 1.25;
}

.sidebar-brand-name {
  font-family: var(--font-display);
  font-size: 1.24rem;
  font-weight: 500;
  letter-spacing: -0.005em;
  white-space: nowrap;
}

.sidebar-brand-sub {
  margin-top: 0.1rem;
  font-family: var(--font-sans);
  font-size: 0.8125rem;
  font-weight: 400;
  line-height: 1.4;
  color: #b0a184;
}

.sidebar-close {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 2.2rem;
  height: 2.2rem;
  color: #b8b1c0;
  background: transparent;
  border: 1px solid var(--color-rule);
  border-radius: var(--radius-control);
  cursor: pointer;
}

.sidebar-close:hover {
  color: var(--color-ivory);
  border-color: var(--color-rule-gold);
}

.sidebar-nav {
  flex: 1;
  padding: 1.2rem 0.7rem;
  overflow-y: auto;
}

.sidebar-label {
  margin: 0 0 0.45rem;
  padding: 0 0.7rem;
  font-family: var(--font-sans);
  font-size: 0.8125rem;
  font-weight: 500;
  line-height: 1.5;
  color: #948d9e;
}

.sidebar-label--spaced {
  margin-top: 1.65rem;
}

.side-link {
  position: relative;
  display: flex;
  align-items: center;
  gap: 0.7rem;
  width: 100%;
  min-height: 2.65rem;
  margin-bottom: 0.15rem;
  padding: 0.55rem 0.7rem;
  color: #b8afc0;
  background: transparent;
  border: 1px solid transparent;
  border-radius: var(--radius-control);
  font-size: 0.875rem;
  font-weight: 450;
  line-height: 1.3;
  text-align: left;
  text-decoration: none;
  cursor: pointer;
  transition:
    color 0.18s ease,
    background-color 0.18s ease,
    border-color 0.18s ease;
}

.side-link:hover {
  color: var(--color-ivory);
  background: rgb(241 233 220 / 4.5%);
}

.side-link.is-active {
  color: #f4ecdf;
  background: #1d1129;
  border-color: rgb(214 180 106 / 18%);
}

.side-link.is-active::before {
  position: absolute;
  top: 0.55rem;
  bottom: 0.55rem;
  left: -1px;
  width: 2px;
  background: var(--color-gold);
  content: "";
}

.side-link--muted {
  color: #918b9a;
}

.side-link--signout {
  color: #c5a4a4;
}

.side-link--signout:hover {
  color: #ffe5e5;
  background: rgb(192 74 74 / 10%);
}

.side-link:disabled {
  opacity: 0.55;
  cursor: wait;
}

.sidebar-foot {
  padding: 0.85rem 0.7rem 1rem;
  border-top: 1px solid var(--color-rule);
}

.admin-chip {
  display: flex;
  align-items: center;
  gap: 0.7rem;
  margin-bottom: 0.55rem;
  padding: 0.55rem 0.6rem;
  background: transparent;
  border: 1px solid var(--color-rule);
  border-radius: var(--radius-sheet);
}

.admin-chip-avatar {
  display: inline-flex;
  flex: 0 0 auto;
  align-items: center;
  justify-content: center;
  width: 2rem;
  height: 2rem;
  color: var(--color-gold);
  background: transparent;
  border: 1px solid var(--color-rule-gold);
  border-radius: 1px;
  font-family: var(--font-display);
  font-size: 1.05rem;
  font-weight: 500;
}

.admin-chip-text {
  display: flex;
  flex-direction: column;
  min-width: 0;
  line-height: 1.35;
}

.admin-chip-caption {
  font-family: var(--font-sans);
  font-size: 0.8125rem;
  line-height: 1.35;
  color: #918a9c;
}

.admin-chip-email {
  overflow: hidden;
  font-size: 0.84rem;
  color: #d6d0dc;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.spin {
  animation: spin 0.9s linear infinite;
}

@keyframes spin {
  to {
    transform: rotate(360deg);
  }
}

.backdrop-enter-active,
.backdrop-leave-active {
  transition: opacity 0.25s ease;
}

.backdrop-enter-from,
.backdrop-leave-to {
  opacity: 0;
}

@media (min-width: 1024px) {
  .admin-sidebar {
    position: sticky;
    top: 0;
    flex: 0 0 17.5rem;
    width: 17.5rem;
    height: 100vh;
    transform: none;
  }

  .sidebar-backdrop,
  .sidebar-close {
    display: none;
  }
}
</style>
