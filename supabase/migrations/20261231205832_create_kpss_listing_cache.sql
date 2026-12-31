create table public.kpss_listing_cache (
  id integer primary key check (id = 1),
  payload jsonb,
  refresh_after timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
alter table public.kpss_listing_cache enable row level security;
revoke all on table public.kpss_listing_cache from public, anon, authenticated;
grant select, insert, update on table public.kpss_listing_cache to service_role;
insert into public.kpss_listing_cache (id) values (1);
