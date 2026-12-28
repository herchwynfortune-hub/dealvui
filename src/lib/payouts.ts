import type { SupabaseClient } from '@supabase/supabase-js'
import type { PayoutRequest } from '@/lib/types'

/** Status tracking only -- requesting or marking a payout here never moves
 * money. The admin pays the merchant through their own bank/VNPay
 * dashboard outside this app, then marks the request "paid" to record it. */
export async function requestPayout(supabase: SupabaseClient, merchantId: string, amount: number): Promise<PayoutRequest> {
  const { data, error } = await supabase
    .from('payout_requests')
    .insert({ merchant_id: merchantId, amount })
    .select()
    .single()
  if (error) throw error
  return data
}

export async function listOwnPayoutRequests(supabase: SupabaseClient, merchantId: string): Promise<PayoutRequest[]> {
  const { data, error } = await supabase
    .from('payout_requests')
    .select('*')
    .eq('merchant_id', merchantId)
    .order('requested_at', { ascending: false })
  if (error) throw error
  return data
}

export interface PayoutRequestWithMerchant extends PayoutRequest {
  merchant: {
    business_name: string
    bank_name: string | null
    bank_account_number: string | null
    bank_account_name: string | null
  } | null
}

export async function listAllPayoutRequests(supabase: SupabaseClient): Promise<PayoutRequestWithMerchant[]> {
  const { data, error } = await supabase
    .from('payout_requests')
    .select('*, merchant:merchants(business_name, bank_name, bank_account_number, bank_account_name)')
    .order('requested_at', { ascending: false })
  if (error) throw error
  return data as unknown as PayoutRequestWithMerchant[]
}

export async function markPayoutPaid(supabase: SupabaseClient, payoutId: string, adminNote?: string): Promise<void> {
  const { error } = await supabase
    .from('payout_requests')
    .update({ status: 'paid', paid_at: new Date().toISOString(), admin_note: adminNote ?? null })
    .eq('id', payoutId)
  if (error) throw error
}
