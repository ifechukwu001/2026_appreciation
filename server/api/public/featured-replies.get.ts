import { getPublicFeaturedRepliesPayload } from '../../services/public-wall'
import { defineApiHandler } from '../../utils/api'

export default defineApiHandler(async () => {
  return getPublicFeaturedRepliesPayload()
})
