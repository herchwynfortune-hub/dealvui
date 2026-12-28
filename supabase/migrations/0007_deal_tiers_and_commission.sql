-- Deals move from a single price/quantity to one-or-more purchasable tiers
-- (e.g. "2 hamburgers" / "4 hamburgers" / "6 hamburgers" as three tiers of
-- the same deal), plus a per-deal commission rate the platform takes.

create table deal_tiers (
  id uuid primary key default gen_random_uuid(),
  deal_id uuid not null references deals(id) on delete cascade,
  label text not null,
  description text,
  original_price numeric(12, 0) not null check (original_price >= 0),
  deal_price numeric(12, 0) not null check (deal_price >= 0),
  quantity_total int not null check (quantity_total > 0),
  quantity_sold int not null default 0 check (quantity_sold >= 0),
  sort_order int not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint deal_tiers_price_check check (deal_price <= original_price),
  constraint deal_tiers_quantity_check check (quantity_sold <= quantity_total)
);

create trigger deal_tiers_set_updated_at
  before update on deal_tiers
  for each row execute function set_updated_at();

create index deal_tiers_deal_id_idx on deal_tiers(deal_id);

-- Backfill: one "Standard" tier per existing deal from its current price/qty.
insert into deal_tiers (deal_id, label, original_price, deal_price, quantity_total, quantity_sold, sort_order)
select id, 'Standard', original_price, deal_price, quantity_total, quantity_sold, 0 from deals;

-- order_items has zero rows on this project (no purchase has ever
-- completed), so deal_tier_id can go straight to not null -- no backfill.
alter table order_items add column deal_tier_id uuid references deal_tiers(id);
alter table order_items alter column deal_tier_id set not null;

-- deals: tiers are now the source of truth for price/quantity.
alter table deals
  drop constraint deals_price_check,
  drop constraint deals_quantity_check,
  drop column original_price,
  drop column deal_price,
  drop column quantity_total,
  drop column quantity_sold;

-- Per-deal, merchant-level negotiated commission rate (entered by Sales).
alter table deals add column commission_percent numeric(5, 2)
  check (commission_percent is null or commission_percent between 0 and 100);

-- A deal needing >=1 tier is enforced at the application layer (the
-- Sales-authoring form does an atomic deal+tiers insert) -- Postgres can't
-- express "at least one child row" as a plain CHECK without a deferred
-- trigger, which isn't worth the complexity for this team size.
