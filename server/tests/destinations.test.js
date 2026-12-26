/**
 * Destination API tests (SRS: TC-003 "Verify eco-destination browsing and filtering").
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

const WILDLIFE = {
  id: 1, name: 'Yala National Park', category_id: 1, location: 'Southern Province',
  price: 30, rating: 4.8, is_featured: true,
  categories: { id: 1, name: 'Wildlife Safari', slug: 'wildlife' },
};

const signedInAs = (profile) => {
  mockGetUser.mockResolvedValue({ data: { user: { id: profile.id } }, error: null });
  mockProfileSingle.mockResolvedValue({ data: profile, error: null });
};

const route = (tables) => {
  mockFrom.mockImplementation(routeTables(tables, mockProfileSingle));
};

beforeEach(() => {
  jest.resetAllMocks();
});

describe('TC-003: GET /api/destinations', () => {
  test('returns a paginated list', async () => {
    route({ destinations: { data: [WILDLIFE], count: 1, error: null } });

    const res = await request(app).get('/api/destinations');

    expect(res.status).toBe(200);
    expect(res.body.data).toHaveLength(1);
    expect(res.body.page).toBe(1);
    expect(res.body.total).toBe(1);
    expect(res.body.totalPages).toBe(1);
  });

  test('filters by category slug', async () => {
    let captured;
    mockFrom.mockImplementation((table) => {
      const b = routeTables({ destinations: { data: [WILDLIFE], count: 1, error: null } })(table);
      captured = b;
      return b;
    });

    const res = await request(app).get('/api/destinations?category=wildlife');

    expect(res.status).toBe(200);
    // a non-numeric category filters on the joined categories.slug column
    expect(captured.calls).toContainEqual(['eq', 'categories.slug', 'wildlife']);
  });

  test('filters by numeric category id', async () => {
    let captured;
    mockFrom.mockImplementation((table) => {
      const b = routeTables({ destinations: { data: [], count: 0, error: null } })(table);
      captured = b;
      return b;
    });

    await request(app).get('/api/destinations?category=1');

    expect(captured.calls).toContainEqual(['eq', 'category_id', 1]);
  });

  test('applies a price range and a minimum rating', async () => {
    let captured;
    mockFrom.mockImplementation((table) => {
      const b = routeTables({ destinations: { data: [], count: 0, error: null } })(table);
      captured = b;
      return b;
    });

    await request(app).get('/api/destinations?minPrice=10&maxPrice=50&minRating=4');

    expect(captured.calls).toContainEqual(['gte', 'price', 10]);
    expect(captured.calls).toContainEqual(['lte', 'price', 50]);
    expect(captured.calls).toContainEqual(['gte', 'rating', 4]);
  });

  test('ignores a non-numeric price filter rather than erroring', async () => {
    let captured;
    mockFrom.mockImplementation((table) => {
      const b = routeTables({ destinations: { data: [], count: 0, error: null } })(table);
      captured = b;
      return b;
    });

    const res = await request(app).get('/api/destinations?minPrice=abc');

    expect(res.status).toBe(200);
    expect(captured.calls.some(([m, col]) => m === 'gte' && col === 'price')).toBe(false);
  });

  test('searches by free text', async () => {
    let captured;
    mockFrom.mockImplementation((table) => {
      const b = routeTables({ destinations: { data: [], count: 0, error: null } })(table);
      captured = b;
      return b;
    });

    await request(app).get('/api/destinations?q=yala');

    const or = captured.calls.find(([m]) => m === 'or');
    expect(or[1]).toContain('name.ilike.%yala%');
  });

  test('strips characters that would break a PostgREST filter', async () => {
    let captured;
    mockFrom.mockImplementation((table) => {
      const b = routeTables({ destinations: { data: [], count: 0, error: null } })(table);
      captured = b;
      return b;
    });

    await request(app).get('/api/destinations?q=' + encodeURIComponent('ya,la()%'));

    const or = captured.calls.find(([m]) => m === 'or');
    // Commas and % legitimately appear as PostgREST syntax (column separators
    // and ilike wildcards), so assert on the sanitised term instead: the
    // parentheses from the input are gone and the term itself is "ya la".
    expect(or[1]).not.toContain('(');
    expect(or[1]).not.toContain(')');
    expect(or[1]).toBe('name.ilike.%ya la%,location.ilike.%ya la%,description.ilike.%ya la%');
  });

  test('caps the page size at 50', async () => {
    let captured;
    mockFrom.mockImplementation((table) => {
      const b = routeTables({ destinations: { data: [], count: 0, error: null } })(table);
      captured = b;
      return b;
    });

    const res = await request(app).get('/api/destinations?limit=5000');

    expect(res.body.limit).toBe(50);
    expect(captured.calls).toContainEqual(['range', 0, 49]);
  });

  test('sorts descending when the sort key is prefixed with "-"', async () => {
    let captured;
    mockFrom.mockImplementation((table) => {
      const b = routeTables({ destinations: { data: [], count: 0, error: null } })(table);
      captured = b;
      return b;
    });

    await request(app).get('/api/destinations?sort=-rating');

    expect(captured.calls).toContainEqual(['order', 'rating', { ascending: false }]);
  });

  test('ignores a sort column that is not whitelisted', async () => {
    let captured;
    mockFrom.mockImplementation((table) => {
      const b = routeTables({ destinations: { data: [], count: 0, error: null } })(table);
      captured = b;
      return b;
    });

    await request(app).get('/api/destinations?sort=password');

    expect(captured.calls).toContainEqual(['order', 'id', { ascending: true }]);
  });
});

describe('TC-003: GET /api/destinations/:id', () => {
  test('returns one destination with its category', async () => {
    route({ destinations: { data: WILDLIFE, error: null } });

    const res = await request(app).get('/api/destinations/1');

    expect(res.status).toBe(200);
    expect(res.body.data.name).toBe('Yala National Park');
    expect(res.body.data.categories.slug).toBe('wildlife');
  });

  test('returns 404 for an unknown id', async () => {
    route({ destinations: { data: null, error: null } });

    const res = await request(app).get('/api/destinations/999');

    expect(res.status).toBe(404);
    expect(res.body.error).toBe('Not found');
  });

  test('rejects an id that is neither numeric nor a slug', async () => {
    route({ destinations: { data: null, error: null } });

    const res = await request(app).get('/api/destinations/abc');

    expect(res.status).toBe(400);
  });
});

describe('Destination writes are admin only', () => {
  test('anonymous create is rejected', async () => {
    const res = await request(app).post('/api/destinations').send({ name: 'X', category_id: 1 });
    expect(res.status).toBe(401);
  });

  test('a tourist cannot create', async () => {
    signedInAs(TOURIST);
    route({ profiles: { data: TOURIST, error: null } });

    const res = await request(app)
      .post('/api/destinations')
      .set('Authorization', 'Bearer t')
      .send({ name: 'X', category_id: 1 });

    expect(res.status).toBe(403);
  });

  test('an admin can create', async () => {
    signedInAs(ADMIN);
    route({
      profiles: { data: ADMIN, error: null },
      destinations: { data: { id: 7, name: 'New Park' }, error: null },
    });

    const res = await request(app)
      .post('/api/destinations')
      .set('Authorization', 'Bearer t')
      .send({ name: 'New Park', category_id: 1 });

    expect(res.status).toBe(201);
    expect(res.body.data.id).toBe(7);
  });

  test('create without the required category_id is rejected', async () => {
    signedInAs(ADMIN);
    route({ profiles: { data: ADMIN, error: null } });

    const res = await request(app)
      .post('/api/destinations')
      .set('Authorization', 'Bearer t')
      .send({ name: 'No category' });

    expect(res.status).toBe(400);
    expect(res.body.error).toMatch(/category_id/);
  });

  test('a suspended admin is blocked', async () => {
    signedInAs({ ...ADMIN, is_active: false });
    route({ profiles: { data: { ...ADMIN, is_active: false }, error: null } });

    const res = await request(app)
      .delete('/api/destinations/1')
      .set('Authorization', 'Bearer t');

    expect(res.status).toBe(403);
    expect(res.body.error).toMatch(/suspended/i);
  });
});

describe('Destination payload validation', () => {
  test.each([
    ['blank name', { name: '   ' }],
    ['null category', { category_id: null }],
    ['negative category', { category_id: -1 }],
    ['decimal category', { category_id: 1.5 }],
    ['negative price', { price: -50 }],
    ['invalid price', { price: 'abc' }],
    ['empty location', { location: '   ' }],
    ['empty description', { description: '   ' }],
    ['empty highlights', { highlights: [] }],
    ['invalid highlights', { highlights: 'Safari' }],
    ['invalid primary image', { image_url: 'invalid-url' }],
    ['invalid gallery type', { images: 'image.jpg' }],
    ['invalid gallery image', { images: ['invalid-url'] }],
  ])('rejects create with %s', async (_, invalidData) => {
    signedInAs(ADMIN);

    route({
      profiles: { data: ADMIN, error: null },
    });

    const res = await request(app)
      .post('/api/destinations')
      .set('Authorization', 'Bearer t')
      .send({
        name: 'Test Destination',
        category_id: 1,
        ...invalidData,
      });

    expect(res.status).toBe(400);
    expect(res.body.error).toBeTruthy();

    expect(mockFrom).not.toHaveBeenCalledWith('destinations');
  });

  test('rejects update with negative price', async () => {
    signedInAs(ADMIN);

    route({
      profiles: { data: ADMIN, error: null },
    });

    const res = await request(app)
      .put('/api/destinations/1')
      .set('Authorization', 'Bearer t')
      .send({ price: -10 });

    expect(res.status).toBe(400);
    expect(res.body.error).toMatch(/price/i);
    expect(mockFrom).not.toHaveBeenCalledWith('destinations');
  });

  test('accepts valid local and external image paths', async () => {
    signedInAs(ADMIN);

    route({
      profiles: { data: ADMIN, error: null },
      destinations: {
        data: { id: 50, name: 'Test Destination' },
        error: null,
      },
    });

    const res = await request(app)
      .post('/api/destinations')
      .set('Authorization', 'Bearer t')
      .send({
        name: 'Test Destination',
        category_id: 1,
        location: 'Test Location',
        price: 25.50,
        description: 'Test description',
        highlights: ['Nature', 'Wildlife'],
        image_url: '/images/SIGIRIYA123.jpg',
        images: [
          '/images/Ninearches.jpg',
          'https://example.com/photo.jpg',
        ],
      });

    expect(res.status).toBe(201);
    expect(res.body.data.id).toBe(50);
  });

  test('accepts a valid partial update', async () => {
    signedInAs(ADMIN);

    route({
      profiles: { data: ADMIN, error: null },
      destinations: {
        data: { id: 1, price: 0 },
        error: null,
      },
    });

    const res = await request(app)
      .put('/api/destinations/1')
      .set('Authorization', 'Bearer t')
      .send({ price: 0 });

    expect(res.status).toBe(200);
    expect(res.body.data.price).toBe(0);
  });
});
