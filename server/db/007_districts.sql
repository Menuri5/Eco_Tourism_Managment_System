-- Add district support to destinations and stays.
alter table public.destinations
add column if not exists district text;

alter table public.stays
add column if not exists district text;

-- Backfill existing destinations.
-- For locations spanning multiple districts, use one primary district.
update public.destinations
set district = case id
  when 1 then 'Matale'
  when 2 then 'Badulla'
  when 3 then 'Galle'
  when 4 then 'Hambantota'
  when 5 then 'Kandy'
  when 6 then 'Matara'
  when 7 then 'Trincomalee'
  when 8 then 'Anuradhapura'
  when 9 then 'Ratnapura'
  when 10 then 'Nuwara Eliya'
  when 11 then 'Monaragala'
  when 12 then 'Ratnapura'
  when 13 then 'Puttalam'
  when 14 then 'Polonnaruwa'
  when 15 then 'Ampara'
  when 16 then 'Hambantota'
  when 17 then 'Anuradhapura'
  when 18 then 'Ampara'
  when 19 then 'Kegalle'
  when 20 then 'Galle'
  when 21 then 'Galle'
  when 22 then 'Trincomalee'
  when 23 then 'Kalutara'
  when 24 then 'Trincomalee'
  when 25 then 'Puttalam'
  when 26 then 'Hambantota'
  when 27 then 'Batticaloa'
  when 28 then 'Gampaha'
  when 29 then 'Matara'
  when 30 then 'Matara'
  when 31 then 'Matale'
  when 32 then 'Galle'
  when 33 then 'Kandy'
  when 34 then 'Nuwara Eliya'
  when 35 then 'Kandy'
  when 36 then 'Polonnaruwa'
  when 37 then 'Matale'
  when 38 then 'Anuradhapura'
  when 39 then 'Jaffna'
  when 40 then 'Monaragala'
  when 41 then 'Kurunegala'
  when 42 then 'Colombo'
  when 43 then 'Kandy'
  when 44 then 'Mannar'
  when 45 then 'Kegalle'
  when 46 then 'Matale'
  when 47 then 'Ampara'
  when 48 then 'Badulla'
  when 49 then 'Badulla'
  when 50 then 'Kandy'
  when 51 then 'Matale'
  when 52 then 'Nuwara Eliya'
  when 53 then 'Kandy'
  when 54 then 'Kalutara'
  when 55 then 'Kandy'
  else district
end
where district is null
and id between 1 and 55;

-- Backfill existing stays and dining places.
update public.stays
set district = case id
  when 1 then 'Hambantota'
  when 2 then 'Kandy'
  when 3 then 'Colombo'
  when 4 then 'Trincomalee'
  when 5 then null
  when 6 then 'Badulla'
  when 7 then 'Colombo'
  when 8 then 'Hambantota'
  when 9 then 'Ampara'
  when 10 then 'Kandy'
  when 11 then 'Ampara'
  when 12 then 'Matara'
  when 13 then 'Nuwara Eliya'
  when 14 then 'Jaffna'
  when 15 then 'Hambantota'
  when 16 then 'Matale'
  when 17 then 'Galle'
  when 18 then 'Kandy'
  when 19 then 'Jaffna'
  when 20 then 'Matara'
  when 21 then 'Badulla'
  when 22 then 'Trincomalee'
  else district
end
where district is null
and id between 1 and 22;

-- Indexes for district filtering.
create index if not exists idx_destinations_district
on public.destinations (district);

create index if not exists idx_stays_district
on public.stays (district);
