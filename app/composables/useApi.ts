import type { AdminSession } from '#shared/types'
import { ApiRequestError, toApiRequestError } from '~/utils/api'

type ApiFetchOptions = NonNullable<Parameters<typeof $fetch>[1]>

/**
 * Shared request helper for client-side calls. It unwraps the `{ data }`
 * envelope, normalizes errors, and ends an admin session on a 401 response.
 */
export function useApi() {
  const requestFetch = useRequestFetch()
  const adminSession = useState<AdminSession | null>('admin-session', () => null)

  async function request<T>(url: string, options: ApiFetchOptions = {}): Promise<T> {
    try {
      const response = await requestFetch<{ data: T }>(url, options)
      return response.data
    }
    catch (cause) {
      const error = toApiRequestError(cause)

      const isAdminRequest = url.startsWith('/api/admin')
      const isAuthEndpoint = url.startsWith('/api/admin/auth/login') || url.startsWith('/api/admin/auth/session')

      if (error instanceof ApiRequestError && error.statusCode === 401 && isAdminRequest && !isAuthEndpoint) {
        adminSession.value = null
        await navigateTo('/admin/login')
      }

      throw error
    }
  }

  return { request }
}
