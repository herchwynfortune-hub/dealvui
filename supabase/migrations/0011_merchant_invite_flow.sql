-- Lets Sales or City Planning create a merchant profile on the spot for a
-- business that has no account yet (matching how Groupon itself worked --
-- a sales rep closes a deal before the merchant has ever logged in). The
-- business still needs a real login eventually, since /merchant/redeem
-- requires one to redeem vouchers in person, so this is "create the
-- profile now, invite the login later," not "no login ever."

alter table merchants alter column owner_id drop not null;
alter table merchants add column contact_email text;
alter table merchants add constraint merchants_owner_or_contact_check
  check (owner_id is not null or contact_email is not null);

drop policy "merchants_insert_own" on merchants;
create policy "merchants_insert_own_or_staff" on merchants
  for insert with check (
    owner_id = auth.uid()
    or (
      (is_sales() or is_city_planning() or is_admin())
      and owner_id is null
      and contact_email is not null
    )
  );

-- Claims a Sales/City-Planning-created merchant profile the moment its
-- invited owner finishes signing up (via Supabase's inviteUserByEmail,
-- which still fires this same auth.users insert trigger), matching the
-- invite's email to the merchant row that was waiting for it.
create or replace function handle_new_user()
returns trigger as $$
declare
  requested_role text := new.raw_user_meta_data->>'role';
begin
  if requested_role not in ('customer', 'merchant') then
    requested_role := 'customer';
  end if;

  insert into public.profiles (id, full_name, role)
  values (new.id, coalesce(new.raw_user_meta_data->>'full_name', ''), requested_role);

  update public.merchants
  set owner_id = new.id
  where owner_id is null and contact_email = new.email;

  return new;
end;
$$ language plpgsql security definer set search_path = public;
