-- EcoLanka: Persistent system settings
-- Only the backend service role should access this table.

create table if not exists public.system_settings (
  id boolean primary key default true check (id = true),

  site_name text not null default 'EcoLanka',
  contact_email text not null default 'support@ecolanka.lk',
  tagline text not null default 'Sustainable Tourism in Sri Lanka',

  maintenance_mode boolean not null default false,
  maintenance_message text not null default
    'We are currently upgrading our systems. Please check back later.',

  session_timeout_minutes integer not null default 30
    check (session_timeout_minutes between 5 and 1440),

  api_rate_limit_per_minute integer not null default 20
    check (api_rate_limit_per_minute between 1 and 10000),

  updated_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.system_settings enable row level security;

-- Backend service role bypasses RLS.
-- No direct public or authenticated-user policies are created.

insert into public.system_settings (id)
values (true)
on conflict (id) do nothing;
