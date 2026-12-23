export interface AppErrorOptions {
  fieldErrors?: Record<string, string[]>
  headers?: Record<string, string>
  cause?: unknown
}

export class AppError extends Error {
  readonly statusCode: number
  readonly code: string
  readonly fieldErrors?: Record<string, string[]>
  readonly headers?: Record<string, string>

  constructor(statusCode: number, code: string, message: string, options: AppErrorOptions = {}) {
    super(message, options.cause === undefined ? undefined : { cause: options.cause })
    this.name = 'AppError'
    this.statusCode = statusCode
    this.code = code
    this.fieldErrors = options.fieldErrors
    this.headers = options.headers
  }
}

export function badRequest(code: string, message: string): AppError {
  return new AppError(400, code, message)
}

export function unauthorized(message = 'Please sign in to continue.'): AppError {
  return new AppError(401, 'UNAUTHORIZED', message)
}

export function forbidden(message = 'You do not have permission to do that.'): AppError {
  return new AppError(403, 'FORBIDDEN', message)
}

export function notFound(message = 'We could not find what you were looking for.'): AppError {
  return new AppError(404, 'NOT_FOUND', message)
}

export function conflict(code: string, message: string): AppError {
  return new AppError(409, code, message)
}

export function unprocessable(message: string, fieldErrors?: Record<string, string[]>): AppError {
  return new AppError(422, 'VALIDATION_ERROR', message, { fieldErrors })
}

export function tooManyRequests(retryAfterSeconds: number, message: string): AppError {
  const seconds = Math.max(1, Math.ceil(retryAfterSeconds))
  return new AppError(429, 'RATE_LIMITED', message, {
    headers: { 'Retry-After': String(seconds) },
  })
}
