const publicDateFormatter = new Intl.DateTimeFormat('en-GB', {
  day: 'numeric',
  month: 'long',
  year: 'numeric',
  timeZone: 'UTC',
})

const shortDateFormatter = new Intl.DateTimeFormat('en-GB', {
  day: 'numeric',
  month: 'short',
  year: 'numeric',
  timeZone: 'UTC',
})

function toValidDate(timestamp: number): Date | null {
  if (!Number.isFinite(timestamp)) {
    return null
  }
  const date = new Date(timestamp)
  return Number.isNaN(date.getTime()) ? null : date
}

/** UTC-based formatting keeps SSR and hydration output identical. */
export function formatPublicDate(timestamp: number): string {
  const date = toValidDate(timestamp)
  return date ? publicDateFormatter.format(date) : ''
}

export function formatShortDate(timestamp: number): string {
  const date = toValidDate(timestamp)
  return date ? shortDateFormatter.format(date) : ''
}
