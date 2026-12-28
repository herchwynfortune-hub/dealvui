export type Role = 'customer' | 'merchant' | 'admin' | 'sales' | 'city_planning' | 'editorial' | 'qa'

export type MerchantStatus = 'pending' | 'approved' | 'suspended'

export type DealStatus =
  | 'draft'
  | 'pending_city_planning'
  | 'pending_editorial'
  | 'pending_qa'
  | 'pending_scheduling'
  | 'scheduled'
  | 'active'
  | 'expired'
  | 'sold_out'

export type OrderStatus = 'pending' | 'paid' | 'failed' | 'cancelled'

export type VoucherStatus = 'unused' | 'redeemed' | 'expired'

export type PayoutStatus = 'requested' | 'paid'

export interface Profile {
  id: string
  full_name: string
  phone: string | null
  role: Role
  created_at: string
  updated_at: string
}

export interface City {
  id: string
  name: string
  slug: string
  created_at: string
}

export interface Category {
  id: string
  name: string
  slug: string
  icon: string | null
  created_at: string
}

export interface Merchant {
  id: string
  owner_id: string | null
  business_name: string
  description: string | null
  address: string | null
  city_id: string | null
  phone: string | null
  logo_url: string | null
  bank_name: string | null
  bank_account_number: string | null
  bank_account_name: string | null
  contact_email: string | null
  status: MerchantStatus
  created_at: string
  updated_at: string
}

export interface DealTier {
  id: string
  deal_id: string
  label: string
  description: string | null
  original_price: number
  deal_price: number
  quantity_total: number
  quantity_sold: number
  sort_order: number
  created_at: string
  updated_at: string
}

export interface Deal {
  id: string
  merchant_id: string
  category_id: string | null
  city_id: string | null
  title: string
  slug: string
  description: string | null
  terms: string | null
  fine_print: string | null
  images: string[]
  commission_percent: number | null
  status: DealStatus
  created_by: string | null
  last_edited_by: string | null
  scheduled_date: string | null
  rank: number | null
  starts_at: string
  ends_at: string
  created_at: string
  updated_at: string
}

export interface DealWithRelations extends Deal {
  merchant: Pick<Merchant, 'id' | 'business_name' | 'logo_url'> | null
  category: Pick<Category, 'id' | 'name' | 'slug'> | null
  city: Pick<City, 'id' | 'name' | 'slug'> | null
  tiers: DealTier[]
}

export interface DealStageEvent {
  id: string
  deal_id: string
  from_status: DealStatus
  to_status: DealStatus
  actor_id: string
  reason: string | null
  created_at: string
}

export interface DealPublishEvent {
  id: string
  deal_id: string
  published_at: string
  email_sent: boolean
  email_sent_at: string | null
}

export interface Order {
  id: string
  customer_id: string
  status: OrderStatus
  total_amount: number
  currency: string
  vnp_txn_ref: string
  vnp_transaction_no: string | null
  vnp_response_code: string | null
  paid_at: string | null
  created_at: string
  updated_at: string
}

export interface OrderItem {
  id: string
  order_id: string
  deal_id: string
  deal_tier_id: string
  unit_price: number
  quantity: number
  subtotal: number
  created_at: string
}

export interface Voucher {
  id: string
  order_item_id: string
  deal_id: string
  customer_id: string
  code: string
  status: VoucherStatus
  redeemed_at: string | null
  redeemed_by: string | null
  created_at: string
}

export interface Review {
  id: string
  deal_id: string
  customer_id: string
  rating: number
  comment: string | null
  created_at: string
}

export interface PayoutRequest {
  id: string
  merchant_id: string
  amount: number
  status: PayoutStatus
  requested_at: string
  paid_at: string | null
  admin_note: string | null
}

export interface CartItem {
  dealId: string
  tierId: string
  tierLabel: string
  slug: string
  title: string
  dealPrice: number
  quantity: number
  imageUrl: string | null
}
