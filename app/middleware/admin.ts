import type { AdminSession } from '#shared/types'

export default defineNuxtRouteMiddleware(async () => {
  const adminSession = useState<AdminSession | null>('admin-session', () => null)

  if (adminSession.value) {
    return
  }

  const requestFetch = useRequestFetch()

  try {
    const response = await requestFetch<{ data: { admin: AdminSession } }>('/api/admin/auth/session')
    adminSession.value = response.data.admin
  }
  catch {
    adminSession.value = null
    return navigateTo('/admin/login')
  }
})
