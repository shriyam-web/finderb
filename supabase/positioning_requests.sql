-- Business enquiries for paid sponsored rankings and category banners.
-- Safe to re-run. Only the server (service role) reads and writes this table.

create table if not exists public.positioning_requests (
  id uuid primary key default gen_random_uuid(),
  business_id text not null references public."Business"(id) on delete cascade,
  kind text not null check (kind in ('ranking', 'banner')),
  category_id uuid references public.categories(id) on delete set null,
  category_name text not null,
  surface text check (surface is null or surface in ('home', 'results', 'both')),
  position smallint check (position is null or position between 1 and 3),
  message text not null,
  contact_phone text,
  status text not null default 'new' check (status in ('new', 'contacted', 'closed')),
  admin_note text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists positioning_requests_business_idx
  on public.positioning_requests (business_id, created_at desc);

create index if not exists positioning_requests_status_idx
  on public.positioning_requests (kind, status, created_at desc);

alter table public.positioning_requests enable row level security;

notify pgrst, 'reload schema';
