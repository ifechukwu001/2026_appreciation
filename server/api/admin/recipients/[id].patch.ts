import { idSchema, recipientUpdateSchema } from '#shared/schemas'
import { requireAdmin } from '../../../services/auth'
import { updateAdminRecipient } from '../../../services/recipients'
import { defineApiHandler, parseBody, parseRouteParam } from '../../../utils/api'

export default defineApiHandler(async (event) => {
  await requireAdmin(event)
  const id = parseRouteParam(event, 'id', idSchema)
  const input = await parseBody(event, recipientUpdateSchema)
  return updateAdminRecipient(id, input)
})
