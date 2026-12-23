import { cpSync, mkdirSync } from 'node:fs'
import { createRequire } from 'node:module'
import { dirname, join } from 'node:path'
import { defineNuxtModule } from 'nuxt/kit'

/**
 * libsql loads its prebuilt native binding with a dynamic require, which
 * Nitro's output tracer cannot see. Resolve the binding installed for this
 * build machine, then copy it into the server output after Nitro has finished.
 *
 * This is a Nuxt module rather than a `nitro.hooks.compiled` entry in
 * `nuxt.config.ts`: setting that hook there replaces Nitro's own Vercel preset
 * `compiled` hook, which writes `.vercel/output/config.json` and each
 * function's `.vc-config.json`.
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

export default defineNuxtModule({
  meta: {
    name: 'libsql-native',
    configKey: 'libsqlNative',
  },
  setup(_options, nuxt) {
    const nativePackage = resolveLibsqlNativePackage()
    if (!nativePackage) {
      return
    }

    nuxt.hook('nitro:init', (nitro) => {
      nitro.hooks.hook('compiled', (builtNitro) => {
        if (builtNitro.options.dev) {
          return
        }

        const targetDir = join(
          builtNitro.options.output.serverDir,
          'node_modules',
          ...nativePackage.name.split('/'),
        )
        mkdirSync(targetDir, { recursive: true })
        cpSync(nativePackage.dir, targetDir, { recursive: true, force: true })
        console.log(`[nitro] Copied ${nativePackage.name} into the server output.`)
      })
    })
  },
})
