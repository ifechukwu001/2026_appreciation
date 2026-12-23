import { randomUUID } from 'node:crypto'
import { z } from 'zod'
import { adminPasswordSchema, emailSchema } from '../shared/schemas'
import { findAdminByEmail, insertAdmin } from '../server/repositories/admins'
import { hashPassword } from '../server/utils/password'
import { loadDotEnv } from './load-env'

loadDotEnv()

const credentialsSchema = z.object({
  email: emailSchema,
  password: adminPasswordSchema,
})

const parsed = credentialsSchema.safeParse({
  email: process.env.ADMIN_EMAIL,
  password: process.env.ADMIN_PASSWORD,
})

if (!parsed.success) {
  console.error('Set ADMIN_EMAIL and ADMIN_PASSWORD before running this command.')
  for (const issue of parsed.error.issues) {
    console.error(`- ${issue.path.join('.')}: ${issue.message}`)
  }
  process.exitCode = 1
}
else {
  try {
    const existing = await findAdminByEmail(parsed.data.email)
    if (existing) {
      console.error('An administrator with that email already exists. No changes were made.')
      process.exitCode = 1
    }
    else {
      await insertAdmin({
        id: randomUUID(),
        email: parsed.data.email,
        passwordHash: await hashPassword(parsed.data.password),
        createdAt: Date.now(),
      })
      console.log(`Administrator created: ${parsed.data.email}`)
    }
  }
  catch (error) {
    console.error('Could not create the administrator:', error instanceof Error ? error.message : error)
    process.exitCode = 1
  }
}
