import tailwindcss from '@tailwindcss/vite'

export default defineNuxtConfig({
  compatibilityDate: '2026-12-01',
  devtools: { enabled: false },

  modules: ['@nuxt/fonts', '@nuxt/eslint', 'motion-v/nuxt'],

  css: ['~/assets/css/main.css'],

  vite: {
    plugins: [tailwindcss()],
  },

  typescript: {
    strict: true,
  },

  app: {
    head: {
      htmlAttrs: { lang: 'en' },
      title: '2026 Appreciation',
      meta: [
        { name: 'viewport', content: 'width=device-width, initial-scale=1, viewport-fit=cover' },
        { name: 'theme-color', content: '#090909' },
        { name: 'color-scheme', content: 'dark' },
        {
          name: 'description',
          content: 'A personal thank-you, written for the people who made 2026 mean something.',
        },
      ],
      link: [
        { rel: 'icon', type: 'image/svg+xml', href: '/favicon.svg' },
      ],
    },
  },

  fonts: {
    defaults: {
      subsets: ['latin'],
    },
    families: [
      {
        name: 'Cormorant Garamond',
        provider: 'google',
        weights: [400, 500, 600],
        styles: ['normal', 'italic'],
      },
      {
        name: 'DM Sans',
        provider: 'google',
        weights: [400, 500, 600],
      },
      {
        name: 'Inter',
        provider: 'google',
        weights: [400, 500, 600],
      },
    ],
  },

  eslint: {
    config: {
      stylistic: false,
    },
  },

  nitro: {
    compressPublicAssets: true,
  },

  routeRules: {
    '/admin/**': {
      headers: {
        'X-Robots-Tag': 'noindex, nofollow',
        'Cache-Control': 'no-store',
      },
    },
    '/api/**': {
      headers: {
        'Cache-Control': 'no-store',
      },
    },
  },
})
