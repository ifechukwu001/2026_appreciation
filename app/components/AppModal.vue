<script setup lang="ts">
import { X } from '@lucide/vue'

const props = withDefaults(defineProps<{
  title: string
  description?: string
  size?: 'md' | 'lg' | 'xl'
}>(), {
  description: '',
  size: 'md',
})

const open = defineModel<boolean>('open', { required: true })

const dialogRef = ref<HTMLDialogElement | null>(null)
let previousBodyOverflow = ''

function syncDialogState(shouldOpen: boolean) {
  const dialog = dialogRef.value
  if (!dialog) {
    return
  }

  if (shouldOpen && !dialog.open) {
    previousBodyOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    dialog.showModal()
  }
  else if (!shouldOpen && dialog.open) {
    dialog.close()
  }
}

function requestClose() {
  open.value = false
}

function handleBackdropClick(event: MouseEvent) {
  if (event.target === dialogRef.value) {
    requestClose()
  }
}

function handleNativeClose() {
  document.body.style.overflow = previousBodyOverflow
  if (open.value) {
    open.value = false
  }
}

watch(open, async (value) => {
  if (value) {
    await nextTick()
  }
  syncDialogState(value)
}, { immediate: true, flush: 'post' })

onMounted(() => {
  if (open.value) {
    syncDialogState(true)
  }
})

onBeforeUnmount(() => {
  if (dialogRef.value?.open) {
    dialogRef.value.close()
  }
})
</script>

<template>
  <Teleport to="body">
    <dialog
      ref="dialogRef"
      class="app-modal"
      :class="`app-modal--${props.size}`"
      :aria-labelledby="`app-modal-title-${title.replace(/\W+/g, '-')}`"
      @cancel.prevent="requestClose"
      @click="handleBackdropClick"
      @close="handleNativeClose"
    >
      <div class="app-modal-card">
        <header class="app-modal-head">
          <div class="app-modal-heading">
            <h2 :id="`app-modal-title-${title.replace(/\W+/g, '-')}`" class="app-modal-title">
              {{ title }}
            </h2>
            <p v-if="description" class="app-modal-desc">
              {{ description }}
            </p>
          </div>
          <button type="button" class="app-modal-close" aria-label="Close dialog" @click="requestClose">
            <X :size="18" aria-hidden="true" />
          </button>
        </header>

        <div class="app-modal-body">
          <slot />
        </div>

        <footer v-if="$slots.footer" class="app-modal-foot">
          <slot name="footer" />
        </footer>
      </div>
    </dialog>
  </Teleport>
</template>

<style scoped>
.app-modal {
  width: min(31rem, calc(100vw - 2rem));
  max-width: none;
  max-height: calc(100dvh - 2rem);
  margin: auto;
  padding: 0;
  overflow: visible;
  color: var(--color-ivory);
  background: transparent;
  border: 0;
  font-family: var(--font-admin);
}

.app-modal--lg {
  width: min(38rem, calc(100vw - 2rem));
}

.app-modal--xl {
  width: min(72rem, calc(100vw - 2rem));
}

.app-modal::backdrop {
  background: rgb(4 3 6 / 78%);
}

.app-modal[open] {
  animation: modal-in 0.24s var(--ease-luxe) both;
}

.app-modal-card {
  max-height: calc(100dvh - 2rem);
  overflow-y: auto;
  background: #130c1b;
  border: 1px solid var(--color-rule);
  border-top: 2px solid var(--color-gold);
  border-radius: var(--radius-modal);
  box-shadow: 0 24px 64px rgb(0 0 0 / 56%);
}

.app-modal-head {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 1rem;
  padding: 1.35rem 1.4rem 0;
}

.app-modal-heading {
  min-width: 0;
}

.app-modal-title {
  font-family: var(--font-display);
  font-size: 1.85rem;
  font-weight: 500;
  line-height: 1.08;
  letter-spacing: -0.01em;
  color: #f6eff6;
}

.app-modal-desc {
  margin-top: 0.45rem;
  font-size: 0.84rem;
  line-height: 1.6;
  color: #9d96a7;
}

.app-modal-close {
  display: inline-flex;
  flex: 0 0 auto;
  align-items: center;
  justify-content: center;
  width: 2.2rem;
  height: 2.2rem;
  color: #a9a2b3;
  background: transparent;
  border: 1px solid var(--color-rule);
  border-radius: var(--radius-control);
  cursor: pointer;
  transition:
    color 0.18s ease,
    background-color 0.18s ease,
    border-color 0.18s ease;
}

.app-modal-close:hover {
  color: var(--color-ivory);
  background: rgb(241 233 220 / 5%);
  border-color: var(--color-rule-gold);
}

.app-modal-body {
  padding: 1.15rem 1.4rem 1.35rem;
}

.app-modal-foot {
  display: flex;
  flex-wrap: wrap;
  justify-content: flex-end;
  gap: 0.65rem;
  padding: 0 1.4rem 1.35rem;
}

.app-modal--xl .app-modal-card {
  display: flex;
  flex-direction: column;
  overflow: hidden;
}

.app-modal--xl .app-modal-head {
  flex: 0 0 auto;
  padding-bottom: 1rem;
}

.app-modal--xl .app-modal-body {
  flex: 1;
  min-height: 0;
  padding: 0 1rem 1rem;
  overflow-y: auto;
  overscroll-behavior: contain;
}

@keyframes modal-in {
  from {
    opacity: 0;
    transform: translate3d(0, 12px, 0) scale(0.975);
  }

  to {
    opacity: 1;
    transform: translate3d(0, 0, 0) scale(1);
  }
}
</style>
