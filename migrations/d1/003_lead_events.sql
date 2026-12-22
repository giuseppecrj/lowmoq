create table if not exists outbound_clicks (
  id text primary key,
  shop_slug text not null,
  source_path text,
  process_filter text,
  target_url text not null,
  created_at text not null default (datetime('now'))
);

create index if not exists outbound_clicks_shop_created_idx
  on outbound_clicks (shop_slug, created_at);

create table if not exists rfq_leads (
  id text primary key,
  process text,
  material text,
  quantity text,
  repeat_volume text,
  tolerance_finish text,
  cad_ready text,
  target_date text,
  buyer_email text,
  shop_slugs text,
  notes text,
  created_at text not null default (datetime('now'))
);

create index if not exists rfq_leads_created_idx
  on rfq_leads (created_at);

-- SQLite and D1 reject ADD COLUMN IF NOT EXISTS. Wrangler records this file after one successful apply.
alter table shop_claims add column sweet_spot text;
