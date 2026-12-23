import { adminLoginSchema } from '#shared/schemas'
import { loginAdmin } from '../../../services/auth'
import { defineApiHandler, parseBody } from '../../../utils/api'

export default defineApiHandler(async (event) => {
  const input = await parseBody(event, adminLoginSchema)
  const admin = await loginAdmin(event, input)
  return { admin }
})
