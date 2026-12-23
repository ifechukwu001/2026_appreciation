<script setup lang="ts">
import type { LetterPreview } from '#shared/types'
import { normalizeLetterPreview } from '#shared/utils/letter-preview'
import AppModal from '~/components/AppModal.vue'
import AppreciationLetter from '~/components/appreciation/AppreciationLetter.vue'

const props = defineProps<{
  letter: LetterPreview | null
}>()

const open = defineModel<boolean>('open', { required: true })

const source = computed(() => normalizeLetterPreview(props.letter ?? {
  name: '',
  dedication: null,
  imageUrl: null,
  message: '',
}))

const description = computed(() => {
  const name = source.value.name
  return name
    ? `This is how ${name} will see the letter. It shows the current form values, including unsaved edits.`
    : 'This is how your recipient will see the letter. It shows the current form values, including unsaved edits.'
})
</script>

<template>
  <AppModal
    v-model:open="open"
    size="xl"
    title="Letter preview"
    :description="description"
  >
    <div class="preview-stage">
      <AppreciationLetter
        preview
        :name="source.name || 'Their name'"
        :dedication="source.dedication"
        :image-url="source.imageUrl"
        :message="source.message || 'Their appreciation message will appear here.'"
      />
    </div>
  </AppModal>
</template>

<style scoped>
.preview-stage {
  padding: clamp(0.75rem, 2vw, 1.5rem);
  background: var(--color-background);
  border: 1px solid var(--color-rule);
  border-radius: var(--radius-sheet);
}
</style>
