import { cpSync, mkdirSync } from 'node:fs'
import { createRequire } from 'node:module'
import { dirname, join } from 'node:path'
import tailwindcss from '@tailwindcss/vite'

/**
 * libsql loads its prebuilt native binding with a dynamic require, which
 * Nitro's output tracer cannot see. Resolve the binding installed for this
 * build machine, then copy it into the server output. The matching packages
 * are direct optionalDependencies so pnpm links the right one at the root.
 */
function resolveLibsqlNativePackage(): { name: string, dir: string } | null {
  const candidatesByPlatform: Record<string, Record<string, string[]>> = {
    win32: { x64: ['@libsql/win32-x64-msvc'] },
    darwin: {
      x64: ['@libsql/darwin-x64'],
      arm64: ['@libsql/darwin-arm64'],
    },
    linux: {
      x64: ['@libsql/linux-x64-gnu', '@libsql/linux-x64-musl'],
      arm64: ['@libsql/linux-arm64-gnu', '@libsql/linux-arm64-musl'],
      arm: ['@libsql/linux-arm-gnueabihf', '@libsql/linux-arm-musleabihf'],
    },
  }

  const candidates = candidatesByPlatform[process.platform]?.[process.arch] ?? []
  const require = createRequire(import.meta.url)

  for (const name of candidates) {
    try {
      const packageJsonPath = require.resolve(`${name}/package.json`)
      return { name, dir: dirname(packageJsonPath) }
    }
    catch {
      // Try the next libc/architecture candidate.
    }
  }

  return null
}

const libsqlNativePackage = resolveLibsqlNativePackage()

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
    hooks: {
      compiled(nitro) {
        if (nitro.options.dev || !libsqlNativePackage) {
          return
        }
        const targetDir = join(
          nitro.options.output.serverDir,
          'node_modules',
          ...libsqlNativePackage.name.split('/'),
        )
        mkdirSync(targetDir, { recursive: true })
        cpSync(libsqlNativePackage.dir, targetDir, { recursive: true, force: true })
        console.log(`[nitro] Copied ${libsqlNativePackage.name} into the server output.`)
      },
    },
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
