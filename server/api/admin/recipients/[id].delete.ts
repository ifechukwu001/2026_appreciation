import { idSchema } from '#shared/schemas'
import { requireAdmin } from '../../../services/auth'
import { deleteAdminRecipient } from '../../../services/recipients'
import { defineApiHandler, parseRouteParam } from '../../../utils/api'

export default defineApiHandler(async (event) => {
  await requireAdmin(event)
  const id = parseRouteParam(event, 'id', idSchema)
  await deleteAdminRecipient(id)
  return { deleted: true }
})
