import type { DealStatus, Role } from '@/lib/types'

export const DEAL_STATUS_LABEL: Record<DealStatus, string> = {
  draft: 'Nháp',
  pending_city_planning: 'Chờ City Planning duyệt',
  pending_editorial: 'Chờ Editorial viết bài',
  pending_qa: 'Chờ QA kiểm tra',
  pending_scheduling: 'Chờ City Planning lên lịch',
  scheduled: 'Đã lên lịch',
  active: 'Đang hoạt động',
  expired: 'Hết hạn',
  sold_out: 'Hết suất',
}

/** Friendlier wording for the merchant-facing read-only view -- "ai đang
 * xử lý" matters less to a merchant than "what stage is my deal at." */
export const MERCHANT_DEAL_STATUS_LABEL: Record<DealStatus, string> = {
  draft: 'Đang được chuẩn bị',
  pending_city_planning: 'Đang được xem xét',
  pending_editorial: 'Đang được biên tập',
  pending_qa: 'Đang được kiểm tra',
  pending_scheduling: 'Đang chờ lên lịch',
  scheduled: 'Đã lên lịch, sắp ra mắt',
  active: 'Đang hoạt động',
  expired: 'Hết hạn',
  sold_out: 'Hết suất',
}

/** Which role is expected to act next while a deal sits at this status --
 * drives the queue's per-role filtering and the "your turn" badge. null
 * means no action is pending (active/expired/sold_out) or it's
 * system-driven (scheduled, waiting on the midnight cron). */
export const STATUS_ACTING_ROLE: Partial<Record<DealStatus, Role>> = {
  draft: 'sales',
  pending_city_planning: 'city_planning',
  pending_editorial: 'editorial',
  pending_qa: 'qa',
  pending_scheduling: 'city_planning',
}

export const INTERNAL_ROLES: Role[] = ['admin', 'sales', 'city_planning', 'editorial', 'qa']
