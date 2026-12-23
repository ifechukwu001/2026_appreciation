<script setup lang="ts">
import {
  Check,
  CircleAlert,
  CircleCheck,
  LoaderCircle,
  LockKeyhole,
  PenLine,
  Send,
  X,
} from '@lucide/vue'
import { REPLY_MESSAGE_MAX_LENGTH } from '#shared/constants'
import { replyCreateSchema } from '#shared/schemas'
import type { RecipientReplyCreatedPayload, RecipientReplyHistoryItem } from '#shared/types'
import { toApiRequestError } from '~/utils/api'
import { formatCount } from '~/utils/format'

const emit = defineEmits<{
  submitted: [reply: RecipientReplyHistoryItem]
}>()

const { request } = useApi()

const open = ref(false)
const message = ref('')
const publicConsent = ref(false)
const submitting = ref(false)
const successMessage = ref('')
const formError = ref('')
const messageError = ref('')
const textareaRef = ref<HTMLTextAreaElement | null>(null)

let focusTimer: ReturnType<typeof setTimeout> | undefined

const remaining = computed(() => REPLY_MESSAGE_MAX_LENGTH - message.value.length)

function clearFeedback() {
  messageError.value = ''
  formError.value = ''
  successMessage.value = ''
}

function toggleForm() {
  open.value = !open.value
  if (open.value) {
    clearTimeout(focusTimer)
    focusTimer = setTimeout(() => {
      textareaRef.value?.focus()
    }, 280)
  }
}

async function submit() {
  if (submitting.value) {
    return
  }

  clearFeedback()

  const parsed = replyCreateSchema.safeParse({
    message: message.value,
    publicConsent: publicConsent.value,
  })

  if (!parsed.success) {
    const issue = parsed.error.issues[0]
    if (issue?.path[0] === 'message') {
      messageError.value = issue.message
      textareaRef.value?.focus()
    }
    else {
      formError.value = issue?.message ?? 'Please check your note before sending.'
    }
    return
  }

  submitting.value = true
  try {
    const result = await request<RecipientReplyCreatedPayload>('/api/appreciation/replies', {
      method: 'POST',
      body: parsed.data,
    })

    emit('submitted', result.reply)

    // Each reply is its own record. Consent is never carried to the next one.
    message.value = ''
    publicConsent.value = false
    successMessage.value = 'Your note is safely with me. Thank you for taking the time to write.'
    await nextTick()
    textareaRef.value?.focus()
  }
  catch (error) {
    const apiError = toApiRequestError(error)
    if (apiError.fieldError('message')) {
      messageError.value = apiError.fieldError('message') ?? apiError.message
    }
    else if (apiError.fieldError('publicConsent')) {
      formError.value = apiError.fieldError('publicConsent') ?? apiError.message
    }
    else {
      formError.value = apiError.message
    }
  }
  finally {
    submitting.value = false
  }
}

onBeforeUnmount(() => {
  clearTimeout(focusTimer)
})
</script>

<template>
  <section class="reply-section" aria-labelledby="reply-title">
    <div class="reply-heading">
      <h2 id="reply-title" class="reply-title">
        And before you go...
      </h2>
      <p class="reply-copy">
        I’d love to hear from you too. If there’s something you’d like to say, a memory you’d like to share, or simply a few words for me, I’d be happy to read them.
      </p>

      <button
        type="button"
        class="btn btn-primary btn-lg reply-toggle"
        :aria-expanded="open"
        aria-controls="reply-form-panel"
        @click="toggleForm"
      >
        <X v-if="open" :size="17" :stroke-width="1.8" aria-hidden="true" />
        <PenLine v-else :size="17" :stroke-width="1.8" aria-hidden="true" />
        <span>{{ open ? 'Close this note' : 'I’d love to say something too.' }}</span>
      </button>
    </div>

    <div
      id="reply-form-panel"
      class="reply-panel"
      :class="{ 'is-open': open }"
      :inert="!open"
      :aria-hidden="!open"
    >
      <div class="reply-panel-inner">
        <form class="reply-form panel" novalidate @submit.prevent="submit">
          <div class="reply-form-head">
            <div>
              <label for="reply-message" class="field-label">Your note</label>
              <p class="reply-form-sub">
                Take your time. There’s no wrong thing to say.
              </p>
            </div>
            <span class="reply-count" :class="{ 'is-near-limit': remaining < 200 }">
              {{ formatCount(message.length) }} / {{ formatCount(REPLY_MESSAGE_MAX_LENGTH) }}
            </span>
          </div>

          <textarea
            id="reply-message"
            ref="textareaRef"
            v-model="message"
            class="textarea-field reply-textarea"
            name="message"
            rows="7"
            placeholder="Write whatever is on your heart…"
            :aria-invalid="Boolean(messageError)"
            aria-describedby="reply-message-error reply-privacy-note"
            @input="clearFeedback"
          />

          <p v-if="messageError" id="reply-message-error" class="field-error" role="alert">
            {{ messageError }}
          </p>

          <label for="reply-consent" class="consent-card" :class="{ 'is-checked': publicConsent }">
            <input
              id="reply-consent"
              v-model="publicConsent"
              type="checkbox"
              class="consent-native"
              name="publicConsent"
              @change="clearFeedback"
            >
            <span class="consent-box" aria-hidden="true">
              <Check v-if="publicConsent" :size="13" :stroke-width="2.6" />
            </span>
            <span class="consent-copy">
              <span class="consent-title">
                I’m happy for this to be shared anonymously
                <span class="consent-optional">Optional</span>
              </span>
              <span class="consent-desc">
                I give permission for this response to be featured anonymously on the public appreciation page. My initials may be displayed alongside it.
              </span>
            </span>
          </label>

          <p v-if="formError" class="alert alert-error" role="alert">
            <CircleAlert :size="16" :stroke-width="1.8" aria-hidden="true" />
            <span>{{ formError }}</span>
          </p>

          <div class="reply-actions">
            <p id="reply-privacy-note" class="reply-privacy">
              <LockKeyhole :size="13" :stroke-width="1.8" aria-hidden="true" />
              Private unless you give permission above.
            </p>

            <button type="submit" class="btn btn-gold btn-lg reply-submit" :disabled="submitting">
              <LoaderCircle v-if="submitting" :size="17" class="spin" aria-hidden="true" />
              <Send v-else :size="16" :stroke-width="1.8" aria-hidden="true" />
              <span>{{ submitting ? 'Sending your note…' : 'Send my note' }}</span>
            </button>
          </div>

          <p class="reply-status" role="status" aria-live="polite">
            <span v-if="successMessage" class="reply-success">
              <CircleCheck :size="16" :stroke-width="1.8" aria-hidden="true" />
              {{ successMessage }}
            </span>
          </p>
        </form>
      </div>
    </div>
  </section>
</template>

<style scoped>
.reply-section {
  position: relative;
}

.reply-heading {
  display: flex;
  flex-direction: column;
  align-items: center;
  max-width: 39rem;
  margin-inline: auto;
  text-align: center;
}

.reply-heading::before {
  width: 2.75rem;
  height: 1px;
  margin-bottom: 1.4rem;
  background: var(--color-gold);
  opacity: 0.55;
  content: "";
}

.reply-title {
  font-family: var(--font-display);
  font-size: clamp(2.15rem, 4.4vw, 3rem);
  font-weight: 500;
  line-height: 1.05;
  letter-spacing: -0.02em;
  color: var(--color-ivory);
}

.reply-copy {
  margin-top: 0.9rem;
  font-size: 0.95rem;
  line-height: 1.75;
  color: #aba2b5;
}

.reply-toggle {
  margin-top: 1.5rem;
}

.reply-panel {
  display: grid;
  grid-template-rows: 0fr;
  max-width: 43rem;
  margin-inline: auto;
  opacity: 0;
  pointer-events: none;
  transition:
    grid-template-rows 0.55s var(--ease-luxe),
    opacity 0.4s ease;
}

.reply-panel.is-open {
  grid-template-rows: 1fr;
  opacity: 1;
  pointer-events: auto;
}

.reply-panel-inner {
  min-height: 0;
  overflow: hidden;
}

.reply-form {
  display: flex;
  flex-direction: column;
  gap: 0.95rem;
  margin-top: 1.5rem;
  padding: clamp(1.15rem, 3vw, 1.6rem);
  background: #0d0814;
  border: 1px solid var(--color-rule);
  border-radius: var(--radius-sheet);
}

.reply-form-head {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 1rem;
}

.reply-form-head .field-label {
  margin-bottom: 0.2rem;
}

.reply-form-sub {
  font-size: 0.84rem;
  line-height: 1.5;
  color: #9891a2;
}

.reply-count {
  flex: 0 0 auto;
  padding-top: 0.2rem;
  font-family: var(--font-sans);
  font-size: 0.8125rem;
  font-variant-numeric: tabular-nums;
  color: #918a9c;
  white-space: nowrap;
}

.reply-count.is-near-limit {
  color: #e0a28c;
}

.reply-textarea {
  min-height: 10rem;
  padding: 1rem 1.05rem;
  font-family: var(--font-display);
  font-size: 1.16rem;
  line-height: 1.6;
  color: var(--color-ivory);
}

.consent-card {
  display: flex;
  align-items: flex-start;
  gap: 0.8rem;
  padding: 0.85rem 0.9rem;
  background: rgb(241 233 220 / 2.5%);
  border: 1px solid var(--color-rule);
  border-radius: var(--radius-control);
  cursor: pointer;
  transition:
    background-color 0.18s ease,
    border-color 0.18s ease;
}

.consent-card:hover {
  border-color: rgb(214 180 106 / 38%);
}

.consent-card.is-checked {
  background: rgb(214 180 106 / 5%);
  border-color: rgb(214 180 106 / 46%);
}

.consent-native {
  position: absolute;
  width: 1px;
  height: 1px;
  overflow: hidden;
  opacity: 0;
  pointer-events: none;
}

.consent-box {
  display: inline-flex;
  flex: 0 0 auto;
  align-items: center;
  justify-content: center;
  width: 1.25rem;
  height: 1.25rem;
  margin-top: 0.1rem;
  color: transparent;
  background: #08060c;
  border: 1px solid rgb(241 233 220 / 30%);
  border-radius: 2px;
  transition:
    background-color 0.18s ease,
    border-color 0.18s ease,
    color 0.18s ease;
}

.consent-card.is-checked .consent-box {
  color: #1b1307;
  background: var(--color-gold);
  border-color: var(--color-gold);
}

.consent-native:focus-visible + .consent-box {
  outline: 2px solid var(--color-gold);
  outline-offset: 3px;
}

.consent-copy {
  display: flex;
  flex-direction: column;
  min-width: 0;
  gap: 0.28rem;
}

.consent-title {
  display: flex;
  flex-wrap: wrap;
  align-items: baseline;
  gap: 0.45rem;
  color: #eae3ed;
  font-size: 0.9rem;
  font-weight: 500;
  line-height: 1.45;
}

.consent-optional {
  color: #a79daf;
  font-family: var(--font-sans);
  font-size: 0.8125rem;
  font-weight: 400;
}

.consent-desc {
  color: #9c95a5;
  font-size: 0.8125rem;
  line-height: 1.6;
}

.reply-actions {
  display: flex;
  flex-direction: column;
  gap: 0.85rem;
  margin-top: 0.15rem;
}

.reply-privacy {
  display: inline-flex;
  align-items: center;
  gap: 0.4rem;
  color: #9891a2;
  font-size: 0.8125rem;
  line-height: 1.5;
}

.reply-privacy svg {
  flex: 0 0 auto;
  color: #b9a57b;
}

.reply-submit {
  width: 100%;
}

.reply-status {
  min-height: 0;
  margin: 0;
}

.reply-success {
  display: flex;
  align-items: flex-start;
  gap: 0.55rem;
  padding: 0.7rem 0.8rem;
  color: #c2dcc5;
  background: rgb(125 174 135 / 8%);
  border: 1px solid rgb(155 191 158 / 22%);
  border-left: 2px solid var(--color-success);
  border-radius: var(--radius-control);
  font-size: 0.84rem;
  line-height: 1.55;
}

.reply-success svg {
  flex: 0 0 auto;
  margin-top: 0.15rem;
}

.spin {
  animation: spin 0.9s linear infinite;
}

@keyframes spin {
  to {
    transform: rotate(360deg);
  }
}

@media (min-width: 640px) {
  .reply-actions {
    flex-direction: row;
    align-items: center;
    justify-content: space-between;
  }

  .reply-submit {
    width: auto;
  }
}
</style>
