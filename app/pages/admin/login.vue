<script setup lang="ts">
import {
  ArrowLeft,
  ArrowRight,
  CircleAlert,
  Eye,
  EyeOff,
  LoaderCircle,
  LockKeyhole,
  Mail,
} from '@lucide/vue'
import type { AdminSession } from '#shared/types'
import { OWNER_NAME } from '#shared/constants'
import { adminLoginSchema } from '#shared/schemas'
import { toApiRequestError } from '~/utils/api'

definePageMeta({
  layout: false,
})

useHead({
  title: 'Admin sign in',
})

useSeoMeta({
  robots: 'noindex, nofollow',
  description: 'Private administration sign in.',
})

const adminSession = useState<AdminSession | null>('admin-session', () => null)
const { request } = useApi()

const email = ref('')
const password = ref('')
const showPassword = ref(false)
const submitting = ref(false)
const formError = ref('')
const emailError = ref('')
const passwordError = ref('')

watch([email, password], () => {
  emailError.value = ''
  passwordError.value = ''
  formError.value = ''
})

async function submit() {
  if (submitting.value) {
    return
  }

  emailError.value = ''
  passwordError.value = ''
  formError.value = ''

  const parsed = adminLoginSchema.safeParse({ email: email.value, password: password.value })
  if (!parsed.success) {
    for (const issue of parsed.error.issues) {
      if (issue.path[0] === 'email') {
        emailError.value = issue.message
      }
      else if (issue.path[0] === 'password') {
        passwordError.value = issue.message
      }
    }
    return
  }

  submitting.value = true
  try {
    const result = await request<{ admin: AdminSession }>('/api/admin/auth/login', {
      method: 'POST',
      body: parsed.data,
    })
    adminSession.value = result.admin
    await navigateTo('/admin')
  }
  catch (error) {
    const apiError = toApiRequestError(error)
    if (apiError.fieldError('email')) {
      emailError.value = apiError.fieldError('email') ?? ''
    }
    if (apiError.fieldError('password')) {
      passwordError.value = apiError.fieldError('password') ?? ''
    }
    if (!emailError.value && !passwordError.value) {
      formError.value = apiError.message
    }
  }
  finally {
    submitting.value = false
  }
}
</script>

<template>
  <main class="login-page">
    <div class="login-shell">
      <section class="login-story" aria-labelledby="login-story-title">
        <NuxtLink to="/" class="login-brand" aria-label="2026 Appreciation public page">
          <span class="login-brand-stamp" aria-hidden="true">A</span>
          <span class="login-brand-word">
            <span class="login-brand-year">2026</span>
            <span class="login-brand-name">Appreciation</span>
          </span>
        </NuxtLink>

        <div class="login-story-body">
          <h1 id="login-story-title" class="login-story-title">
            Behind every note is someone worth thanking.
          </h1>
          <p class="login-story-copy">
            Sign in to write, refine and share the appreciation you’ve been saving for the people who made 2026.
          </p>

          <ul class="login-points">
            <li>Recipient notes stay private until you open the wall.</li>
            <li>Replies are only ever shown with explicit permission.</li>
          </ul>
        </div>

        <p class="login-story-foot">
          {{ OWNER_NAME }} · 2026 Appreciation
        </p>
      </section>

      <section class="login-panel" aria-labelledby="login-title">
        <div class="login-card">
          <div class="login-card-head">
            <h2 id="login-title" class="login-title">
              Welcome back
            </h2>
            <p class="login-sub">
              Sign in to the admin studio.
            </p>
          </div>

          <form class="login-form" novalidate @submit.prevent="submit">
            <div>
              <label for="admin-email" class="field-label">Email address</label>
              <div class="login-input-wrap">
                <Mail class="login-input-icon" :size="17" :stroke-width="1.6" aria-hidden="true" />
                <input
                  id="admin-email"
                  v-model="email"
                  class="input-field login-input"
                  type="email"
                  name="email"
                  autocomplete="username"
                  placeholder="you@example.com"
                  :aria-invalid="Boolean(emailError || formError)"
                  aria-describedby="admin-email-error"
                  required
                >
              </div>
              <p v-if="emailError" id="admin-email-error" class="field-error">
                {{ emailError }}
              </p>
            </div>

            <div>
              <label for="admin-password" class="field-label">Password</label>
              <div class="login-input-wrap">
                <LockKeyhole class="login-input-icon" :size="17" :stroke-width="1.6" aria-hidden="true" />
                <input
                  id="admin-password"
                  v-model="password"
                  class="input-field login-input login-input--password"
                  :type="showPassword ? 'text' : 'password'"
                  name="password"
                  autocomplete="current-password"
                  placeholder="Enter your password"
                  :aria-invalid="Boolean(passwordError || formError)"
                  aria-describedby="admin-password-error"
                  required
                >
                <button
                  type="button"
                  class="login-reveal"
                  :aria-label="showPassword ? 'Hide password' : 'Show password'"
                  :aria-pressed="showPassword"
                  @click="showPassword = !showPassword"
                >
                  <EyeOff v-if="showPassword" :size="17" :stroke-width="1.6" aria-hidden="true" />
                  <Eye v-else :size="17" :stroke-width="1.6" aria-hidden="true" />
                </button>
              </div>
              <p v-if="passwordError" id="admin-password-error" class="field-error">
                {{ passwordError }}
              </p>
            </div>

            <p v-if="formError" class="alert alert-error" role="alert">
              <CircleAlert :size="16" :stroke-width="1.8" aria-hidden="true" />
              <span>{{ formError }}</span>
            </p>

            <button type="submit" class="btn btn-primary btn-lg login-submit" :disabled="submitting">
              <LoaderCircle v-if="submitting" :size="18" class="spin" aria-hidden="true" />
              <span>{{ submitting ? 'Signing in…' : 'Sign in' }}</span>
              <ArrowRight v-if="!submitting" :size="17" :stroke-width="1.8" aria-hidden="true" />
            </button>
          </form>

          <NuxtLink to="/" class="login-back">
            <ArrowLeft :size="14" :stroke-width="1.8" aria-hidden="true" />
            Back to the public page
          </NuxtLink>
        </div>
      </section>
    </div>
  </main>
</template>

<style scoped>
.login-page {
  min-height: 100vh;
  background: var(--color-background);
  color: var(--color-ivory);
}

.login-shell {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  min-height: 100vh;
}

.login-story {
  display: flex;
  flex-direction: column;
  gap: 1rem;
  padding: 1.5rem clamp(1.25rem, 5vw, 3.25rem) 0.5rem;
  background: var(--color-background);
}

.login-brand {
  display: inline-flex;
  align-items: center;
  align-self: flex-start;
  gap: 0.65rem;
  color: var(--color-ivory);
  text-decoration: none;
}

.login-brand-stamp {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 2.05rem;
  height: 2.05rem;
  color: var(--color-gold);
  border: 1px solid var(--color-rule-gold);
  border-radius: 1px;
  font-family: var(--font-display);
  font-size: 1.25rem;
  font-weight: 500;
  line-height: 1;
}

.login-brand-word {
  display: inline-flex;
  align-items: baseline;
  gap: 0.5rem;
}

.login-brand-year {
  color: #b7aebf;
  font-family: var(--font-sans);
  font-size: 0.8125rem;
  font-weight: 500;
  letter-spacing: 0.08em;
}

.login-brand-name {
  color: var(--color-ivory);
  font-family: var(--font-display);
  font-size: 1.35rem;
  font-weight: 500;
  line-height: 1;
}

.login-story-body {
  flex: 1;
  display: flex;
  flex-direction: column;
  justify-content: center;
  max-width: 35rem;
  padding-block: 0.9rem 0.25rem;
}

.login-story-title {
  font-family: var(--font-display);
  font-size: clamp(2.35rem, 7.8vw, 3rem);
  font-weight: 500;
  line-height: 0.98;
  letter-spacing: -0.025em;
  color: var(--color-ivory);
  text-wrap: balance;
}

.login-story-copy {
  max-width: 28rem;
  margin-top: 0.8rem;
  font-size: 0.9rem;
  line-height: 1.68;
  color: #aba2b5;
}

.login-points {
  display: grid;
  gap: 0.5rem;
  margin: 1.5rem 0 0;
  padding: 0 0 0 1rem;
  border-left: 1px solid var(--color-rule-gold);
  list-style: none;
}

.login-points li {
  color: #b8afc0;
  font-size: 0.875rem;
  line-height: 1.6;
}

.login-story-foot {
  display: none;
  font-family: var(--font-sans);
  font-size: 0.8125rem;
  line-height: 1.5;
  color: #918a9d;
}

.login-panel {
  display: flex;
  align-items: flex-start;
  justify-content: center;
  padding: 0.75rem clamp(1.25rem, 5vw, 3rem) 2.5rem;
}

.login-card {
  width: 100%;
  max-width: 26.5rem;
  padding: clamp(1.3rem, 3.5vw, 2rem);
  background: var(--color-paper);
  border: 1px solid var(--color-rule);
  border-top: 2px solid var(--color-gold);
  border-radius: var(--radius-sheet);
  font-family: var(--font-admin);
}

.login-card-head {
  margin-bottom: 1.5rem;
}

.login-title {
  font-family: var(--font-display);
  font-size: 2rem;
  font-weight: 500;
  line-height: 1.05;
  color: var(--color-ivory);
}

.login-sub {
  margin-top: 0.35rem;
  font-family: var(--font-admin);
  font-size: 0.875rem;
  line-height: 1.5;
  color: #9c94a6;
}

.login-form {
  display: flex;
  flex-direction: column;
  gap: 1rem;
}

.login-input-wrap {
  position: relative;
}

.login-input-icon {
  position: absolute;
  top: 50%;
  left: 0.9rem;
  z-index: 1;
  color: #968aa3;
  transform: translateY(-50%);
  pointer-events: none;
}

.login-input {
  height: 3rem;
  padding-left: 2.65rem;
  font-family: var(--font-admin);
  font-size: 0.9rem;
}

.login-input--password {
  padding-right: 3rem;
}

.login-reveal {
  position: absolute;
  top: 50%;
  right: 0.35rem;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 2.25rem;
  height: 2.25rem;
  color: #9b93a5;
  background: transparent;
  border: 0;
  border-radius: var(--radius-control);
  cursor: pointer;
  transform: translateY(-50%);
}

.login-reveal:hover {
  color: var(--color-ivory);
  background: rgb(241 233 220 / 5%);
}

.login-submit {
  width: 100%;
  margin-top: 0.2rem;
}

.login-back {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 0.4rem;
  width: 100%;
  margin-top: 1.35rem;
  color: #9c94a6;
  font-family: var(--font-sans);
  font-size: 0.8125rem;
  text-decoration: none;
  transition: color 0.18s ease;
}

.login-back:hover {
  color: var(--color-ivory);
}

.spin {
  animation: spin 0.9s linear infinite;
}

@keyframes spin {
  to {
    transform: rotate(360deg);
  }
}

@media (min-width: 1024px) {
  .login-shell {
    grid-template-columns: minmax(0, 1.05fr) minmax(0, 0.95fr);
  }

  .login-story {
    gap: 2rem;
    padding: clamp(2rem, 4vw, 3.25rem) clamp(2.25rem, 5vw, 4.5rem);
    background: var(--color-paper);
    border-right: 1px solid var(--color-rule);
  }

  .login-story-body {
    padding-block: 0.5rem;
  }

  .login-story-title {
    font-size: clamp(3.2rem, 5vw, 4.25rem);
  }

  .login-story-copy {
    margin-top: 1.2rem;
    font-size: 0.95rem;
    line-height: 1.72;
  }

  .login-story-foot {
    display: block;
  }

  .login-panel {
    align-items: center;
    padding: 3rem clamp(2rem, 5vw, 4.5rem);
    background: var(--color-background);
  }

  .login-card {
    padding: clamp(1.75rem, 3.5vw, 2.25rem);
  }
}
</style>
