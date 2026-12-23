import { recipientListQuerySchema } from '#shared/schemas'
import { requireAdmin } from '../../../services/auth'
import { listAdminRecipients } from '../../../services/recipients'
import { defineApiHandler, parseQuery } from '../../../utils/api'

export default defineApiHandler(async (event) => {
  await requireAdmin(event)
  const query = parseQuery(event, recipientListQuerySchema)
  return listAdminRecipients(query)
})
