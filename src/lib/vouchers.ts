import type { SupabaseClient } from '@supabase/supabase-js'
import { customAlphabet } from 'nanoid'
import type { Voucher } from '@/lib/types'

const nanoid = customAlphabet('ABCDEFGHJKLMNPQRSTUVWXYZ23456789', 10)

export function generateVoucherCode(): string {
  return `VD-${nanoid()}`
}

export interface VoucherWithDeal extends Voucher {
  deal: { title: string; slug: string; images: string[] } | null
}

export async function listOwnVouchers(supabase: SupabaseClient, customerId: string): Promise<VoucherWithDeal[]> {
  const { data, error } = await supabase
    .from('vouchers')
    .select('*, deal:deals(title, slug, images)')
    .eq('customer_id', customerId)
    .order('created_at', { ascending: false })
  if (error) throw error
  return data as unknown as VoucherWithDeal[]
}

export interface RedeemResult {
  voucher: Voucher | null
  reason?: 'not_found_or_already_redeemed'
}

/** Flips a voucher unused -> redeemed. The WHERE status='unused' guard
 * makes a concurrent double-scan a no-op: a second attempt matches 0 rows
 * instead of redeeming twice. RLS further scopes `code` visibility to
 * vouchers for deals the calling merchant owns. */
export async function redeemVoucher(supabase: SupabaseClient, code: string, redeemedBy: string): Promise<RedeemResult> {
  const { data, error } = await supabase
    .from('vouchers')
    .update({ status: 'redeemed', redeemed_at: new Date().toISOString(), redeemed_by: redeemedBy })
    .eq('code', code.trim().toUpperCase())
    .eq('status', 'unused')
    .select()
    .maybeSingle()

  if (error) throw error
  if (!data) return { voucher: null, reason: 'not_found_or_already_redeemed' }
  return { voucher: data }
}
