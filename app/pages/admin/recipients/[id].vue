<script setup lang="ts">
import {
  ArrowLeft,
  ArrowUpRight,
  CircleAlert,
  CircleCheck,
  Clock3,
  Inbox,
  LoaderCircle,
  RotateCcw,
  ShieldAlert,
  Trash2,
} from '@lucide/vue'
import type {
  AdminRecipientDetail,
  AdminRecipientMutationPayload,
  LetterPreview,
  ReplyStatus,
} from '#shared/types'
import AppModal from '~/components/AppModal.vue'
import RecipientForm from '~/components/admin/RecipientForm.vue'
import RecipientPreviewDialog from '~/components/admin/RecipientPreviewDialog.vue'
import CodeRevealDialog from '~/components/admin/CodeRevealDialog.vue'
import { toApiRequestError } from '~/utils/api'
import { formatAdminDate, formatAdminDateTime, pluralize } from '~/utils/format'

definePageMeta({
  layout: 'admin',
  middleware: 'admin',
})

useHead({
  title: 'Recipient',
})

const REPLY_STATUS_LABELS: Record<ReplyStatus, string> = {
  new: 'New',
  read: 'Read',
  featured: 'Featured',
  archived: 'Archived',
}

const route = useRoute()
const { request } = useApi()

const recipientId = computed(() => String(route.params.id))
const recipient = ref<AdminRecipientDetail | null>(null)
const loading = ref(true)
const loadError = ref('')
const loadErrorStatus = ref(0)
const successMessage = ref('')

const issuedAccessCode = ref('')
const codeDialogOpen = ref(false)
const previewOpen = ref(false)
const previewLetter = ref<LetterPreview | null>(null)

const deleteOpen = ref(false)
const deleting = ref(false)
const deleteError = ref('')

const recentReplies = computed(() => recipient.value?.replies.slice(0, 5) ?? [])

const deleteDescription = computed(() => {
  const current = recipient.value
  if (!current) {
    return ''
  }

  const featured = current.featuredCount > 0
    ? ' This also removes their featured reply from the public wall.'
    : ''

  return `This permanently removes ${current.name}, their note, access code, ${pluralize(current.openCount, 'opening')} and ${pluralize(current.replyCount, 'reply', 'replies')}.${featured} It cannot be undone.`
})

async function loadRecipient() {
  loading.value = true
  loadError.value = ''
  loadErrorStatus.value = 0

  try {
    const result = await request<{ recipient: AdminRecipientDetail }>(`/api/admin/recipients/${recipientId.value}`)
    recipient.value = result.recipient
  }
  catch (cause) {
    const apiError = toApiRequestError(cause)
    recipient.value = null
    loadError.value = apiError.message
    loadErrorStatus.value = apiError.statusCode
  }
  finally {
    loading.value = false
  }
}

function onSaved(payload: AdminRecipientMutationPayload) {
  recipient.value = payload.recipient
  successMessage.value = 'Changes saved.'
  deleteError.value = ''

  if (payload.issuedAccessCode) {
    issuedAccessCode.value = payload.issuedAccessCode
    codeDialogOpen.value = true
  }
}

function openPreview(letter: LetterPreview) {
  previewLetter.value = letter
  previewOpen.value = true
}

function onCodeDialogOpen(value: boolean) {
  codeDialogOpen.value = value
  if (!value) {
    issuedAccessCode.value = ''
  }
}

function openDeleteDialog() {
  deleteError.value = ''
  deleteOpen.value = true
}

async function confirmDelete() {
  if (deleting.value || !recipient.value) {
    return
  }

  deleting.value = true
  deleteError.value = ''
  try {
    await request(`/api/admin/recipients/${recipient.value.id}`, { method: 'DELETE' })
    deleteOpen.value = false
    await navigateTo('/admin/recipients')
  }
  catch (cause) {
    const apiError = toApiRequestError(cause)
    if (apiError.statusCode === 404) {
      deleteOpen.value = false
      await navigateTo('/admin/recipients')
      return
    }
    deleteError.value = apiError.message
  }
  finally {
    deleting.value = false
  }
}

watch(recipientId, () => {
  if (recipientId.value) {
    loadRecipient()
  }
})

onMounted(loadRecipient)
</script>

<template>
  <div class="detail-page">
    <NuxtLink to="/admin/recipients" class="back-link">
      <ArrowLeft :size="14" :stroke-width="1.8" aria-hidden="true" />
      All recipients
    </NuxtLink>

    <template v-if="loading">
      <div class="detail-skeleton" aria-hidden="true">
        <div class="skeleton detail-skeleton-head" />
        <div class="detail-skeleton-grid">
          <div class="skeleton detail-skeleton-main" />
          <div class="detail-skeleton-side">
            <div class="skeleton detail-skeleton-side-card" />
            <div class="skeleton detail-skeleton-side-card" />
          </div>
        </div>
      </div>
      <p class="sr-only" role="status">
        Loading recipient…
      </p>
    </template>

    <section v-else-if="loadError" class="admin-panel detail-error" role="alert">
      <span class="detail-error-icon" aria-hidden="true">
        <CircleAlert :size="24" :stroke-width="1.6" />
      </span>
      <h1 class="detail-error-title">
        {{ loadErrorStatus === 404 ? 'We couldn’t find that recipient.' : 'We couldn’t load this recipient.' }}
      </h1>
      <p class="detail-error-copy">
        {{ loadErrorStatus === 404 ? 'They may have been deleted, or the link may be out of date.' : loadError }}
      </p>
      <div class="detail-error-actions">
        <button v-if="loadErrorStatus !== 404" type="button" class="btn btn-secondary" @click="loadRecipient">
          <RotateCcw :size="15" :stroke-width="1.8" aria-hidden="true" />
          Try again
        </button>
        <NuxtLink to="/admin/recipients" class="btn btn-gold">
          Back to recipients
        </NuxtLink>
      </div>
    </section>

    <template v-else-if="recipient">
      <header class="detail-head">
        <div class="detail-identity">
          <span class="detail-avatar" aria-hidden="true">{{ recipient.initials }}</span>
          <div class="detail-identity-text">
            <h1 class="detail-name">
              {{ recipient.name }}
            </h1>
          </div>
        </div>

        <div class="detail-meta">
          <span class="status-badge" :class="recipient.isActive ? 'status-active' : 'status-inactive'">
            {{ recipient.isActive ? 'Active' : 'Inactive' }}
          </span>
          <span>Added {{ formatAdminDate(recipient.createdAt) }}</span>
          <span aria-hidden="true">·</span>
          <span>Updated {{ formatAdminDate(recipient.updatedAt) }}</span>
          <span aria-hidden="true">·</span>
          <span>{{ pluralize(recipient.openCount, 'opening') }}</span>
          <span aria-hidden="true">·</span>
          <span>{{ pluralize(recipient.replyCount, 'reply', 'replies') }}</span>
        </div>

        <div class="detail-head-actions">
          <NuxtLink
            :to="`/admin/replies?q=${encodeURIComponent(recipient.name)}&status=all`"
            class="btn btn-secondary btn-sm"
          >
            <Inbox :size="14" :stroke-width="1.8" aria-hidden="true" />
            View their replies
          </NuxtLink>
        </div>
      </header>

      <div v-if="successMessage" class="alert alert-success detail-success" role="status">
        <CircleCheck :size="17" :stroke-width="1.8" aria-hidden="true" />
        <span>{{ successMessage }}</span>
      </div>

      <div class="detail-grid">
        <div class="detail-main">
          <RecipientForm
            mode="edit"
            :recipient="recipient"
            @preview="openPreview"
            @saved="onSaved"
          />
        </div>

        <aside class="detail-side" aria-label="Recipient activity and actions">
          <section class="admin-panel side-panel" aria-labelledby="history-title">
            <header class="side-head">
              <div class="side-head-title">
                <Clock3 :size="16" :stroke-width="1.7" aria-hidden="true" />
                <h2 id="history-title" class="side-title">Access history</h2>
              </div>
              <span class="side-count">{{ recipient.openCount }}</span>
            </header>

            <ol v-if="recipient.accessLogs.length > 0" class="log-list">
              <li v-for="log in recipient.accessLogs" :key="log.id" class="log-item">
                <span class="log-dot" aria-hidden="true" />
                <time :datetime="new Date(log.accessedAt).toISOString()">
                  {{ formatAdminDateTime(log.accessedAt) }}
                </time>
              </li>
            </ol>
            <p v-else class="side-empty">
              No openings yet. The first one appears here as soon as {{ recipient.name }} enters their code.
            </p>

            <p v-if="recipient.openCount > recipient.accessLogs.length" class="side-note">
              Showing the latest {{ recipient.accessLogs.length }} of {{ recipient.openCount }} openings.
            </p>
          </section>

          <section class="admin-panel side-panel" aria-labelledby="recipient-replies-title">
            <header class="side-head">
              <div class="side-head-title">
                <Inbox :size="16" :stroke-width="1.7" aria-hidden="true" />
                <h2 id="recipient-replies-title" class="side-title">Their replies</h2>
              </div>
              <span class="side-count">{{ recipient.replyCount }}</span>
            </header>

            <ul v-if="recentReplies.length > 0" class="side-replies">
              <li v-for="reply in recentReplies" :key="reply.id">
                <NuxtLink :to="`/admin/replies?reply=${reply.id}&status=all`" class="side-reply">
                  <span class="side-reply-top">
                    <span class="status-badge" :class="`status-${reply.status}`">
                      {{ REPLY_STATUS_LABELS[reply.status] }}
                    </span>
                    <time class="side-reply-date" :datetime="new Date(reply.createdAt).toISOString()">
                      {{ formatAdminDate(reply.createdAt) }}
                    </time>
                  </span>
                  <span class="side-reply-text">{{ reply.message }}</span>
                </NuxtLink>
              </li>
            </ul>
            <p v-else class="side-empty">
              No replies yet. When {{ recipient.name }} writes back, you’ll find their note here.
            </p>

            <NuxtLink
              v-if="recipient.replyCount > 0"
              :to="`/admin/replies?q=${encodeURIComponent(recipient.name)}&status=all`"
              class="side-link"
            >
              Open in replies inbox
              <ArrowUpRight :size="13" :stroke-width="1.8" aria-hidden="true" />
            </NuxtLink>
          </section>

          <section class="admin-panel side-panel side-panel--danger" aria-labelledby="danger-title">
            <header class="side-head">
              <div class="side-head-title">
                <Trash2 :size="16" :stroke-width="1.7" aria-hidden="true" />
                <h2 id="danger-title" class="side-title">Delete recipient</h2>
              </div>
            </header>
            <p class="side-empty side-empty--danger">
              Removes their note, access code, replies and access history for good. Any reply featured on the public wall comes down too.
            </p>
            <button type="button" class="btn btn-danger btn-sm side-delete-btn" @click="openDeleteDialog">
              <Trash2 :size="14" :stroke-width="1.8" aria-hidden="true" />
              Delete {{ recipient.name }}
            </button>
          </section>
        </aside>
      </div>

      <AppModal
        v-model:open="deleteOpen"
        title="Delete this recipient?"
        :description="`“${recipient.name}” will be removed permanently.`"
      >
        <div class="delete-modal-body">
          <div v-if="deleteError" class="alert alert-error" role="alert">
            <CircleAlert :size="17" :stroke-width="1.8" aria-hidden="true" />
            <span>{{ deleteError }}</span>
          </div>

          <div class="alert alert-gold">
            <ShieldAlert :size="18" :stroke-width="1.7" aria-hidden="true" />
            <span>{{ deleteDescription }}</span>
          </div>

          <p class="delete-modal-note">
            If you only want to pause access for now, edit the recipient and switch them to inactive instead.
          </p>
        </div>

        <template #footer>
          <button type="button" class="btn btn-secondary" :disabled="deleting" @click="deleteOpen = false">
            Keep recipient
          </button>
          <button type="button" class="btn btn-danger" :disabled="deleting" @click="confirmDelete">
            <LoaderCircle v-if="deleting" :size="15" class="spin" aria-hidden="true" />
            <Trash2 v-else :size="15" :stroke-width="1.8" aria-hidden="true" />
            <span>{{ deleting ? 'Deleting…' : 'Delete permanently' }}</span>
          </button>
        </template>
      </AppModal>

      <RecipientPreviewDialog
        v-model:open="previewOpen"
        :letter="previewLetter"
      />

      <CodeRevealDialog
        v-if="issuedAccessCode"
        :open="codeDialogOpen"
        :code="issuedAccessCode"
        :recipient-name="recipient.name"
        @update:open="onCodeDialogOpen"
      />
    </template>
  </div>
</template>

<style scoped>
.detail-page {
  display: flex;
  flex-direction: column;
  gap: 1rem;
}

.back-link {
  display: inline-flex;
  align-items: center;
  align-self: flex-start;
  gap: 0.4rem;
  padding: 0.3rem 0.45rem;
  margin-left: -0.45rem;
  color: #a69eaf;
  border-radius: var(--radius-control);
  font-family: var(--font-admin);
  font-size: 0.8125rem;
  text-decoration: none;
  transition:
    color 0.2s ease,
    background-color 0.2s ease;
}

.back-link:hover {
  color: var(--color-gold);
  background: rgb(241 233 220 / 5%);
}

.detail-skeleton {
  display: flex;
  flex-direction: column;
  gap: 1.2rem;
}

.detail-skeleton-head {
  width: min(30rem, 100%);
  height: 6rem;
  border-radius: 2px;
}

.detail-skeleton-grid {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: 1rem;
}

.detail-skeleton-main {
  height: 42rem;
  border-radius: 2px;
}

.detail-skeleton-side {
  display: grid;
  gap: 1rem;
}

.detail-skeleton-side-card {
  height: 14rem;
  border-radius: 2px;
}

.detail-error {
  display: flex;
  flex-direction: column;
  align-items: center;
  padding: 3rem 1.25rem;
  text-align: center;
}

.detail-error-icon {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  margin-bottom: 0.9rem;
  color: #d59a8c;
}

.detail-error-title {
  font-family: var(--font-display);
  font-size: 1.9rem;
  font-weight: 500;
  color: #f2ecf3;
}

.detail-error-copy {
  max-width: 27rem;
  margin-top: 0.45rem;
  color: #918a9d;
  font-family: var(--font-admin);
  font-size: 0.82rem;
  line-height: 1.65;
}

.detail-error-actions {
  display: flex;
  flex-wrap: wrap;
  justify-content: center;
  gap: 0.6rem;
  margin-top: 1.25rem;
}

.detail-head {
  display: flex;
  flex-direction: column;
  gap: 0.75rem;
  margin-top: 0.25rem;
}

.detail-identity {
  display: flex;
  align-items: center;
  gap: 0.95rem;
  min-width: 0;
}

.detail-avatar {
  display: inline-flex;
  flex: 0 0 auto;
  align-items: center;
  justify-content: center;
  width: 3.4rem;
  height: 3.4rem;
  color: var(--color-gold);
  background: #241431;
  border: 1px solid var(--color-rule-gold);
  border-radius: 2px;
  font-family: var(--font-display);
  font-size: 1.55rem;
  font-weight: 500;
  line-height: 1;
}

.detail-identity-text {
  min-width: 0;
}

.detail-name {
  overflow-wrap: anywhere;
  font-family: var(--font-display);
  font-size: clamp(2.15rem, 4.8vw, 3.2rem);
  font-weight: 500;
  line-height: 1;
  letter-spacing: -0.018em;
  color: #f5eff5;
}

.detail-meta {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.35rem 0.55rem;
  color: #8f889a;
  font-family: var(--font-admin);
  font-size: 0.8125rem;
  line-height: 1.6;
}

.detail-head-actions {
  display: flex;
  flex-wrap: wrap;
  gap: 0.5rem;
}

.detail-success {
  align-items: center;
}

.detail-grid {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: 1rem;
  align-items: start;
  margin-top: 0.25rem;
}

.detail-main {
  min-width: 0;
}

.detail-side {
  display: flex;
  flex-direction: column;
  gap: 1rem;
  min-width: 0;
}

.side-panel {
  padding: 1.1rem 1.05rem 1rem;
}

.side-panel--danger {
  border-color: rgb(224 119 119 / 20%);
}

.side-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 0.75rem;
  margin-bottom: 0.8rem;
}

.side-head-title {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  min-width: 0;
  color: #b9a57d;
}

.side-panel--danger .side-head-title {
  color: #e2a8a8;
}

.side-title {
  font-family: var(--font-admin);
  font-size: 0.84rem;
  font-weight: 500;
  line-height: 1.35;
  color: #eee8f0;
}

.side-count {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-width: 1.7rem;
  height: 1.5rem;
  padding-inline: 0.45rem;
  color: var(--color-gold);
  background: transparent;
  border: 1px solid var(--color-rule-gold);
  border-radius: var(--radius-control);
  font-family: var(--font-admin);
  font-size: 0.8125rem;
  font-variant-numeric: tabular-nums;
}

.log-list {
  display: flex;
  flex-direction: column;
  max-height: 20rem;
  margin: 0;
  padding: 0 0.15rem 0 0;
  overflow-y: auto;
  list-style: none;
}

.log-item {
  display: flex;
  align-items: center;
  gap: 0.6rem;
  padding: 0.52rem 0.1rem;
  border-top: 1px solid var(--color-rule);
  color: #b4adbd;
  font-family: var(--font-admin);
  font-size: 0.8125rem;
  line-height: 1.45;
}

.log-item:first-child {
  border-top: 0;
}

.log-dot {
  flex: 0 0 auto;
  width: 0.34rem;
  height: 0.34rem;
  background: #9171b3;
  border-radius: 50%;
}

.side-empty {
  color: #8a8395;
  font-family: var(--font-admin);
  font-size: 0.8125rem;
  line-height: 1.65;
}

.side-empty--danger {
  margin-bottom: 0.85rem;
}

.side-note {
  margin-top: 0.6rem;
  padding-top: 0.6rem;
  border-top: 1px solid var(--color-rule);
  color: #7e778a;
  font-family: var(--font-admin);
  font-size: 0.8125rem;
  line-height: 1.5;
}

.side-replies {
  display: flex;
  flex-direction: column;
  margin: 0;
  padding: 0;
  list-style: none;
}

.side-replies li + li {
  border-top: 1px solid var(--color-rule);
}

.side-reply {
  display: flex;
  flex-direction: column;
  gap: 0.35rem;
  margin-inline: -0.35rem;
  padding: 0.7rem 0.35rem;
  color: inherit;
  border-radius: var(--radius-control);
  text-decoration: none;
  transition: background-color 0.18s ease;
}

.side-reply:hover {
  background: rgb(241 233 220 / 4%);
}

.side-reply-top {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 0.5rem;
}

.side-reply-date {
  color: #948c9e;
  font-family: var(--font-admin);
  font-size: 0.8125rem;
  white-space: nowrap;
}

.side-reply-text {
  display: -webkit-box;
  overflow: hidden;
  color: #b9b2c1;
  font-family: var(--font-display);
  font-size: 1.05rem;
  line-height: 1.42;
  -webkit-box-orient: vertical;
  -webkit-line-clamp: 2;
  line-clamp: 2;
}

.side-link {
  display: inline-flex;
  align-items: center;
  gap: 0.3rem;
  margin-top: 0.75rem;
  padding: 0.25rem 0.1rem;
  color: var(--color-gold);
  border-radius: var(--radius-control);
  font-family: var(--font-admin);
  font-size: 0.8125rem;
  font-weight: 500;
  text-decoration: none;
}

.side-link:hover {
  color: #f4dca5;
}

.side-delete-btn {
  width: 100%;
}

.delete-modal-body {
  display: flex;
  flex-direction: column;
  gap: 0.8rem;
}

.delete-modal-note {
  color: #8f889a;
  font-size: 0.8125rem;
  line-height: 1.6;
}

.spin {
  animation: spin 0.9s linear infinite;
}

@keyframes spin {
  to {
    transform: rotate(360deg);
  }
}

@media (min-width: 680px) {
  .detail-head {
    flex-direction: row;
    flex-wrap: wrap;
    align-items: center;
    justify-content: space-between;
    gap: 0.85rem 1.5rem;
  }

  .detail-identity {
    flex: 1 1 18rem;
  }

  .detail-meta {
    order: 3;
    flex-basis: 100%;
  }

  .detail-head-actions {
    flex: 0 0 auto;
  }
}

@media (min-width: 1180px) {
  .detail-grid,
  .detail-skeleton-grid {
    grid-template-columns: minmax(0, 1.55fr) minmax(19rem, 0.72fr);
    gap: 1.15rem;
  }
}
</style>
