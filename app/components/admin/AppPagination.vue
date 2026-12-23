<script setup lang="ts">
import { ChevronLeft, ChevronRight } from '@lucide/vue'

const props = defineProps<{
  page: number
  totalPages: number
  total?: number
}>()

const emit = defineEmits<{
  change: [page: number]
}>()

function go(page: number) {
  if (page < 1 || page > props.totalPages || page === props.page) {
    return
  }
  emit('change', page)
}
</script>

<template>
  <nav v-if="totalPages > 1" class="pagination" aria-label="Pagination">
    <p class="pagination-info">
      Page {{ page }} of {{ totalPages }}
      <span v-if="total !== undefined">· {{ total }} total</span>
    </p>

    <div class="pagination-controls">
      <button
        type="button"
        class="pagination-btn"
        :disabled="page <= 1"
        aria-label="Previous page"
        @click="go(page - 1)"
      >
        <ChevronLeft :size="16" aria-hidden="true" />
      </button>
      <span class="pagination-current" aria-current="page">{{ page }}</span>
      <button
        type="button"
        class="pagination-btn"
        :disabled="page >= totalPages"
        aria-label="Next page"
        @click="go(page + 1)"
      >
        <ChevronRight :size="16" aria-hidden="true" />
      </button>
    </div>
  </nav>
</template>

<style scoped>
.pagination {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 0.75rem;
  margin-top: 1.1rem;
}

.pagination-info {
  font-family: var(--font-admin);
  font-size: 0.8125rem;
  color: #8e8799;
}

.pagination-controls {
  display: inline-flex;
  align-items: center;
  gap: 0.35rem;
}

.pagination-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 2.25rem;
  height: 2.25rem;
  color: #d2cbd9;
  background: transparent;
  border: 1px solid var(--color-rule);
  border-radius: var(--radius-control);
  cursor: pointer;
  transition:
    color 0.18s ease,
    background-color 0.18s ease,
    border-color 0.18s ease;
}

.pagination-btn:hover:not(:disabled) {
  color: var(--color-ivory);
  background: rgb(241 233 220 / 5%);
  border-color: var(--color-rule-gold);
}

.pagination-btn:disabled {
  opacity: 0.35;
  cursor: not-allowed;
}

.pagination-current {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-width: 2.25rem;
  height: 2.25rem;
  padding-inline: 0.5rem;
  color: var(--color-gold);
  background: transparent;
  border: 1px solid var(--color-rule-gold);
  border-radius: var(--radius-control);
  font-family: var(--font-admin);
  font-size: 0.8125rem;
  font-weight: 500;
}
</style>
