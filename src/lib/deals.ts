import type { SupabaseClient } from '@supabase/supabase-js'
import type { Deal, DealStatus, DealWithRelations } from '@/lib/types'

const DEAL_WITH_RELATIONS_SELECT = `
  *,
  merchant:merchants(id, business_name, logo_url),
  category:categories(id, name, slug),
  city:cities(id, name, slug),
  tiers:deal_tiers(*)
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

function withOrderedTiers<T extends { tiers?: { sort_order: number }[] }>(deal: T): T {
  deal.tiers?.sort((a, b) => a.sort_order - b.sort_order)
  return deal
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
  return (data as unknown as DealWithRelations[]).map(withOrderedTiers)
}

export async function getDealBySlug(supabase: SupabaseClient, slug: string): Promise<DealWithRelations | null> {
  const { data } = await supabase.from('deals').select(DEAL_WITH_RELATIONS_SELECT).eq('slug', slug).single()
  return data ? withOrderedTiers(data as unknown as DealWithRelations) : null
}

/** Merchant's own deals, read-only, any status -- RLS allows this via the
 * owner check. Deal authoring now lives with Sales/internal staff; this is
 * just for merchants to see where their deal is in the pipeline. */
export async function listMerchantDeals(supabase: SupabaseClient, merchantId: string): Promise<DealWithRelations[]> {
  const { data, error } = await supabase
    .from('deals')
    .select(DEAL_WITH_RELATIONS_SELECT)
    .eq('merchant_id', merchantId)
    .order('created_at', { ascending: false })
  if (error) throw error
  return (data as unknown as DealWithRelations[]).map(withOrderedTiers)
}

export async function listDealsByStatus(supabase: SupabaseClient, status: DealStatus): Promise<DealWithRelations[]> {
  const { data, error } = await supabase
    .from('deals')
    .select(DEAL_WITH_RELATIONS_SELECT)
    .eq('status', status)
    .order('updated_at', { ascending: true })
  if (error) throw error
  return (data as unknown as DealWithRelations[]).map(withOrderedTiers)
}

export async function getDealById(supabase: SupabaseClient, dealId: string): Promise<DealWithRelations | null> {
  const { data } = await supabase.from('deals').select(DEAL_WITH_RELATIONS_SELECT).eq('id', dealId).single()
  return data ? withOrderedTiers(data as unknown as DealWithRelations) : null
}

export interface DealContentInput {
  merchant_id: string
  category_id: string | null
  city_id: string | null
  title: string
  slug: string
  description: string
  terms: string
  fine_print: string
  images: string[]
  commission_percent: number | null
  starts_at: string
  ends_at: string
}

/** Sales creates a deal directly in 'draft' -- RLS's deals_insert_sales
 * policy requires created_by = auth.uid(), status = 'draft'. */
export async function createDraftDeal(
  supabase: SupabaseClient,
  input: DealContentInput,
  createdBy: string,
): Promise<Deal> {
  const { data, error } = await supabase
    .from('deals')
    .insert({ ...input, status: 'draft' satisfies DealStatus, created_by: createdBy })
    .select()
    .single()
  if (error) throw error
  return data
}

/** Updates a draft deal's content fields without changing its stage --
 * only valid while status='draft', matching deals_update_sales_draft. */
export async function updateDraftDeal(
  supabase: SupabaseClient,
  dealId: string,
  input: Partial<DealContentInput>,
): Promise<Deal> {
  const { data, error } = await supabase.from('deals').update(input).eq('id', dealId).select().single()
  if (error) throw error
  return data
}
