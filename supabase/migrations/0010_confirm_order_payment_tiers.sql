-- Rewrites confirm_order_payment to operate on deal_tiers (via
-- order_items.deal_tier_id) instead of deals directly, now that price/
-- quantity live per-tier. A deal flips to sold_out only once every one of
-- its tiers is exhausted. Also adds publish_scheduled_deals(), called only
-- by the Vercel Cron route, for the midnight auto-publish step.

create or replace function confirm_order_payment(
  p_order_id uuid,
  p_vnp_transaction_no text,
  p_vnp_response_code text,
  -- jsonb array of { order_item_id, deal_tier_id, code }, one entry per
  -- purchased unit.
  p_voucher_rows jsonb
)
returns void as $$
declare
  v_order orders%rowtype;
begin
  select * into v_order from orders where id = p_order_id for update;
  if not found then
    raise exception 'order_not_found';
  end if;
  if v_order.status <> 'pending' then
    raise exception 'order_not_pending';
  end if;

  insert into vouchers (order_item_id, deal_id, customer_id, code)
  select (r->>'order_item_id')::uuid, oi.deal_id, v_order.customer_id, r->>'code'
  from jsonb_array_elements(p_voucher_rows) r
  join order_items oi on oi.id = (r->>'order_item_id')::uuid;

  update deal_tiers t
  set quantity_sold = t.quantity_sold + sub.qty
  from (
    select (x->>'deal_tier_id')::uuid as deal_tier_id, count(*) as qty
    from jsonb_array_elements(p_voucher_rows) x
    group by 1
  ) sub
  where t.id = sub.deal_tier_id;

  -- A deal goes sold_out only once every one of its tiers is exhausted.
  with affected_deals as (
    select distinct oi.deal_id
    from jsonb_array_elements(p_voucher_rows) r
    join order_items oi on oi.id = (r->>'order_item_id')::uuid
  )
  update deals d
  set status = 'sold_out'
  where d.id in (select deal_id from affected_deals)
    and d.status = 'active'
    and not exists (
      select 1 from deal_tiers t where t.deal_id = d.id and t.quantity_sold < t.quantity_total
    );

  update orders
  set status = 'paid', vnp_transaction_no = p_vnp_transaction_no, vnp_response_code = p_vnp_response_code, paid_at = now()
  where id = p_order_id;
end;
$$ language plpgsql security definer set search_path = public;

-- Re-asserted defensively: CREATE OR REPLACE doesn't reliably carry grants
-- over in every Postgres version, and this function must only ever be
-- callable by the service-role VNPay IPN handler (see 0006's rationale).
revoke execute on function confirm_order_payment(uuid, text, text, jsonb) from public, anon, authenticated;
grant execute on function confirm_order_payment(uuid, text, text, jsonb) to service_role;

-- Flips every scheduled deal whose scheduled_date has arrived (Vietnam
-- local time) to active, and logs a deal_publish_events row per deal.
-- Idempotent: re-running it the same day only ever matches rows still in
-- 'scheduled', so it's safe to call more than once.
create or replace function publish_scheduled_deals()
returns setof uuid as $$
  with published as (
    update deals
    set status = 'active'
    where status = 'scheduled'
      and scheduled_date <= (now() at time zone 'Asia/Ho_Chi_Minh')::date
    returning id
  ),
  logged as (
    insert into deal_publish_events (deal_id)
    select id from published
    returning deal_id
  )
  select id from published;
$$ language sql security definer set search_path = public;

revoke execute on function publish_scheduled_deals() from public, anon, authenticated;
grant execute on function publish_scheduled_deals() to service_role;
