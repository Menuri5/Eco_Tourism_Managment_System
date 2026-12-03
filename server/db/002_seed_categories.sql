-- Seed the six eco-tourism categories used by the frontend (src/data/categories.js).
-- Destinations require a category_id, so this must run before any destination rows.
-- Idempotent: re-running updates names/icons rather than duplicating.

insert into public.categories (id, name, slug, icon, description) values
  (1, 'Wildlife Safari',     'wildlife',   '🦁', 'Explore Sri Lanka''s incredible wildlife in their natural habitats, from leopards to elephants.'),
  (2, 'Marine & Coastal',    'marine',     '🐋', 'Discover pristine beaches, vibrant coral reefs, and world-class whale watching.'),
  (3, 'Rainforest Trails',   'rainforest', '🌿', 'Trek through lush tropical rainforests and discover endemic flora and fauna.'),
  (4, 'Cultural Heritage',   'cultural',   '🏛️', 'Experience ancient temples, UNESCO World Heritage sites, and traditional crafts.'),
  (5, 'Adventure Sports',    'adventure',  '🏄', 'Surf, hike, white-water raft, and explore the thrill of Sri Lanka''s terrain.'),
  (6, 'Wellness & Ayurveda', 'wellness',   '🧘', 'Rejuvenate with traditional Ayurvedic treatments and meditation retreats.')
on conflict (id) do update
  set name        = excluded.name,
      slug        = excluded.slug,
      icon        = excluded.icon,
      description = excluded.description;

-- Keep the serial sequence ahead of the explicit ids inserted above.
select setval('public.categories_id_seq', (select max(id) from public.categories));
