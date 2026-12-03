-- EcoLanka database schema (PostgreSQL / Supabase)
-- Derived from the API code in server/src. Run in the Supabase SQL editor.
-- Idempotent: safe to re-run.

-- ---------------------------------------------------------------------------
-- profiles : one row per auth.users row (see authController, adminController,
--            profileController)
-- ---------------------------------------------------------------------------
create table if not exists public.profiles (
  id          uuid primary key references auth.users (id) on delete cascade,
  name        text not null,
  email       text unique not null,
  username    text unique,
  country     text,
  phone       text,
  address     text,
  bio         text,
  avatar_url  text,
  preferences jsonb not null default '[]'::jsonb,
<<<<<<< HEAD
  -- Values must match VALID_ROLES in src/controllers/adminController.js
  user_type   text not null default 'tourist'
              check (user_type in ('tourist', 'admin', 'system_manager')),
=======
  user_type   text not null default 'traveller'
              check (user_type in ('traveller', 'guide', 'manager', 'admin')),
>>>>>>> 4d1c354540a1c857ed8bec7f3de1b3678433a315
  is_active   boolean not null default true,
  created_at  timestamptz not null default now()
);

create index if not exists profiles_user_type_idx on public.profiles (user_type);
create index if not exists profiles_is_active_idx on public.profiles (is_active);

-- ---------------------------------------------------------------------------
-- categories : referenced by destinations; categoryController counts per category
-- ---------------------------------------------------------------------------
create table if not exists public.categories (
  id          serial primary key,
  name        text not null,
  slug        text unique not null,
  icon        text,
  description text
);

-- ---------------------------------------------------------------------------
-- destinations
-- ---------------------------------------------------------------------------
create table if not exists public.destinations (
  id                 serial primary key,
  name               text not null,
  category_id        integer not null references public.categories (id) on delete restrict,
  location           text,
  lat                numeric(9, 6),
  lng                numeric(9, 6),
  price              numeric(10, 2) not null default 0,
  image_url          text,
  images             jsonb not null default '[]'::jsonb,
  description        text,
  highlights         jsonb not null default '[]'::jsonb,
  activities         jsonb not null default '[]'::jsonb,
  environmental_data jsonb not null default '{}'::jsonb,
  is_featured        boolean not null default false,
  rating             numeric(2, 1) not null default 0 check (rating >= 0 and rating <= 5),
  review_count       integer not null default 0,
  created_at         timestamptz not null default now()
);

create index if not exists destinations_category_id_idx on public.destinations (category_id);
create index if not exists destinations_is_featured_idx on public.destinations (is_featured);
create index if not exists destinations_rating_idx on public.destinations (rating desc);

-- ---------------------------------------------------------------------------
-- reviews : moderated (reviewController + reviewAdminRoutes)
-- ---------------------------------------------------------------------------
create table if not exists public.reviews (
  id             serial primary key,
  destination_id integer not null references public.destinations (id) on delete cascade,
  user_id        uuid not null references public.profiles (id) on delete cascade,
  user_name      text not null,
  avatar         text,
  rating         integer not null check (rating between 1 and 5),
  title          text,
  text           text not null,
  status         text not null default 'pending'
                 check (status in ('pending', 'approved', 'rejected')),
  created_at     timestamptz not null default now(),
  -- one review per user per destination (enforced in reviewController)
  unique (destination_id, user_id)
);

create index if not exists reviews_destination_status_idx
  on public.reviews (destination_id, status);
create index if not exists reviews_status_idx on public.reviews (status);

-- ---------------------------------------------------------------------------
-- favourites : composite key, one row per user+destination
-- ---------------------------------------------------------------------------
create table if not exists public.favourites (
  user_id        uuid not null references public.profiles (id) on delete cascade,
  destination_id integer not null references public.destinations (id) on delete cascade,
  created_at     timestamptz not null default now(),
  primary key (user_id, destination_id)
);

create index if not exists favourites_user_id_idx on public.favourites (user_id);

-- ---------------------------------------------------------------------------
-- guides : languages filtered with .contains() so it must be an array column
-- ---------------------------------------------------------------------------
create table if not exists public.guides (
  id               serial primary key,
  name             text not null,
  avatar_url       text,
  specialization   text,
  location         text,
  bio              text,
  languages        text[] not null default '{}',
  certifications   text[] not null default '{}',
  experience_years integer not null default 0,
  price_per_day    numeric(10, 2) not null default 0,
  rating           numeric(2, 1) not null default 0 check (rating >= 0 and rating <= 5),
  review_count     integer not null default 0,
  created_at       timestamptz not null default now()
);

create index if not exists guides_languages_idx on public.guides using gin (languages);
create index if not exists guides_rating_idx on public.guides (rating desc);

-- ---------------------------------------------------------------------------
-- campaigns
-- ---------------------------------------------------------------------------
create table if not exists public.campaigns (
  id                   serial primary key,
  title                text not null,
  slug                 text unique not null,
  image_url            text,
  short_description    text,
  description          text,
  location             text,
  category             text,
  organizer            text,
  goal                 numeric(12, 2) not null default 0,
  raised               numeric(12, 2) not null default 0,
  donors               integer not null default 0,
  end_date             date,
  is_active            boolean not null default true,
  updates              jsonb not null default '[]'::jsonb,
  milestones           jsonb not null default '[]'::jsonb,
  project_lead         jsonb not null default '{}'::jsonb,
  on_the_ground_images jsonb not null default '[]'::jsonb,
  created_at           timestamptz not null default now()
);

create index if not exists campaigns_is_active_idx on public.campaigns (is_active);
create index if not exists campaigns_category_idx on public.campaigns (category);

-- ---------------------------------------------------------------------------
-- stays : EcoLanka lists stays but does not take bookings or payments
-- ---------------------------------------------------------------------------
create table if not exists public.stays (
  id                serial primary key,
  name              text not null,
  category          text not null,
  type              text,
  location          text,
  lat               numeric(9, 6),
  lng               numeric(9, 6),
  price_range       text,
  image_url         text,
  images            jsonb not null default '[]'::jsonb,
  short_description text,
  description       text,
  amenities         jsonb not null default '[]'::jsonb,
  contact           jsonb not null default '{}'::jsonb,
  reviews           jsonb not null default '[]'::jsonb,
  rating            numeric(2, 1) not null default 0 check (rating >= 0 and rating <= 5),
  review_count      integer not null default 0,
  created_at        timestamptz not null default now()
);

create index if not exists stays_category_idx on public.stays (category);
create index if not exists stays_type_idx on public.stays (type);

-- ---------------------------------------------------------------------------
-- Row Level Security
-- The API connects with the service role key, which bypasses RLS. These
-- policies protect the database if it is ever reached with an anon key.
-- ---------------------------------------------------------------------------
alter table public.profiles     enable row level security;
alter table public.categories   enable row level security;
alter table public.destinations enable row level security;
alter table public.reviews      enable row level security;
alter table public.favourites   enable row level security;
alter table public.guides       enable row level security;
alter table public.campaigns    enable row level security;
alter table public.stays        enable row level security;

-- Public catalogue data is readable by anyone.
drop policy if exists categories_read_all on public.categories;
create policy categories_read_all on public.categories for select using (true);

drop policy if exists destinations_read_all on public.destinations;
create policy destinations_read_all on public.destinations for select using (true);

drop policy if exists guides_read_all on public.guides;
create policy guides_read_all on public.guides for select using (true);

drop policy if exists campaigns_read_all on public.campaigns;
create policy campaigns_read_all on public.campaigns for select using (true);

drop policy if exists stays_read_all on public.stays;
create policy stays_read_all on public.stays for select using (true);

-- Only approved reviews are public.
drop policy if exists reviews_read_approved on public.reviews;
create policy reviews_read_approved on public.reviews
  for select using (status = 'approved' or user_id = auth.uid());

-- A user sees and edits only their own profile and favourites.
drop policy if exists profiles_read_own on public.profiles;
create policy profiles_read_own on public.profiles
  for select using (id = auth.uid());

drop policy if exists profiles_update_own on public.profiles;
create policy profiles_update_own on public.profiles
  for update using (id = auth.uid());

drop policy if exists favourites_own on public.favourites;
create policy favourites_own on public.favourites
  for all using (user_id = auth.uid()) with check (user_id = auth.uid());
