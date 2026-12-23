import { idSchema } from '#shared/schemas'
import { requireAdmin } from '../../../services/auth'
import { getAdminRecipientDetail } from '../../../services/recipients'
import { defineApiHandler, parseRouteParam } from '../../../utils/api'

export default defineApiHandler(async (event) => {
  await requireAdmin(event)
  const id = parseRouteParam(event, 'id', idSchema)
  return { recipient: await getAdminRecipientDetail(id) }
})
