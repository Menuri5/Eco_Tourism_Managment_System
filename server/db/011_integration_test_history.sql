-- EcoLanka: Integration connection test history

create table if not exists public.integration_test_history (
  id uuid primary key default gen_random_uuid(),
  provider text not null
    check (provider in ('openweather', 'gemini')),
  success boolean not null,
  configured boolean not null default true,
  latency_ms integer,
  message text,
  tested_by uuid references public.profiles(id) on delete set null,
  tested_at timestamptz not null default now()
);

create index if not exists idx_integration_history_tested_at
on public.integration_test_history (tested_at desc);

create index if not exists idx_integration_history_provider
on public.integration_test_history (provider, tested_at desc);

alter table public.integration_test_history enable row level security;
