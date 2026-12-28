import type { SupabaseClient } from '@supabase/supabase-js'
import type { Review } from '@/lib/types'

export async function listDealReviews(supabase: SupabaseClient, dealId: string): Promise<Review[]> {
  const { data, error } = await supabase
    .from('reviews')
    .select('*')
    .eq('deal_id', dealId)
    .order('created_at', { ascending: false })
  if (error) throw error
  return data
}

export async function createReview(
  supabase: SupabaseClient,
  dealId: string,
  customerId: string,
  rating: number,
  comment: string,
): Promise<Review> {
  const { data, error } = await supabase
    .from('reviews')
    .insert({ deal_id: dealId, customer_id: customerId, rating, comment })
    .select()
    .single()
  if (error) throw error
  return data
}
