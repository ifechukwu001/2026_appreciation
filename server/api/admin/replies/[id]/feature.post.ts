import { idSchema } from '#shared/schemas'
import { requireAdmin } from '../../../../services/auth'
import { featureAdminReply } from '../../../../services/replies'
import { defineApiHandler, parseRouteParam } from '../../../../utils/api'

export default defineApiHandler(async (event) => {
  await requireAdmin(event)
  const id = parseRouteParam(event, 'id', idSchema)
  return { reply: await featureAdminReply(id) }
})
