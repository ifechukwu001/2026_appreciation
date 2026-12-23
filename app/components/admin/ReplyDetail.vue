<script setup lang="ts">
import {
  Archive,
  ArchiveRestore,
  ArrowLeft,
  CircleAlert,
  LoaderCircle,
  LockKeyhole,
  Mail,
  MailOpen,
  ShieldCheck,
  Star,
} from '@lucide/vue'
import type {
  AdminReply,
  ReplyActionName,
  ReplyModerationAction,
  ReplyStatus,
} from '#shared/types'
import { formatAdminDate, formatAdminDateTime } from '~/utils/format'

const props = defineProps<{
  reply: AdminReply
  loadingAction: ReplyActionName | null
  error: string
}>()

const emit = defineEmits<{
  action: [action: ReplyModerationAction]
  feature: []
  unfeature: []
  close: []
}>()

const rootRef = ref<HTMLElement | null>(null)

defineExpose({
  focus: () => rootRef.value?.focus(),
})

const STATUS_LABELS: Record<ReplyStatus, string> = {
  new: 'New',
  read: 'Read',
  featured: 'Featured',
  archived: 'Archived',
}

const isArchived = computed(() => props.reply.isArchived)
const isFeatured = computed(() => props.reply.isFeatured)
const busy = computed(() => props.loadingAction !== null)

const canFeature = computed(() => (
  props.reply.publicConsent
  && !isArchived.value
  && !isFeatured.value
))

const blockedReason = computed(() => {
  if (!props.reply.publicConsent) {
    return `This reply can’t be featured because ${props.reply.recipientName} didn’t give permission for it to be shared publicly. Only replies with explicit consent can appear on the wall.`
  }
  if (isArchived.value) {
    return 'Restore this reply from the archive before featuring it.'
  }
  return ''
})

const readToggle = computed(() => {
  if (props.reply.isRead) {
    return { action: 'mark_unread' as const, label: 'Mark as unread', icon: Mail }
  }
  return { action: 'mark_read' as const, label: 'Mark as read', icon: MailOpen }
})
</script>

<template>
  <div ref="rootRef" class="inbox-detail admin-panel" tabindex="-1" aria-label="Reply details">
    <div class="detail-topbar">
      <button type="button" class="detail-back" @click="emit('close')">
        <ArrowLeft :size="15" :stroke-width="1.8" aria-hidden="true" />
        Back to inbox
      </button>
      <span class="detail-topbar-label">Reply details</span>
    </div>

    <header class="detail-person">
      <span class="detail-avatar" aria-hidden="true">{{ reply.recipientInitials }}</span>
      <div class="detail-person-text">
        <p class="detail-person-name">
          {{ reply.recipientName }}
        </p>
        <p class="detail-person-date">
          <time :datetime="new Date(reply.createdAt).toISOString()">
            {{ formatAdminDateTime(reply.createdAt) }}
          </time>
        </p>
      </div>
      <span class="status-badge" :class="`status-${reply.status}`">
        {{ STATUS_LABELS[reply.status] }}
      </span>
    </header>

    <div class="detail-flags">
      <span v-if="reply.publicConsent" class="permission-chip permission-chip--given">
        <ShieldCheck :size="14" :stroke-width="1.8" aria-hidden="true" />
        Gave permission to be featured
      </span>
      <span v-else class="permission-chip permission-chip--private">
        <LockKeyhole :size="13" :stroke-width="1.8" aria-hidden="true" />
        No public permission, kept private
      </span>
    </div>

    <div class="detail-letter">
      <blockquote class="detail-message prose-note">
        {{ reply.message }}
      </blockquote>
    </div>

    <div v-if="error" class="alert alert-error detail-action-error" role="alert">
      <CircleAlert :size="16" :stroke-width="1.8" aria-hidden="true" />
      <span>{{ error }}</span>
    </div>

    <section class="detail-actions" aria-label="Reply actions">
      <div class="detail-action-row">
        <button
          v-if="!isArchived && !isFeatured"
          type="button"
          class="btn btn-secondary btn-sm"
          :disabled="busy"
          @click="emit('action', readToggle.action)"
        >
          <LoaderCircle v-if="loadingAction === readToggle.action" :size="15" class="spin" aria-hidden="true" />
          <component :is="readToggle.icon" v-else :size="15" :stroke-width="1.8" aria-hidden="true" />
          <span>{{ readToggle.label }}</span>
        </button>

        <button
          type="button"
          class="btn btn-secondary btn-sm"
          :disabled="busy"
          @click="emit('action', isArchived ? 'unarchive' : 'archive')"
        >
          <LoaderCircle
            v-if="loadingAction === (isArchived ? 'unarchive' : 'archive')"
            :size="15"
            class="spin"
            aria-hidden="true"
          />
          <ArchiveRestore v-else-if="isArchived" :size="15" :stroke-width="1.8" aria-hidden="true" />
          <Archive v-else :size="15" :stroke-width="1.8" aria-hidden="true" />
          <span>{{ isArchived ? 'Restore from archive' : 'Archive reply' }}</span>
        </button>
      </div>

      <div class="feature-block">
        <template v-if="isFeatured">
          <div class="feature-live">
            <span class="feature-live-icon" aria-hidden="true">
              <Star :size="13" fill="currentColor" :stroke-width="0" />
            </span>
            <span>
              On the public wall since
              {{ reply.featuredAt ? formatAdminDate(reply.featuredAt) : 'today' }}
            </span>
          </div>
          <button
            type="button"
            class="btn btn-secondary"
            :disabled="busy"
            @click="emit('unfeature')"
          >
            <LoaderCircle v-if="loadingAction === 'unfeature'" :size="15" class="spin" aria-hidden="true" />
            <ArchiveRestore v-else :size="15" :stroke-width="1.8" aria-hidden="true" />
            <span>Remove from public wall</span>
          </button>
        </template>

        <template v-else>
          <button
            type="button"
            class="btn btn-gold"
            :disabled="!canFeature || busy"
            :title="!canFeature ? blockedReason : undefined"
            @click="emit('feature')"
          >
            <LoaderCircle v-if="loadingAction === 'feature'" :size="15" class="spin" aria-hidden="true" />
            <Star v-else :size="15" :stroke-width="1.8" aria-hidden="true" />
            <span>Feature on public wall</span>
          </button>

          <p v-if="!canFeature" class="feature-reason">
            <LockKeyhole v-if="!reply.publicConsent" :size="14" :stroke-width="1.8" aria-hidden="true" />
            <span>{{ blockedReason }}</span>
          </p>
          <p v-else class="feature-hint">
            Appears in “A little love, returned.” with initials only. You can remove it at any time.
          </p>
        </template>
      </div>

      <p v-if="isFeatured" class="archive-note">
        Archiving this reply also removes it from the public wall.
      </p>
    </section>
  </div>
</template>

<style scoped>
.inbox-detail {
  position: relative;
  padding: 1rem 1.05rem 1.15rem;
  background: var(--color-paper);
  outline: none;
}

.inbox-detail:focus-visible {
  outline: 2px solid var(--color-gold);
  outline-offset: 2px;
}

.detail-topbar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 0.75rem;
  margin-bottom: 0.9rem;
}

.detail-back {
  display: inline-flex;
  align-items: center;
  gap: 0.35rem;
  padding: 0.3rem 0.5rem;
  margin-left: -0.5rem;
  color: #cfc6d6;
  background: transparent;
  border: 0;
  border-radius: var(--radius-control);
  font-family: var(--font-admin);
  font-size: 0.8125rem;
  cursor: pointer;
}

.detail-back:hover {
  color: var(--color-gold);
  background: rgb(241 233 220 / 4%);
}

.detail-topbar-label {
  color: #888195;
  font-family: var(--font-admin);
  font-size: 0.8125rem;
  font-weight: 400;
  line-height: 1.45;
}

.detail-person {
  display: flex;
  align-items: center;
  gap: 0.7rem;
}

.detail-avatar {
  display: inline-flex;
  flex: 0 0 auto;
  align-items: center;
  justify-content: center;
  width: 2.35rem;
  height: 2.35rem;
  color: var(--color-gold);
  background: #241431;
  border: 1px solid var(--color-rule-gold);
  border-radius: 2px;
  font-family: var(--font-display);
  font-size: 1.1rem;
  font-weight: 500;
  line-height: 1;
}

.detail-person-text {
  flex: 1;
  min-width: 0;
}

.detail-person-name {
  overflow: hidden;
  color: #f1ebf2;
  font-family: var(--font-admin);
  font-size: 0.86rem;
  font-weight: 500;
  line-height: 1.4;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.detail-person-date {
  margin-top: 0.12rem;
  color: #888193;
  font-family: var(--font-admin);
  font-size: 0.8125rem;
  line-height: 1.4;
}

.detail-flags {
  display: flex;
  flex-wrap: wrap;
  gap: 0.4rem;
  margin-top: 0.8rem;
}

.permission-chip {
  display: inline-flex;
  align-items: center;
  gap: 0.35rem;
  padding: 0.22rem 0.5rem;
  border: 1px solid transparent;
  border-radius: var(--radius-control);
  font-family: var(--font-admin);
  font-size: 0.8125rem;
  font-weight: 500;
  line-height: 1.45;
}

.permission-chip--given {
  color: #cbb8e2;
  background: transparent;
  border-color: rgb(168 121 212 / 30%);
}

.permission-chip--private {
  color: #b4adbd;
  background: transparent;
  border-color: var(--color-rule);
}

.detail-letter {
  margin-top: 0.9rem;
  padding: 1.05rem 1rem 1.05rem 1.2rem;
  background: #0c0812;
  border: 1px solid var(--color-rule);
  border-left: 2px solid var(--color-gold);
  border-radius: var(--radius-sheet);
}

.detail-message {
  margin: 0;
  color: #eee7e1;
  font-family: var(--font-display);
  font-size: clamp(1.18rem, 1.8vw, 1.3rem);
  font-weight: 400;
  line-height: 1.64;
}

.detail-action-error {
  margin-top: 0.85rem;
}

.detail-actions {
  margin-top: 1rem;
  padding-top: 0.95rem;
  border-top: 1px solid var(--color-rule);
}

.detail-action-row {
  display: flex;
  flex-wrap: wrap;
  gap: 0.45rem;
}

.feature-block {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 0.55rem;
  margin-top: 0.85rem;
}

.feature-live {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  color: var(--color-gold);
  font-family: var(--font-admin);
  font-size: 0.8125rem;
  line-height: 1.5;
}

.feature-live-icon {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 1.35rem;
  height: 1.35rem;
  color: var(--color-gold);
  background: transparent;
  border: 1px solid var(--color-rule-gold);
  border-radius: 1px;
}

.feature-reason {
  display: flex;
  align-items: flex-start;
  gap: 0.45rem;
  color: #a69eae;
  font-family: var(--font-admin);
  font-size: 0.8125rem;
  line-height: 1.6;
}

.feature-reason svg {
  flex: 0 0 auto;
  margin-top: 0.15rem;
  color: #b9a57d;
}

.feature-hint {
  color: #8b8496;
  font-family: var(--font-admin);
  font-size: 0.8125rem;
  line-height: 1.55;
}

.archive-note {
  margin-top: 0.7rem;
  color: #7f788a;
  font-family: var(--font-admin);
  font-size: 0.8125rem;
  line-height: 1.5;
}

.spin {
  animation: spin 0.9s linear infinite;
}

@keyframes spin {
  to {
    transform: rotate(360deg);
  }
}

@media (min-width: 1024px) {
  .inbox-detail {
    padding: 1.15rem 1.2rem 1.25rem;
  }

  .detail-back {
    display: none;
  }

  .detail-topbar {
    justify-content: flex-end;
    margin-bottom: 0.55rem;
  }
}
</style>
