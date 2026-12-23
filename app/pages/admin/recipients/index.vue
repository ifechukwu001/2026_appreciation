<script setup lang="ts">
import {
  CircleAlert,
  Plus,
  RotateCcw,
  Search,
  UsersRound,
  X,
} from '@lucide/vue'
import { DEFAULT_PAGE_SIZE } from '#shared/constants'
import type {
  AdminRecipientListPayload,
  AdminRecipientSummary,
  Pagination,
  RecipientStatusFilter,
} from '#shared/types'
import AdminPagination from '~/components/admin/AppPagination.vue'
import AdminRecipientTable from '~/components/admin/RecipientTable.vue'
import { toApiRequestError } from '~/utils/api'

definePageMeta({
  layout: 'admin',
  middleware: 'admin',
})

useHead({
  title: 'Recipients',
})

const { request } = useApi()

const recipients = ref<AdminRecipientSummary[]>([])
const pagination = ref<Pagination | null>(null)
const loading = ref(true)
const error = ref('')
const searchInput = ref('')
const appliedSearch = ref('')
const statusFilter = ref<RecipientStatusFilter>('all')
const page = ref(1)

let searchTimer: ReturnType<typeof setTimeout> | undefined
let requestSequence = 0

const hasFilters = computed(() => Boolean(appliedSearch.value) || statusFilter.value !== 'all')

async function loadRecipients() {
  const sequence = ++requestSequence
  loading.value = true
  error.value = ''

  try {
    const result = await request<AdminRecipientListPayload>('/api/admin/recipients', {
      query: {
        page: page.value,
        limit: DEFAULT_PAGE_SIZE,
        q: appliedSearch.value || undefined,
        status: statusFilter.value,
      },
    })

    if (sequence !== requestSequence) {
      return
    }

    recipients.value = result.recipients
    pagination.value = result.pagination
  }
  catch (cause) {
    if (sequence !== requestSequence) {
      return
    }
    error.value = toApiRequestError(cause).message
  }
  finally {
    if (sequence === requestSequence) {
      loading.value = false
    }
  }
}

function applySearchSoon() {
  clearTimeout(searchTimer)
  searchTimer = setTimeout(() => {
    const nextSearch = searchInput.value.trim()
    if (nextSearch === appliedSearch.value) {
      return
    }
    appliedSearch.value = nextSearch
    page.value = 1
    loadRecipients()
  }, 320)
}

function submitSearch() {
  clearTimeout(searchTimer)
  const nextSearch = searchInput.value.trim()
  if (nextSearch === appliedSearch.value && page.value === 1) {
    return
  }
  appliedSearch.value = nextSearch
  page.value = 1
  loadRecipients()
}

function clearFilters() {
  clearTimeout(searchTimer)
  searchInput.value = ''
  appliedSearch.value = ''
  statusFilter.value = 'all'
  page.value = 1
  loadRecipients()
}

function onStatusChange() {
  page.value = 1
  loadRecipients()
}

function onPageChange(nextPage: number) {
  page.value = nextPage
  loadRecipients()
}

watch(searchInput, applySearchSoon)

onMounted(loadRecipients)

onBeforeUnmount(() => {
  clearTimeout(searchTimer)
})
</script>

<template>
  <div class="recipients-page">
    <header class="recipients-head">
      <div class="recipients-head-text">
        <h1 class="admin-page-title">
          Recipients
        </h1>
        <p class="admin-page-copy">
          Everyone who has a note waiting for them. Write something personal, set their access code, and decide when their letter can be opened.
        </p>
      </div>

      <NuxtLink to="/admin/recipients/create" class="btn btn-gold recipients-add">
        <Plus :size="16" :stroke-width="2" aria-hidden="true" />
        Add recipient
      </NuxtLink>
    </header>

    <section class="admin-panel recipients-panel" aria-label="Recipient list">
      <div class="recipients-toolbar">
        <form class="search-box" role="search" @submit.prevent="submitSearch">
          <Search class="search-icon" :size="16" :stroke-width="1.7" aria-hidden="true" />
          <label for="recipient-search" class="sr-only">Search recipients by name</label>
          <input
            id="recipient-search"
            v-model="searchInput"
            class="input-field search-input"
            type="search"
            placeholder="Search by name…"
            autocomplete="off"
          >
          <button
            v-if="searchInput"
            type="button"
            class="search-clear"
            aria-label="Clear search"
            @click="searchInput = ''; submitSearch()"
          >
            <X :size="14" aria-hidden="true" />
          </button>
        </form>

        <div class="status-filter">
          <label for="recipient-status" class="sr-only">Filter by status</label>
          <select
            id="recipient-status"
            v-model="statusFilter"
            class="select-field filter-select"
            @change="onStatusChange"
          >
            <option value="all">
              All statuses
            </option>
            <option value="active">
              Active only
            </option>
            <option value="inactive">
              Inactive only
            </option>
          </select>
        </div>
      </div>

      <div v-if="error" class="alert alert-error recipients-alert" role="alert">
        <CircleAlert :size="17" :stroke-width="1.8" aria-hidden="true" />
        <span class="recipients-alert-text">{{ error }}</span>
        <button type="button" class="btn btn-secondary btn-sm" @click="loadRecipients">
          <RotateCcw :size="14" :stroke-width="1.8" aria-hidden="true" />
          Try again
        </button>
      </div>

      <AdminRecipientTable
        v-else-if="loading || recipients.length > 0"
        :recipients="recipients"
        :loading="loading"
      />

      <div v-else class="recipients-empty">
        <span class="recipients-empty-icon" aria-hidden="true">
          <UsersRound :size="24" :stroke-width="1.5" />
        </span>
        <h2 class="recipients-empty-title">
          {{ hasFilters ? 'No one matches those filters.' : 'No notes yet.' }}
        </h2>
        <p class="recipients-empty-copy">
          {{ hasFilters ? 'Try a different name or clear the filters to see everyone.' : 'Write the first note and make someone’s year feel a little more seen.' }}
        </p>
        <button v-if="hasFilters" type="button" class="btn btn-secondary" @click="clearFilters">
          <RotateCcw :size="15" :stroke-width="1.8" aria-hidden="true" />
          Clear filters
        </button>
        <NuxtLink v-else to="/admin/recipients/create" class="btn btn-gold">
          <Plus :size="16" :stroke-width="2" aria-hidden="true" />
          Add your first recipient
        </NuxtLink>
      </div>
    </section>

    <AdminPagination
      v-if="pagination && !error"
      :page="pagination.page"
      :total-pages="pagination.totalPages"
      :total="pagination.total"
      @change="onPageChange"
    />
  </div>
</template>

<style scoped>
.recipients-page {
  display: flex;
  flex-direction: column;
  gap: 1.3rem;
}

.recipients-head {
  display: flex;
  flex-direction: column;
  gap: 1rem;
}

.recipients-head-text {
  padding-top: 0.35rem;
}

.recipients-add {
  align-self: flex-start;
}

.recipients-panel {
  padding: 1rem 1rem 0.65rem;
}

.recipients-toolbar {
  display: flex;
  flex-direction: column;
  gap: 0.65rem;
  margin-bottom: 0.85rem;
}

.search-box {
  position: relative;
  flex: 1;
  min-width: 0;
}

.search-icon {
  position: absolute;
  top: 50%;
  left: 0.95rem;
  z-index: 1;
  color: #877f93;
  transform: translateY(-50%);
  pointer-events: none;
}

.search-input {
  height: 2.75rem;
  padding-right: 2.6rem;
  padding-left: 2.65rem;
  font-family: var(--font-admin);
  font-size: 0.84rem;
}

.search-input::-webkit-search-cancel-button {
  display: none;
}

.search-clear {
  position: absolute;
  top: 50%;
  right: 0.45rem;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 1.85rem;
  height: 1.85rem;
  color: #978fa2;
  background: transparent;
  border: 0;
  border-radius: var(--radius-control);
  cursor: pointer;
  transform: translateY(-50%);
}

.search-clear:hover {
  color: var(--color-ivory);
  background: rgb(241 233 220 / 5%);
}

.status-filter {
  width: 100%;
}

.filter-select {
  height: 2.75rem;
  padding-top: 0;
  padding-bottom: 0;
  font-family: var(--font-admin);
  font-size: 0.84rem;
}

.recipients-alert {
  align-items: center;
  flex-wrap: wrap;
  margin-bottom: 0.65rem;
}

.recipients-alert-text {
  flex: 1;
  min-width: 12rem;
}

.recipients-empty {
  display: flex;
  flex-direction: column;
  align-items: center;
  padding: 3rem 1rem 3.25rem;
  text-align: center;
}

.recipients-empty-icon {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  margin-bottom: 0.7rem;
  color: var(--color-gold);
}

.recipients-empty-title {
  font-family: var(--font-display);
  font-size: 1.8rem;
  font-weight: 500;
  color: #f1eaf2;
}

.recipients-empty-copy {
  max-width: 24rem;
  margin: 0.4rem 0 1.25rem;
  color: #918a9d;
  font-size: 0.84rem;
  line-height: 1.65;
}

@media (min-width: 640px) {
  .recipients-head {
    flex-direction: row;
    align-items: flex-end;
    justify-content: space-between;
  }

  .recipients-add {
    align-self: flex-end;
    margin-bottom: 0.2rem;
  }

  .recipients-toolbar {
    flex-direction: row;
    align-items: center;
  }

  .status-filter {
    flex: 0 0 11.5rem;
    width: 11.5rem;
  }
}

@media (min-width: 1024px) {
  .recipients-panel {
    padding: 1.15rem 1.15rem 0.75rem;
  }
}
</style>
