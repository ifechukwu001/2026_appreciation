<script setup lang="ts">
import type { DashboardStats } from '#shared/types'
import { formatCount } from '~/utils/format'

const props = defineProps<{
  stats: DashboardStats
}>()

const items = computed(() => [
  {
    label: 'Total recipients',
    value: props.stats.totalRecipients,
    hint: 'Everyone you’ve written to',
    tone: 'plain',
  },
  {
    label: 'Active recipients',
    value: props.stats.activeRecipients,
    hint: 'Can currently open their note',
    tone: 'plain',
  },
  {
    label: 'Message openings',
    value: props.stats.totalOpenings,
    hint: 'Successful code entries',
    tone: 'plain',
  },
  {
    label: 'Total replies',
    value: props.stats.totalReplies,
    hint: 'Notes sent back to you',
    tone: 'plain',
  },
  {
    label: 'Unread replies',
    value: props.stats.unreadReplies,
    hint: props.stats.unreadReplies > 0 ? 'Waiting for your attention' : 'You’re all caught up',
    tone: props.stats.unreadReplies > 0 ? 'gold' : 'muted',
  },
  {
    label: 'Featured replies',
    value: props.stats.featuredReplies,
    hint: 'Currently on the public wall',
    tone: 'gold',
  },
])
</script>

<template>
  <section class="ledger admin-panel" aria-label="Dashboard statistics">
    <article
      v-for="item in items"
      :key="item.label"
      class="ledger-cell"
      :class="`ledger-cell--${item.tone}`"
    >
      <p class="ledger-label">
        {{ item.label }}
      </p>
      <p class="ledger-value">
        {{ formatCount(item.value) }}
      </p>
      <p class="ledger-hint">
        {{ item.hint }}
      </p>
    </article>
  </section>
</template>

<style scoped>
.ledger {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 1px;
  overflow: hidden;
  background: var(--color-rule);
}

.ledger-cell {
  min-width: 0;
  padding: 1.2rem 1.15rem 1.1rem;
  background: var(--color-paper);
}

.ledger-label {
  color: #b9b0c2;
  font-family: var(--font-admin);
  font-size: 0.8125rem;
  font-weight: 500;
  line-height: 1.45;
}

.ledger-value {
  margin-top: 0.6rem;
  color: var(--color-ivory);
  font-family: var(--font-display);
  font-size: clamp(2.5rem, 4vw, 3.2rem);
  font-weight: 500;
  font-variant-numeric: lining-nums tabular-nums;
  line-height: 0.92;
  letter-spacing: -0.03em;
}

.ledger-cell--gold .ledger-value {
  color: var(--color-gold);
}

.ledger-cell--muted .ledger-value {
  color: #8f879b;
}

.ledger-hint {
  margin-top: 0.5rem;
  color: #938a9d;
  font-family: var(--font-admin);
  font-size: 0.8125rem;
  line-height: 1.5;
}

@media (min-width: 700px) {
  .ledger {
    grid-template-columns: repeat(3, minmax(0, 1fr));
  }

  .ledger-cell {
    padding: 1.3rem 1.3rem 1.2rem;
  }
}
</style>
