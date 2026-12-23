import { wallSettingsUpdateSchema } from '#shared/schemas'
import { requireAdmin } from '../../services/auth'
import { updateWallSettings } from '../../services/settings'
import { defineApiHandler, parseBody } from '../../utils/api'

export default defineApiHandler(async (event) => {
  await requireAdmin(event)
  const input = await parseBody(event, wallSettingsUpdateSchema)
  return updateWallSettings(input)
})
