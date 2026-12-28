import type { SupabaseClient } from '@supabase/supabase-js'
import type { Deal, DealTier } from '@/lib/types'
import { createDraftDeal, type DealContentInput } from '@/lib/deals'

export interface TierInput {
  label: string
  description: string
  original_price: number
  deal_price: number
  quantity_total: number
}

/** Atomic-in-practice create: the deal row, then its tiers. A deal with no
 * tiers can't be submitted anywhere useful, so the Sales form always
 * collects at least one tier before calling this -- Postgres can't express
 * "at least one child row" as a plain CHECK, so this is enforced here. */
export async function createDealWithTiers(
  supabase: SupabaseClient,
  dealInput: DealContentInput,
  tiers: TierInput[],
  createdBy: string,
): Promise<Deal> {
  if (tiers.length === 0) throw new Error('A deal needs at least one price tier')

  const deal = await createDraftDeal(supabase, dealInput, createdBy)

  const { error } = await supabase.from('deal_tiers').insert(
    tiers.map((tier, index) => ({
      deal_id: deal.id,
      label: tier.label,
      description: tier.description || null,
      original_price: tier.original_price,
      deal_price: tier.deal_price,
      quantity_total: tier.quantity_total,
      sort_order: index,
    })),
  )
  if (error) throw error

  return deal
}

/** Replaces all of a draft deal's tiers wholesale (delete + re-insert) --
 * simpler and safer than diffing for a form that just submits its full
 * current tier list. Only valid while status='draft', matching
 * deal_tiers_write_sales_draft. */
export async function replaceDealTiers(supabase: SupabaseClient, dealId: string, tiers: TierInput[]): Promise<void> {
  if (tiers.length === 0) throw new Error('A deal needs at least one price tier')

  const { error: deleteError } = await supabase.from('deal_tiers').delete().eq('deal_id', dealId)
  if (deleteError) throw deleteError

  const { error: insertError } = await supabase.from('deal_tiers').insert(
    tiers.map((tier, index) => ({
      deal_id: dealId,
      label: tier.label,
      description: tier.description || null,
      original_price: tier.original_price,
      deal_price: tier.deal_price,
      quantity_total: tier.quantity_total,
      sort_order: index,
    })),
  )
  if (insertError) throw insertError
}

export async function listDealTiers(supabase: SupabaseClient, dealId: string): Promise<DealTier[]> {
  const { data, error } = await supabase
    .from('deal_tiers')
    .select('*')
    .eq('deal_id', dealId)
    .order('sort_order', { ascending: true })
  if (error) throw error
  return data
}
