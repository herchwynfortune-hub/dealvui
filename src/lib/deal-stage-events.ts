import type { SupabaseClient } from '@supabase/supabase-js'
import type { DealStageEvent } from '@/lib/types'

export interface DealStageEventWithActor extends DealStageEvent {
  actor: { full_name: string } | null
}

export async function listStageEvents(supabase: SupabaseClient, dealId: string): Promise<DealStageEventWithActor[]> {
  const { data, error } = await supabase
    .from('deal_stage_events')
    .select('*, actor:profiles(full_name)')
    .eq('deal_id', dealId)
    .order('created_at', { ascending: false })
  if (error) throw error
  return data as unknown as DealStageEventWithActor[]
}
