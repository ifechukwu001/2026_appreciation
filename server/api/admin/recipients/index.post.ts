import { recipientCreateSchema } from '#shared/schemas'
import { requireAdmin } from '../../../services/auth'
import { createAdminRecipient } from '../../../services/recipients'
import { defineApiHandler, parseBody } from '../../../utils/api'

export default defineApiHandler(async (event) => {
  await requireAdmin(event)
  const input = await parseBody(event, recipientCreateSchema)
  const result = await createAdminRecipient(input)
  setResponseStatus(event, 201)
  return result
})
