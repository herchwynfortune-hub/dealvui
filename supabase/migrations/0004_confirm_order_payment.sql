-- Runs the entire payment confirmation as one transaction: issue vouchers,
-- bump each deal's quantity_sold (flipping to sold_out if exhausted), and
-- mark the order paid. If deals_quantity_check (quantity_sold <=
-- quantity_total) is violated by an oversell race, the whole transaction
-- rolls back -- the order stays 'pending' and the caller (the VNPay IPN
-- route) marks it 'failed' for manual reconciliation. No voucher is ever
-- issued without the order also being marked paid, or vice versa.
create or replace function confirm_order_payment(
  p_order_id uuid,
  p_vnp_transaction_no text,
  p_vnp_response_code text,
  -- jsonb array of { order_item_id, deal_id, code }, one entry per
  -- purchased unit (an order_item with quantity=3 contributes 3 entries).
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
  select (r->>'order_item_id')::uuid, (r->>'deal_id')::uuid, v_order.customer_id, r->>'code'
  from jsonb_array_elements(p_voucher_rows) r;

  update deals d
  set
    quantity_sold = d.quantity_sold + sub.qty,
    status = case when d.quantity_sold + sub.qty >= d.quantity_total then 'sold_out' else d.status end
  from (
    select (x->>'deal_id')::uuid as deal_id, count(*) as qty
    from jsonb_array_elements(p_voucher_rows) x
    group by 1
  ) sub
  where d.id = sub.deal_id;

  update orders
  set status = 'paid', vnp_transaction_no = p_vnp_transaction_no, vnp_response_code = p_vnp_response_code, paid_at = now()
  where id = p_order_id;
end;
$$ language plpgsql security definer set search_path = public;

grant execute on function confirm_order_payment(uuid, text, text, jsonb) to service_role;
