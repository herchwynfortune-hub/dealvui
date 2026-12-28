-- RLS: the query itself is the authorization check. App code treats an
-- empty/null result as "not authorized" rather than branching on a
-- client-held role flag.

create or replace function is_admin()
returns boolean as $$
  select exists (
    select 1 from profiles where id = auth.uid() and role = 'admin'
  );
$$ language sql stable security definer set search_path = public;

-- Blocks role escalation (e.g. a customer setting their own role to
-- 'admin'). A self-referencing subquery inside a WITH CHECK clause isn't
-- reliable for comparing old-vs-new on the same row being updated, so this
-- is enforced with a trigger instead, which has real OLD/NEW access.
create or replace function prevent_role_escalation()
returns trigger as $$
begin
  if new.role is distinct from old.role and not is_admin() then
    raise exception 'Only admins can change a profile role';
  end if;
  return new;
end;
$$ language plpgsql security definer set search_path = public;

create trigger profiles_prevent_role_escalation
  before update on profiles
  for each row execute function prevent_role_escalation();

alter table profiles enable row level security;
alter table cities enable row level security;
alter table categories enable row level security;
alter table merchants enable row level security;
alter table deals enable row level security;
alter table orders enable row level security;
alter table order_items enable row level security;
alter table vouchers enable row level security;
alter table reviews enable row level security;
alter table payout_requests enable row level security;

-- profiles --------------------------------------------------------------

create policy "profiles_select_own" on profiles
  for select using (id = auth.uid() or is_admin());

create policy "profiles_update_own" on profiles
  for update using (id = auth.uid() or is_admin())
  with check (id = auth.uid() or is_admin());

create policy "profiles_insert_own" on profiles
  for insert with check (id = auth.uid() and role in ('customer', 'merchant'));

-- cities / categories -----------------------------------------------------

create policy "cities_select_all" on cities for select using (true);
create policy "cities_admin_write" on cities for all using (is_admin()) with check (is_admin());

create policy "categories_select_all" on categories for select using (true);
create policy "categories_admin_write" on categories for all using (is_admin()) with check (is_admin());

-- merchants ---------------------------------------------------------------

create policy "merchants_select_public_or_own" on merchants
  for select using (status = 'approved' or owner_id = auth.uid() or is_admin());

create policy "merchants_insert_own" on merchants
  for insert with check (owner_id = auth.uid());

create policy "merchants_update_own_or_admin" on merchants
  for update using (owner_id = auth.uid() or is_admin())
  with check (owner_id = auth.uid() or is_admin());

-- deals ---------------------------------------------------------------------

create policy "deals_select_public_or_owner" on deals
  for select using (
    (status = 'active' and now() between starts_at and ends_at)
    or exists (select 1 from merchants m where m.id = deals.merchant_id and m.owner_id = auth.uid())
    or is_admin()
  );

create policy "deals_insert_owner" on deals
  for insert with check (
    exists (select 1 from merchants m where m.id = deals.merchant_id and m.owner_id = auth.uid())
  );

create policy "deals_update_owner_or_admin" on deals
  for update using (
    exists (select 1 from merchants m where m.id = deals.merchant_id and m.owner_id = auth.uid())
    or is_admin()
  )
  with check (
    exists (select 1 from merchants m where m.id = deals.merchant_id and m.owner_id = auth.uid())
    or is_admin()
  );

-- orders / order_items --------------------------------------------------
-- No client update policy on status at all. Only the service-role IPN
-- handler (which bypasses RLS) marks an order paid/failed.

create policy "orders_select_own_or_admin" on orders
  for select using (customer_id = auth.uid() or is_admin());

create policy "orders_insert_own" on orders
  for insert with check (customer_id = auth.uid());

create policy "order_items_select" on order_items
  for select using (
    exists (select 1 from orders o where o.id = order_items.order_id and o.customer_id = auth.uid())
    or exists (
      select 1 from deals d join merchants m on m.id = d.merchant_id
      where d.id = order_items.deal_id and m.owner_id = auth.uid()
    )
    or is_admin()
  );

create policy "order_items_insert_own_order" on order_items
  for insert with check (
    exists (select 1 from orders o where o.id = order_items.order_id and o.customer_id = auth.uid())
  );

-- vouchers ------------------------------------------------------------------

create policy "vouchers_select_own_or_merchant_or_admin" on vouchers
  for select using (
    customer_id = auth.uid()
    or exists (
      select 1 from deals d join merchants m on m.id = d.merchant_id
      where d.id = vouchers.deal_id and m.owner_id = auth.uid()
    )
    or is_admin()
  );

-- Redemption: merchant owning the deal can flip unused -> redeemed.
-- Combined with an app-level `WHERE status = 'unused'`, a concurrent
-- double-scan updates 0 rows instead of redeeming twice.
create policy "vouchers_update_redeem_by_merchant_or_admin" on vouchers
  for update using (
    exists (
      select 1 from deals d join merchants m on m.id = d.merchant_id
      where d.id = vouchers.deal_id and m.owner_id = auth.uid()
    )
    or is_admin()
  )
  with check (
    exists (
      select 1 from deals d join merchants m on m.id = d.merchant_id
      where d.id = vouchers.deal_id and m.owner_id = auth.uid()
    )
    or is_admin()
  );

-- reviews ---------------------------------------------------------------------

create policy "reviews_select_all" on reviews for select using (true);

create policy "reviews_insert_own" on reviews
  for insert with check (customer_id = auth.uid());

create policy "reviews_update_own" on reviews
  for update using (customer_id = auth.uid()) with check (customer_id = auth.uid());

-- payout_requests ---------------------------------------------------------

create policy "payout_requests_select_own_or_admin" on payout_requests
  for select using (
    exists (select 1 from merchants m where m.id = payout_requests.merchant_id and m.owner_id = auth.uid())
    or is_admin()
  );

create policy "payout_requests_insert_own" on payout_requests
  for insert with check (
    exists (select 1 from merchants m where m.id = payout_requests.merchant_id and m.owner_id = auth.uid())
  );

-- Only admin can mark a payout paid.
create policy "payout_requests_update_admin_only" on payout_requests
  for update using (is_admin()) with check (is_admin());
