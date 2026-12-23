<script setup lang="ts">
import {
  CircleAlert,
  Eye,
  Image as ImageIcon,
  KeyRound,
  LoaderCircle,
  PenLine,
  Save,
  ShieldCheck,
  WandSparkles,
} from '@lucide/vue'
import {
  DEDICATION_MAX_LENGTH,
  DEFAULT_RECIPIENT_DEDICATION,
  IMAGE_URL_MAX_LENGTH,
  MESSAGE_MAX_LENGTH,
  RECIPIENT_NAME_MAX_LENGTH,
} from '#shared/constants'
import {
  recipientCreateSchema,
  recipientUpdateSchema,
} from '#shared/schemas'
import type { AdminRecipient, AdminRecipientMutationPayload, LetterPreview } from '#shared/types'
import {
  assessAccessCodeStrength,
  isValidAccessCode,
} from '#shared/utils/access-code'
import { normalizeLetterPreview } from '#shared/utils/letter-preview'
import ToggleSwitch from '~/components/admin/ToggleSwitch.vue'
import { toApiRequestError } from '~/utils/api'
import { formatCount } from '~/utils/format'

type CodeMode = 'keep' | 'generate' | 'manual'

const props = defineProps<{
  mode: 'create' | 'edit'
  recipient?: AdminRecipient
  cancelTo?: string
}>()

const emit = defineEmits<{
  saved: [payload: AdminRecipientMutationPayload]
  preview: [letter: LetterPreview]
}>()

const { request } = useApi()

const name = ref(props.recipient?.name ?? '')
const dedication = ref(
  props.mode === 'create'
    ? DEFAULT_RECIPIENT_DEDICATION
    : (props.recipient?.dedication ?? ''),
)
const imageUrl = ref(props.recipient?.imageUrl ?? '')
const message = ref(props.recipient?.message ?? '')
const isActive = ref(props.recipient?.isActive ?? true)
const codeMode = ref<CodeMode>(props.mode === 'edit' ? 'keep' : 'generate')
const manualCode = ref('')

const saving = ref(false)
const formError = ref('')
const nameError = ref('')
const dedicationError = ref('')
const imageError = ref('')
const messageError = ref('')
const codeError = ref('')

const nameInput = ref<HTMLInputElement | null>(null)
const dedicationInput = ref<HTMLInputElement | null>(null)
const codeInput = ref<HTMLInputElement | null>(null)
const imageInput = ref<HTMLInputElement | null>(null)
const messageInput = ref<HTMLTextAreaElement | null>(null)

const imagePreviewUrl = ref('')
const imagePreviewFailed = ref(false)
let previewTimer: ReturnType<typeof setTimeout> | undefined

const isEdit = computed(() => props.mode === 'edit')
const manualStrength = computed(() => assessAccessCodeStrength(manualCode.value))
const manualStrengthBars = computed(() => {
  if (manualStrength.value.rating === 'strong') {
    return 3
  }
  return manualStrength.value.rating === 'fair' ? 2 : 1
})
const messageOverLimit = computed(() => message.value.length > MESSAGE_MAX_LENGTH)

const codeModes = computed(() => {
  const options: Array<{ value: CodeMode, title: string, description: string, icon: typeof KeyRound }> = []
  if (isEdit.value) {
    options.push({
      value: 'keep',
      title: 'Keep current',
      description: 'Stay with the code you already shared.',
      icon: KeyRound,
    })
  }
  options.push({
    value: 'generate',
    title: isEdit.value ? 'Generate new' : 'Generate a secure code',
    description: 'A random 12-character code, shown once after saving.',
    icon: WandSparkles,
  })
  options.push({
    value: 'manual',
    title: 'Set my own',
    description: 'Any name, phrase or emoji you like.',
    icon: PenLine,
  })
  return options
})

function scheduleImagePreview(value: string) {
  clearTimeout(previewTimer)
  imagePreviewFailed.value = false
  imagePreviewUrl.value = ''

  const trimmed = value.trim()
  if (!/^https:\/\/\S+$/i.test(trimmed)) {
    return
  }

  previewTimer = setTimeout(() => {
    imagePreviewUrl.value = trimmed
  }, 450)
}

watch(imageUrl, (value) => {
  imageError.value = ''
  formError.value = ''
  if (value.trim() !== (props.recipient?.imageUrl ?? '')) {
    scheduleImagePreview(value)
  }
  else if (value.trim()) {
    imagePreviewUrl.value = value.trim()
  }
})

watch(manualCode, () => {
  codeError.value = ''
  formError.value = ''
})

function onCodeModeChange() {
  codeError.value = ''
  formError.value = ''
  if (codeMode.value === 'manual') {
    nextTick(() => codeInput.value?.focus())
  }
}

function clearFormError() {
  formError.value = ''
}

function openPreview() {
  emit('preview', normalizeLetterPreview({
    name: name.value,
    dedication: dedication.value,
    imageUrl: imageUrl.value,
    message: message.value,
  }))
}

function validateManualCode(): boolean {
  if (codeMode.value !== 'manual') {
    return true
  }
  codeError.value = ''
  if (!isValidAccessCode(manualCode.value)) {
    codeError.value = 'Enter the access code you want to use (up to 128 characters).'
    nextTick(() => codeInput.value?.focus())
    return false
  }
  return true
}

async function submit() {
  if (saving.value) {
    return
  }

  formError.value = ''
  nameError.value = ''
  dedicationError.value = ''
  imageError.value = ''
  messageError.value = ''
  codeError.value = ''

  const payload: Record<string, unknown> = {
    name: name.value,
    dedication: dedication.value,
    imageUrl: imageUrl.value,
    message: message.value,
    isActive: isActive.value,
  }

  if (codeMode.value === 'generate') {
    payload.accessCodeChange = { mode: 'generate' }
  }
  else if (codeMode.value === 'manual') {
    payload.accessCodeChange = { mode: 'manual', value: manualCode.value }
  }

  const schema = isEdit.value ? recipientUpdateSchema : recipientCreateSchema
  const parsed = schema.safeParse(payload)

  if (!parsed.success) {
    for (const issue of parsed.error.issues) {
      const field = issue.path[0]
      if (field === 'name' && !nameError.value) {
        nameError.value = issue.message
      }
      else if (field === 'dedication' && !dedicationError.value) {
        dedicationError.value = issue.message
      }
      else if (field === 'imageUrl' && !imageError.value) {
        imageError.value = issue.message
      }
      else if (field === 'message' && !messageError.value) {
        messageError.value = issue.message
      }
      else if (field === 'accessCodeChange' && !codeError.value) {
        codeError.value = issue.message
      }
      else if (!formError.value) {
        formError.value = issue.message
      }
    }

    await nextTick()
    if (nameError.value) {
      nameInput.value?.focus()
    }
    else if (dedicationError.value) {
      dedicationInput.value?.focus()
    }
    else if (imageError.value) {
      imageInput.value?.focus()
    }
    else if (messageError.value) {
      messageInput.value?.focus()
    }
    else if (codeError.value) {
      codeInput.value?.focus()
    }
    return
  }

  if (!validateManualCode()) {
    return
  }

  saving.value = true
  try {
    const result = isEdit.value && props.recipient
      ? await request<AdminRecipientMutationPayload>(`/api/admin/recipients/${props.recipient.id}`, {
          method: 'PATCH',
          body: parsed.data,
        })
      : await request<AdminRecipientMutationPayload>('/api/admin/recipients', {
          method: 'POST',
          body: parsed.data,
        })

    // Sync the form with what the server stored, without leaving any raw code
    // in the DOM after it has been revealed once.
    name.value = result.recipient.name
    dedication.value = result.recipient.dedication ?? ''
    imageUrl.value = result.recipient.imageUrl ?? ''
    message.value = result.recipient.message
    isActive.value = result.recipient.isActive
    manualCode.value = ''
    if (isEdit.value) {
      codeMode.value = 'keep'
    }
    imageError.value = ''
    emit('saved', result)
  }
  catch (cause) {
    const apiError = toApiRequestError(cause)

    if (apiError.fieldError('name')) {
      nameError.value = apiError.fieldError('name') ?? ''
    }
    if (apiError.fieldError('dedication')) {
      dedicationError.value = apiError.fieldError('dedication') ?? ''
    }
    if (apiError.fieldError('imageUrl')) {
      imageError.value = apiError.fieldError('imageUrl') ?? ''
    }
    if (apiError.fieldError('message')) {
      messageError.value = apiError.fieldError('message') ?? ''
    }
    const accessCodeError = apiError.fieldError('accessCodeChange') ?? apiError.fieldError('accessCodeChange.value')
    if (accessCodeError || apiError.code === 'CODE_IN_USE') {
      codeError.value = accessCodeError ?? apiError.message
    }

    if (!nameError.value && !dedicationError.value && !imageError.value && !messageError.value && !codeError.value) {
      formError.value = apiError.message
    }
  }
  finally {
    saving.value = false
  }
}

onMounted(() => {
  if (props.recipient?.imageUrl) {
    imagePreviewUrl.value = props.recipient.imageUrl
  }
})

onBeforeUnmount(() => {
  clearTimeout(previewTimer)
})
</script>

<template>
  <form class="recipient-form admin-panel" novalidate @submit.prevent="submit">
    <fieldset class="form-fieldset" :disabled="saving">
      <div v-if="formError" class="alert alert-error form-alert" role="alert">
        <CircleAlert :size="17" :stroke-width="1.8" aria-hidden="true" />
        <span>{{ formError }}</span>
      </div>

      <section class="form-section">
        <div class="section-head">
          <div>
            <h2 class="section-title">
              Who is this for?
            </h2>
            <p class="section-copy">
              Their name appears at the top of the letter. It is never shown publicly; only their initials can appear on the wall.
            </p>
          </div>
        </div>

        <div class="field-grid">
          <div>
            <label for="recipient-name" class="field-label">Recipient’s name</label>
            <input
              id="recipient-name"
              ref="nameInput"
              v-model="name"
              class="input-field"
              type="text"
              name="name"
              placeholder="e.g. Ada Obi"
              autocomplete="off"
              :autofocus="!isEdit"
              :maxlength="RECIPIENT_NAME_MAX_LENGTH + 20"
              :aria-invalid="Boolean(nameError)"
              aria-describedby="recipient-name-error"
              @input="nameError = ''; clearFormError()"
            >
            <p v-if="nameError" id="recipient-name-error" class="field-error" role="alert">
              {{ nameError }}
            </p>
          </div>

          <div>
            <label for="recipient-dedication" class="field-label">
              Line beneath their name <span class="label-optional">Optional</span>
            </label>
            <input
              id="recipient-dedication"
              ref="dedicationInput"
              v-model="dedication"
              class="input-field"
              type="text"
              name="dedication"
              :placeholder="DEFAULT_RECIPIENT_DEDICATION"
              autocomplete="off"
              :maxlength="DEDICATION_MAX_LENGTH + 20"
              :aria-invalid="Boolean(dedicationError)"
              aria-describedby="recipient-dedication-hint recipient-dedication-error"
              @input="dedicationError = ''; clearFormError()"
            >
            <p id="recipient-dedication-hint" class="field-hint">
              Appears just below their name on the letter. Leave it empty to show no line.
            </p>
            <p v-if="dedicationError" id="recipient-dedication-error" class="field-error" role="alert">
              {{ dedicationError }}
            </p>
          </div>

          <div>
            <label for="recipient-image" class="field-label">
              Photograph or image <span class="label-optional">Optional</span>
            </label>
            <input
              id="recipient-image"
              ref="imageInput"
              v-model="imageUrl"
              class="input-field"
              type="url"
              name="imageUrl"
              placeholder="https://example.com/photo.jpg"
              inputmode="url"
              autocomplete="off"
              spellcheck="false"
              :maxlength="IMAGE_URL_MAX_LENGTH"
              :aria-invalid="Boolean(imageError)"
              aria-describedby="recipient-image-hint recipient-image-error"
            >
            <p id="recipient-image-hint" class="field-hint">
              Only secure https:// links work. Leave it empty to show no photograph.
            </p>
            <p v-if="imageError" id="recipient-image-error" class="field-error" role="alert">
              {{ imageError }}
            </p>

            <div v-if="imagePreviewUrl" class="image-preview">
              <div class="image-preview-frame">
                <img
                  v-if="!imagePreviewFailed"
                  :src="imagePreviewUrl"
                  alt="Preview of the image that will appear with the note"
                  loading="lazy"
                  decoding="async"
                  referrerpolicy="no-referrer"
                  @error="imagePreviewFailed = true"
                >
                <span v-else class="image-preview-failed">
                  <ImageIcon :size="18" :stroke-width="1.6" aria-hidden="true" />
                  Couldn’t load
                </span>
              </div>
              <p class="image-preview-caption">
                {{ imagePreviewFailed ? 'Check that the link points directly to an image and is publicly accessible. The letter will still work without it.' : 'Image preview: shown with their note.' }}
              </p>
            </div>
          </div>
        </div>
      </section>

      <section class="form-section">
        <div class="section-head">
          <div>
            <h2 class="section-title">
              Their way in
            </h2>
            <p class="section-copy">
              Choose a strong generated code or set anything you like. Capitalisation and spaces at the start or end are ignored when the code is entered.
            </p>
          </div>
        </div>

        <div class="mode-options" role="radiogroup" aria-label="Access code option">
          <label
            v-for="option in codeModes"
            :key="option.value"
            class="mode-option"
            :class="{ 'is-selected': codeMode === option.value }"
          >
            <input
              v-model="codeMode"
              class="mode-input sr-only"
              type="radio"
              name="code-mode"
              :value="option.value"
              @change="onCodeModeChange"
            >
            <span class="mode-icon" aria-hidden="true">
              <component :is="option.icon" :size="17" :stroke-width="1.7" />
            </span>
            <span class="mode-copy">
              <span class="mode-title">{{ option.title }}</span>
              <span class="mode-desc">{{ option.description }}</span>
            </span>
            <span class="mode-check" aria-hidden="true" />
          </label>
        </div>

        <div v-if="codeMode === 'manual'" class="manual-code-block">
          <label for="recipient-code" class="field-label">Your custom access code</label>
          <div class="code-input-wrap">
            <KeyRound class="code-input-icon" :size="17" :stroke-width="1.6" aria-hidden="true" />
            <input
              id="recipient-code"
              ref="codeInput"
              v-model="manualCode"
              class="input-field code-input"
              type="text"
              name="accessCode"
              placeholder="e.g. Our trip 2026"
              autocomplete="off"
              autocapitalize="none"
              autocorrect="off"
              spellcheck="false"
              :aria-invalid="Boolean(codeError)"
              aria-describedby="recipient-code-hint code-strength code-error"
            >
          </div>
          <p id="recipient-code-hint" class="field-hint">
            Anything non-empty works: a name, a phrase, punctuation, even emoji (up to 128 characters).
          </p>

          <div v-if="manualCode.trim()" id="code-strength" class="strength" :class="`strength--${manualStrength.rating}`">
            <div class="strength-head">
              <span class="strength-caption">Code strength</span>
              <span class="strength-label">{{ manualStrength.label }}</span>
            </div>
            <div class="strength-bars" aria-hidden="true">
              <span
                v-for="bar in 3"
                :key="bar"
                class="strength-bar"
                :class="{ 'is-lit': bar <= manualStrengthBars }"
              />
            </div>
            <p class="strength-hint">
              {{ manualStrength.hint }}
            </p>
          </div>

          <p v-if="codeError" id="code-error" class="field-error" role="alert">
            {{ codeError }}
          </p>
        </div>

        <p v-else-if="codeMode === 'generate'" class="generate-note">
          <ShieldCheck :size="15" :stroke-width="1.7" aria-hidden="true" />
          <span>
            {{ isEdit ? 'The current code stops working straight away, along with any open sessions.' : 'You’ll see the new code once after saving, with a button to copy it.' }}
          </span>
        </p>

        <p v-else class="generate-note">
          <ShieldCheck :size="15" :stroke-width="1.7" aria-hidden="true" />
          <span>The code you already shared keeps working. Leave this option selected unless you need a new one.</span>
        </p>
      </section>

      <section class="form-section">
        <div class="section-head">
          <div>
            <h2 class="section-title">
              The note
            </h2>
            <p class="section-copy">
              Write it the way you’d say it. Line breaks and paragraphs are kept exactly as you write them. Nothing is shortened.
            </p>
          </div>
        </div>

        <div>
          <div class="message-label-row">
            <label for="recipient-message" class="field-label">Appreciation message</label>
            <span class="message-count" :class="{ 'is-over': messageOverLimit }">
              {{ formatCount(message.length) }} / {{ formatCount(MESSAGE_MAX_LENGTH) }}
            </span>
          </div>
          <textarea
            id="recipient-message"
            ref="messageInput"
            v-model="message"
            class="textarea-field message-field"
            name="message"
            rows="13"
            placeholder="Dear Ada,&#10;&#10;I’ve been thinking about this year, and about the moments you were part of…"
            :aria-invalid="Boolean(messageError)"
            aria-describedby="recipient-message-error"
            @input="messageError = ''; clearFormError()"
          />
          <p v-if="messageError" id="recipient-message-error" class="field-error" role="alert">
            {{ messageError }}
          </p>
        </div>
      </section>

      <section class="form-section form-section--last">
        <div class="section-head">
          <div>
            <h2 class="section-title">
              Can they open it?
            </h2>
            <p class="section-copy">
              Active notes can be opened with their code at any time. Inactive notes stay saved here but are closed to the recipient.
            </p>
          </div>
        </div>

        <div class="active-row" :class="{ 'is-on': isActive }">
          <div>
            <p id="recipient-active-label" class="active-title">
              {{ isActive ? 'Active, ready to be opened' : 'Inactive, currently closed' }}
            </p>
            <p id="recipient-active-desc" class="active-desc">
              {{ isActive
                ? 'Their access code works and they can read, reply and return as often as they like.'
                : 'Their code won’t open the note, and any open session ends now. Reactivating later will let them back in.' }}
            </p>
          </div>
          <ToggleSwitch
            v-model="isActive"
            labelledby="recipient-active-label"
            describedby="recipient-active-desc"
          />
        </div>
      </section>

      <footer class="form-actions">
        <p class="form-actions-note">
          {{ isEdit ? 'Changes take effect the moment you save.' : 'You can change any of this later.' }}
        </p>
        <div class="form-actions-buttons">
          <button type="button" class="btn btn-secondary preview-btn" :disabled="saving" @click="openPreview">
            <Eye :size="16" :stroke-width="1.8" aria-hidden="true" />
            <span>Preview letter</span>
          </button>
          <NuxtLink v-if="cancelTo" :to="cancelTo" class="btn btn-secondary">
            Cancel
          </NuxtLink>
          <button type="submit" class="btn btn-gold" :disabled="saving">
            <LoaderCircle v-if="saving" :size="16" class="spin" aria-hidden="true" />
            <Save v-else :size="16" :stroke-width="1.8" aria-hidden="true" />
            <span>{{ saving ? 'Saving…' : (isEdit ? 'Save changes' : 'Create recipient') }}</span>
          </button>
        </div>
      </footer>
    </fieldset>
  </form>
</template>

<style scoped>
.recipient-form {
  overflow: hidden;
}

.form-fieldset {
  min-width: 0;
  margin: 0;
  padding: 0;
  border: 0;
}

.form-fieldset:disabled {
  cursor: wait;
}

.form-alert {
  margin: 1rem 1rem 0;
}

.form-section {
  padding: clamp(1.2rem, 3vw, 1.75rem) clamp(1.1rem, 3vw, 1.75rem);
  border-bottom: 1px solid var(--color-rule);
}

.form-section--last {
  border-bottom: 0;
}

.section-head {
  margin-bottom: 1.15rem;
}

.section-title {
  font-family: var(--font-display);
  font-size: 1.65rem;
  font-weight: 500;
  line-height: 1.15;
  color: #f2ecf3;
}

.section-copy {
  max-width: 42rem;
  margin-top: 0.3rem;
  font-family: var(--font-admin);
  font-size: 0.85rem;
  line-height: 1.65;
  color: #948da0;
}

.field-grid {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: 1.15rem;
}

.label-optional {
  margin-left: 0.35rem;
  color: #938c9e;
  font-family: var(--font-sans);
  font-size: 0.8125rem;
  font-weight: 400;
  letter-spacing: 0;
}

.image-preview {
  display: flex;
  align-items: center;
  gap: 0.8rem;
  margin-top: 0.8rem;
}

.image-preview-frame {
  display: flex;
  flex: 0 0 auto;
  align-items: center;
  justify-content: center;
  width: 4.1rem;
  height: 5.1rem;
  overflow: hidden;
  background: #0c0812;
  border: 1px solid rgb(241 233 220 / 22%);
  border-radius: 1px;
}

.image-preview-frame img {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.image-preview-failed {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 0.2rem;
  padding: 0.25rem;
  color: #b18b8b;
  font-family: var(--font-admin);
  font-size: 0.8125rem;
  line-height: 1.3;
  text-align: center;
}

.image-preview-caption {
  max-width: 22rem;
  font-family: var(--font-admin);
  font-size: 0.8125rem;
  line-height: 1.55;
  color: #8d8698;
}

.mode-options {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: 0.6rem;
}

.mode-option {
  position: relative;
  display: flex;
  align-items: flex-start;
  gap: 0.7rem;
  padding: 0.85rem 0.9rem;
  background: transparent;
  border: 1px solid var(--color-rule);
  border-radius: var(--radius-control);
  cursor: pointer;
  transition:
    background-color 0.18s ease,
    border-color 0.18s ease;
}

.mode-option:hover {
  border-color: rgb(214 180 106 / 40%);
}

.mode-option.is-selected {
  background: #1d1129;
  border-color: rgb(214 180 106 / 52%);
}

.mode-option:has(.mode-input:focus-visible) {
  outline: 2px solid var(--color-gold);
  outline-offset: 2px;
}

.mode-icon {
  display: inline-flex;
  flex: 0 0 auto;
  align-items: center;
  justify-content: center;
  width: 1.5rem;
  height: 1.5rem;
  margin-top: 0.05rem;
  color: #b9a8c9;
}

.mode-option.is-selected .mode-icon {
  color: var(--color-gold);
}

.mode-copy {
  display: flex;
  flex: 1;
  flex-direction: column;
  min-width: 0;
  gap: 0.12rem;
}

.mode-title {
  color: #ede6ef;
  font-family: var(--font-admin);
  font-size: 0.8125rem;
  font-weight: 500;
  line-height: 1.4;
}

.mode-desc {
  color: #8d8698;
  font-family: var(--font-admin);
  font-size: 0.8125rem;
  line-height: 1.45;
}

.mode-check {
  position: relative;
  flex: 0 0 auto;
  width: 1.05rem;
  height: 1.05rem;
  margin-top: 0.12rem;
  border: 1px solid rgb(244 238 232 / 22%);
  border-radius: 1px;
}

.mode-option.is-selected .mode-check {
  border-color: rgb(214 180 106 / 68%);
}

.mode-option.is-selected .mode-check::after {
  position: absolute;
  inset: 0.22rem;
  background: var(--color-gold);
  border-radius: 0;
  content: "";
}

.manual-code-block {
  margin-top: 1rem;
  padding: 0;
}

.code-input-wrap {
  position: relative;
}

.code-input-icon {
  position: absolute;
  top: 50%;
  left: 1rem;
  z-index: 1;
  color: #9e8ab6;
  transform: translateY(-50%);
  pointer-events: none;
}

.code-input {
  padding-left: 2.75rem;
  font-family: var(--font-admin);
  letter-spacing: 0.015em;
}

.strength {
  margin-top: 0.7rem;
  padding: 0.7rem 0.8rem;
  background: rgb(241 233 220 / 2.5%);
  border: 1px solid var(--color-rule);
  border-radius: var(--radius-control);
}

.strength-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 0.75rem;
  font-family: var(--font-admin);
  font-size: 0.8125rem;
  line-height: 1.45;
}

.strength-caption {
  color: #8c8597;
}

.strength-label {
  font-weight: 600;
}

.strength--weak .strength-label {
  color: #e9a58f;
}

.strength--fair .strength-label {
  color: #dcc18a;
}

.strength--strong .strength-label {
  color: #a6d6b5;
}

.strength-bars {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 0.3rem;
  margin-top: 0.45rem;
}

.strength-bar {
  height: 3px;
  background: rgb(255 255 255 / 8%);
  border-radius: 0;
  transition: background-color 0.25s ease;
}

.strength--weak .strength-bar.is-lit {
  background: #cf7e69;
}

.strength--fair .strength-bar.is-lit {
  background: #cdb178;
}

.strength--strong .strength-bar.is-lit {
  background: #8fc8a2;
}

.strength-hint {
  margin-top: 0.5rem;
  color: #8c8597;
  font-family: var(--font-admin);
  font-size: 0.8125rem;
  line-height: 1.55;
}

.generate-note {
  display: flex;
  align-items: flex-start;
  gap: 0.5rem;
  margin-top: 0.9rem;
  color: #8f889a;
  font-family: var(--font-admin);
  font-size: 0.8125rem;
  line-height: 1.55;
}

.generate-note svg {
  flex: 0 0 auto;
  margin-top: 0.1rem;
  color: #bba77d;
}

.message-label-row {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 1rem;
  margin-bottom: 0.5rem;
}

.message-label-row .field-label {
  margin-bottom: 0;
}

.message-count {
  flex: 0 0 auto;
  color: #7f788a;
  font-family: var(--font-admin);
  font-size: 0.8125rem;
  font-variant-numeric: tabular-nums;
}

.message-count.is-over {
  color: #eda58f;
}

.message-field {
  min-height: 18rem;
  padding: 1rem 1.05rem;
  font-family: var(--font-display);
  font-size: 1.14rem;
  line-height: 1.68;
  color: #f0eae3;
}

.active-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 1.25rem;
  padding: 0.9rem 0.95rem;
  background: transparent;
  border: 1px solid var(--color-rule);
  border-radius: var(--radius-control);
}

.active-row.is-on {
  background: #1a1024;
  border-color: rgb(214 180 106 / 20%);
}

.active-title {
  color: #e9e2ed;
  font-family: var(--font-admin);
  font-size: 0.82rem;
  font-weight: 500;
  line-height: 1.45;
}

.active-desc {
  max-width: 34rem;
  margin-top: 0.2rem;
  color: #8c8597;
  font-family: var(--font-admin);
  font-size: 0.8125rem;
  line-height: 1.55;
}

.form-actions {
  display: flex;
  flex-direction: column;
  gap: 0.9rem;
  padding: 1.1rem clamp(1.1rem, 3vw, 1.75rem) 1.2rem;
  background: rgb(9 9 9 / 34%);
  border-top: 1px solid rgb(244 238 232 / 6.5%);
}

.form-actions-note {
  color: #7f788a;
  font-family: var(--font-admin);
  font-size: 0.8125rem;
  line-height: 1.5;
}

.form-actions-buttons {
  display: flex;
  flex-wrap: wrap;
  gap: 0.6rem;
}

.form-actions-buttons .btn {
  flex: 1 1 auto;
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
  .mode-options {
    grid-template-columns: repeat(auto-fit, minmax(10.5rem, 1fr));
  }

  .form-actions {
    flex-direction: row;
    align-items: center;
    justify-content: space-between;
  }

  .form-actions-buttons {
    flex: 0 0 auto;
  }

  .form-actions-buttons .btn {
    flex: 0 0 auto;
  }
}

@media (min-width: 900px) {
  .field-grid {
    grid-template-columns: minmax(0, 0.85fr) minmax(0, 1.15fr);
    gap: 1.25rem;
  }
}
</style>
