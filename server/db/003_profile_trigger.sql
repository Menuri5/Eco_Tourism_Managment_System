-- Creates the public.profiles row whenever a new auth.users row appears.
--
-- authController.register already assumes this exists — its upsert comment says
-- the row may already have been created by a trigger — but the trigger itself
-- was missing from 001_schema.sql, which was reverse-engineered from the
-- controllers and could not see database-side objects.
--
-- Without it, registration only works when the backend holds a service-role key,
-- because the insert into profiles is otherwise blocked by row level security.
-- With it, registration works under a publishable/anon key too, and the profile
-- row can never go missing even if a user is created from the Supabase
-- dashboard or by a future admin flow rather than through the API.
--
-- security definer: the function runs as its owner, so it may insert into a
-- table whose RLS policies would reject the caller. This does not loosen any
-- policy — it adds one trusted, narrowly scoped path. search_path is pinned so
-- the function cannot be redirected by a caller-controlled search path.

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, name, email, country, user_type)
  values (
    new.id,
    -- signUp() passes name/country through options.data, which lands here.
    coalesce(new.raw_user_meta_data ->> 'name', split_part(new.email, '@', 1)),
    new.email,
    new.raw_user_meta_data ->> 'country',
    'tourist'
  )
  -- A profile may already exist (re-run, or an admin-created row): never fail
  -- the signup over it.
  on conflict (id) do nothing;

  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;

create trigger on_auth_user_created
  after insert on auth.users
  for each row
  execute function public.handle_new_user();
