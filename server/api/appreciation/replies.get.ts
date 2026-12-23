import { requireRecipient } from '../../services/auth'
import { getRecipientReplies } from '../../services/replies'
import { defineApiHandler } from '../../utils/api'

export default defineApiHandler(async (event) => {
  const recipient = await requireRecipient(event)
  return getRecipientReplies(recipient.id)
})
