const adminDateTimeFormatter = new Intl.DateTimeFormat('en-GB', {
  day: 'numeric',
  month: 'short',
  year: 'numeric',
  hour: '2-digit',
  minute: '2-digit',
})

const adminDateFormatter = new Intl.DateTimeFormat('en-GB', {
  day: 'numeric',
  month: 'short',
  year: 'numeric',
})

function toDate(timestamp: number): Date | null {
  if (!Number.isFinite(timestamp)) {
    return null
  }
  const date = new Date(timestamp)
  return Number.isNaN(date.getTime()) ? null : date
}

/** Admin timestamps render in the viewer's local timezone. */
export function formatAdminDateTime(timestamp: number): string {
  const date = toDate(timestamp)
  return date ? adminDateTimeFormatter.format(date) : '—'
}

export function formatAdminDate(timestamp: number): string {
  const date = toDate(timestamp)
  return date ? adminDateFormatter.format(date) : '—'
}

export function formatCount(value: number): string {
  return new Intl.NumberFormat('en-US').format(value)
}

export function pluralize(count: number, singular: string, plural = `${singular}s`): string {
  return `${formatCount(count)} ${count === 1 ? singular : plural}`
}
