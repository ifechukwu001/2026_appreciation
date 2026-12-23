import { idSchema, replyUpdateSchema } from '#shared/schemas'
import { requireAdmin } from '../../../services/auth'
import { updateAdminReply } from '../../../services/replies'
import { defineApiHandler, parseBody, parseRouteParam } from '../../../utils/api'

export default defineApiHandler(async (event) => {
  await requireAdmin(event)
  const id = parseRouteParam(event, 'id', idSchema)
  const input = await parseBody(event, replyUpdateSchema)
  return { reply: await updateAdminReply(id, input) }
})
