create table if not exists shop_submissions (
  id text primary key,
  created_at timestamptz not null default now(),
  shop_name text not null,
  website text,
  city text,
  region text,
  processes text,
  contact_email text not null,
  note text,
  ip_hash text
);

create table if not exists dispatch_subscribers (
  id text primary key,
  created_at timestamptz not null default now(),
  email text not null unique,
  ip_hash text
);

create index if not exists shop_submissions_ip_created_idx
  on shop_submissions (ip_hash, created_at);

create index if not exists dispatch_subscribers_ip_created_idx
  on dispatch_subscribers (ip_hash, created_at);
