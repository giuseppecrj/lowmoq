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
