import { requireAdmin } from '../../services/auth'
import { getAdminDashboard } from '../../services/dashboard'
import { defineApiHandler } from '../../utils/api'

export default defineApiHandler(async (event) => {
  await requireAdmin(event)
  return getAdminDashboard()
})
