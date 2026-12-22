create table if not exists shop_submissions (
  id text primary key,
  created_at text not null default (datetime('now')),
  shop_name text not null,
  website text,
  city text,
  region text,
  processes text,
  contact_email text not null,
  note text,
  ip_hash text,
  status text not null default 'pending',
  state_code text,
  min_moq integer,
  lead_time text
);

create table if not exists dispatch_subscribers (
  id text primary key,
  created_at text not null default (datetime('now')),
  email text not null unique,
  ip_hash text
);

create table if not exists shop_claims (
  id text primary key,
  created_at text not null default (datetime('now')),
  shop_id text not null,
  claimant_name text not null,
  role text not null,
  email text not null,
  domain_note text,
  spec_update text,
  status text not null default 'pending',
  ip_hash text not null
);

create table if not exists newsletter_subscribers (
  id text primary key,
  email text not null unique,
  source_path text,
  created_at text not null default (datetime('now'))
);

create index if not exists shop_submissions_ip_created_idx
  on shop_submissions (ip_hash, created_at);

create index if not exists dispatch_subscribers_ip_created_idx
  on dispatch_subscribers (ip_hash, created_at);

create index if not exists shop_claims_status_idx on shop_claims (status, created_at);

create index if not exists shop_claims_ip_idx on shop_claims (ip_hash, created_at);

create table if not exists partner_inquiries (
  id text primary key,
  kind text not null,
  name text not null,
  company text not null,
  email text not null,
  website text,
  notes text,
  ip_hash text,
  created_at text not null default (datetime('now'))
);

create index if not exists partner_inquiries_ip_created_idx
  on partner_inquiries (ip_hash, created_at);
