-- EcoLanka: Beach Clean volunteer and donation requests

create table if not exists public.volunteer_requests (
  id bigserial primary key,
  user_id uuid not null references public.profiles(id) on delete cascade,
  campaign_id integer references public.campaigns(id) on delete set null,
  full_name text not null,
  email text not null,
  phone text,
  participants integer not null default 1 check (participants between 1 and 20),
  message text,
  status text not null default 'pending'
    check (status in ('pending', 'approved', 'rejected')),
  created_at timestamptz not null default now()
);

create index if not exists volunteer_requests_user_idx
  on public.volunteer_requests(user_id);
create index if not exists volunteer_requests_status_idx
  on public.volunteer_requests(status);

create table if not exists public.donation_requests (
  id bigserial primary key,
  user_id uuid not null references public.profiles(id) on delete cascade,
  campaign_id integer not null references public.campaigns(id) on delete restrict,
  full_name text not null,
  email text not null,
  phone text,
  amount numeric(12,2) not null check (amount > 0),
  message text,
  status text not null default 'pending'
    check (status in ('pending', 'approved', 'rejected')),
  created_at timestamptz not null default now()
);

create index if not exists donation_requests_user_idx
  on public.donation_requests(user_id);
create index if not exists donation_requests_status_idx
  on public.donation_requests(status);

alter table public.volunteer_requests enable row level security;
alter table public.donation_requests enable row level security;
