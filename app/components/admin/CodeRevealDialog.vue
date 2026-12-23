<script setup lang="ts">
import { Check, Copy, KeyRound, ShieldAlert } from '@lucide/vue'
import AppModal from '~/components/AppModal.vue'
import { copyToClipboard } from '~/utils/clipboard'

const props = defineProps<{
  code: string
  recipientName: string
}>()

const open = defineModel<boolean>('open', { required: true })

const copied = ref(false)
const copyFailed = ref(false)
let resetTimer: ReturnType<typeof setTimeout> | undefined

async function copyCode() {
  copyFailed.value = false
  const success = await copyToClipboard(props.code)
  copied.value = success
  copyFailed.value = !success
  if (success) {
    clearTimeout(resetTimer)
    resetTimer = setTimeout(() => {
      copied.value = false
    }, 2200)
  }
}

watch(open, (value) => {
  if (value) {
    copied.value = false
    copyFailed.value = false
  }
})

onBeforeUnmount(() => clearTimeout(resetTimer))
</script>

<template>
  <AppModal
    v-model:open="open"
    title="Access code ready"
    :description="`Share this privately with ${recipientName}.`"
  >
    <div class="code-reveal">
      <div class="code-box" role="group" aria-label="Generated access code">
        <KeyRound :size="18" :stroke-width="1.6" aria-hidden="true" />
        <code class="code-value">{{ code }}</code>
      </div>

      <button type="button" class="btn btn-gold copy-btn" autofocus @click="copyCode">
        <Check v-if="copied" :size="16" :stroke-width="2" aria-hidden="true" />
        <Copy v-else :size="16" :stroke-width="1.8" aria-hidden="true" />
        <span>{{ copied ? 'Copied' : 'Copy code' }}</span>
      </button>

      <p v-if="copyFailed" class="field-error copy-error" role="alert">
        We couldn’t copy automatically. Select the code above and copy it manually.
      </p>

      <div class="alert alert-gold">
        <ShieldAlert :size="17" :stroke-width="1.7" aria-hidden="true" />
        <span>This is the only time this code will be shown. Only a secure hash is stored, so you won’t be able to look it up later. If it’s lost, generate a new one.</span>
      </div>
    </div>

    <template #footer>
      <button type="button" class="btn btn-secondary" @click="open = false">
        I’ve saved it
      </button>
    </template>
  </AppModal>
</template>

<style scoped>
.code-reveal {
  display: flex;
  flex-direction: column;
  gap: 0.9rem;
}

.code-box {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 0.75rem;
  padding: 1.1rem 1rem;
  color: var(--color-gold);
  background: #0c0812;
  border: 1px solid var(--color-rule-gold);
  border-radius: var(--radius-control);
}

.code-box svg {
  flex: 0 0 auto;
  color: rgb(214 180 106 / 78%);
}

.code-value {
  overflow-wrap: anywhere;
  font-family: var(--font-admin);
  font-size: clamp(1.15rem, 4.5vw, 1.5rem);
  font-weight: 600;
  letter-spacing: 0.08em;
  line-height: 1.3;
  text-align: center;
  user-select: all;
}

.copy-btn {
  align-self: center;
}

.copy-error {
  margin-top: -0.35rem;
  text-align: center;
}
</style>
