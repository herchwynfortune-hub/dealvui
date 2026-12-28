-- Replaces the old merchant-self-serve deal RLS with one policy per
-- pipeline stage. USING = which rows this role may currently touch;
-- WITH CHECK = which stage they're allowed to move it to. This makes
-- "reject goes back exactly one stage" an RLS-level guarantee, not just
-- app-level discipline.

alter table deal_tiers enable row level security;
alter table deal_stage_events enable row level security;
alter table deal_publish_events enable row level security;

-- deals: public/merchant-owner select widened to include internal staff.
drop policy "deals_select_public_or_owner" on deals;
create policy "deals_select_public_or_staff_or_merchant" on deals
  for select using (
    (status = 'active' and now() between starts_at and ends_at)
    or status in ('expired', 'sold_out')
    or exists (select 1 from merchants m where m.id = deals.merchant_id and m.owner_id = auth.uid())
    or is_internal_staff()
  );

drop policy "deals_insert_owner" on deals;
drop policy "deals_update_owner_or_admin" on deals;

create policy "deals_insert_sales" on deals
  for insert with check ((is_sales() or is_admin()) and status = 'draft' and created_by = auth.uid());

-- Sales: save-in-place while drafting, or submit to City Planning.
create policy "deals_update_sales_draft" on deals
  for update using (status = 'draft' and (is_sales() or is_admin()))
  with check (status in ('draft', 'pending_city_planning') and (is_sales() or is_admin()));

-- City Planning (1st visit): approve to Editorial, or reject back to Sales.
create policy "deals_update_city_planning_review" on deals
  for update using (status = 'pending_city_planning' and (is_city_planning() or is_admin()))
  with check (status in ('draft', 'pending_editorial') and (is_city_planning() or is_admin()));

-- Editorial: save-in-place across multiple sessions while writing copy, or submit to QA.
create policy "deals_update_editorial" on deals
  for update using (status = 'pending_editorial' and (is_editorial() or is_admin()))
  with check (status in ('pending_editorial', 'pending_qa') and (is_editorial() or is_admin()));

-- QA: approve to scheduling, or reject back to Editorial.
create policy "deals_update_qa" on deals
  for update using (status = 'pending_qa' and (is_qa() or is_admin()))
  with check (status in ('pending_editorial', 'pending_scheduling') and (is_qa() or is_admin()));

-- City Planning (2nd visit): assign scheduled_date + rank.
create policy "deals_update_city_planning_schedule" on deals
  for update using (status = 'pending_scheduling' and (is_city_planning() or is_admin()))
  with check (status = 'scheduled' and (is_city_planning() or is_admin()));

-- No client policy permits scheduled -> active. That transition only
-- happens via publish_scheduled_deals(), a SECURITY DEFINER function
-- granted to service_role only (see 0010), called solely by the cron
-- route -- a client can't curl PostgREST to self-publish.

-- deal_tiers: readable wherever the parent deal is; writable only while
-- the parent deal is still in 'draft', by Sales/admin.
create policy "deal_tiers_select" on deal_tiers
  for select using (
    exists (
      select 1 from deals d where d.id = deal_tiers.deal_id
      and (
        (d.status = 'active' and now() between d.starts_at and d.ends_at)
        or d.status in ('expired', 'sold_out')
        or exists (select 1 from merchants m where m.id = d.merchant_id and m.owner_id = auth.uid())
        or is_internal_staff()
      )
    )
  );

create policy "deal_tiers_write_sales_draft" on deal_tiers
  for all using (
    exists (select 1 from deals d where d.id = deal_tiers.deal_id and d.status = 'draft')
    and (is_sales() or is_admin())
  )
  with check (
    exists (select 1 from deals d where d.id = deal_tiers.deal_id and d.status = 'draft')
    and (is_sales() or is_admin())
  );

-- deal_stage_events: internal-staff readable; insert only your own actor_id.
-- This is the audit log, not the authorization gate -- the real
-- authorization already happened on the deals UPDATE in the same request.
create policy "deal_stage_events_select_staff" on deal_stage_events
  for select using (is_internal_staff());

create policy "deal_stage_events_insert_own" on deal_stage_events
  for insert with check (actor_id = auth.uid() and is_internal_staff());

-- deal_publish_events: staff-readable only; written solely by the
-- service-role cron function.
create policy "deal_publish_events_select_staff" on deal_publish_events
  for select using (is_internal_staff());

-- merchants: Sales/City Planning need to pick (or create) any merchant,
-- regardless of approval status, when authoring a deal.
drop policy "merchants_select_public_or_own" on merchants;
create policy "merchants_select_public_or_own_or_staff" on merchants
  for select using (status = 'approved' or owner_id = auth.uid() or is_internal_staff());
