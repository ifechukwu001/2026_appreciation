<script setup lang="ts">
import {
  ArrowRight,
  ArrowUpRight,
  CircleAlert,
  CircleCheck,
  Plus,
  RotateCcw,
} from '@lucide/vue'
import type { AdminDashboardPayload } from '#shared/types'
import AdminDashboardStats from '~/components/admin/DashboardStats.vue'
import { toApiRequestError } from '~/utils/api'
import { formatAdminDate } from '~/utils/format'

definePageMeta({
  layout: 'admin',
  middleware: 'admin',
})

useHead({
  title: 'Dashboard',
})

const { request } = useApi()
const data = ref<AdminDashboardPayload | null>(null)
const loading = ref(true)
const error = ref('')

async function loadDashboard() {
  loading.value = true
  error.value = ''
  try {
    data.value = await request<AdminDashboardPayload>('/api/admin/dashboard')
  }
  catch (cause) {
    error.value = toApiRequestError(cause).message
  }
  finally {
    loading.value = false
  }
}

onMounted(loadDashboard)
</script>

<template>
  <div class="dashboard">
    <header class="dashboard-head">
      <div>
        <h1 class="admin-page-title dashboard-title">
          Your appreciation, at a glance.
        </h1>
        <p class="admin-page-copy">
          A quiet overview of the notes you’ve written, the people who’ve opened them, and the words that found their way back.
        </p>
      </div>
      <NuxtLink to="/admin/recipients/create" class="btn btn-gold dashboard-create">
        <Plus :size="16" :stroke-width="2" aria-hidden="true" />
        Write a note
      </NuxtLink>
    </header>

    <div v-if="error" class="alert alert-error dashboard-error" role="alert">
      <CircleAlert :size="17" :stroke-width="1.8" aria-hidden="true" />
      <span class="dashboard-error-text">{{ error }}</span>
      <button type="button" class="btn btn-secondary btn-sm" @click="loadDashboard">
        <RotateCcw :size="14" :stroke-width="1.8" aria-hidden="true" />
        Try again
      </button>
    </div>

    <template v-else-if="loading">
      <div class="stats-skeleton" aria-hidden="true">
        <div v-for="index in 6" :key="index" class="skeleton stat-skeleton" />
      </div>
      <div class="lower-skeleton" aria-hidden="true">
        <div class="skeleton lower-skeleton-main" />
        <div class="skeleton lower-skeleton-side" />
      </div>
      <p class="sr-only" role="status">
        Loading dashboard…
      </p>
    </template>

    <template v-else-if="data">
      <AdminDashboardStats :stats="data.stats" />

      <div class="dashboard-lower">
        <section class="admin-panel inbox-panel" aria-labelledby="recent-replies-title">
          <header class="panel-head">
            <div>
              <h2 id="recent-replies-title" class="panel-title">
                New replies
              </h2>
              <p class="panel-sub">
                {{ data.stats.unreadReplies > 0 ? 'A few words are waiting to be read.' : 'Nothing new right now.' }}
              </p>
            </div>
            <NuxtLink to="/admin/replies" class="panel-link">
              Open inbox
              <ArrowUpRight :size="14" :stroke-width="1.8" aria-hidden="true" />
            </NuxtLink>
          </header>

          <div v-if="data.recentUnread.length === 0" class="inbox-empty">
            <span class="inbox-empty-icon" aria-hidden="true">
              <CircleCheck :size="20" :stroke-width="1.6" />
            </span>
            <p class="inbox-empty-title">
              You’re all caught up.
            </p>
            <p class="inbox-empty-copy">
              When someone writes back, their note will appear here.
            </p>
          </div>

          <ul v-else class="inbox-list">
            <li v-for="reply in data.recentUnread" :key="reply.id">
              <NuxtLink :to="`/admin/replies?reply=${reply.id}&status=all`" class="inbox-row">
                <span class="inbox-avatar" aria-hidden="true">{{ reply.recipientInitials }}</span>
                <span class="inbox-body">
                  <span class="inbox-meta">
                    <span class="inbox-name">{{ reply.recipientName }}</span>
                    <time class="inbox-date" :datetime="new Date(reply.createdAt).toISOString()">
                      {{ formatAdminDate(reply.createdAt) }}
                    </time>
                  </span>
                  <span class="inbox-excerpt">{{ reply.message }}</span>
                </span>
                <ArrowRight class="inbox-arrow" :size="15" :stroke-width="1.8" aria-hidden="true" />
              </NuxtLink>
            </li>
          </ul>
        </section>

        <section class="admin-panel shortcuts-panel" aria-labelledby="shortcuts-title">
          <header class="panel-head panel-head--compact">
            <div>
              <h2 id="shortcuts-title" class="panel-title">
                Shortcuts
              </h2>
              <p class="panel-sub">
                Where you might go next.
              </p>
            </div>
          </header>

          <nav class="shortcut-list" aria-label="Admin shortcuts">
            <NuxtLink to="/admin/recipients" class="shortcut">
              <span class="shortcut-text">
                <span class="shortcut-title">Recipients</span>
                <span class="shortcut-desc">People, notes and access codes</span>
              </span>
              <ArrowRight class="shortcut-arrow" :size="14" :stroke-width="1.8" aria-hidden="true" />
            </NuxtLink>

            <NuxtLink to="/admin/replies" class="shortcut">
              <span class="shortcut-text">
                <span class="shortcut-title">Replies</span>
                <span class="shortcut-desc">Read, archive and feature responses</span>
              </span>
              <ArrowRight class="shortcut-arrow" :size="14" :stroke-width="1.8" aria-hidden="true" />
            </NuxtLink>

            <NuxtLink to="/admin/settings" class="shortcut">
              <span class="shortcut-text">
                <span class="shortcut-title">Public wall settings</span>
                <span class="shortcut-desc">Bubbles, cards and what visitors see</span>
              </span>
              <ArrowRight class="shortcut-arrow" :size="14" :stroke-width="1.8" aria-hidden="true" />
            </NuxtLink>
          </nav>

          <div class="shortcut-foot">
            Every number here comes straight from your database.
          </div>
        </section>
      </div>
    </template>
  </div>
</template>

<style scoped>
.dashboard {
  display: flex;
  flex-direction: column;
  gap: 1.4rem;
}

.dashboard-head {
  display: flex;
  flex-direction: column;
  gap: 1.15rem;
  padding-top: 0.35rem;
}

.dashboard-title {
  max-width: 37rem;
  font-size: clamp(2.2rem, 4.5vw, 3.35rem);
}

.dashboard-create {
  align-self: flex-start;
}

.dashboard-error {
  align-items: center;
  flex-wrap: wrap;
}

.dashboard-error-text {
  flex: 1;
  min-width: 12rem;
}

.stats-skeleton {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 0.8rem;
}

.stat-skeleton {
  height: 9.75rem;
  border-radius: 2px;
}

.lower-skeleton {
  display: grid;
  gap: 1rem;
  margin-top: 1.25rem;
}

.lower-skeleton-main {
  height: 23rem;
  border-radius: 2px;
}

.lower-skeleton-side {
  height: 17rem;
  border-radius: 2px;
}

.dashboard-lower {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: 1rem;
  align-items: start;
  margin-top: 0.35rem;
}

.inbox-panel,
.shortcuts-panel {
  min-width: 0;
  padding: 1.15rem 1.15rem 0.95rem;
}

.panel-head {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 1rem;
  margin-bottom: 0.85rem;
}

.panel-head--compact {
  margin-bottom: 0.6rem;
}

.panel-title {
  font-family: var(--font-display);
  font-size: 1.65rem;
  font-weight: 500;
  line-height: 1.1;
  color: #f3edf4;
}

.panel-sub {
  margin-top: 0.25rem;
  font-size: 0.8125rem;
  line-height: 1.5;
  color: #8c8597;
}

.panel-link {
  display: inline-flex;
  flex: 0 0 auto;
  align-items: center;
  gap: 0.3rem;
  padding: 0.3rem 0.4rem;
  color: var(--color-gold);
  border-radius: var(--radius-control);
  font-size: 0.8125rem;
  font-weight: 500;
  text-decoration: none;
  white-space: nowrap;
  transition:
    color 0.18s ease,
    background-color 0.18s ease;
}

.panel-link:hover {
  color: #ecd39d;
  background: rgb(214 180 106 / 7%);
}

.inbox-empty {
  display: flex;
  flex-direction: column;
  align-items: center;
  padding: 2.25rem 1rem 2.1rem;
  text-align: center;
}

.inbox-empty-icon {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  margin-bottom: 0.65rem;
  color: var(--color-gold);
}

.inbox-empty-title {
  font-size: 0.9rem;
  font-weight: 500;
  color: #e3dce6;
}

.inbox-empty-copy {
  max-width: 19rem;
  margin-top: 0.25rem;
  font-size: 0.8125rem;
  line-height: 1.6;
  color: #8a8395;
}

.inbox-list {
  margin: 0;
  padding: 0;
  list-style: none;
}

.inbox-list li + li {
  border-top: 1px solid var(--color-rule);
}

.inbox-row {
  display: flex;
  align-items: center;
  gap: 0.75rem;
  margin-inline: -0.35rem;
  padding: 0.8rem 0.35rem;
  color: inherit;
  border-radius: var(--radius-control);
  text-decoration: none;
  transition: background-color 0.18s ease;
}

.inbox-row:hover {
  background: rgb(241 233 220 / 4%);
}

.inbox-avatar {
  display: inline-flex;
  flex: 0 0 auto;
  align-items: center;
  justify-content: center;
  width: 2.25rem;
  height: 2.25rem;
  color: var(--color-gold);
  background: #241431;
  border: 1px solid var(--color-rule-gold);
  border-radius: 2px;
  font-family: var(--font-display);
  font-size: 1.05rem;
  font-weight: 500;
  line-height: 1;
}

.inbox-body {
  display: flex;
  flex: 1;
  flex-direction: column;
  min-width: 0;
  gap: 0.2rem;
}

.inbox-meta {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 0.75rem;
}

.inbox-name {
  overflow: hidden;
  font-size: 0.8125rem;
  font-weight: 500;
  color: #ebe4ee;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.inbox-date {
  flex: 0 0 auto;
  font-size: 0.8125rem;
  color: #918a9d;
}

.inbox-excerpt {
  display: -webkit-box;
  overflow: hidden;
  color: #aaa1b4;
  font-family: var(--font-display);
  font-size: 1.05rem;
  line-height: 1.42;
  -webkit-box-orient: vertical;
  -webkit-line-clamp: 2;
  line-clamp: 2;
}

.inbox-arrow {
  flex: 0 0 auto;
  color: #6f6879;
  transition:
    color 0.2s ease,
    transform 0.2s ease;
}

.inbox-row:hover .inbox-arrow {
  color: #d6bf8d;
  transform: translateX(2px);
}

.shortcut-list {
  display: flex;
  flex-direction: column;
}

.shortcut {
  display: flex;
  align-items: center;
  gap: 0.7rem;
  padding: 0.8rem 0.1rem;
  color: inherit;
  border-top: 1px solid var(--color-rule);
  text-decoration: none;
}

.shortcut:first-child {
  border-top: 0;
}

.shortcut-text {
  display: flex;
  flex: 1;
  flex-direction: column;
  min-width: 0;
  gap: 0.15rem;
}

.shortcut-title {
  font-size: 0.875rem;
  font-weight: 500;
  line-height: 1.35;
  color: #ebe4ee;
}

.shortcut-desc {
  font-size: 0.8125rem;
  line-height: 1.4;
  color: #978ea1;
}

.shortcut-arrow {
  flex: 0 0 auto;
  color: #7e758a;
  transition:
    color 0.18s ease,
    transform 0.18s ease;
}

.shortcut:hover .shortcut-title {
  color: #f2d9a7;
}

.shortcut:hover .shortcut-arrow {
  color: var(--color-gold);
  transform: translateX(2px);
}

.shortcut-foot {
  display: flex;
  align-items: center;
  gap: 0.45rem;
  margin-top: 0.35rem;
  padding: 0.8rem 0.1rem 0.1rem;
  border-top: 1px solid var(--color-rule);
  font-size: 0.8125rem;
  line-height: 1.5;
  color: #8f879b;
}

@media (min-width: 640px) {
  .dashboard-head {
    flex-direction: row;
    align-items: flex-end;
    justify-content: space-between;
  }

  .dashboard-create {
    align-self: flex-end;
    margin-bottom: 0.2rem;
  }
}

@media (min-width: 700px) {
  .stats-skeleton {
    grid-template-columns: repeat(3, minmax(0, 1fr));
    gap: 0.9rem;
  }
}

@media (min-width: 1100px) {
  .dashboard-lower {
    grid-template-columns: minmax(0, 1.5fr) minmax(0, 0.9fr);
    gap: 1.1rem;
  }

  .lower-skeleton {
    grid-template-columns: minmax(0, 1.5fr) minmax(0, 0.9fr);
    gap: 1.1rem;
  }

  .inbox-panel,
  .shortcuts-panel {
    padding: 1.3rem 1.3rem 1.05rem;
  }
}
</style>
