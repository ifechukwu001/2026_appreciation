import { replyCreateSchema } from '#shared/schemas'
import { requireRecipient } from '../../services/auth'
import { createRecipientReply } from '../../services/replies'
import { defineApiHandler, parseBody } from '../../utils/api'

export default defineApiHandler(async (event) => {
  const recipient = await requireRecipient(event)
  const input = await parseBody(event, replyCreateSchema)
  const result = await createRecipientReply(event, recipient.id, input)
  setResponseStatus(event, 201)
  return result
})
