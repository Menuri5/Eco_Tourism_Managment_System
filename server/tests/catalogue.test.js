/**
 * Catalogue API tests: campaigns, guides and stays.
 *
 * These three controllers are thin configurations of the shared makeResource
 * helper in src/utils/crud.js, so this suite deliberately exercises the helper's
 * behaviour — paging, search sanitising, whitelisted sorting, field filtering —
 * through the routes that actually use it. A bug in crud.js would otherwise
 * surface in five resources at once with nothing covering it.
 *
 * Supabase is mocked, so these run with no database and no credentials.
 */
const request = require('supertest');
const { routeTables, ADMIN, TOURIST } = require('./helpers/supabaseMock');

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

const CAMPAIGN = {
  id: 1, title: 'Save the Sea Turtles of Rekawa', slug: 'save-sea-turtles',
  location: 'Rekawa', goal: 25000, raised: 18750, donors: 312, is_active: true,
};

const GUIDE = {
  id: 1, name: 'Nimal Perera', specialization: 'Wildlife', location: 'Tissamaharama',
  languages: ['English', 'Sinhala'], rating: 4.9, price_per_day: 60,
};

const STAY = {
  id: 1, name: 'Cinnamon Wild Yala', category: 'stay', type: 'Eco Lodge',
  location: 'Yala, Southern Province', rating: 4.6,
};

/** The builder the last `from(table)` call handed back, for asserting the query. */
let lastBuilder;

const route = (tables) => {
  const router = routeTables(tables, mockProfileSingle);
  mockFrom.mockImplementation((table) => {
    lastBuilder = router(table);
    return lastBuilder;
  });
};

const callsFor = (method) => (lastBuilder?.calls || []).filter((c) => c[0] === method);

const signedInAs = (profile) => {
  mockGetUser.mockResolvedValue({ data: { user: { id: profile.id } }, error: null });
  mockProfileSingle.mockResolvedValue({ data: profile, error: null });
};

beforeEach(() => {
  jest.resetAllMocks();
  lastBuilder = undefined;
});

describe('GET /api/campaigns', () => {
  test('returns a paginated list', async () => {
    route({ campaigns: { data: [CAMPAIGN], count: 1, error: null } });

    const res = await request(app).get('/api/campaigns');

    expect(res.status).toBe(200);
    expect(res.body.data).toHaveLength(1);
    expect(res.body).toMatchObject({ page: 1, total: 1, totalPages: 1 });
  });

  test('caps the page size so a client cannot request the whole table', async () => {
    route({ campaigns: { data: [], count: 0, error: null } });

    const res = await request(app).get('/api/campaigns?limit=5000');

    expect(res.status).toBe(200);
    expect(res.body.limit).toBe(50); // MAX_LIMIT in src/utils/crud.js
    // range(from, to) must match the capped limit, not the requested one.
    expect(callsFor('range')[0]).toEqual(['range', 0, 49]);
  });

  test('computes the range from the requested page', async () => {
    route({ campaigns: { data: [], count: 0, error: null } });

    await request(app).get('/api/campaigns?page=3&limit=10');

    expect(callsFor('range')[0]).toEqual(['range', 20, 29]);
  });

  test('falls back to page 1 for a nonsense page number', async () => {
    route({ campaigns: { data: [], count: 0, error: null } });

    const res = await request(app).get('/api/campaigns?page=-4');

    expect(res.body.page).toBe(1);
    expect(callsFor('range')[0]).toEqual(['range', 0, 11]); // default limit 12
  });

  test('applies an exact-match filter from the whitelist', async () => {
    route({ campaigns: { data: [CAMPAIGN], count: 1, error: null } });

    await request(app).get('/api/campaigns?category=Marine%20Conservation');

    expect(callsFor('eq')).toContainEqual(['eq', 'category', 'Marine Conservation']);
  });

  test('ignores a filter that is not configured', async () => {
    route({ campaigns: { data: [], count: 0, error: null } });

    await request(app).get('/api/campaigns?organizer=anything');

    expect(callsFor('eq')).toHaveLength(0);
  });

  test('looks a campaign up by slug as well as by id', async () => {
    route({ campaigns: { data: CAMPAIGN, error: null } });

    const res = await request(app).get('/api/campaigns/save-sea-turtles');

    expect(res.status).toBe(200);
    expect(callsFor('eq')).toContainEqual(['eq', 'slug', 'save-sea-turtles']);
  });

  test('returns 404 for a slug that matches nothing', async () => {
    route({ campaigns: { data: null, error: null } });

    const res = await request(app).get('/api/campaigns/no-such-campaign');

    expect(res.status).toBe(404);
  });

  test('surfaces a database error as 400 rather than 500', async () => {
    route({ campaigns: { data: null, count: null, error: { message: 'column does not exist' } } });

    const res = await request(app).get('/api/campaigns');

    expect(res.status).toBe(400);
    expect(res.body.error).toBe('column does not exist');
  });
});

describe('search sanitising', () => {
  test('strips PostgREST filter metacharacters from a search term', async () => {
    route({ campaigns: { data: [], count: 0, error: null } });

    // Characters that would otherwise break out of the `or(...)` filter.
    await request(app).get('/api/campaigns?q=turtle%2C()%25*%5C%3A');

    // The commas in the `or` string are the helper's own syntax joining the
    // per-column filters, so assert on the search term itself, not the whole
    // string: everything between "ilike.%" and the closing "%".
    const or = callsFor('or')[0][1];
    const terms = [...or.matchAll(/ilike\.%(.*?)%/g)].map((m) => m[1]);
    expect(terms).not.toHaveLength(0);
    for (const term of terms) {
      expect(term).toContain('turtle');
      expect(term).not.toMatch(/[,()%*\\:]/);
    }
  });

  test('skips the search entirely when nothing survives sanitising', async () => {
    route({ campaigns: { data: [], count: 0, error: null } });

    await request(app).get('/api/campaigns?q=%2C%2C%28%29');

    expect(callsFor('or')).toHaveLength(0);
  });

  test('searches every configured column', async () => {
    route({ campaigns: { data: [], count: 0, error: null } });

    await request(app).get('/api/campaigns?q=turtle');

    const or = callsFor('or')[0][1];
    for (const col of ['title', 'description', 'organizer']) {
      expect(or).toContain(`${col}.ilike.`);
    }
  });
});

describe('sorting', () => {
  test('accepts a whitelisted column, descending with a leading minus', async () => {
    route({ guides: { data: [GUIDE], count: 1, error: null } });

    await request(app).get('/api/guides?sort=-price_per_day');

    expect(callsFor('order')[0]).toEqual(['order', 'price_per_day', { ascending: false }]);
  });

  test('accepts a whitelisted column ascending', async () => {
    route({ guides: { data: [], count: 0, error: null } });

    await request(app).get('/api/guides?sort=name');

    expect(callsFor('order')[0]).toEqual(['order', 'name', { ascending: true }]);
  });

  test('ignores a column that is not whitelisted, so sort cannot probe the schema', async () => {
    route({ guides: { data: [], count: 0, error: null } });

    await request(app).get('/api/guides?sort=password_hash');

    // Falls back to the configured default, never the attacker's column.
    expect(callsFor('order')[0]).toEqual(['order', 'rating', { ascending: false }]);
  });
});

describe('GET /api/guides', () => {
  test('filters by language using a containment match on the array column', async () => {
    route({ guides: { data: [GUIDE], count: 1, error: null } });

    await request(app).get('/api/guides?language=Tamil');

    expect(callsFor('contains')).toContainEqual(['contains', 'languages', ['Tamil']]);
  });

  test('does not add a containment filter when no language is given', async () => {
    route({ guides: { data: [], count: 0, error: null } });

    await request(app).get('/api/guides');

    expect(callsFor('contains')).toHaveLength(0);
  });

  test('rejects a non-numeric id when the resource has no slug column', async () => {
    route({ guides: { data: null, error: null } });

    const res = await request(app).get('/api/guides/not-a-number');

    expect(res.status).toBe(400);
    expect(res.body.error).toBe('Invalid id');
  });
});

describe('GET /api/stays', () => {
  test('returns a paginated list', async () => {
    route({ stays: { data: [STAY], count: 1, error: null } });

    const res = await request(app).get('/api/stays');

    expect(res.status).toBe(200);
    expect(res.body.data[0].name).toBe('Cinnamon Wild Yala');
  });

  test('filters by type', async () => {
    route({ stays: { data: [STAY], count: 1, error: null } });

    await request(app).get('/api/stays?type=Eco%20Lodge');

    expect(callsFor('eq')).toContainEqual(['eq', 'type', 'Eco Lodge']);
  });
});

describe('admin writes', () => {
  test('rejects an unauthenticated create', async () => {
    route({ campaigns: { data: null, error: null } });

    const res = await request(app).post('/api/campaigns').send({ title: 'X', slug: 'x' });

    expect(res.status).toBe(401);
  });

  test('rejects a create by a signed-in tourist', async () => {
    signedInAs(TOURIST);
    route({ campaigns: { data: null, error: null } });

    const res = await request(app)
      .post('/api/campaigns')
      .set('authorization', 'Bearer t')
      .send({ title: 'X', slug: 'x' });

    expect(res.status).toBe(403);
  });

  test('names the missing required fields instead of failing at the database', async () => {
    signedInAs(ADMIN);
    route({ campaigns: { data: null, error: null } });

    const res = await request(app)
      .post('/api/campaigns')
      .set('authorization', 'Bearer t')
      .send({ title: 'No slug here' });

    expect(res.status).toBe(400);
    expect(res.body.error).toContain('slug');
  });

  test('drops fields that are not in the allow-list', async () => {
    signedInAs(ADMIN);
    route({ campaigns: { data: { ...CAMPAIGN }, error: null } });

    await request(app)
      .post('/api/campaigns')
      .set('authorization', 'Bearer t')
      .send({ title: 'T', slug: 's', id: 999, created_at: 'tampered' });

    const [, rows] = callsFor('insert')[0];
    expect(rows[0]).toEqual({ title: 'T', slug: 's' });
    expect(rows[0]).not.toHaveProperty('id');
    expect(rows[0]).not.toHaveProperty('created_at');
  });

  test('refuses an update with no recognised fields', async () => {
    signedInAs(ADMIN);
    route({ campaigns: { data: null, error: null } });

    const res = await request(app)
      .put('/api/campaigns/1')
      .set('authorization', 'Bearer t')
      .send({ nonsense: true });

    expect(res.status).toBe(400);
    expect(res.body.error).toBe('No valid fields to update');
  });

  test('returns 404 when updating a row that does not exist', async () => {
    signedInAs(ADMIN);
    route({ campaigns: { data: null, error: null } });

    const res = await request(app)
      .put('/api/campaigns/999')
      .set('authorization', 'Bearer t')
      .send({ title: 'New' });

    expect(res.status).toBe(404);
  });

  test('returns 404 when deleting a row that does not exist', async () => {
    signedInAs(ADMIN);
    route({ campaigns: { data: [], error: null } });

    const res = await request(app)
      .delete('/api/campaigns/999')
      .set('authorization', 'Bearer t');

    expect(res.status).toBe(404);
  });

  test('deletes an existing row', async () => {
    signedInAs(ADMIN);
    route({ campaigns: { data: [{ id: 1 }], error: null } });

    const res = await request(app)
      .delete('/api/campaigns/1')
      .set('authorization', 'Bearer t');

    expect(res.status).toBe(200);
    expect(callsFor('eq')).toContainEqual(['eq', 'id', 1]);
  });

  test('rejects a non-numeric id on delete before touching the database', async () => {
    signedInAs(ADMIN);
    route({ campaigns: { data: null, error: null } });

    const res = await request(app)
      .delete('/api/campaigns/1;drop')
      .set('authorization', 'Bearer t');

    expect(res.status).toBe(400);
  });
});
