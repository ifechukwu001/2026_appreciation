import { logoutRecipient } from '../../services/auth'
import { defineApiHandler } from '../../utils/api'

export default defineApiHandler(async (event) => {
  await logoutRecipient(event)
  return { loggedOut: true }
})
