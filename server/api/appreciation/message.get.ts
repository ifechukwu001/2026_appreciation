import { requireRecipient } from '../../services/auth'
import { getAppreciationMessage } from '../../services/recipients'
import { defineApiHandler } from '../../utils/api'

export default defineApiHandler(async (event) => {
  const recipient = await requireRecipient(event)
  return getAppreciationMessage(recipient.id)
})
