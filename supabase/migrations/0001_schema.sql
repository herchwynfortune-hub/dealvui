-- VietDeal core schema
-- snake_case tables/columns, UUID PKs, created_at/updated_at timestamps,
-- <entity>_id FK naming, string-union status columns mirrored in src/lib/types.ts

create extension if not exists "pgcrypto";

create or replace function set_updated_at()
returns trigger as $$
begin
  new.updated_at = now();
  return new;
end;
$$ language plpgsql;

-- profiles: 1:1 with auth.users
create table profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text not null,
  phone text,
  role text not null default 'customer' check (role in ('customer', 'merchant', 'admin')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create trigger profiles_set_updated_at
  before update on profiles
  for each row execute function set_updated_at();

-- Creates the profiles row from auth.users metadata set at signUp()
-- (full_name, role). SECURITY DEFINER so it runs regardless of whether a
-- session/JWT exists yet (e.g. email confirmation pending) -- a client-side
-- insert would otherwise depend on auth.uid() being set immediately, which
-- isn't guaranteed right after signUp().
create or replace function handle_new_user()
returns trigger as $$
declare
  requested_role text := new.raw_user_meta_data->>'role';
begin
  -- Self-service signup can only ever create a customer or merchant.
  -- 'admin' can never come from client-supplied metadata, no matter what a
  -- caller puts in signUp()'s options.data -- admins are promoted later by
  -- an existing admin via the profiles RLS policy + role-escalation trigger.
  if requested_role not in ('customer', 'merchant') then
    requested_role := 'customer';
  end if;

  insert into public.profiles (id, full_name, role)
  values (new.id, coalesce(new.raw_user_meta_data->>'full_name', ''), requested_role);
  return new;
end;
$$ language plpgsql security definer set search_path = public;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function handle_new_user();

create table cities (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  slug text not null unique,
  created_at timestamptz not null default now()
);

create table categories (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  slug text not null unique,
  icon text,
  created_at timestamptz not null default now()
);

create table merchants (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references profiles(id) on delete cascade,
  business_name text not null,
  description text,
  address text,
  city_id uuid references cities(id),
  phone text,
  logo_url text,
  -- Display-only, read by the admin to make a manual bank transfer outside this app.
  -- Never used programmatically to move money.
  bank_name text,
  bank_account_number text,
  bank_account_name text,
  status text not null default 'pending' check (status in ('pending', 'approved', 'suspended')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create trigger merchants_set_updated_at
  before update on merchants
  for each row execute function set_updated_at();

create index merchants_owner_id_idx on merchants(owner_id);

create table deals (
  id uuid primary key default gen_random_uuid(),
  merchant_id uuid not null references merchants(id) on delete cascade,
  category_id uuid references categories(id),
  city_id uuid references cities(id),
  title text not null,
  slug text not null unique,
  description text,
  terms text,
  fine_print text,
  images jsonb not null default '[]'::jsonb,
  original_price numeric(12, 0) not null check (original_price >= 0),
  deal_price numeric(12, 0) not null check (deal_price >= 0),
  quantity_total int not null check (quantity_total > 0),
  quantity_sold int not null default 0 check (quantity_sold >= 0),
  starts_at timestamptz not null default now(),
  ends_at timestamptz not null,
  status text not null default 'draft'
    check (status in ('draft', 'pending_review', 'active', 'rejected', 'expired', 'sold_out')),
  rejection_reason text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint deals_price_check check (deal_price <= original_price),
  constraint deals_quantity_check check (quantity_sold <= quantity_total)
);

create trigger deals_set_updated_at
  before update on deals
  for each row execute function set_updated_at();

create index deals_status_city_category_idx on deals(status, city_id, category_id);
create index deals_merchant_id_idx on deals(merchant_id);

create table orders (
  id uuid primary key default gen_random_uuid(),
  customer_id uuid not null references profiles(id) on delete cascade,
  status text not null default 'pending' check (status in ('pending', 'paid', 'failed', 'cancelled')),
  total_amount numeric(12, 0) not null check (total_amount >= 0),
  currency text not null default 'VND',
  vnp_txn_ref text not null unique,
  vnp_transaction_no text,
  vnp_response_code text,
  paid_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create trigger orders_set_updated_at
  before update on orders
  for each row execute function set_updated_at();

create index orders_customer_id_idx on orders(customer_id);

create table order_items (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references orders(id) on delete cascade,
  deal_id uuid not null references deals(id),
  unit_price numeric(12, 0) not null check (unit_price >= 0),
  quantity int not null check (quantity > 0),
  subtotal numeric(12, 0) not null check (subtotal >= 0),
  created_at timestamptz not null default now()
);

create index order_items_order_id_idx on order_items(order_id);
create index order_items_deal_id_idx on order_items(deal_id);

create table vouchers (
  id uuid primary key default gen_random_uuid(),
  order_item_id uuid not null references order_items(id) on delete cascade,
  deal_id uuid not null references deals(id),
  customer_id uuid not null references profiles(id),
  code text not null unique,
  status text not null default 'unused' check (status in ('unused', 'redeemed', 'expired')),
  redeemed_at timestamptz,
  redeemed_by uuid references profiles(id),
  created_at timestamptz not null default now()
);

create index vouchers_customer_id_idx on vouchers(customer_id);
create index vouchers_deal_id_idx on vouchers(deal_id);

create table reviews (
  id uuid primary key default gen_random_uuid(),
  deal_id uuid not null references deals(id) on delete cascade,
  customer_id uuid not null references profiles(id) on delete cascade,
  rating int not null check (rating between 1 and 5),
  comment text,
  created_at timestamptz not null default now(),
  unique (deal_id, customer_id)
);

create index reviews_deal_id_idx on reviews(deal_id);

-- Status tracking only. No money is moved by this table or any function
-- touching it -- an admin marks a request "paid" after actually paying the
-- merchant through their own bank/VNPay dashboard outside this app.
create table payout_requests (
  id uuid primary key default gen_random_uuid(),
  merchant_id uuid not null references merchants(id) on delete cascade,
  amount numeric(12, 0) not null check (amount >= 0),
  status text not null default 'requested' check (status in ('requested', 'paid')),
  requested_at timestamptz not null default now(),
  paid_at timestamptz,
  admin_note text
);

create index payout_requests_merchant_id_idx on payout_requests(merchant_id);
