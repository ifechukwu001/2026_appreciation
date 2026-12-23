<script setup lang="ts">
import {
  CircleAlert,
  Inbox,
  RotateCcw,
  Search,
  Star,
  X,
} from '@lucide/vue'
import { DEFAULT_PAGE_SIZE } from '#shared/constants'
import type {
  AdminReply,
  AdminReplyListPayload,
  Pagination,
  ReplyActionName,
  ReplyCounts,
  ReplyModerationAction,
  ReplyStatus,
  ReplyStatusFilter,
} from '#shared/types'
import AdminPagination from '~/components/admin/AppPagination.vue'
import ReplyDetail from '~/components/admin/ReplyDetail.vue'
import { toApiRequestError } from '~/utils/api'
import { formatAdminDateTime, formatCount } from '~/utils/format'

const STATUS_LABELS: Record<ReplyStatus, string> = {
  new: 'New',
  read: 'Read',
  featured: 'Featured',
  archived: 'Archived',
}

const TABS: Array<{ value: ReplyStatusFilter, label: string }> = [
  { value: 'all', label: 'All' },
  { value: 'new', label: 'New' },
  { value: 'read', label: 'Read' },
  { value: 'featured', label: 'Featured' },
  { value: 'archived', label: 'Archived' },
]

const MOBILE_QUERY = '(max-width: 1099px)'

const route = useRoute()
const { request } = useApi()

function firstQuery(value: unknown): string | undefined {
  if (typeof value === 'string') {
    return value
  }
  if (Array.isArray(value) && typeof value[0] === 'string') {
    return value[0]
  }
  return undefined
}

const requestedStatus = firstQuery(route.query.status)
const initialStatus = TABS.find(tab => tab.value === requestedStatus)?.value ?? 'all'
const initialSearch = firstQuery(route.query.q)?.trim().slice(0, 100) ?? ''

const statusFilter = ref<ReplyStatusFilter>(initialStatus)
const searchInput = ref(initialSearch)
const appliedSearch = ref(initialSearch)
const page = ref(1)

const replies = ref<AdminReply[]>([])
const pagination = ref<Pagination | null>(null)
const counts = ref<ReplyCounts>({ all: 0, new: 0, read: 0, featured: 0, archived: 0 })
const loading = ref(true)
const error = ref('')

const selectedId = ref<string | null>(null)
const selectedReply = ref<AdminReply | null>(null)
const actionLoading = ref<ReplyActionName | null>(null)
const actionError = ref('')
const detailRef = ref<{ focus: () => void } | null>(null)

const isMobileViewport = ref(false)
const mobileDetailOpen = computed(() => Boolean(selectedReply.value) && isMobileViewport.value)
const hasFilters = computed(() => Boolean(appliedSearch.value) || statusFilter.value !== 'all')

let listSequence = 0
let searchTimer: ReturnType<typeof setTimeout> | undefined
let mobileQuery: MediaQueryList | undefined

function updateViewportMode() {
  isMobileViewport.value = Boolean(mobileQuery?.matches)
}

function syncBodyScrollLock() {
  if (import.meta.client) {
    document.body.style.overflow = mobileDetailOpen.value ? 'hidden' : ''
  }
}

function handleWindowKeydown(event: KeyboardEvent) {
  if (event.key === 'Escape' && mobileDetailOpen.value) {
    closeDetail()
  }
}

watch(mobileDetailOpen, syncBodyScrollLock)

async function loadReplies(options: { silent?: boolean } = {}) {
  const sequence = ++listSequence

  if (!options.silent) {
    loading.value = true
  }
  error.value = ''

  try {
    const result = await request<AdminReplyListPayload>('/api/admin/replies', {
      query: {
        page: page.value,
        limit: DEFAULT_PAGE_SIZE,
        q: appliedSearch.value || undefined,
        status: statusFilter.value,
      },
    })

    if (sequence !== listSequence) {
      return
    }

    replies.value = result.replies
    pagination.value = result.pagination
    counts.value = result.counts

    if (selectedReply.value) {
      const freshSelected = result.replies.find(item => item.id === selectedReply.value?.id)
      if (freshSelected) {
        selectedReply.value = freshSelected
      }
    }
  }
  catch (cause) {
    if (sequence !== listSequence) {
      return
    }
    error.value = toApiRequestError(cause).message
  }
  finally {
    if (sequence === listSequence && !options.silent) {
      loading.value = false
    }
  }
}

async function loadDeepLinkedReply(id: string) {
  try {
    const result = await request<{ reply: AdminReply }>(`/api/admin/replies/${encodeURIComponent(id)}`)
    selectedReply.value = result.reply
    selectedId.value = result.reply.id
  }
  catch {
    // A stale or invalid deep link should not stop the inbox from loading.
  }
}

function selectReply(reply: AdminReply) {
  if (actionLoading.value) {
    return
  }
  if (selectedId.value === reply.id && selectedReply.value) {
    return
  }

  selectedId.value = reply.id
  selectedReply.value = reply
  actionError.value = ''

  if (isMobileViewport.value) {
    nextTick(() => {
      detailRef.value?.focus()
    })
  }
}

function closeDetail() {
  selectedId.value = null
  selectedReply.value = null
  actionError.value = ''
}

function applyUpdatedReply(updated: AdminReply) {
  selectedReply.value = updated
  selectedId.value = updated.id

  const index = replies.value.findIndex(reply => reply.id === updated.id)
  if (index !== -1) {
    replies.value[index] = updated
  }
}

async function runModeration(action: ReplyModerationAction) {
  const target = selectedReply.value
  if (!target || actionLoading.value) {
    return
  }

  actionLoading.value = action
  actionError.value = ''

  try {
    const result = await request<{ reply: AdminReply }>(`/api/admin/replies/${target.id}`, {
      method: 'PATCH',
      body: { action },
    })
    applyUpdatedReply(result.reply)
    await loadReplies({ silent: true })
  }
  catch (cause) {
    actionError.value = toApiRequestError(cause).message
  }
  finally {
    actionLoading.value = null
  }
}

async function runFeature(feature: boolean) {
  const target = selectedReply.value
  if (!target || actionLoading.value) {
    return
  }

  const action: ReplyActionName = feature ? 'feature' : 'unfeature'
  actionLoading.value = action
  actionError.value = ''

  try {
    const result = await request<{ reply: AdminReply }>(`/api/admin/replies/${target.id}/feature`, {
      method: feature ? 'POST' : 'DELETE',
    })
    applyUpdatedReply(result.reply)
    await loadReplies({ silent: true })
  }
  catch (cause) {
    actionError.value = toApiRequestError(cause).message
  }
  finally {
    actionLoading.value = null
  }
}

function setStatus(status: ReplyStatusFilter) {
  if (statusFilter.value === status) {
    return
  }
  statusFilter.value = status
  page.value = 1
  loadReplies()
}

function applySearchSoon() {
  clearTimeout(searchTimer)
  searchTimer = setTimeout(() => {
    const next = searchInput.value.trim()
    if (next === appliedSearch.value) {
      return
    }
    appliedSearch.value = next
    page.value = 1
    loadReplies()
  }, 320)
}

function submitSearch() {
  clearTimeout(searchTimer)
  const next = searchInput.value.trim()
  if (next === appliedSearch.value && page.value === 1) {
    return
  }
  appliedSearch.value = next
  page.value = 1
  loadReplies()
}

function clearSearch() {
  clearTimeout(searchTimer)
  searchInput.value = ''
  if (!appliedSearch.value && page.value === 1) {
    return
  }
  appliedSearch.value = ''
  page.value = 1
  loadReplies()
}

function clearFilters() {
  clearTimeout(searchTimer)
  searchInput.value = ''
  appliedSearch.value = ''
  statusFilter.value = 'all'
  page.value = 1
  loadReplies()
}

function onPageChange(nextPage: number) {
  page.value = nextPage
  loadReplies()
}

watch(searchInput, applySearchSoon)

onMounted(async () => {
  mobileQuery = window.matchMedia(MOBILE_QUERY)
  isMobileViewport.value = mobileQuery.matches
  mobileQuery.addEventListener('change', updateViewportMode)
  window.addEventListener('keydown', handleWindowKeydown)

  const deepLinkedId = firstQuery(route.query.reply)

  await Promise.all([
    loadReplies(),
    deepLinkedId ? loadDeepLinkedReply(deepLinkedId) : Promise.resolve(),
  ])

  if (deepLinkedId && selectedReply.value && isMobileViewport.value) {
    await nextTick()
    detailRef.value?.focus()
    syncBodyScrollLock()
  }
})

onBeforeUnmount(() => {
  clearTimeout(searchTimer)
  mobileQuery?.removeEventListener('change', updateViewportMode)
  window.removeEventListener('keydown', handleWindowKeydown)
  if (import.meta.client) {
    document.body.style.overflow = ''
  }
})
</script>

<template>
  <section class="inbox" aria-label="Replies inbox">
    <div
      class="inbox-toolbar admin-panel"
      :inert="mobileDetailOpen"
      :aria-hidden="mobileDetailOpen ? 'true' : undefined"
    >
      <div class="inbox-tabs" role="group" aria-label="Filter replies by status">
        <button
          v-for="tab in TABS"
          :key="tab.value"
          type="button"
          class="inbox-tab"
          :class="{ 'is-active': statusFilter === tab.value }"
          :aria-pressed="statusFilter === tab.value"
          @click="setStatus(tab.value)"
        >
          <span>{{ tab.label }}</span>
          <span class="inbox-tab-count">{{ formatCount(counts[tab.value]) }}</span>
        </button>
      </div>

      <form class="inbox-search" role="search" @submit.prevent="submitSearch">
        <Search class="inbox-search-icon" :size="15" :stroke-width="1.8" aria-hidden="true" />
        <label for="reply-search" class="sr-only">Search replies by message or recipient name</label>
        <input
          id="reply-search"
          v-model="searchInput"
          class="input-field inbox-search-input"
          type="search"
          placeholder="Search notes or names…"
          autocomplete="off"
        >
        <button
          v-if="searchInput"
          type="button"
          class="inbox-search-clear"
          aria-label="Clear search"
          @click="clearSearch"
        >
          <X :size="14" aria-hidden="true" />
        </button>
      </form>
    </div>

    <div class="inbox-layout">
      <div
        class="inbox-list-panel admin-panel"
        :inert="mobileDetailOpen"
        :aria-hidden="mobileDetailOpen ? 'true' : undefined"
      >
        <div v-if="error" class="alert alert-error inbox-error" role="alert">
          <CircleAlert :size="16" :stroke-width="1.8" aria-hidden="true" />
          <span class="inbox-error-text">{{ error }}</span>
          <button type="button" class="btn btn-secondary btn-sm" @click="loadReplies()">
            <RotateCcw :size="13" :stroke-width="1.8" aria-hidden="true" />
            Try again
          </button>
        </div>

        <div v-if="loading" class="reply-skeletons" aria-hidden="true">
          <div v-for="index in 5" :key="index" class="skeleton reply-skeleton" />
        </div>

        <div v-else-if="replies.length === 0 && !error" class="inbox-empty">
          <span class="inbox-empty-icon" aria-hidden="true">
            <Inbox :size="22" :stroke-width="1.6" />
          </span>
          <h2 class="inbox-empty-title">
            {{ hasFilters ? 'No replies match these filters.' : 'No replies yet.' }}
          </h2>
          <p class="inbox-empty-copy">
            {{ hasFilters
              ? 'Try another search, or clear the filters to see every reply.'
              : 'When someone writes back, their note will arrive here for you to read.' }}
          </p>
          <button v-if="hasFilters" type="button" class="btn btn-secondary btn-sm" @click="clearFilters">
            <RotateCcw :size="14" :stroke-width="1.8" aria-hidden="true" />
            Clear filters
          </button>
        </div>

        <template v-else-if="replies.length > 0">
          <ul class="reply-list">
            <li v-for="reply in replies" :key="reply.id">
              <button
                type="button"
                class="reply-row"
                :class="{
                  'is-selected': selectedId === reply.id,
                  'is-unread': reply.status === 'new',
                }"
                :aria-pressed="selectedId === reply.id"
                @click="selectReply(reply)"
              >
                <span class="reply-row-top">
                  <span v-if="reply.status === 'new'" class="unread-dot" aria-label="Unread" />
                  <span class="reply-avatar" aria-hidden="true">{{ reply.recipientInitials }}</span>
                  <span class="reply-row-name">{{ reply.recipientName }}</span>
                  <span class="status-badge" :class="`status-${reply.status}`">
                    {{ STATUS_LABELS[reply.status] }}
                  </span>
                </span>
                <span class="reply-row-text">{{ reply.message }}</span>
                <span class="reply-row-foot">
                  <time :datetime="new Date(reply.createdAt).toISOString()">
                    {{ formatAdminDateTime(reply.createdAt) }}
                  </time>
                  <span v-if="reply.isFeatured" class="reply-on-wall">
                    <Star :size="10" fill="currentColor" :stroke-width="0" aria-hidden="true" />
                    On the wall
                  </span>
                </span>
              </button>
            </li>
          </ul>

          <AdminPagination
            v-if="pagination"
            class="inbox-pagination"
            :page="pagination.page"
            :total-pages="pagination.totalPages"
            :total="pagination.total"
            @change="onPageChange"
          />
        </template>
      </div>

      <aside
        class="inbox-detail-wrap"
        :class="{ 'has-selection': Boolean(selectedReply), 'is-mobile-open': mobileDetailOpen }"
        :role="mobileDetailOpen ? 'dialog' : undefined"
        :aria-modal="mobileDetailOpen ? 'true' : undefined"
        :aria-label="mobileDetailOpen ? 'Reply details' : undefined"
      >
        <ReplyDetail
          v-if="selectedReply"
          ref="detailRef"
          :reply="selectedReply"
          :loading-action="actionLoading"
          :error="actionError"
          @action="runModeration"
          @feature="runFeature(true)"
          @unfeature="runFeature(false)"
          @close="closeDetail"
        />

        <div v-else class="inbox-detail-empty admin-panel">
          <span class="inbox-empty-icon" aria-hidden="true">
            <Inbox :size="20" :stroke-width="1.6" />
          </span>
          <p class="inbox-empty-title">
            Choose a reply to read it.
          </p>
          <p class="inbox-empty-copy">
            Its full message and moderation actions will appear here.
          </p>
        </div>
      </aside>
    </div>
  </section>
</template>

<style scoped>
.inbox {
  display: flex;
  flex-direction: column;
  gap: 0.9rem;
}

.inbox-toolbar {
  display: flex;
  flex-direction: column;
  gap: 0.75rem;
  padding: 0.75rem;
}

.inbox-tabs {
  display: flex;
  gap: 0.25rem;
  padding-bottom: 0.1rem;
  overflow-x: auto;
  scrollbar-width: none;
}

.inbox-tabs::-webkit-scrollbar {
  display: none;
}

.inbox-tab {
  display: inline-flex;
  flex: 0 0 auto;
  align-items: center;
  gap: 0.4rem;
  min-height: 2.35rem;
  padding: 0.42rem 0.7rem;
  color: #a49daf;
  background: transparent;
  border: 1px solid transparent;
  border-radius: var(--radius-control);
  font-family: var(--font-admin);
  font-size: 0.8125rem;
  font-weight: 500;
  white-space: nowrap;
  cursor: pointer;
  transition:
    color 0.2s ease,
    background-color 0.2s ease,
    border-color 0.2s ease;
}

.inbox-tab:hover {
  color: #f0e9f2;
  background: rgb(241 233 220 / 4%);
}

.inbox-tab.is-active {
  color: #f4ecdf;
  background: #1d1129;
  border-color: var(--color-rule-gold);
}

.inbox-tab-count {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-width: 1.35rem;
  height: 1.2rem;
  padding-inline: 0.32rem;
  color: #a59dae;
  background: transparent;
  border-radius: 2px;
  font-size: 0.8125rem;
  font-variant-numeric: tabular-nums;
  line-height: 1;
}

.inbox-tab.is-active .inbox-tab-count {
  color: #f2dba9;
  background: rgb(214 180 106 / 12%);
}

.inbox-search {
  position: relative;
  flex: 1;
  min-width: 0;
}

.inbox-search-icon {
  position: absolute;
  top: 50%;
  left: 0.9rem;
  z-index: 1;
  color: #877f93;
  transform: translateY(-50%);
  pointer-events: none;
}

.inbox-search-input {
  height: 2.65rem;
  padding-right: 2.5rem;
  padding-left: 2.5rem;
  font-family: var(--font-admin);
  font-size: 0.8125rem;
}

.inbox-search-input::-webkit-search-cancel-button {
  display: none;
}

.inbox-search-clear {
  position: absolute;
  top: 50%;
  right: 0.4rem;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 1.8rem;
  height: 1.8rem;
  color: #978fa2;
  background: transparent;
  border: 0;
  border-radius: var(--radius-control);
  cursor: pointer;
  transform: translateY(-50%);
}

.inbox-search-clear:hover {
  color: var(--color-ivory);
  background: rgb(241 233 220 / 5%);
}

.inbox-layout {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: 1rem;
  align-items: start;
}

.inbox-list-panel {
  min-width: 0;
  padding: 0.7rem;
}

.inbox-error {
  align-items: center;
  flex-wrap: wrap;
  margin-bottom: 0.55rem;
}

.inbox-error-text {
  flex: 1;
  min-width: 10rem;
}

.reply-skeletons {
  display: flex;
  flex-direction: column;
  gap: 0.45rem;
  padding: 0.15rem;
}

.reply-skeleton {
  height: 6.4rem;
  border-radius: 2px;
}

.inbox-empty,
.inbox-detail-empty {
  display: flex;
  flex-direction: column;
  align-items: center;
  padding: 2.75rem 1rem;
  text-align: center;
}

.inbox-empty-icon {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  margin-bottom: 0.75rem;
  color: var(--color-gold);
}

.inbox-empty-title {
  color: #e9e2ed;
  font-family: var(--font-admin);
  font-size: 0.86rem;
  font-weight: 500;
  line-height: 1.45;
}

.inbox-empty-copy {
  max-width: 21rem;
  margin: 0.25rem 0 0.95rem;
  color: #898294;
  font-family: var(--font-admin);
  font-size: 0.8125rem;
  line-height: 1.6;
}

.inbox-detail-empty .inbox-empty-copy {
  margin-bottom: 0;
}

.reply-list {
  display: flex;
  flex-direction: column;
  margin: 0;
  padding: 0;
  list-style: none;
}

.reply-list li + li {
  border-top: 1px solid var(--color-rule);
}

.reply-row {
  display: flex;
  flex-direction: column;
  align-items: stretch;
  gap: 0.4rem;
  width: 100%;
  padding: 0.85rem 0.75rem 0.75rem;
  color: inherit;
  text-align: left;
  background: transparent;
  border: 1px solid transparent;
  border-left: 2px solid transparent;
  border-radius: var(--radius-control);
  cursor: pointer;
  transition:
    background-color 0.18s ease,
    border-color 0.18s ease;
}

.reply-row:hover {
  background: rgb(241 233 220 / 3.5%);
}

.reply-row.is-selected {
  background: #1a1024;
  border-color: var(--color-rule);
  border-left-color: var(--color-gold);
}

.reply-row.is-unread .reply-row-name {
  color: #fff8ee;
}

.reply-row-top {
  display: flex;
  align-items: center;
  gap: 0.55rem;
  min-width: 0;
}

.unread-dot {
  flex: 0 0 auto;
  width: 0.36rem;
  height: 0.36rem;
  background: var(--color-gold);
  border-radius: 50%;
}

.reply-avatar {
  display: inline-flex;
  flex: 0 0 auto;
  align-items: center;
  justify-content: center;
  width: 2rem;
  height: 2rem;
  color: var(--color-gold);
  background: #241431;
  border: 1px solid var(--color-rule-gold);
  border-radius: 2px;
  font-family: var(--font-display);
  font-size: 0.95rem;
  font-weight: 500;
  line-height: 1;
}

.reply-row-name {
  flex: 1;
  min-width: 0;
  overflow: hidden;
  color: #ddd6e2;
  font-family: var(--font-admin);
  font-size: 0.8125rem;
  font-weight: 500;
  line-height: 1.4;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.reply-row-top .status-badge {
  flex: 0 0 auto;
}

.reply-row-text {
  display: -webkit-box;
  padding-left: 2.55rem;
  overflow: hidden;
  color: #a8a1b2;
  font-family: var(--font-display);
  font-size: 1.06rem;
  line-height: 1.42;
  -webkit-box-orient: vertical;
  -webkit-line-clamp: 2;
  line-clamp: 2;
}

.reply-row-foot {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 0.6rem;
  padding-left: 2.55rem;
  color: #7f788a;
  font-family: var(--font-admin);
  font-size: 0.8125rem;
  line-height: 1.45;
}

.reply-on-wall {
  display: inline-flex;
  align-items: center;
  gap: 0.25rem;
  color: #d8c18f;
  letter-spacing: 0.04em;
  white-space: nowrap;
}

.inbox-pagination {
  padding: 0.15rem 0.2rem 0.1rem;
}

.inbox-detail-wrap {
  display: none;
  min-width: 0;
}

.inbox-detail-empty {
  padding-block: 3.25rem;
}

@media (min-width: 620px) {
  .inbox-toolbar {
    flex-direction: row;
    align-items: center;
    justify-content: space-between;
    gap: 0.9rem;
  }

  .inbox-tabs {
    flex: 1 1 auto;
    min-width: 0;
  }

  .inbox-search {
    flex: 0 1 15.5rem;
  }
}

@media (max-width: 1099px) {
  .inbox-detail-wrap.has-selection {
    position: fixed;
    inset: 0;
    z-index: 70;
    display: block;
    padding: max(0.75rem, env(safe-area-inset-top)) 0.75rem max(0.75rem, env(safe-area-inset-bottom));
    overflow-y: auto;
    background: rgb(6 5 8 / 94%);
    animation: overlay-in 0.26s ease both;
  }
}

@media (min-width: 1100px) {
  .inbox-layout {
    grid-template-columns: minmax(0, 1.08fr) minmax(22rem, 0.92fr);
    gap: 1.05rem;
  }

  .inbox-detail-wrap {
    position: sticky;
    top: 1.25rem;
    display: block;
  }
}

@keyframes overlay-in {
  from {
    opacity: 0;
    transform: translate3d(0, 10px, 0);
  }

  to {
    opacity: 1;
    transform: translate3d(0, 0, 0);
  }
}
</style>
