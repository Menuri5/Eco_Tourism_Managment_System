/**
 * Placeholder photos used when the database has no image_url.
 * Generated from Wikipedia lead images so each one matches its place / topic.
 * Guide avatars are generated initials (no external service needed).
 */

const initials = (name) =>
  name.split(' ').filter(Boolean).slice(0, 2).map((w) => w[0].toUpperCase()).join('');

const avatar = (name, bg) =>
  'data:image/svg+xml;utf8,' +
  encodeURIComponent(
    '<svg xmlns="http://www.w3.org/2000/svg" width="200" height="200">' +
      '<rect width="200" height="200" fill="' + bg + '"/>' +
      '<text x="100" y="128" font-size="80" font-family="Arial, sans-serif" fill="#ffffff" text-anchor="middle">' +
      initials(name) + '</text></svg>'
  );

const GUIDES = [
  ['Kamal Perera', '#2f6f4f'], ['Amali Fernando', '#0e7490'], ['Ruwan Jayawardena', '#7c5a2b'],
  ['Nishanthi de Silva', '#8a3b6b'], ['Dinesh Kumar', '#355e9c'], ['Sanduni Wickramasinghe', '#a65a2a'],
  ['Tharanga Rathnayake', '#4b6b2a'], ['Priya Rajapaksa', '#6b3fa0'],
];

export const placeholders = {
  // Destination images - same order as destination ids 1..12
  destinations: [
    'https://thumb.wikimedia.org/wikipedia/commons/thumb/e/e6/Sigiriya_%28141688197%29.jpeg/960px-Sigiriya_%28141688197%29.jpeg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail',
    'https://thumb.wikimedia.org/wikipedia/commons/thumb/4/47/Ella_railway_station.jpg/960px-Ella_railway_station.jpg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail',
    'https://thumb.wikimedia.org/wikipedia/commons/thumb/7/77/Galle_Fort.jpg/960px-Galle_Fort.jpg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail',
    'https://thumb.wikimedia.org/wikipedia/commons/thumb/7/77/Yala_Beach.jpg/960px-Yala_Beach.jpg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail',
    'https://thumb.wikimedia.org/wikipedia/commons/thumb/e/eb/SL_Kandy_asv2020-01_img33_Sacred_Tooth_Temple.jpg/960px-SL_Kandy_asv2020-01_img33_Sacred_Tooth_Temple.jpg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail',
    'https://thumb.wikimedia.org/wikipedia/commons/thumb/a/a5/Mirissa-Plage_%283%29.jpg/960px-Mirissa-Plage_%283%29.jpg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail',
    'https://picsum.photos/seed/dest7/800/500',
    'https://thumb.wikimedia.org/wikipedia/commons/thumb/6/65/Ruwanweli_Maha_Saaya.jpg/960px-Ruwanweli_Maha_Saaya.jpg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail',
    'https://thumb.wikimedia.org/wikipedia/commons/thumb/a/a2/Sri_Pada.JPG/960px-Sri_Pada.JPG?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail',
    'https://thumb.wikimedia.org/wikipedia/commons/thumb/4/4a/Srilankamountainforest.jpg/960px-Srilankamountainforest.jpg?utm_source=en.wikipedia.org&utm_campaign=api&utm_content=thumbnail',
    'https://picsum.photos/seed/dest11/800/500',
    'https://picsum.photos/seed/dest12/800/500',
  ],

  // Category images - same order as category ids 1..6
  categories: [
    'https://picsum.photos/seed/cat1/600/400',
    'https://picsum.photos/seed/cat2/600/400',
    'https://picsum.photos/seed/cat3/600/400',
    'https://picsum.photos/seed/cat4/600/400',
    'https://picsum.photos/seed/cat5/600/400',
    'https://picsum.photos/seed/cat6/600/400',
  ],

  // Guide avatars - same order as guide ids 1..8
  avatars: GUIDES.map(([name, bg]) => avatar(name, bg)),

  // Hero banner
  hero: 'https://picsum.photos/seed/srilanka-hero/1920/800',

  // Campaign images - same order as campaign ids 1..6
  campaigns: [
    'https://picsum.photos/seed/camp1/800/500',
    'https://picsum.photos/seed/camp2/800/500',
    'https://picsum.photos/seed/camp3/800/500',
    'https://picsum.photos/seed/camp4/800/500',
    'https://picsum.photos/seed/camp5/800/500',
    'https://picsum.photos/seed/camp6/800/500',
  ],
};

export default placeholders;