-- New internal staff roles + the 9-stage editorial pipeline replacing the
-- old draft -> pending_review -> active/rejected flow.

alter table profiles drop constraint profiles_role_check;
alter table profiles add constraint profiles_role_check
  check (role in ('customer', 'merchant', 'admin', 'sales', 'city_planning', 'editorial', 'qa'));

-- handle_new_user() and prevent_role_escalation() need no changes: both are
-- already role-value-agnostic, and handle_new_user() already clamps
-- self-service signup to 'customer'/'merchant' only -- these four new
-- roles are already unreachable except via direct admin promotion, exactly
-- like 'admin' itself.

create or replace function is_sales() returns boolean as $$
  select exists (select 1 from profiles where id = auth.uid() and role = 'sales');
$$ language sql stable security definer set search_path = public;

create or replace function is_city_planning() returns boolean as $$
  select exists (select 1 from profiles where id = auth.uid() and role = 'city_planning');
$$ language sql stable security definer set search_path = public;

create or replace function is_editorial() returns boolean as $$
  select exists (select 1 from profiles where id = auth.uid() and role = 'editorial');
$$ language sql stable security definer set search_path = public;

create or replace function is_qa() returns boolean as $$
  select exists (select 1 from profiles where id = auth.uid() and role = 'qa');
$$ language sql stable security definer set search_path = public;

create or replace function is_internal_staff() returns boolean as $$
  select exists (
    select 1 from profiles
    where id = auth.uid() and role in ('admin', 'sales', 'city_planning', 'editorial', 'qa')
  );
$$ language sql stable security definer set search_path = public;

-- Pipeline: draft (Sales) -> pending_city_planning (1st review) ->
-- pending_editorial (copywriting) -> pending_qa -> pending_scheduling
-- (2nd City Planning visit) -> scheduled -> active (auto, at midnight) ->
-- expired/sold_out.
alter table deals drop constraint deals_status_check;
-- No separate 'rejected' terminal state: a rejection moves status back to
-- the previous stage (e.g. pending_city_planning -> draft), with the reason
-- captured in deal_stage_events.reason, not a dead-end status value.
alter table deals add constraint deals_status_check check (status in (
  'draft',
  'pending_city_planning',
  'pending_editorial',
  'pending_qa',
  'pending_scheduling',
  'scheduled',
  'active',
  'expired',
  'sold_out'
));

alter table deals
  add column created_by uuid references profiles(id),
  add column last_edited_by uuid references profiles(id),
  add column scheduled_date date,
  add column rank int check (rank is null or rank > 0);

-- Superseded by deal_stage_events.reason, which keeps the full history
-- instead of just the latest rejection.
alter table deals drop column rejection_reason;

-- Two deals can't both claim "Main" (rank 1) in the same city on the same day.
create unique index deals_city_date_rank_unique_idx
  on deals(city_id, scheduled_date, rank)
  where scheduled_date is not null;

-- Tamper-proof "who last touched this row," set server-side only -- never
-- trusted from a client payload. Powers the optimistic-concurrency warning
-- ("this deal was edited by X at Y, reload to continue").
create or replace function set_last_edited_by()
returns trigger as $$
begin
  new.last_edited_by = auth.uid();
  return new;
end;
$$ language plpgsql security definer set search_path = public;

create trigger deals_set_last_edited_by
  before update on deals
  for each row execute function set_last_edited_by();

-- Every stage transition is logged, not just overwritten -- multiple
-- departments handing off work need to see what happened and why.
create table deal_stage_events (
  id uuid primary key default gen_random_uuid(),
  deal_id uuid not null references deals(id) on delete cascade,
  from_status text not null,
  to_status text not null,
  actor_id uuid not null references profiles(id),
  reason text,
  created_at timestamptz not null default now()
);
create index deal_stage_events_deal_id_idx on deal_stage_events(deal_id);

-- Seam for a future email worker -- no sending logic yet, just a row the
-- midnight cron writes so a later job can find unsent publishes.
create table deal_publish_events (
  id uuid primary key default gen_random_uuid(),
  deal_id uuid not null references deals(id) on delete cascade,
  published_at timestamptz not null default now(),
  email_sent boolean not null default false,
  email_sent_at timestamptz
);
create index deal_publish_events_deal_id_idx on deal_publish_events(deal_id);
