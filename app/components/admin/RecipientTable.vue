<script setup lang="ts">
import { ChevronRight, Star } from '@lucide/vue'
import type { AdminRecipientSummary } from '#shared/types'
import { formatAdminDate } from '~/utils/format'

defineProps<{
  recipients: AdminRecipientSummary[]
  loading?: boolean
}>()
</script>

<template>
  <div class="recipient-table-wrap">
    <div v-if="loading" class="recipient-skeleton" aria-hidden="true">
      <div v-for="index in 5" :key="index" class="skeleton recipient-skeleton-row" />
    </div>

    <template v-else>
      <div class="recipient-desktop">
        <table class="recipient-table">
          <thead>
            <tr>
              <th scope="col">Recipient</th>
              <th scope="col">Status</th>
              <th scope="col" class="num">Openings</th>
              <th scope="col" class="num">Replies</th>
              <th scope="col">Updated</th>
              <th scope="col"><span class="sr-only">Open</span></th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="recipient in recipients" :key="recipient.id">
              <td>
                <NuxtLink :to="`/admin/recipients/${recipient.id}`" class="recipient-cell">
                  <span class="recipient-avatar" :class="{ 'is-inactive': !recipient.isActive }" aria-hidden="true">
                    {{ recipient.initials }}
                  </span>
                  <span class="recipient-name-wrap">
                    <span class="recipient-name">{{ recipient.name }}</span>
                    <span class="recipient-sub">
                      Added {{ formatAdminDate(recipient.createdAt) }}
                      <template v-if="recipient.featuredCount > 0">
                        · <Star :size="10" fill="currentColor" :stroke-width="0" aria-hidden="true" /> {{ recipient.featuredCount }} featured
                      </template>
                    </span>
                  </span>
                </NuxtLink>
              </td>
              <td>
                <span class="status-badge" :class="recipient.isActive ? 'status-active' : 'status-inactive'">
                  {{ recipient.isActive ? 'Active' : 'Inactive' }}
                </span>
              </td>
              <td class="num">
                {{ recipient.openCount }}
              </td>
              <td class="num">
                {{ recipient.replyCount }}
              </td>
              <td class="updated">
                {{ formatAdminDate(recipient.updatedAt) }}
              </td>
              <td class="arrow-cell">
                <NuxtLink
                  :to="`/admin/recipients/${recipient.id}`"
                  class="row-arrow"
                  :aria-label="`Open ${recipient.name}`"
                >
                  <ChevronRight :size="17" :stroke-width="1.8" aria-hidden="true" />
                </NuxtLink>
              </td>
            </tr>
          </tbody>
        </table>
      </div>

      <ul class="recipient-mobile">
        <li v-for="recipient in recipients" :key="recipient.id">
          <NuxtLink :to="`/admin/recipients/${recipient.id}`" class="mobile-card">
            <span class="recipient-avatar" :class="{ 'is-inactive': !recipient.isActive }" aria-hidden="true">
              {{ recipient.initials }}
            </span>
            <span class="mobile-body">
              <span class="mobile-top">
                <span class="recipient-name">{{ recipient.name }}</span>
                <span class="status-badge" :class="recipient.isActive ? 'status-active' : 'status-inactive'">
                  {{ recipient.isActive ? 'Active' : 'Inactive' }}
                </span>
              </span>
              <span class="mobile-stats">
                {{ recipient.openCount }} {{ recipient.openCount === 1 ? 'opening' : 'openings' }}
                · {{ recipient.replyCount }} {{ recipient.replyCount === 1 ? 'reply' : 'replies' }}
                <template v-if="recipient.featuredCount > 0">
                  · {{ recipient.featuredCount }} featured
                </template>
              </span>
            </span>
            <ChevronRight class="mobile-arrow" :size="17" :stroke-width="1.8" aria-hidden="true" />
          </NuxtLink>
        </li>
      </ul>
    </template>
  </div>
</template>

<style scoped>
.recipient-table-wrap {
  min-width: 0;
}

.recipient-skeleton {
  display: flex;
  flex-direction: column;
  gap: 0.5rem;
  padding: 0.35rem;
}

.recipient-skeleton-row {
  height: 3.9rem;
  border-radius: 3px;
}

.recipient-desktop {
  display: none;
  overflow-x: auto;
}

.recipient-table {
  width: 100%;
  border-collapse: collapse;
  text-align: left;
}

.recipient-table th {
  padding: 0.1rem 0.85rem 0.75rem;
  color: #8f889a;
  font-family: var(--font-admin);
  font-size: 0.8125rem;
  font-weight: 500;
  line-height: 1.45;
  white-space: nowrap;
}

.recipient-table th.num,
.recipient-table td.num {
  text-align: right;
}

.recipient-table th:first-child,
.recipient-table td:first-child {
  padding-left: 0.6rem;
}

.recipient-table th:last-child,
.recipient-table td:last-child {
  padding-right: 0.5rem;
}

.recipient-table td {
  padding: 0.8rem 0.85rem;
  border-top: 1px solid var(--color-rule);
  color: #c9c2d0;
  font-family: var(--font-admin);
  font-size: 0.8125rem;
  vertical-align: middle;
}

.recipient-table tbody tr {
  transition: background-color 0.18s ease;
}

.recipient-table tbody tr:hover {
  background: rgb(241 233 220 / 3.5%);
}

.recipient-table td.num {
  color: #e4dee8;
  font-variant-numeric: tabular-nums;
}

.recipient-table td.updated {
  color: #8f889a;
  font-size: 0.8125rem;
  white-space: nowrap;
}

.recipient-cell {
  display: inline-flex;
  align-items: center;
  gap: 0.7rem;
  min-width: 0;
  color: inherit;
  text-decoration: none;
}

.recipient-avatar {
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

.recipient-avatar.is-inactive {
  color: #9e96a8;
  background: transparent;
  border-color: var(--color-rule);
}

.recipient-name-wrap {
  display: flex;
  flex-direction: column;
  min-width: 0;
  gap: 0.12rem;
}

.recipient-name {
  overflow: hidden;
  color: #f1ebf2;
  font-family: var(--font-admin);
  font-size: 0.84rem;
  font-weight: 500;
  line-height: 1.35;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.recipient-cell:hover .recipient-name {
  color: #f2d9a7;
}

.recipient-sub {
  display: inline-flex;
  align-items: center;
  gap: 0.18rem;
  color: #958c9f;
  font-size: 0.8125rem;
  line-height: 1.4;
  white-space: nowrap;
}

.recipient-sub svg {
  color: var(--color-gold);
}

.arrow-cell {
  width: 2.5rem;
  text-align: right;
}

.row-arrow {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 2rem;
  height: 2rem;
  color: #857c90;
  border-radius: var(--radius-control);
  transition:
    color 0.18s ease,
    background-color 0.18s ease;
}

.row-arrow:hover {
  color: var(--color-gold);
  background: rgb(214 180 106 / 7%);
}

.recipient-mobile {
  display: flex;
  flex-direction: column;
  margin: 0;
  padding: 0;
  list-style: none;
}

.recipient-mobile li + li {
  border-top: 1px solid var(--color-rule);
}

.mobile-card {
  display: flex;
  align-items: center;
  gap: 0.75rem;
  padding: 0.85rem 0.35rem;
  color: inherit;
  text-decoration: none;
  transition: background-color 0.18s ease;
}

.mobile-card:hover {
  background: rgb(241 233 220 / 4%);
}

.mobile-body {
  display: flex;
  flex: 1;
  flex-direction: column;
  min-width: 0;
  gap: 0.3rem;
}

.mobile-top {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 0.5rem;
}

.mobile-stats {
  color: #8d8698;
  font-family: var(--font-admin);
  font-size: 0.8125rem;
  line-height: 1.45;
}

.mobile-arrow {
  flex: 0 0 auto;
  color: #6f6879;
}

@media (min-width: 768px) {
  .recipient-desktop {
    display: block;
  }

  .recipient-mobile {
    display: none;
  }
}
</style>
