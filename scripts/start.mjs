import { existsSync, readFileSync } from 'node:fs'
import { parseEnv } from 'node:util'

// Load .env (or ENV_FILE) before the built server reads configuration. Existing
// process environment variables always take precedence over file values.
const envFile = process.env.ENV_FILE?.trim() || '.env'
if (existsSync(envFile)) {
  const raw = readFileSync(envFile, 'utf8').replace(/^\uFEFF/, '')
  for (const [key, value] of Object.entries(parseEnv(raw))) {
    if (process.env[key] === undefined) {
      process.env[key] = value
    }
  }
}

process.env.NODE_ENV ||= 'production'

await import('../.output/server/index.mjs')
