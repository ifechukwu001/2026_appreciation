import { replyListQuerySchema } from '#shared/schemas'
import { requireAdmin } from '../../../services/auth'
import { listAdminReplies } from '../../../services/replies'
import { defineApiHandler, parseQuery } from '../../../utils/api'

export default defineApiHandler(async (event) => {
  await requireAdmin(event)
  const query = parseQuery(event, replyListQuerySchema)
  return listAdminReplies(query)
})
