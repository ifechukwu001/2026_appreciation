<script setup lang="ts">
import { Star } from '@lucide/vue'
import type { PublicBubble, PublicFeaturedReply } from '#shared/types'
import { formatPublicDate } from '#shared/utils/dates'
import { computePopoverPosition, type PopoverRect } from '#shared/utils/popover'
import { bubbleSlotStyle, type BubbleSlot } from '~/utils/bubbles'

const props = defineProps<{
  bubble: PublicBubble
  reply: PublicFeaturedReply
  placement: BubbleSlot
  index: number
  animated: boolean
  displayInitials: boolean
}>()

const triggerRef = ref<HTMLButtonElement | null>(null)
const previewRef = ref<HTMLElement | null>(null)
const open = ref(false)
const positioned = ref(false)
const previewStyle = reactive({ top: '0px', left: '0px' })

let closeTimer: ReturnType<typeof setTimeout> | undefined
let resizeObserver: ResizeObserver | undefined
let hoverCapable = false
let lastPointerType = 'mouse'

const previewId = computed(() => `bubble-preview-${props.reply.id}`)
const slotStyle = computed(() => bubbleSlotStyle(props.placement, props.index))
const showInitials = computed(() => props.displayInitials && Boolean(props.reply.initials))
const previewLabel = computed(() => {
  const name = showInitials.value ? props.reply.initials : 'a friend'
  return `A few words from ${name}`
})

function clearCloseTimer() {
  if (closeTimer) {
    clearTimeout(closeTimer)
    closeTimer = undefined
  }
}

function updatePreviewPosition() {
  const trigger = triggerRef.value
  const preview = previewRef.value

  if (!trigger || !preview) {
    return
  }

  const rect = trigger.getBoundingClientRect()
  const anchor: PopoverRect = {
    top: rect.top,
    left: rect.left,
    width: rect.width,
    height: rect.height,
    bottom: rect.bottom,
    right: rect.right,
  }
  const cardRect = preview.getBoundingClientRect()
  const position = computePopoverPosition(
    anchor,
    {
      width: cardRect.width || Math.min(336, window.innerWidth - 24),
      height: Math.min(cardRect.height || 240, window.innerHeight - 24),
    },
    { width: window.innerWidth, height: window.innerHeight },
    { gap: 14, padding: 12 },
  )

  previewStyle.top = `${Math.round(position.top)}px`
  previewStyle.left = `${Math.round(position.left)}px`
  positioned.value = true
}

function removeGlobalListeners() {
  if (!import.meta.client) {
    return
  }
  window.removeEventListener('resize', updatePreviewPosition)
  window.removeEventListener('scroll', updatePreviewPosition, true)
  document.removeEventListener('pointerdown', onDocumentPointerDown, true)
  document.removeEventListener('keydown', onDocumentKeyDown)
  resizeObserver?.disconnect()
  resizeObserver = undefined
}

function openPreview() {
  clearCloseTimer()
  if (open.value) {
    return
  }

  open.value = true
  positioned.value = false

  if (import.meta.client) {
    window.addEventListener('resize', updatePreviewPosition)
    window.addEventListener('scroll', updatePreviewPosition, true)
    document.addEventListener('pointerdown', onDocumentPointerDown, true)
    document.addEventListener('keydown', onDocumentKeyDown)
  }

  nextTick(() => {
    updatePreviewPosition()
    if (import.meta.client && previewRef.value && 'ResizeObserver' in window) {
      resizeObserver = new ResizeObserver(() => updatePreviewPosition())
      resizeObserver.observe(previewRef.value)
    }
  })
}

function closePreview() {
  clearCloseTimer()
  removeGlobalListeners()
  open.value = false
  positioned.value = false
}

function scheduleClose() {
  clearCloseTimer()
  closeTimer = setTimeout(() => {
    closePreview()
  }, 170)
}

function onDocumentPointerDown(event: PointerEvent) {
  const target = event.target
  if (!(target instanceof Node)) {
    return
  }
  if (triggerRef.value?.contains(target) || previewRef.value?.contains(target)) {
    return
  }
  closePreview()
}

function onDocumentKeyDown(event: KeyboardEvent) {
  if (event.key === 'Escape' && open.value) {
    closePreview()
    triggerRef.value?.focus()
  }
}

function onPointerDown(event: PointerEvent) {
  lastPointerType = event.pointerType || 'mouse'
  clearCloseTimer()
}

function onPointerEnter(event: PointerEvent) {
  if (event.pointerType === 'mouse' && hoverCapable) {
    clearCloseTimer()
    openPreview()
  }
}

function onPointerLeave(event: PointerEvent) {
  if (event.pointerType === 'mouse' && hoverCapable) {
    scheduleClose()
  }
}

function onClick(event: MouseEvent) {
  const fromMouseHover = event.detail > 0 && lastPointerType === 'mouse' && hoverCapable
  if (fromMouseHover) {
    // Mouse users already see the note on hover. A click keeps it pinned until
    // the pointer leaves or they press Escape / click elsewhere.
    openPreview()
    return
  }

  if (open.value) {
    closePreview()
  }
  else {
    openPreview()
  }
}

function onFocusOut(event: FocusEvent) {
  const next = event.relatedTarget
  if (!open.value) {
    return
  }
  if (next instanceof Node && (triggerRef.value?.contains(next) || previewRef.value?.contains(next))) {
    return
  }
  closePreview()
}

function onPreviewPointerEnter(event: PointerEvent) {
  if (event.pointerType === 'mouse') {
    clearCloseTimer()
  }
}

function onPreviewPointerLeave(event: PointerEvent) {
  if (event.pointerType === 'mouse' && hoverCapable) {
    scheduleClose()
  }
}

onMounted(() => {
  hoverCapable = window.matchMedia('(hover: hover) and (pointer: fine)').matches
})

onBeforeUnmount(() => {
  clearCloseTimer()
  removeGlobalListeners()
})
</script>

<template>
  <div
    class="bubble-slot bubble-slot--featured"
    :class="{ 'is-animated': animated, 'is-static': !animated }"
    :style="slotStyle"
  >
    <div class="bubble-drift">
      <button
        ref="triggerRef"
        type="button"
        class="bubble-trigger"
        :aria-label="`Read a note from ${bubble.initials}`"
        :aria-expanded="open"
        :aria-controls="previewId"
        aria-haspopup="dialog"
        @pointerdown="onPointerDown"
        @pointerenter="onPointerEnter"
        @pointerleave="onPointerLeave"
        @click="onClick"
        @focusout="onFocusOut"
      >
        <span class="bubble-orb bubble-orb--featured" :class="`bubble-orb--tone-${placement.tone}`">
          <span class="bubble-feature-mark" aria-hidden="true">
            <Star :size="10" fill="currentColor" :stroke-width="1.4" />
          </span>
          <span class="bubble-initials">{{ bubble.initials }}</span>
        </span>
      </button>
    </div>

    <Teleport to="body">
      <div
        v-if="open"
        :id="previewId"
        ref="previewRef"
        class="bubble-preview"
        :class="{ 'is-positioned': positioned }"
        :style="previewStyle"
        role="dialog"
        aria-modal="false"
        :aria-label="previewLabel"
        @pointerenter="onPreviewPointerEnter"
        @pointerleave="onPreviewPointerLeave"
      >
        <div class="preview-head">
          <span v-if="showInitials" class="preview-monogram" aria-hidden="true">{{ reply.initials }}</span>
          <span v-else class="preview-monogram preview-monogram--neutral" aria-hidden="true">A</span>
          <div class="preview-meta">
            <span class="preview-context">Shared with permission</span>
            <span class="preview-title">{{ previewLabel }}</span>
          </div>
        </div>

        <p class="preview-message prose-note">
          {{ reply.message }}
        </p>

        <p class="preview-date">
          {{ formatPublicDate(reply.featuredAt) }}
        </p>
      </div>
    </Teleport>
  </div>
</template>

<style scoped>
.bubble-preview {
  position: fixed;
  top: 0;
  left: 0;
  z-index: 90;
  width: min(21rem, calc(100vw - 1.5rem));
  max-height: min(28rem, calc(100dvh - 1.5rem));
  padding: 1.05rem 1.15rem 0.95rem;
  overflow-y: auto;
  color: var(--color-ivory);
  background: #130c1b;
  border: 1px solid rgb(214 180 106 / 38%);
  border-top: 2px solid var(--color-gold);
  border-radius: var(--radius-sheet);
  box-shadow: 0 18px 44px rgb(0 0 0 / 52%);
  opacity: 0;
  pointer-events: none;
  transform: translate3d(0, 5px, 0);
  transition:
    opacity 0.18s ease,
    transform 0.22s var(--ease-luxe);
  font-family: var(--font-sans);
}

.bubble-preview.is-positioned {
  opacity: 1;
  pointer-events: auto;
  transform: translate3d(0, 0, 0);
}

.preview-head {
  display: flex;
  align-items: center;
  gap: 0.7rem;
  margin-bottom: 0.8rem;
}

.preview-monogram {
  display: inline-flex;
  flex: 0 0 auto;
  align-items: center;
  justify-content: center;
  width: 2.1rem;
  height: 2.1rem;
  color: #f0e8dc;
  background: #2a1639;
  border: 1px solid rgb(214 180 106 / 46%);
  border-radius: 999px;
  font-family: var(--font-display);
  font-size: 1.08rem;
  font-weight: 500;
  line-height: 1;
  letter-spacing: 0.01em;
}

.preview-monogram--neutral {
  color: var(--color-gold);
}

.preview-meta {
  display: flex;
  flex: 1;
  flex-direction: column;
  min-width: 0;
  line-height: 1.35;
}

.preview-context {
  font-family: var(--font-sans);
  font-size: 0.8125rem;
  font-weight: 400;
  line-height: 1.4;
  color: #b4a6be;
}

.preview-title {
  margin-top: 0.1rem;
  overflow: hidden;
  font-family: var(--font-display);
  font-size: 1.1rem;
  font-weight: 500;
  line-height: 1.3;
  color: var(--color-ivory);
  text-overflow: ellipsis;
  white-space: nowrap;
}

.preview-message {
  padding-right: 0.15rem;
  font-family: var(--font-display);
  font-size: 1.25rem;
  font-weight: 400;
  line-height: 1.5;
  color: #ebe3d8;
}

.preview-date {
  margin-top: 0.8rem;
  padding-top: 0.65rem;
  border-top: 1px solid var(--color-rule);
  font-family: var(--font-sans);
  font-size: 0.8125rem;
  line-height: 1.45;
  color: #9b92a6;
}
</style>
