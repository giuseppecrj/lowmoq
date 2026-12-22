alter table shop_submissions add column if not exists status text not null default 'pending';
alter table shop_submissions add column if not exists state_code text;
alter table shop_submissions add column if not exists min_moq integer;
alter table shop_submissions add column if not exists lead_time text;

create table if not exists shop_claims (
  id text primary key,
  created_at timestamptz not null default now(),
  shop_id text not null,
  claimant_name text not null,
  role text not null,
  email text not null,
  domain_note text,
  spec_update text,
  status text not null default 'pending',
  ip_hash text not null
);

create index if not exists shop_claims_status_idx on shop_claims (status, created_at);
create index if not exists shop_claims_ip_idx on shop_claims (ip_hash, created_at);
