export default defineEventHandler((event) => {
  setResponseHeaders(event, {
    'X-Content-Type-Options': 'nosniff',
    'X-Frame-Options': 'DENY',
    'Referrer-Policy': 'strict-origin-when-cross-origin',
    'Permissions-Policy': 'camera=(), microphone=(), geolocation=(), payment=(), usb=()',
    'Cross-Origin-Opener-Policy': 'same-origin',
  })

  if (process.env.NODE_ENV !== 'production') {
    return
  }

  // Production builds use a strict-ish CSP. Inline scripts/styles remain
  // necessary for Nuxt's hydration payload and Vue's scoped style bindings;
  // no user-generated content is ever rendered as HTML.
  setResponseHeader(
    event,
    'Content-Security-Policy',
    [
      'default-src \'self\'',
      'script-src \'self\' \'unsafe-inline\'',
      'style-src \'self\' \'unsafe-inline\'',
      'img-src \'self\' data: https:',
      'font-src \'self\' data:',
      'connect-src \'self\'',
      'object-src \'none\'',
      'base-uri \'self\'',
      'form-action \'self\'',
      'frame-ancestors \'none\'',
    ].join('; '),
  )

  const forwardedProto = getHeader(event, 'x-forwarded-proto')
  const isHttps = forwardedProto === 'https' || getRequestURL(event).protocol === 'https:'
  if (isHttps) {
    setResponseHeader(event, 'Strict-Transport-Security', 'max-age=31536000; includeSubDomains')
  }
})
