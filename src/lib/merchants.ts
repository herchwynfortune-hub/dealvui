import type { SupabaseClient } from '@supabase/supabase-js'
import type { Merchant } from '@/lib/types'

/** The signed-in user's own merchant row, or null if they haven't onboarded
 * yet. RLS scopes this to owner_id = auth.uid(), so an empty result here
 * means "not a merchant," not "unauthorized." */
export async function getOwnMerchant(supabase: SupabaseClient, ownerId: string): Promise<Merchant | null> {
  const { data } = await supabase.from('merchants').select('*').eq('owner_id', ownerId).maybeSingle()
  return data ?? null
}

export interface NewMerchantInput {
  owner_id: string
  business_name: string
  description: string
  address: string
  city_id: string | null
  phone: string
  bank_name: string
  bank_account_number: string
  bank_account_name: string
}

export async function createMerchant(supabase: SupabaseClient, input: NewMerchantInput): Promise<Merchant> {
  const { data, error } = await supabase.from('merchants').insert(input).select().single()
  if (error) throw error
  return data
}

export async function listPendingMerchants(supabase: SupabaseClient): Promise<Merchant[]> {
  const { data, error } = await supabase
    .from('merchants')
    .select('*')
    .eq('status', 'pending')
    .order('created_at', { ascending: true })
  if (error) throw error
  return data
}

export async function setMerchantStatus(
  supabase: SupabaseClient,
  merchantId: string,
  status: 'approved' | 'suspended',
): Promise<void> {
  const { error } = await supabase.from('merchants').update({ status }).eq('id', merchantId)
  if (error) throw error
}
