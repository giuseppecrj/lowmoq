create table if not exists newsletter_subscribers (
  id text primary key,
  email text not null unique,
  source_path text,
  created_at timestamptz not null default now()
);
