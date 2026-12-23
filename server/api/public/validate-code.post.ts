import { validateAccessCodeSchema } from '#shared/schemas'
import { validateAccessCodeAndOpen } from '../../services/access'
import { defineApiHandler, parseBody } from '../../utils/api'

export default defineApiHandler(async (event) => {
  const { accessCode } = await parseBody(event, validateAccessCodeSchema)
  return validateAccessCodeAndOpen(event, accessCode)
})
