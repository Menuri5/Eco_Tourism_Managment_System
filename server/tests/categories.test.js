/**
 * Category API tests (SRS: TC-003 browsing/filtering support).
 * Supabase is mocked so the tests never touch a real database.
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

// Minimal builder that records the calls the controllers make.
const builder = (result) => {
  const b = {};
  for (const m of ['select', 'eq', 'order', 'insert', 'update', 'delete']) {
    b[m] = jest.fn(() => b);
  }
  b.single = jest.fn(async () => result);
  b.maybeSingle = jest.fn(async () => result);
  b.then = (resolve, reject) => Promise.resolve(result).then(resolve, reject);
  return b;
};

// Signs the request in as the given profile.
const asUser = (profile) => {
  mockGetUser.mockResolvedValue({ data: { user: { id: profile.id } }, error: null });
  mockProfileSingle.mockResolvedValue({ data: profile, error: null });
};

const ADMIN = { id: 'admin-1', name: 'Admin', user_type: 'admin', is_active: true };
const TOURIST = { id: 'tourist-1', name: 'Tourist', user_type: 'tourist', is_active: true };

beforeEach(() => {
  jest.resetAllMocks();
});

describe('GET /api/categories', () => {
  test('returns each category with its destination count', async () => {
    mockFrom.mockImplementation((table) => {
      if (table === 'categories') {
        return builder({
          data: [
            { id: 1, name: 'Wildlife Safari', slug: 'wildlife' },
            { id: 2, name: 'Marine & Coastal', slug: 'marine' },
          ],
          error: null,
        });
      }
      // destinations
      return builder({
        data: [{ category_id: 1 }, { category_id: 1 }, { category_id: 2 }],
        error: null,
      });
    });

    const res = await request(app).get('/api/categories');

    expect(res.status).toBe(200);
    expect(res.body.data).toHaveLength(2);
    expect(res.body.data[0].count).toBe(2);
    expect(res.body.data[1].count).toBe(1);
  });

  test('a category with no destinations reports a count of zero', async () => {
    mockFrom.mockImplementation((table) =>
      table === 'categories'
        ? builder({ data: [{ id: 9, name: 'Empty', slug: 'empty' }], error: null })
        : builder({ data: [], error: null }),
    );

    const res = await request(app).get('/api/categories');

    expect(res.status).toBe(200);
    expect(res.body.data[0].count).toBe(0);
  });

  test('surfaces a database error as 400', async () => {
    mockFrom.mockImplementation(() => builder({ data: null, error: { message: 'boom' } }));

    const res = await request(app).get('/api/categories');

    expect(res.status).toBe(400);
    expect(res.body.error).toBe('boom');
  });
});

describe('POST /api/categories (admin only)', () => {
  test('rejects an anonymous request', async () => {
    const res = await request(app).post('/api/categories').send({ name: 'X', slug: 'x' });

    expect(res.status).toBe(401);
  });

  test('rejects a signed-in tourist', async () => {
    asUser(TOURIST);
    mockFrom.mockImplementation(() => {
      const b = builder({ data: TOURIST, error: null });
      b.single = mockProfileSingle;
      return b;
    });

    const res = await request(app)
      .post('/api/categories')
      .set('Authorization', 'Bearer token')
      .send({ name: 'X', slug: 'x' });

    expect(res.status).toBe(403);
  });

  test('rejects a payload with no slug', async () => {
    asUser(ADMIN);
    mockFrom.mockImplementation(() => {
      const b = builder({ data: ADMIN, error: null });
      b.single = mockProfileSingle;
      return b;
    });

    const res = await request(app)
      .post('/api/categories')
      .set('Authorization', 'Bearer token')
      .send({ name: 'No slug' });

    expect(res.status).toBe(400);
    expect(res.body.error).toMatch(/slug/i);
  });
});

describe('DELETE /api/categories/:id', () => {
  test('refuses to delete a category still used by destinations', async () => {
    asUser(ADMIN);
    let call = 0;
    mockFrom.mockImplementation((table) => {
      if (table === 'profiles') {
        const b = builder({ data: ADMIN, error: null });
        b.single = mockProfileSingle;
        return b;
      }
      call += 1;
      // the head/count query in removeCategory
      return builder({ data: null, count: 3, error: null });
    });

    const res = await request(app)
      .delete('/api/categories/1')
      .set('Authorization', 'Bearer token');

    expect(res.status).toBe(409);
    expect(res.body.error).toMatch(/3 destination/);
  });

  test('rejects a non-numeric id', async () => {
    asUser(ADMIN);
    mockFrom.mockImplementation(() => {
      const b = builder({ data: ADMIN, error: null });
      b.single = mockProfileSingle;
      return b;
    });

    const res = await request(app)
      .delete('/api/categories/abc')
      .set('Authorization', 'Bearer token');

    expect(res.status).toBe(400);
    expect(res.body.error).toMatch(/invalid id/i);
  });
});
