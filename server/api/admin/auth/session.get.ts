import { requireAdmin } from '../../../services/auth'
import { defineApiHandler } from '../../../utils/api'

export default defineApiHandler(async (event) => {
  const admin = await requireAdmin(event)
  return { admin }
})
