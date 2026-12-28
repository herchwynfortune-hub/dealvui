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

/** Every merchant regardless of approval status -- for Sales/City Planning
 * picking a business to run a deal for. RLS (is_internal_staff()) is what
 * actually allows seeing unapproved merchants here. */
export async function listAllMerchants(supabase: SupabaseClient): Promise<Merchant[]> {
  const { data, error } = await supabase.from('merchants').select('*').order('business_name', { ascending: true })
  if (error) throw error
  return data
}

export interface NewMerchantProfileInput {
  business_name: string
  description: string
  address: string
  city_id: string | null
  phone: string
  bank_name: string
  bank_account_number: string
  bank_account_name: string
  contact_email: string
}

export interface CreateMerchantProfileResult {
  merchant: Merchant
  /** Set when the merchant profile was created but the invite email
   * failed to send -- the profile still exists and is usable, the
   * business just won't have a login yet. */
  inviteWarning?: string
}

/** Creates a merchant profile with no owner yet, and sends that email an
 * invite to claim it -- for Sales/City Planning closing a deal with a
 * business that's never used the system before. Goes through a server
 * route because sending the invite needs the service-role admin API,
 * which the browser client can't call directly. */
export async function createMerchantProfile(input: NewMerchantProfileInput): Promise<CreateMerchantProfileResult> {
  const res = await fetch('/api/internal/merchants', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(input),
  })
  const data = await res.json()
  if (!res.ok) throw new Error(data.error ?? 'Không thể tạo hồ sơ người bán')
  return { merchant: data.merchant, inviteWarning: data.inviteError }
}
