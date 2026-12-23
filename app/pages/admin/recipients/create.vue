<script setup lang="ts">
import { ArrowLeft } from '@lucide/vue'
import type { AdminRecipientMutationPayload, LetterPreview } from '#shared/types'
import RecipientForm from '~/components/admin/RecipientForm.vue'
import RecipientPreviewDialog from '~/components/admin/RecipientPreviewDialog.vue'
import CodeRevealDialog from '~/components/admin/CodeRevealDialog.vue'

definePageMeta({
  layout: 'admin',
  middleware: 'admin',
})

useHead({
  title: 'Add recipient',
})

const lastSaved = ref<AdminRecipientMutationPayload | null>(null)
const codeDialogOpen = ref(false)
const previewOpen = ref(false)
const previewLetter = ref<LetterPreview | null>(null)

function openPreview(letter: LetterPreview) {
  previewLetter.value = letter
  previewOpen.value = true
}

async function onSaved(payload: AdminRecipientMutationPayload) {
  lastSaved.value = payload

  if (payload.issuedAccessCode) {
    codeDialogOpen.value = true
    return
  }

  await navigateTo(`/admin/recipients/${payload.recipient.id}`)
}

async function onCodeDialogOpen(value: boolean) {
  codeDialogOpen.value = value
  if (!value && lastSaved.value) {
    const recipientId = lastSaved.value.recipient.id
    await navigateTo(`/admin/recipients/${recipientId}`)
  }
}
</script>

<template>
  <div class="create-page">
    <NuxtLink to="/admin/recipients" class="back-link">
      <ArrowLeft :size="14" :stroke-width="1.8" aria-hidden="true" />
      All recipients
    </NuxtLink>

    <header class="create-head">
      <h1 class="admin-page-title">
        Write a note for someone.
      </h1>
      <p class="admin-page-copy">
        Give them a way in, then say the thing you’ve been meaning to say. You can edit any of this later.
      </p>
    </header>

    <RecipientForm
      mode="create"
      cancel-to="/admin/recipients"
      @preview="openPreview"
      @saved="onSaved"
    />

    <RecipientPreviewDialog
      v-model:open="previewOpen"
      :letter="previewLetter"
    />

    <CodeRevealDialog
      v-if="lastSaved?.issuedAccessCode"
      :open="codeDialogOpen"
      :code="lastSaved.issuedAccessCode"
      :recipient-name="lastSaved.recipient.name"
      @update:open="onCodeDialogOpen"
    />
  </div>
</template>

<style scoped>
.create-page {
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
  color: #9c95a8;
  border-radius: 0.55rem;
  font-family: var(--font-admin);
  font-size: 0.8125rem;
  text-decoration: none;
  transition:
    color 0.2s ease,
    background-color 0.2s ease;
}

.back-link:hover {
  color: #f1d9a5;
  background: rgb(255 255 255 / 4%);
}

.create-head {
  padding-top: 0.35rem;
  margin-bottom: 0.35rem;
}
</style>
