import type { SupabaseClient } from '@supabase/supabase-js'
import type { Deal, DealStatus } from '@/lib/types'

export interface TransitionResult {
  deal: Deal | null
  /** true when the row's updated_at didn't match what the editor loaded --
   * someone else changed it first. The caller should reload and show the
   * new last_edited_by/updated_at rather than silently retrying. */
  conflict: boolean
}

/** Shared by every stage-transition function below: updates the deal only
 * if it's still at expectedUpdatedAt (optimistic concurrency -- no
 * real-time collaborative editing, just "don't silently clobber someone
 * else's change"), then logs the transition. Two sequential calls, not one
 * atomic RPC -- a missing audit row on a crash mid-transition is an
 * acceptable, visible gap for an internal tool; it's confirm_order_payment
 * (real money, real vouchers) that needs true atomicity, not this. */
async function transitionDeal(
  supabase: SupabaseClient,
  dealId: string,
  expectedUpdatedAt: string,
  toStatus: DealStatus,
  actorId: string,
  reason: string | null,
  extraFields: Record<string, unknown> = {},
): Promise<TransitionResult> {
  const { data: current } = await supabase.from('deals').select('status').eq('id', dealId).single()
  if (!current) return { deal: null, conflict: false }
  const fromStatus = current.status as DealStatus

  const { data: deal, error } = await supabase
    .from('deals')
    .update({ ...extraFields, status: toStatus })
    .eq('id', dealId)
    .eq('updated_at', expectedUpdatedAt)
    .select()
    .maybeSingle()

  if (error) throw error
  if (!deal) return { deal: null, conflict: true }

  const { error: eventError } = await supabase.from('deal_stage_events').insert({
    deal_id: dealId,
    from_status: fromStatus,
    to_status: toStatus,
    actor_id: actorId,
    reason,
  })
  if (eventError) throw eventError

  return { deal, conflict: false }
}

export function submitToCityPlanning(supabase: SupabaseClient, dealId: string, expectedUpdatedAt: string, actorId: string) {
  return transitionDeal(supabase, dealId, expectedUpdatedAt, 'pending_city_planning', actorId, null)
}

export function cityPlanningApprove(supabase: SupabaseClient, dealId: string, expectedUpdatedAt: string, actorId: string) {
  return transitionDeal(supabase, dealId, expectedUpdatedAt, 'pending_editorial', actorId, null)
}

export function cityPlanningReject(
  supabase: SupabaseClient,
  dealId: string,
  expectedUpdatedAt: string,
  actorId: string,
  reason: string,
) {
  return transitionDeal(supabase, dealId, expectedUpdatedAt, 'draft', actorId, reason)
}

export interface EditorialCopyFields {
  title: string
  description: string
  terms: string
  fine_print: string
}

/** Saves copy in place without advancing the stage -- Editorial can work
 * across multiple sessions before submitting. No stage event is logged
 * here since the audit trail records transitions, not in-stage edits. */
export async function editorialSaveDraft(
  supabase: SupabaseClient,
  dealId: string,
  expectedUpdatedAt: string,
  copy: EditorialCopyFields,
): Promise<TransitionResult> {
  const { data: deal, error } = await supabase
    .from('deals')
    .update(copy)
    .eq('id', dealId)
    .eq('updated_at', expectedUpdatedAt)
    .select()
    .maybeSingle()
  if (error) throw error
  return { deal: deal ?? null, conflict: !deal }
}

export function editorialSubmitToQA(supabase: SupabaseClient, dealId: string, expectedUpdatedAt: string, actorId: string) {
  return transitionDeal(supabase, dealId, expectedUpdatedAt, 'pending_qa', actorId, null)
}

export function qaApprove(supabase: SupabaseClient, dealId: string, expectedUpdatedAt: string, actorId: string) {
  return transitionDeal(supabase, dealId, expectedUpdatedAt, 'pending_scheduling', actorId, null)
}

export function qaReject(supabase: SupabaseClient, dealId: string, expectedUpdatedAt: string, actorId: string, reason: string) {
  return transitionDeal(supabase, dealId, expectedUpdatedAt, 'pending_editorial', actorId, reason)
}

export function scheduleDeal(
  supabase: SupabaseClient,
  dealId: string,
  expectedUpdatedAt: string,
  actorId: string,
  scheduledDate: string,
  rank: number,
) {
  return transitionDeal(supabase, dealId, expectedUpdatedAt, 'scheduled', actorId, null, {
    scheduled_date: scheduledDate,
    rank,
  })
}
