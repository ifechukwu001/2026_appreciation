import type { AppreciationMessagePayload } from '#shared/types'
import { toApiRequestError } from '~/utils/api'

export default defineNuxtRouteMiddleware(async () => {
  const messageState = useState<AppreciationMessagePayload | null>('appreciation-message', () => null)
  const requestFetch = useRequestFetch()

  try {
    const response = await requestFetch<{ data: AppreciationMessagePayload }>('/api/appreciation/message')
    messageState.value = response.data
  }
  catch (error) {
    messageState.value = null
    const apiError = toApiRequestError(error)

    if (apiError.statusCode === 401) {
      return navigateTo('/')
    }

    throw createError({
      statusCode: 503,
      statusMessage: 'We couldn’t open your letter just now. Please try again in a moment.',
      fatal: true,
    })
  }
})
