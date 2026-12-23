function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null
}

export class ApiRequestError extends Error {
  readonly statusCode: number
  readonly code: string
  readonly fieldErrors: Record<string, string[]>

  constructor(
    statusCode: number,
    code: string,
    message: string,
    fieldErrors: Record<string, string[]> = {},
  ) {
    super(message)
    this.name = 'ApiRequestError'
    this.statusCode = statusCode
    this.code = code
    this.fieldErrors = fieldErrors
  }

  fieldError(field: string): string | undefined {
    return this.fieldErrors[field]?.[0]
  }
}

function readStatusCode(error: Record<string, unknown>): number {
  if (typeof error.statusCode === 'number') {
    return error.statusCode
  }
  if (typeof error.status === 'number') {
    return error.status
  }
  if (isRecord(error.response) && typeof error.response.status === 'number') {
    return error.response.status
  }
  return 0
}

/** Converts an ofetch/Nuxt error into a predictable, user-safe error. */
export function toApiRequestError(cause: unknown): ApiRequestError {
  if (cause instanceof ApiRequestError) {
    return cause
  }

  if (!isRecord(cause)) {
    return new ApiRequestError(0, 'NETWORK_ERROR', 'We couldn’t connect just now. Please check your connection and try again.')
  }

  const statusCode = readStatusCode(cause)
  const body = isRecord(cause.data) ? cause.data : null
  const payload = body && isRecord(body.error) ? body.error : null
  const fieldErrors: Record<string, string[]> = {}

  if (payload && isRecord(payload.fieldErrors)) {
    for (const [field, messages] of Object.entries(payload.fieldErrors)) {
      if (Array.isArray(messages)) {
        fieldErrors[field] = messages.filter((message): message is string => typeof message === 'string')
      }
    }
  }

  const code = payload && typeof payload.code === 'string' ? payload.code : 'REQUEST_FAILED'
  const message = payload && typeof payload.message === 'string'
    ? payload.message
    : statusCode === 0
      ? 'We couldn’t connect just now. Please check your connection and try again.'
      : 'Something went wrong. Please try again.'

  return new ApiRequestError(statusCode, code, message, fieldErrors)
}

export function errorMessageOf(error: unknown): string {
  return toApiRequestError(error).message
}
