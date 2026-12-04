/**
 * Recommendation API tests.
 * The ranking is rule-based, so its output is fully deterministic and can be
 * asserted exactly. Supabase is mocked; no database or API key is involved.
 */
const request = require('supertest');

const mockFrom = jest.fn();
const mockGetUser = jest.fn();
const mockProfileSingle = jest.fn();

jest.mock('../src/config/supabaseClient', () => ({
  from: (...args) => mockFrom(...args),
  auth: {
    admin: {},
    getSession: async () => ({ error: null }),
    getUser: (...args) => mockGetUser(...args),
  },
  createAuthClient: () => ({ auth: {} }),
}));

const app = require('../src/app');

const builder = (result) => {
  const b = {};
  for (const m of ['select', 'eq', 'order']) b[m] = jest.fn(() => b);
  b.single = jest.fn(async () => result);
  b.maybeSingle = jest.fn(async () => result);
  b.then = (resolve, reject) => Promise.resolve(result).then(resolve, reject);
  return b;
};

const DESTINATIONS = [
  // wildlife, high rating, featured
  { id: 1, name: 'Yala', category_id: 1, rating: 4.8, is_featured: true,
    categories: { id: 1, name: 'Wildlife Safari', slug: 'wildlife' } },
  // marine, lower rating
  { id: 2, name: 'Mirissa', category_id: 2, rating: 4.2, is_featured: false,
    categories: { id: 2, name: 'Marine & Coastal', slug: 'marine' } },
  // cultural, highest rating but no interest match
  { id: 3, name: 'Sigiriya', category_id: 4, rating: 4.9, is_featured: false,
    categories: { id: 4, name: 'Cultural Heritage', slug: 'cultural' } },
];

// favourites rows as the controller selects them
const favouritesOf = (rows) => rows;

const setup = ({ profile, favourites }) => {
  mockGetUser.mockResolvedValue({ data: { user: { id: profile.id } }, error: null });
  mockProfileSingle.mockResolvedValue({ data: profile, error: null });

  mockFrom.mockImplementation((table) => {
    if (table === 'profiles') {
      const b = builder({ data: profile, error: null });
      b.single = mockProfileSingle;
      return b;
    }
    if (table === 'favourites') return builder({ data: favourites, error: null });
    return builder({ data: DESTINATIONS, error: null });
  });
};

const get = (path = '/api/recommendations') =>
  request(app).get(path).set('Authorization', 'Bearer token');

beforeEach(() => {
  jest.resetAllMocks();
});

test('requires authentication', async () => {
  const res = await request(app).get('/api/recommendations');
  expect(res.status).toBe(401);
});

test('ranks a favourited category above a higher-rated unrelated one', async () => {
  setup({
    profile: { id: 'u1', user_type: 'tourist', is_active: true, preferences: [] },
    favourites: favouritesOf([{ destination_id: 9, destinations: { category_id: 1 } }]),
  });

  const res = await get();

  expect(res.status).toBe(200);
  // Yala: 3 (favourite category) + 1 (featured) + 4.8*0.4 = 5.92
  // Sigiriya: 4.9*0.4 = 1.96 — higher rated, but no signal
  expect(res.body.data[0].name).toBe('Yala');
  expect(res.body.data[0].score).toBeCloseTo(5.92, 2);
  expect(res.body.data[0].reasons).toContain('Featured destination');
});

test('uses stated preferences when the user has no favourites', async () => {
  setup({
    profile: { id: 'u1', user_type: 'tourist', is_active: true, preferences: ['marine'] },
    favourites: [],
  });

  const res = await get();

  expect(res.status).toBe(200);
  // Mirissa: 2 (preferred) + 4.2*0.4 = 3.68 beats Yala's 1 + 1.92 = 2.92
  expect(res.body.data[0].name).toBe('Mirissa');
  expect(res.body.data[0].reasons[0]).toMatch(/Marine & Coastal/);
});

test('excludes destinations the user already saved', async () => {
  setup({
    profile: { id: 'u1', user_type: 'tourist', is_active: true, preferences: [] },
    favourites: favouritesOf([{ destination_id: 1, destinations: { category_id: 1 } }]),
  });

  const res = await get();

  expect(res.body.data.map((d) => d.id)).not.toContain(1);
});

test('reports that results are not personalised for a brand new user', async () => {
  setup({
    profile: { id: 'u1', user_type: 'tourist', is_active: true, preferences: [] },
    favourites: [],
  });

  const res = await get();

  expect(res.body.personalised).toBe(false);
  expect(res.body.basedOn).toEqual({ favourites: 0, preferences: 0 });
  // With no personal signal the ranking is featured-then-rating, so the
  // featured Yala (1 + 4.8*0.4 = 2.92) outranks the higher-rated but
  // unfeatured Sigiriya (4.9*0.4 = 1.96).
  expect(res.body.data[0].name).toBe('Yala');
  expect(res.body.data[0].reasons).toEqual(['Featured destination']);
});

test('honours the limit parameter and caps it', async () => {
  setup({
    profile: { id: 'u1', user_type: 'tourist', is_active: true, preferences: [] },
    favourites: [],
  });

  const res = await get('/api/recommendations?limit=1');

  expect(res.body.data).toHaveLength(1);
});

test('tolerates a non-array preferences value', async () => {
  setup({
    profile: { id: 'u1', user_type: 'tourist', is_active: true, preferences: null },
    favourites: [],
  });

  const res = await get();

  expect(res.status).toBe(200);
  expect(res.body.personalised).toBe(false);
});
