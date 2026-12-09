-- Sponsored ranking positions and category-page banners.
-- Safe to re-run. Public clients can read live rows only.
-- Admin writes go through the service role.

create table if not exists public.category_sponsored_placements (
  id uuid primary key default gen_random_uuid(),
  category_id uuid not null references public.categories(id) on delete cascade,
  surface text not null check (surface in ('home', 'results')),
  position smallint not null check (position between 1 and 3),
  business_id text not null references public."Business"(id) on delete cascade,
  active boolean not null default true,
  allow_duplicate boolean not null default false,
  starts_at timestamptz,
  expires_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint category_sponsored_slot_key unique (category_id, surface, position)
);

create index if not exists category_sponsored_placements_business_idx
  on public.category_sponsored_placements (business_id);

create index if not exists category_sponsored_placements_category_idx
  on public.category_sponsored_placements (category_id, surface);

create table if not exists public.category_sponsored_banners (
  id uuid primary key default gen_random_uuid(),
  category_id uuid not null references public.categories(id) on delete cascade,
  business_id text not null references public."Business"(id) on delete cascade,
  image_url text not null,
  active boolean not null default true,
  sort_order int not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists category_sponsored_banners_category_idx
  on public.category_sponsored_banners (category_id, active, sort_order);

create or replace function public.enforce_sponsored_placement()
returns trigger
language plpgsql
as $$
begin
  if new.business_id is null or length(trim(new.business_id)) = 0 then
    raise exception 'A sponsored position needs a business';
  end if;
  if new.expires_at is not null and new.starts_at is not null and new.expires_at <= new.starts_at then
    raise exception 'Sponsorship expiry must be after the start time';
  end if;
  if new.active
     and not coalesce(new.allow_duplicate, false)
     and (new.expires_at is null or new.expires_at > now())
     and exists (
       select 1
       from public.category_sponsored_placements other
       where other.category_id = new.category_id
         and other.surface = new.surface
         and other.business_id = new.business_id
         and other.active
         and other.id is distinct from new.id
         and (other.expires_at is null or other.expires_at > now())
         and not coalesce(other.allow_duplicate, false)
     ) then
    raise exception 'This business already occupies another sponsored position in this category';
  end if;
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists category_sponsored_placements_enforce on public.category_sponsored_placements;
create trigger category_sponsored_placements_enforce
  before insert or update on public.category_sponsored_placements
  for each row execute function public.enforce_sponsored_placement();

create or replace function public.enforce_sponsored_banner_cap()
returns trigger
language plpgsql
as $$
declare
  active_count int;
begin
  if new.business_id is null or length(trim(new.business_id)) = 0 then
    raise exception 'A sponsored banner must link to a business';
  end if;
  if new.image_url is null or length(trim(new.image_url)) = 0 or new.image_url = 'Not Set' then
    raise exception 'A sponsored banner needs an image';
  end if;
  if new.active then
    select count(*) into active_count
    from public.category_sponsored_banners
    where category_id = new.category_id
      and active
      and id is distinct from new.id;
    if active_count >= 3 then
      raise exception 'A category can have at most 3 active sponsored banners';
    end if;
  end if;
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists category_sponsored_banners_enforce on public.category_sponsored_banners;
create trigger category_sponsored_banners_enforce
  before insert or update on public.category_sponsored_banners
  for each row execute function public.enforce_sponsored_banner_cap();

alter table public.category_sponsored_placements enable row level security;
alter table public.category_sponsored_banners enable row level security;

grant select on public.category_sponsored_placements to anon, authenticated;
grant select on public.category_sponsored_banners to anon, authenticated;

drop policy if exists category_sponsored_placements_public_read on public.category_sponsored_placements;
create policy category_sponsored_placements_public_read
  on public.category_sponsored_placements
  for select to anon, authenticated
  using (
    active = true
    and (starts_at is null or starts_at <= now())
    and (expires_at is null or expires_at > now())
  );

drop policy if exists category_sponsored_banners_public_read on public.category_sponsored_banners;
create policy category_sponsored_banners_public_read
  on public.category_sponsored_banners
  for select to anon, authenticated
  using (active = true);

-- Copy existing pins 1–3 into both surfaces so current listings stay put
-- until an admin sets home and search rankings separately.
insert into public.category_sponsored_placements (
  category_id, surface, position, business_id, active
)
select c.id, surfaces.surface, pins.position, pins.business_id, true
from public.categories c
cross join (values ('home'::text), ('results'::text)) as surfaces(surface)
cross join lateral (
  values
    (1, c.position_1_business_id),
    (2, c.position_2_business_id),
    (3, c.position_3_business_id)
) as pins(position, business_id)
where pins.business_id is not null
  and length(trim(pins.business_id)) > 0
  and (coalesce(c.fixed_slots, 0) = 0 or pins.position <= c.fixed_slots)
  and exists (
    select 1 from public."Business" b where b.id = pins.business_id
  )
  and not exists (
    select 1
    from public.category_sponsored_placements existing
    where existing.category_id = c.id
      and existing.surface = surfaces.surface
      and (existing.position = pins.position or existing.business_id = pins.business_id)
  )
on conflict (category_id, surface, position) do nothing;

notify pgrst, 'reload schema';
