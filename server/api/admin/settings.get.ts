import { requireAdmin } from '../../services/auth'
import { getWallSettings } from '../../services/settings'
import { defineApiHandler } from '../../utils/api'

export default defineApiHandler(async (event) => {
  await requireAdmin(event)
  return getWallSettings()
})
