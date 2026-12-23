import { randomUUID } from 'node:crypto'
import { DEFAULT_RECIPIENT_DEDICATION } from '#shared/constants'
import type { z } from 'zod'
import type {
  accessCodeChangeSchema,
  recipientCreateSchema,
  recipientListQuerySchema,
  recipientUpdateSchema,
} from '#shared/schemas'
import type {
  AdminRecipientDetail,
  AdminRecipientListPayload,
  AdminRecipientMutationPayload,
  AdminRecipientSummary,
  AppreciationMessagePayload,
} from '#shared/types'
import { getInitials } from '#shared/utils/initials'
import {
  deleteRecipientRow,
  findRecipientByCodeHash,
  findRecipientById,
  findRecipientSummaryRowById,
  insertRecipient,
  listAccessLogsByRecipient,
  listRecipientRows,
  updateRecipientRow,
  type RecipientSummaryRow,
  type RecipientUpdatePatch,
} from '../repositories/recipients'
import { listAdminRepliesByRecipient } from '../repositories/replies'
import { revokeSessionsForSubject } from '../repositories/sessions'
import { generateAccessCode, hashAccessCode } from '../utils/crypto'
import { conflict, notFound, unauthorized } from '../utils/errors'

type CreateRecipientInput = z.infer<typeof recipientCreateSchema>
type UpdateRecipientInput = z.infer<typeof recipientUpdateSchema>
type RecipientListQuery = z.infer<typeof recipientListQuerySchema>
type AccessCodeChange = z.infer<typeof accessCodeChangeSchema>

interface PreparedAccessCode {
  codeHash: string
  issuedAccessCode: string | null
}

function mapRecipientSummary(row: RecipientSummaryRow): AdminRecipientSummary {
  return {
    id: row.id,
    name: row.name,
    initials: getInitials(row.name),
    imageUrl: row.imageUrl,
    isActive: row.isActive === 1,
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
    openCount: Number(row.openCount),
    replyCount: Number(row.replyCount),
    featuredCount: Number(row.featuredCount),
  }
}

async function prepareAccessCode(
  change: AccessCodeChange,
  currentRecipientId?: string,
): Promise<PreparedAccessCode> {
  if (change.mode === 'manual') {
    const codeHash = hashAccessCode(change.value)
    const existing = await findRecipientByCodeHash(codeHash)
    if (existing && existing.id !== currentRecipientId) {
      throw conflict('CODE_IN_USE', 'That access code is already in use. Try a different one.')
    }
    // Custom codes are entered by the admin, so there is nothing to reveal.
    return { codeHash, issuedAccessCode: null }
  }

  for (let attempt = 0; attempt < 5; attempt += 1) {
    const code = generateAccessCode()
    const codeHash = hashAccessCode(code)
    const existing = await findRecipientByCodeHash(codeHash)
    if (!existing || existing.id === currentRecipientId) {
      return { codeHash, issuedAccessCode: code }
    }
  }

  throw new Error('Unable to generate a unique access code after several attempts.')
}

function translateUniqueCodeError(error: unknown): never {
  if (isSqliteUniqueConstraintError(error)) {
    throw conflict('CODE_IN_USE', 'That access code is already in use. Try a different one.')
  }
  throw error
}

export async function getAdminRecipientDetail(id: string): Promise<AdminRecipientDetail> {
  const [summaryRow, recipientRow, accessLogs, replies] = await Promise.all([
    findRecipientSummaryRowById(id),
    findRecipientById(id),
    listAccessLogsByRecipient(id),
    listAdminRepliesByRecipient(id),
  ])

  if (!summaryRow || !recipientRow) {
    throw notFound('That recipient no longer exists.')
  }

  return {
    ...mapRecipientSummary(summaryRow),
    message: recipientRow.message,
    dedication: recipientRow.dedication,
    accessLogs,
    replies,
  }
}

export async function listAdminRecipients(query: RecipientListQuery): Promise<AdminRecipientListPayload> {
  const { rows, total } = await listRecipientRows({
    q: query.q,
    status: query.status,
    page: query.page,
    limit: query.limit,
  })

  return {
    recipients: rows.map(mapRecipientSummary),
    pagination: {
      page: query.page,
      limit: query.limit,
      total,
      totalPages: Math.max(1, Math.ceil(total / query.limit)),
    },
  }
}

export async function createAdminRecipient(input: CreateRecipientInput): Promise<AdminRecipientMutationPayload> {
  const prepared = await prepareAccessCode(input.accessCodeChange ?? { mode: 'generate' })
  const now = Date.now()
  const id = randomUUID()

  try {
    await insertRecipient({
      id,
      name: input.name,
      dedication: input.dedication === undefined ? DEFAULT_RECIPIENT_DEDICATION : input.dedication,
      codeHash: prepared.codeHash,
      imageUrl: input.imageUrl,
      message: input.message,
      isActive: input.isActive ? 1 : 0,
      createdAt: now,
      updatedAt: now,
    })
  }
  catch (error) {
    translateUniqueCodeError(error)
  }

  return {
    recipient: await getAdminRecipientDetail(id),
    issuedAccessCode: prepared.issuedAccessCode,
  }
}

export async function updateAdminRecipient(
  id: string,
  input: UpdateRecipientInput,
): Promise<AdminRecipientMutationPayload> {
  const existing = await findRecipientById(id)
  if (!existing) {
    throw notFound('That recipient no longer exists.')
  }

  const now = Date.now()
  const patch: RecipientUpdatePatch = { updatedAt: now }

  if (input.name !== undefined) {
    patch.name = input.name
  }
  if (input.dedication !== undefined) {
    patch.dedication = input.dedication
  }
  if (input.imageUrl !== undefined) {
    patch.imageUrl = input.imageUrl
  }
  if (input.message !== undefined) {
    patch.message = input.message
  }
  if (input.isActive !== undefined) {
    patch.isActive = input.isActive ? 1 : 0
  }

  let issuedAccessCode: string | null = null
  if (input.accessCodeChange) {
    const prepared = await prepareAccessCode(input.accessCodeChange, id)
    patch.codeHash = prepared.codeHash
    issuedAccessCode = prepared.issuedAccessCode
  }

  try {
    await updateRecipientRow(id, patch)
  }
  catch (error) {
    translateUniqueCodeError(error)
  }

  // A new code invalidates old sessions. Deactivation also ends existing
  // sessions so reactivating later cannot silently revive them.
  if (input.accessCodeChange || input.isActive === false) {
    await revokeSessionsForSubject('recipient', id, now)
  }

  return {
    recipient: await getAdminRecipientDetail(id),
    issuedAccessCode,
  }
}

export async function deleteAdminRecipient(id: string): Promise<void> {
  const existing = await findRecipientById(id)
  if (!existing) {
    throw notFound('That recipient no longer exists.')
  }

  await revokeSessionsForSubject('recipient', id, Date.now())
  await deleteRecipientRow(id)
}

export async function getAppreciationMessage(recipientId: string): Promise<AppreciationMessagePayload> {
  const recipient = await findRecipientById(recipientId)
  if (!recipient || recipient.isActive !== 1) {
    throw unauthorized('Reopen your letter with your access code to continue.')
  }

  return {
    recipient: {
      name: recipient.name,
      dedication: recipient.dedication,
      imageUrl: recipient.imageUrl,
      message: recipient.message,
    },
  }
}
