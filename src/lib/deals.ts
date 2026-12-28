import type { SupabaseClient } from '@supabase/supabase-js'
import type { Deal, DealStatus, DealWithRelations } from '@/lib/types'

const DEAL_WITH_RELATIONS_SELECT = `
  *,
  merchant:merchants(id, business_name, logo_url),
  category:categories(id, name, slug),
  city:cities(id, name, slug)
`

export interface DealFilters {
  // IDs, not slugs -- filters run directly against deals.city_id /
  // deals.category_id (both indexed), rather than relying on PostgREST's
  // inner-join-only support for filtering by an embedded resource's column.
  // Resolve a slug from the URL to an id (via listCities/listCategories)
  // before calling this.
  cityId?: string
  categoryId?: string
  query?: string
  limit?: number
}

/** Public browsing: RLS already restricts this to status='active' deals
 * within their active window, so no status filter is applied here. */
export async function listActiveDeals(supabase: SupabaseClient, filters: DealFilters = {}): Promise<DealWithRelations[]> {
  let q = supabase
    .from('deals')
    .select(DEAL_WITH_RELATIONS_SELECT)
    .order('created_at', { ascending: false })

  if (filters.cityId) q = q.eq('city_id', filters.cityId)
  if (filters.categoryId) q = q.eq('category_id', filters.categoryId)
  if (filters.query) q = q.ilike('title', `%${filters.query}%`)
  if (filters.limit) q = q.limit(filters.limit)

  const { data, error } = await q
  if (error) throw error
  return data as unknown as DealWithRelations[]
}

export async function getDealBySlug(supabase: SupabaseClient, slug: string): Promise<DealWithRelations | null> {
  const { data } = await supabase.from('deals').select(DEAL_WITH_RELATIONS_SELECT).eq('slug', slug).single()
  return (data as unknown as DealWithRelations) ?? null
}

/** Merchant's own deals, any status -- RLS allows this via the owner check. */
export async function listMerchantDeals(supabase: SupabaseClient, merchantId: string): Promise<Deal[]> {
  const { data, error } = await supabase
    .from('deals')
    .select('*')
    .eq('merchant_id', merchantId)
    .order('created_at', { ascending: false })
  if (error) throw error
  return data
}

export interface NewDealInput {
  merchant_id: string
  category_id: string | null
  city_id: string | null
  title: string
  slug: string
  description: string
  terms: string
  fine_print: string
  images: string[]
  original_price: number
  deal_price: number
  quantity_total: number
  starts_at: string
  ends_at: string
}

export async function createDeal(supabase: SupabaseClient, input: NewDealInput): Promise<Deal> {
  const { data, error } = await supabase
    .from('deals')
    .insert({ ...input, status: 'pending_review' satisfies DealStatus })
    .select()
    .single()
  if (error) throw error
  return data
}

export async function updateDeal(supabase: SupabaseClient, dealId: string, input: Partial<NewDealInput>): Promise<Deal> {
  // Any edit sends an active/rejected deal back to pending_review for re-approval.
  const { data, error } = await supabase
    .from('deals')
    .update({ ...input, status: 'pending_review' satisfies DealStatus, rejection_reason: null })
    .eq('id', dealId)
    .select()
    .single()
  if (error) throw error
  return data
}

/** Admin-only in practice (RLS enforces it) -- approve a pending deal. */
export async function approveDeal(supabase: SupabaseClient, dealId: string): Promise<void> {
  const { error } = await supabase.from('deals').update({ status: 'active' satisfies DealStatus }).eq('id', dealId)
  if (error) throw error
}

export async function rejectDeal(supabase: SupabaseClient, dealId: string, reason: string): Promise<void> {
  const { error } = await supabase
    .from('deals')
    .update({ status: 'rejected' satisfies DealStatus, rejection_reason: reason })
    .eq('id', dealId)
  if (error) throw error
}

export async function listPendingDeals(supabase: SupabaseClient): Promise<DealWithRelations[]> {
  const { data, error } = await supabase
    .from('deals')
    .select(DEAL_WITH_RELATIONS_SELECT)
    .eq('status', 'pending_review')
    .order('created_at', { ascending: true })
  if (error) throw error
  return data as unknown as DealWithRelations[]
}
