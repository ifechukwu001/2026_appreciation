import { hash, verify } from '@node-rs/argon2'

// @node-rs/argon2 defaults to Argon2id. The parameters below follow the
// OWASP Password Storage Cheat Sheet recommendation (19 MiB, t=2, p=1).
const ARGON2_OPTIONS = {
  memoryCost: 19_456,
  timeCost: 2,
  parallelism: 1,
  outputLen: 32,
} as const

/**
 * A real Argon2id hash used to equalize work when an admin email is unknown.
 * It does not correspond to any account.
 */
const DUMMY_PASSWORD_HASH = '$argon2id$v=19$m=19456,t=2,p=1$R3znNecBkwbYcnzj9FrhKg$RtKSYjmpnsE24oXAvCRPrVgN1uXOGaHczvx3nMU/MVs'

export async function hashPassword(password: string): Promise<string> {
  return hash(password, ARGON2_OPTIONS)
}

export async function verifyPassword(passwordHash: string, password: string): Promise<boolean> {
  try {
    return await verify(passwordHash, password)
  }
  catch {
    return false
  }
}

export async function verifyDummyPassword(password: string): Promise<void> {
  await verifyPassword(DUMMY_PASSWORD_HASH, password)
}
