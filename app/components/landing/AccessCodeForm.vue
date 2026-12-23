<script setup lang="ts">
import { ArrowRight, CircleAlert, KeyRound, LoaderCircle } from '@lucide/vue'
import { accessCodeSchema } from '#shared/schemas'
import { toApiRequestError } from '~/utils/api'

const code = ref('')
const fieldError = ref('')
const formError = ref('')
const submitting = ref(false)
const inputRef = ref<HTMLInputElement | null>(null)
const { request } = useApi()

watch(code, () => {
  fieldError.value = ''
  formError.value = ''
})

async function submit() {
  if (submitting.value) {
    return
  }

  fieldError.value = ''
  formError.value = ''

  const parsed = accessCodeSchema.safeParse(code.value)
  if (!parsed.success) {
    fieldError.value = parsed.error.issues[0]?.message ?? 'Enter your access code.'
    inputRef.value?.focus()
    return
  }

  submitting.value = true
  try {
    await request<{ validated: true }>('/api/public/validate-code', {
      method: 'POST',
      body: { accessCode: parsed.data },
    })
    await navigateTo('/appreciation')
  }
  catch (error) {
    const apiError = toApiRequestError(error)
    if (apiError.statusCode === 422 && apiError.fieldError('accessCode')) {
      fieldError.value = apiError.fieldError('accessCode') ?? apiError.message
    }
    else {
      formError.value = apiError.message
    }
    inputRef.value?.focus()
  }
  finally {
    submitting.value = false
  }
}
</script>

<template>
  <form class="access-card" novalidate :aria-busy="submitting" @submit.prevent="submit">
    <label for="access-code" class="field-label access-label">Your personal access code</label>

    <div class="access-control" :class="{ 'has-error': Boolean(fieldError || formError) }">
      <div class="access-input-wrap">
        <KeyRound class="access-input-icon" :size="18" :stroke-width="1.6" aria-hidden="true" />
        <input
          id="access-code"
          ref="inputRef"
          v-model="code"
          class="access-input"
          type="text"
          name="accessCode"
          placeholder="Enter your access code"
          autocomplete="off"
          autocapitalize="none"
          autocorrect="off"
          spellcheck="false"
          enterkeyhint="go"
          :maxlength="512"
          :aria-invalid="Boolean(fieldError || formError)"
          aria-describedby="access-code-hint access-code-error"
        >
      </div>

      <button type="submit" class="btn btn-gold btn-lg access-submit" :disabled="submitting">
        <LoaderCircle v-if="submitting" :size="18" class="spin" aria-hidden="true" />
        <span>{{ submitting ? 'Opening your letter…' : 'Open my letter' }}</span>
        <ArrowRight v-if="!submitting" :size="17" :stroke-width="1.8" aria-hidden="true" />
      </button>
    </div>

    <p id="access-code-hint" class="access-hint">
      Capitalisation doesn’t matter. Enter it just as you received it.
    </p>

    <p v-if="fieldError || formError" id="access-code-error" class="access-error" role="alert">
      <CircleAlert :size="15" :stroke-width="1.8" aria-hidden="true" />
      <span>{{ fieldError || formError }}</span>
    </p>
  </form>
</template>

<style scoped>
.access-card {
  position: relative;
  width: 100%;
  max-width: 39rem;
  padding: 1.15rem 1.15rem 1.05rem;
  background: #0f0a15;
  border: 1px solid var(--color-rule);
  border-radius: var(--radius-sheet);
}

.access-card::before {
  position: absolute;
  top: -1px;
  left: 1.15rem;
  width: 2.5rem;
  height: 1px;
  background: var(--color-gold);
  content: "";
}

.access-label {
  margin-bottom: 0.65rem;
}

.access-control {
  display: flex;
  flex-direction: column;
  gap: 0.55rem;
}

.access-input-wrap {
  position: relative;
  flex: 1;
  min-width: 0;
}

.access-input-icon {
  position: absolute;
  top: 50%;
  left: 0.95rem;
  z-index: 1;
  color: #a895bb;
  transform: translateY(-50%);
  pointer-events: none;
}

.access-input {
  display: block;
  width: 100%;
  height: 3rem;
  padding: 0 0.9rem 0 2.65rem;
  color: var(--color-ivory);
  background: #08060c;
  border: 1px solid rgb(241 233 220 / 18%);
  border-radius: var(--radius-control);
  font-family: var(--font-sans);
  font-size: 1rem;
  letter-spacing: 0.005em;
  transition:
    border-color 0.18s ease,
    background-color 0.18s ease,
    box-shadow 0.18s ease;
}

.access-input::placeholder {
  color: #7d7487;
  opacity: 1;
}

.access-input:hover {
  border-color: rgb(214 180 106 / 40%);
}

.access-input:focus {
  outline: none;
  background: #0b0711;
  border-color: rgb(214 180 106 / 72%);
  box-shadow: inset 0 0 0 1px rgb(214 180 106 / 16%);
}

.access-control.has-error .access-input {
  border-color: rgb(217 128 122 / 62%);
}

.access-submit {
  flex: 0 0 auto;
  min-height: 3rem;
  padding-inline: 1.2rem;
}

.access-hint {
  margin-top: 0.65rem;
  font-size: 0.8125rem;
  line-height: 1.5;
  color: #9c94a6;
}

.access-error {
  display: flex;
  align-items: flex-start;
  gap: 0.45rem;
  margin-top: 0.55rem;
  padding: 0.55rem 0.7rem;
  color: #f1c4bf;
  background: rgb(180 65 61 / 10%);
  border: 1px solid rgb(217 128 122 / 24%);
  border-left: 2px solid var(--color-danger);
  border-radius: var(--radius-control);
  font-size: 0.8125rem;
  line-height: 1.5;
}

.access-error svg {
  flex: 0 0 auto;
  margin-top: 0.18rem;
}

.spin {
  animation: spin 0.9s linear infinite;
}

@keyframes spin {
  to {
    transform: rotate(360deg);
  }
}

@media (min-width: 600px) {
  .access-card {
    padding: 1.25rem 1.35rem 1.05rem;
  }

  .access-control {
    flex-direction: row;
    align-items: center;
    gap: 0.55rem;
  }
}
</style>
