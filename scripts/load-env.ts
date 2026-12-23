import { readFileSync } from 'node:fs'
import { parseEnv } from 'node:util'

/**
 * Loads KEY=VALUE pairs from an env file without overriding variables that are
 * already set. Strips a UTF-8 BOM, which PowerShell's `Set-Content -Encoding utf8`
 * adds and Node's built-in env loader would otherwise treat as part of the first key.
 */
export function loadDotEnv(file = process.env.ENV_FILE?.trim() || '.env'): void {
  let raw: string
  try {
    raw = readFileSync(file, 'utf8').replace(/^\uFEFF/, '')
  }
  catch (error) {
    if ((error as NodeJS.ErrnoException).code === 'ENOENT') {
      return
    }
    throw error
  }

  const parsed = parseEnv(raw)
  for (const [key, value] of Object.entries(parsed)) {
    if (process.env[key] === undefined) {
      process.env[key] = value
    }
  }
}
