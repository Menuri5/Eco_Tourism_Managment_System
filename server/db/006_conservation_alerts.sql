-- Conservation alerts managed by administrators.
create table if not exists public.conservation_alerts (
  id serial primary key,
  title text not null,
  message text not null,
  severity text not null default 'info'
    check (severity in ('info', 'warning', 'critical')),
  location text,
  destination_id integer references public.destinations(id) on delete set null,
  is_active boolean not null default true,
  starts_at timestamptz not null default now(),
  expires_at timestamptz,
  created_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists conservation_alerts_active_idx
  on public.conservation_alerts (is_active, starts_at, expires_at);

create index if not exists conservation_alerts_destination_idx
  on public.conservation_alerts (destination_id);

alter table public.conservation_alerts enable row level security;

drop policy if exists conservation_alerts_read_active
  on public.conservation_alerts;

create policy conservation_alerts_read_active
  on public.conservation_alerts
  for select
  using (
    is_active = true
    and starts_at <= now()
    and (expires_at is null or expires_at > now())
  );
