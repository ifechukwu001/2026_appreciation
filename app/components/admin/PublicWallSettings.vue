<script setup lang="ts">
import {
  CircleAlert,
  CircleCheck,
  Info,
  LoaderCircle,
  RotateCcw,
  Save,
  Star,
} from '@lucide/vue'
import { DEFAULT_WALL_SETTINGS, WALL_LIMITS } from '#shared/constants'
import { wallSettingsSchema } from '#shared/schemas'
import type { WallSettings } from '#shared/types'
import ToggleSwitch from '~/components/admin/ToggleSwitch.vue'
import { toApiRequestError } from '~/utils/api'

const { request } = useApi()

const draft = ref<WallSettings>({ ...DEFAULT_WALL_SETTINGS })
const saved = ref<WallSettings>({ ...DEFAULT_WALL_SETTINGS })

const loading = ref(true)
const loadingError = ref('')
const saving = ref(false)
const formError = ref('')
const successMessage = ref('')
const fieldErrors = ref<Record<string, string>>({})

const visibleInput = ref<HTMLInputElement | null>(null)
const featuredInput = ref<HTMLInputElement | null>(null)

const dirty = computed(() => JSON.stringify(draft.value) !== JSON.stringify(saved.value))

const summary = computed(() => {
  const value = draft.value
  if (!value.publicWallEnabled) {
    return 'The wall is off. Visitors see only the hero and closing note.'
  }

  const bubbles = value.bubblesEnabled
    ? `${value.maxVisibleBubbles} ${value.maxVisibleBubbles === 1 ? 'bubble' : 'bubbles'} (up to ${Math.min(Number(value.maxFeaturedBubbles) || 0, Number(value.maxVisibleBubbles) || 0)} featured)`
    : 'No bubbles'
  const cards = value.featuredCardsEnabled ? 'Featured cards on' : 'Featured cards off'
  const initials = value.displayInitials ? 'Initials on cards and previews' : 'Cards and previews stay anonymous'

  return `${bubbles} · ${cards} · ${initials}${value.reducedEffects ? ' · Reduced effects' : ''}`
})

const saveLabel = computed(() => {
  if (saving.value) {
    return 'Saving…'
  }
  if (dirty.value) {
    return 'Save settings'
  }
  if (saved.value.publicWallEnabled !== undefined) {
    return 'All changes saved'
  }
  return 'Save settings'
})

watch(draft, () => {
  successMessage.value = ''
  formError.value = ''
  if (Object.keys(fieldErrors.value).length > 0) {
    fieldErrors.value = {}
  }
}, { deep: true, flush: 'sync' })

function focusFirstInvalidField() {
  nextTick(() => {
    if (fieldErrors.value.maxVisibleBubbles) {
      visibleInput.value?.focus()
    }
    else if (fieldErrors.value.maxFeaturedBubbles) {
      featuredInput.value?.focus()
    }
  })
}

async function loadSettings() {
  loading.value = true
  loadingError.value = ''

  try {
    const settings = await request<WallSettings>('/api/admin/settings')
    draft.value = { ...settings }
    saved.value = { ...settings }
    fieldErrors.value = {}
  }
  catch (cause) {
    loadingError.value = toApiRequestError(cause).message
  }
  finally {
    loading.value = false
  }
}

async function saveSettings() {
  if (saving.value) {
    return
  }

  const parsed = wallSettingsSchema.safeParse(draft.value)
  if (!parsed.success) {
    const errors: Record<string, string> = {}
    for (const issue of parsed.error.issues) {
      const key = issue.path.join('.') || 'form'
      if (!errors[key]) {
        errors[key] = issue.message
      }
    }
    fieldErrors.value = errors
    formError.value = errors.maxFeaturedBubbles || errors.maxVisibleBubbles ? '' : (errors.form ?? 'Please check the settings below.')
    focusFirstInvalidField()
    return
  }

  saving.value = true
  formError.value = ''
  fieldErrors.value = {}

  try {
    const updated = await request<WallSettings>('/api/admin/settings', {
      method: 'PATCH',
      body: parsed.data,
    })

    draft.value = { ...updated }
    saved.value = { ...updated }
    fieldErrors.value = {}
    formError.value = ''
    successMessage.value = 'Saved. Your public page is already using these settings.'
  }
  catch (cause) {
    const apiError = toApiRequestError(cause)
    const mapped: Record<string, string> = {}
    for (const [field, messages] of Object.entries(apiError.fieldErrors)) {
      if (messages[0]) {
        mapped[field] = messages[0]
      }
    }
    fieldErrors.value = mapped

    if (mapped.maxVisibleBubbles || mapped.maxFeaturedBubbles) {
      formError.value = ''
      focusFirstInvalidField()
    }
    else {
      formError.value = apiError.message
    }
  }
  finally {
    saving.value = false
  }
}

onMounted(loadSettings)
</script>

<template>
  <div class="wall-settings">
    <div v-if="loading" class="settings-loading" aria-hidden="true">
      <div class="skeleton settings-skeleton settings-skeleton--tall" />
      <div class="skeleton settings-skeleton settings-skeleton--tall" />
      <div class="skeleton settings-skeleton settings-skeleton--short" />
      <p class="sr-only" role="status">
        Loading public wall settings…
      </p>
    </div>

    <section v-else-if="loadingError" class="admin-panel settings-error" role="alert">
      <span class="settings-error-icon" aria-hidden="true">
        <CircleAlert :size="23" :stroke-width="1.6" />
      </span>
      <h2 class="settings-error-title">
        We couldn’t load the wall settings.
      </h2>
      <p class="settings-error-copy">
        {{ loadingError }}
      </p>
      <button type="button" class="btn btn-secondary" @click="loadSettings">
        <RotateCcw :size="15" :stroke-width="1.8" aria-hidden="true" />
        Try again
      </button>
    </section>

    <form v-else class="settings-form" novalidate @submit.prevent="saveSettings">
      <div v-if="successMessage" class="alert alert-success settings-alert" role="status">
        <CircleCheck :size="17" :stroke-width="1.8" aria-hidden="true" />
        <span>
          {{ successMessage }}
          <a href="/" target="_blank" rel="noopener" class="settings-inline-link">See it live</a>
        </span>
      </div>

      <div v-if="formError" class="alert alert-error settings-alert" role="alert">
        <CircleAlert :size="17" :stroke-width="1.8" aria-hidden="true" />
        <span>{{ formError }}</span>
      </div>

      <fieldset class="settings-fieldset" :disabled="saving">
        <section class="settings-card admin-panel" aria-labelledby="wall-card-title">
          <header class="settings-card-head">
            <div>
              <h2 id="wall-card-title" class="settings-card-title">
                The public wall
              </h2>
              <p class="settings-card-copy">
                The main switch for the public appreciation wall on your landing page.
              </p>
            </div>
          </header>

          <div class="setting-row">
            <div class="setting-text">
              <p id="setting-wall-label" class="setting-title">
                {{ draft.publicWallEnabled ? 'The wall is on' : 'The wall is off' }}
              </p>
              <p id="setting-wall-desc" class="setting-desc">
                When on, visitors to the landing page can see floating initials and any replies you’ve featured. When off, those sections disappear and public API responses stay empty. The hero and closing note remain.
              </p>
            </div>
            <ToggleSwitch
              v-model="draft.publicWallEnabled"
              labelledby="setting-wall-label"
              describedby="setting-wall-desc"
            />
          </div>

          <p class="settings-summary">
            <Info :size="14" :stroke-width="1.7" aria-hidden="true" />
            <span>{{ summary }}</span>
          </p>
        </section>

        <section class="settings-card admin-panel" aria-labelledby="wall-content-title">
          <header class="settings-card-head">
            <div>
              <h2 id="wall-content-title" class="settings-card-title">
                What visitors see
              </h2>
              <p class="settings-card-copy">
                Choose which parts of the wall appear and how much of each person’s identity is shown.
              </p>
            </div>
          </header>

          <p v-if="!draft.publicWallEnabled" class="settings-paused">
            <Info :size="14" :stroke-width="1.7" aria-hidden="true" />
            The public wall is off. These choices are saved for when you turn it back on.
          </p>

          <div class="setting-row">
            <div class="setting-text">
              <p id="setting-bubbles-label" class="setting-title">
                Floating bubbles
              </p>
              <p id="setting-bubbles-desc" class="setting-desc">
                Initials drift beside the hero as a quiet constellation of the people who received a note. Featured bubbles carry a small gold mark and open their shared reply on hover or tap.
              </p>
            </div>
            <ToggleSwitch
              v-model="draft.bubblesEnabled"
              labelledby="setting-bubbles-label"
              describedby="setting-bubbles-desc"
            />
          </div>

          <div class="setting-row">
            <div class="setting-text">
              <p id="setting-cards-label" class="setting-title">
                Featured response cards
              </p>
              <p id="setting-cards-desc" class="setting-desc">
                Show “A little love, returned.” below the hero, with up to six replies you’ve explicitly featured. Replies without public consent never appear.
              </p>
            </div>
            <ToggleSwitch
              v-model="draft.featuredCardsEnabled"
              labelledby="setting-cards-label"
              describedby="setting-cards-desc"
            />
          </div>

          <div class="setting-row">
            <div class="setting-text">
              <p id="setting-initials-label" class="setting-title">
                Display initials on cards and previews
              </p>
              <p id="setting-initials-desc" class="setting-desc">
                Floating bubbles always show initials. Turn this off and featured cards and bubble previews will omit initials, using a neutral marker and “From a friend” instead.
              </p>
            </div>
            <ToggleSwitch
              v-model="draft.displayInitials"
              labelledby="setting-initials-label"
              describedby="setting-initials-desc"
            />
          </div>

          <div class="limits-block">
            <div class="limits-head">
              <h3 class="limits-title">
                Bubble limits
              </h3>
              <p class="limits-copy">
                Keep the field calm and quick to draw. Featured bubbles are placed first, then ordinary initials fill any remaining places.
              </p>
            </div>

            <div class="limits-grid">
              <div>
                <label for="max-visible-bubbles" class="field-label">Maximum visible bubbles</label>
                <input
                  id="max-visible-bubbles"
                  ref="visibleInput"
                  v-model.number="draft.maxVisibleBubbles"
                  class="input-field limit-input"
                  type="number"
                  name="maxVisibleBubbles"
                  inputmode="numeric"
                  :min="WALL_LIMITS.maxVisibleBubbles.min"
                  :max="WALL_LIMITS.maxVisibleBubbles.max"
                  step="1"
                  :aria-invalid="Boolean(fieldErrors.maxVisibleBubbles)"
                  aria-describedby="max-visible-hint max-visible-error"
                >
                <p id="max-visible-hint" class="field-hint">
                  Total bubbles at once, featured included. Between {{ WALL_LIMITS.maxVisibleBubbles.min }} and {{ WALL_LIMITS.maxVisibleBubbles.max }}.
                </p>
                <p v-if="fieldErrors.maxVisibleBubbles" id="max-visible-error" class="field-error" role="alert">
                  {{ fieldErrors.maxVisibleBubbles }}
                </p>
              </div>

              <div>
                <label for="max-featured-bubbles" class="field-label">Maximum featured bubbles</label>
                <input
                  id="max-featured-bubbles"
                  ref="featuredInput"
                  v-model.number="draft.maxFeaturedBubbles"
                  class="input-field limit-input"
                  type="number"
                  name="maxFeaturedBubbles"
                  inputmode="numeric"
                  :min="WALL_LIMITS.maxFeaturedBubbles.min"
                  :max="WALL_LIMITS.maxFeaturedBubbles.max"
                  step="1"
                  :aria-invalid="Boolean(fieldErrors.maxFeaturedBubbles)"
                  aria-describedby="max-featured-hint max-featured-error"
                >
                <p id="max-featured-hint" class="field-hint">
                  Bubbles with a gold mark and a reply preview. Between {{ WALL_LIMITS.maxFeaturedBubbles.min }} and {{ WALL_LIMITS.maxFeaturedBubbles.max }}, and never more than the total above.
                </p>
                <p v-if="fieldErrors.maxFeaturedBubbles" id="max-featured-error" class="field-error" role="alert">
                  {{ fieldErrors.maxFeaturedBubbles }}
                </p>
              </div>
            </div>
          </div>
        </section>

        <section class="settings-card admin-panel" aria-labelledby="wall-motion-title">
          <header class="settings-card-head">
            <div>
              <h2 id="wall-motion-title" class="settings-card-title">
                Motion &amp; comfort
              </h2>
              <p class="settings-card-copy">
                How much movement the public page uses. The experience must stay effortless to read either way.
              </p>
            </div>
          </header>

          <div class="setting-row">
            <div class="setting-text">
              <p id="setting-motion-label" class="setting-title">
                Bubble animations
              </p>
              <p id="setting-motion-desc" class="setting-desc">
                Let bubbles drift and breathe gently. When off, bubbles stay in place and still open shared replies. Motion always pauses while a featured bubble is hovered or open.
              </p>
            </div>
            <ToggleSwitch
              v-model="draft.bubbleAnimationsEnabled"
              labelledby="setting-motion-label"
              describedby="setting-motion-desc"
            />
          </div>

          <div class="setting-row">
            <div class="setting-text">
              <p id="setting-calm-label" class="setting-title">
                Reduced visual effects
              </p>
              <p id="setting-calm-desc" class="setting-desc">
                A calmer public page: stops bubble drift and ornamental motion across the hero, cards and closing note, regardless of the animation switch above. Visitors who ask their device to reduce motion always receive the calm version, even when this is off.
              </p>
            </div>
            <ToggleSwitch
              v-model="draft.reducedEffects"
              labelledby="setting-calm-label"
              describedby="setting-calm-desc"
            />
          </div>
        </section>

        <footer class="settings-save">
          <p class="settings-save-note">
            Saved to the database and applied on the next page load, with no redeploy needed. Visitors with an open page see the change when they refresh.
          </p>
          <button type="submit" class="btn btn-gold settings-save-btn" :disabled="!dirty || saving">
            <LoaderCircle v-if="saving" :size="16" class="spin" aria-hidden="true" />
            <Save v-else-if="dirty" :size="16" :stroke-width="1.8" aria-hidden="true" />
            <Star v-else :size="14" fill="currentColor" :stroke-width="1.6" aria-hidden="true" />
            <span>{{ saveLabel }}</span>
          </button>
        </footer>
      </fieldset>
    </form>
  </div>
</template>

<style scoped>
.wall-settings {
  max-width: 54rem;
}

.settings-loading,
.settings-form {
  display: flex;
  flex-direction: column;
  gap: 1rem;
}

.settings-skeleton {
  border-radius: 2px;
}

.settings-skeleton--tall {
  height: 13rem;
}

.settings-skeleton--short {
  height: 5rem;
}

.settings-error {
  display: flex;
  flex-direction: column;
  align-items: center;
  padding: 2.7rem 1.25rem;
  text-align: center;
}

.settings-error-icon {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  margin-bottom: 0.85rem;
  color: #d59a8c;
}

.settings-error-title {
  font-family: var(--font-display);
  font-size: 1.8rem;
  font-weight: 500;
  color: #f2ecf3;
}

.settings-error-copy {
  max-width: 26rem;
  margin: 0.4rem 0 1.15rem;
  color: #918a9d;
  font-size: 0.82rem;
  line-height: 1.65;
}

.settings-alert {
  align-items: center;
}

.settings-inline-link {
  margin-left: 0.35rem;
  color: #f2dba9;
  font-weight: 500;
  text-underline-offset: 3px;
}

.settings-fieldset {
  display: flex;
  flex-direction: column;
  gap: 1rem;
  min-width: 0;
  margin: 0;
  padding: 0;
  border: 0;
}

.settings-card {
  padding: clamp(1.05rem, 2.6vw, 1.45rem);
}

.settings-card-head {
  display: flex;
  align-items: flex-start;
  gap: 0.75rem;
  padding-bottom: 1rem;
}

.settings-card-title {
  font-family: var(--font-display);
  font-size: 1.62rem;
  font-weight: 500;
  line-height: 1.1;
  color: #f3edf4;
}

.settings-card-copy {
  max-width: 36rem;
  margin-top: 0.3rem;
  font-size: 0.8125rem;
  line-height: 1.6;
  color: #8f889a;
}

.setting-row {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 1.25rem;
  padding: 1rem 0;
  border-top: 1px solid var(--color-rule);
}

.setting-row:last-of-type {
  padding-bottom: 0.4rem;
}

.setting-text {
  min-width: 0;
}

.setting-title {
  color: #ebe4ee;
  font-size: 0.84rem;
  font-weight: 500;
  line-height: 1.45;
}

.setting-desc {
  max-width: 35rem;
  margin-top: 0.25rem;
  color: #8e8799;
  font-size: 0.8125rem;
  line-height: 1.65;
}

.settings-summary {
  display: flex;
  align-items: flex-start;
  gap: 0.5rem;
  margin-top: 0.95rem;
  padding: 0.7rem 0.8rem;
  color: #cbb8e2;
  background: transparent;
  border: 1px solid rgb(168 121 212 / 26%);
  border-radius: var(--radius-control);
  font-family: var(--font-admin);
  font-size: 0.8125rem;
  line-height: 1.6;
}

.settings-summary svg {
  flex: 0 0 auto;
  margin-top: 0.15rem;
  color: #b59bd4;
}

.settings-paused {
  display: flex;
  align-items: flex-start;
  gap: 0.5rem;
  margin-bottom: 0.25rem;
  padding: 0.7rem 0.8rem;
  color: #b5adbd;
  background: transparent;
  border: 1px solid var(--color-rule);
  border-radius: var(--radius-control);
  font-size: 0.8125rem;
  line-height: 1.6;
}

.settings-paused svg {
  flex: 0 0 auto;
  margin-top: 0.15rem;
  color: #978fa2;
}

.limits-block {
  margin-top: 0.65rem;
  padding-top: 1rem;
  border-top: 1px solid var(--color-rule);
}

.limits-title {
  font-family: var(--font-admin);
  font-size: 0.82rem;
  font-weight: 500;
  color: #ebe4ee;
}

.limits-copy {
  max-width: 35rem;
  margin-top: 0.2rem;
  color: #8e8799;
  font-size: 0.8125rem;
  line-height: 1.62;
}

.limits-grid {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: 1rem;
  margin-top: 0.95rem;
}

.limit-input {
  max-width: 9rem;
  font-family: var(--font-admin);
  font-variant-numeric: tabular-nums;
}

.settings-save {
  display: flex;
  flex-direction: column;
  gap: 0.85rem;
  padding: 1rem 0.15rem 0.25rem;
}

.settings-save-note {
  max-width: 36rem;
  color: #7f788a;
  font-size: 0.8125rem;
  line-height: 1.6;
}

.settings-save-btn {
  align-self: flex-start;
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
  .limits-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 1.25rem;
  }

  .settings-save {
    flex-direction: row;
    align-items: center;
    justify-content: space-between;
    gap: 1.5rem;
  }

  .settings-save-btn {
    flex: 0 0 auto;
  }
}
</style>
