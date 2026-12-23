export type ReplyStatus = 'new' | 'read' | 'featured' | 'archived'
export type ReplyStatusFilter = 'all' | ReplyStatus
export type RecipientStatusFilter = 'all' | 'active' | 'inactive'
export type ReplyModerationAction = 'mark_read' | 'mark_unread' | 'archive' | 'unarchive'
export type ReplyActionName = ReplyModerationAction | 'feature' | 'unfeature'

export interface Pagination {
  page: number
  limit: number
  total: number
  totalPages: number
}

export interface WallSettings {
  publicWallEnabled: boolean
  bubblesEnabled: boolean
  featuredCardsEnabled: boolean
  displayInitials: boolean
  bubbleAnimationsEnabled: boolean
  reducedEffects: boolean
  maxVisibleBubbles: number
  maxFeaturedBubbles: number
}

export interface AdminSession {
  id: string
  email: string
}

export interface PublicBubble {
  id: string
  initials: string
  featured: boolean
  featureId: string | null
}

export interface PublicBubblesPayload {
  enabled: boolean
  animated: boolean
  reducedEffects: boolean
  bubbles: PublicBubble[]
}

export interface PublicFeaturedReply {
  id: string
  initials: string | null
  message: string
  featuredAt: number
}

export interface PublicFeaturedPayload {
  cardsEnabled: boolean
  displayInitials: boolean
  replies: PublicFeaturedReply[]
}

export interface AppreciationMessagePayload {
  recipient: {
    name: string
    dedication: string | null
    imageUrl: string | null
    message: string
  }
}

export interface LetterPreview {
  name: string
  dedication: string | null
  imageUrl: string | null
  message: string
}

export interface RecipientReplyHistoryItem {
  id: string
  message: string
  publicConsent: boolean
  isFeatured: boolean
  createdAt: number
}

export interface RecipientRepliesPayload {
  replies: RecipientReplyHistoryItem[]
}

export interface RecipientReplyCreatedPayload {
  reply: RecipientReplyHistoryItem
}

export interface AdminRecipientSummary {
  id: string
  name: string
  initials: string
  imageUrl: string | null
  isActive: boolean
  createdAt: number
  updatedAt: number
  openCount: number
  replyCount: number
  featuredCount: number
}

export interface AdminRecipient extends AdminRecipientSummary {
  message: string
  dedication: string | null
}

export interface AccessLogItem {
  id: string
  accessedAt: number
}

export interface AdminReply {
  id: string
  recipientId: string
  recipientName: string
  recipientInitials: string
  message: string
  publicConsent: boolean
  isRead: boolean
  isArchived: boolean
  status: ReplyStatus
  isFeatured: boolean
  featuredAt: number | null
  createdAt: number
}

export interface AdminRecipientDetail extends AdminRecipient {
  accessLogs: AccessLogItem[]
  replies: AdminReply[]
}

export interface AdminRecipientListPayload {
  recipients: AdminRecipientSummary[]
  pagination: Pagination
}

export interface AdminRecipientMutationPayload {
  recipient: AdminRecipientDetail
  /** Present only when a newly generated code should be revealed once. */
  issuedAccessCode: string | null
}

export interface ReplyCounts {
  all: number
  new: number
  read: number
  featured: number
  archived: number
}

export interface AdminReplyListPayload {
  replies: AdminReply[]
  pagination: Pagination
  counts: ReplyCounts
}

export interface DashboardStats {
  totalRecipients: number
  activeRecipients: number
  totalOpenings: number
  totalReplies: number
  unreadReplies: number
  featuredReplies: number
}

export interface AdminDashboardPayload {
  stats: DashboardStats
  recentUnread: AdminReply[]
}
