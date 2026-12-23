import { logoutAdmin } from '../../../services/auth'
import { defineApiHandler } from '../../../utils/api'

export default defineApiHandler(async (event) => {
  await logoutAdmin(event)
  return { loggedOut: true }
})
