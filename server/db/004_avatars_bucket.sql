-- Storage bucket for profile photos (run once in the Supabase SQL Editor).
-- Public read so <img src> works; uploads only happen through the backend
-- (service key), so no Storage policies for users are needed.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('avatars', 'avatars', true, 307200, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do update
  set public = true,
      file_size_limit = 307200,
      allowed_mime_types = excluded.allowed_mime_types;