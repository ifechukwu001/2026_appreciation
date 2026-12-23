import type { z } from 'zod'
import type { H3Event } from 'h3'
import { ZodError } from 'zod'
import { AppError } from './errors'

export interface ApiErrorBody {
  error: {
    code: string
    message: string
    fieldErrors?: Record<string, string[]>
  }
}

function zodFieldErrors(error: ZodError): Record<string, string[]> {
  const fieldErrors: Record<string, string[]> = {}

  for (const issue of error.issues) {
    const key = issue.path.length > 0 ? issue.path.join('.') : '_form'
    fieldErrors[key] ??= []
    fieldErrors[key].push(issue.message)
  }

  return fieldErrors
}

function sendApiError(event: H3Event, error: unknown): ApiErrorBody {
  if (error instanceof AppError) {
    if (error.headers) {
      for (const [name, value] of Object.entries(error.headers)) {
        setResponseHeader(event, name, value)
      }
    }
    setResponseStatus(event, error.statusCode)
    return {
      error: {
        code: error.code,
        message: error.message,
        ...(error.fieldErrors ? { fieldErrors: error.fieldErrors } : {}),
      },
    }
  }

  if (error instanceof ZodError) {
    const fieldErrors = zodFieldErrors(error)
    setResponseStatus(event, 422)
    return {
      error: {
        code: 'VALIDATION_ERROR',
        message: error.issues[0]?.message ?? 'Please check the information you entered.',
        fieldErrors,
      },
    }
  }

  // Log the internal error for operators, but never expose database details
  // or stack traces to the client.
  console.error('[api] Unexpected error:', error)
  setResponseStatus(event, 500)
  return {
    error: {
      code: 'INTERNAL_ERROR',
      message: 'Something went wrong on our side. Please try again in a moment.',
    },
  }
}

const SAFE_METHODS = new Set(['GET', 'HEAD', 'OPTIONS'])

/**
 * Rejects state-changing browser requests that did not originate from this
 * site. SameSite cookies are the first line of defence; this is the second.
 * Non-browser clients (which carry no ambient cookies) have neither header and
 * are unaffected.
 */
function assertSameOrigin(event: H3Event): void {
  const method = (event.method || 'GET').toUpperCase()
  if (SAFE_METHODS.has(method)) {
    return
  }

  const fetchSite = getHeader(event, 'sec-fetch-site')
  if (fetchSite && fetchSite !== 'same-origin' && fetchSite !== 'none') {
    throw new AppError(403, 'CROSS_ORIGIN_REQUEST', 'This request must come from the appreciation site itself.')
  }

  const origin = getHeader(event, 'origin')
  if (!origin) {
    return
  }

  const host = getHeader(event, 'x-forwarded-host') ?? getHeader(event, 'host')

  try {
    const originUrl = new URL(origin)
    if (!host || originUrl.host.toLowerCase() !== host.toLowerCase()) {
      throw new Error('Origin host does not match this site.')
    }
  }
  catch {
    throw new AppError(403, 'CROSS_ORIGIN_REQUEST', 'This request must come from the appreciation site itself.')
  }
}

/**
 * Wraps a route handler so every success uses `{ data }` and every expected or
 * unexpected failure uses the same safe `{ error }` shape.
 */
export function defineApiHandler<T>(handler: (event: H3Event) => T | Promise<T>) {
  return defineEventHandler(async (event) => {
    try {
      assertSameOrigin(event)
      const data = await handler(event)
      return { data: data === undefined ? null : data }
    }
    catch (error) {
      return sendApiError(event, error)
    }
  })
}

export async function parseBody<T extends z.ZodType>(
  event: H3Event,
  schema: T,
): Promise<z.output<T>> {
  let body: unknown

  try {
    body = await readBody(event)
  }
  catch {
    throw new AppError(400, 'INVALID_BODY', 'The request could not be read. Please try again.')
  }

  return schema.parse(body ?? {})
}

export function parseQuery<T extends z.ZodType>(
  event: H3Event,
  schema: T,
): z.output<T> {
  return schema.parse(getQuery(event))
}

export function parseRouteParam<T extends z.ZodType>(
  event: H3Event,
  name: string,
  schema: T,
): z.output<T> {
  return schema.parse(getRouterParam(event, name))
}

/** Returns a stable client address suitable for rate-limit keying. */
export function getClientAddress(event: H3Event): string {
  return getRequestIP(event, { xForwardedFor: true }) ?? 'unknown'
}

export function isSqliteUniqueConstraintError(error: unknown): boolean {
  if (!(error instanceof Error)) {
    return false
  }
  return /UNIQUE constraint failed/i.test(error.message)
}
