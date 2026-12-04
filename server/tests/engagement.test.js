/**
 * Tests for the signed-in user's own data: favourites and destination reviews.
 *
 * These are the paths where one user's data must never leak into another's, so
 * the assertions check the query as well as the status code — that every read
 * and write is scoped to req.user.id, and that a review is held for moderation
 * rather than published straight away.
 *
 * Supabase is mocked, so these run with no database and no credentials.
 */
const request = require('supertest');
const { routeTables, TOURIST, SUSPENDED } = require('./helpers/supabaseMock');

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

/** Builders handed out per table, so a test can inspect the query that ran. */
let builders;

const route = (tables) => {
  const router = routeTables(tables, mockProfileSingle);
  builders = {};
  mockFrom.mockImplementation((table) => {
    const b = router(table);
    (builders[table] = builders[table] || []).push(b);
    return b;
  });
};

/** Every recorded call of `method` across all builders for `table`. */
const callsOn = (table, method) =>
  (builders[table] || []).flatMap((b) => b.calls.filter((c) => c[0] === method));

const signedInAs = (profile) => {
  mockGetUser.mockResolvedValue({ data: { user: { id: profile.id } }, error: null });
  mockProfileSingle.mockResolvedValue({ data: profile, error: null });
};

const auth = (req) => req.set('authorization', 'Bearer test-token');

beforeEach(() => {
  jest.resetAllMocks();
  builders = {};
});

describe('authentication guard', () => {
  test('favourites require a token', async () => {
    route({});
    const res = await request(app).get('/api/favourites');
    expect(res.status).toBe(401);
  });

  test('a malformed authorization header is rejected', async () => {
    route({});
    const res = await request(app).get('/api/favourites').set('authorization', 'token-without-bearer');
    expect(res.status).toBe(401);
  });

  test('an invalid token is rejected', async () => {
    mockGetUser.mockResolvedValue({ data: null, error: { message: 'bad jwt' } });
    route({});

    const res = await auth(request(app).get('/api/favourites'));

    expect(res.status).toBe(401);
  });

  test('a suspended account is refused with 403, not 401', async () => {
    signedInAs(SUSPENDED);
    route({ favourites: { data: [], error: null } });

    const res = await auth(request(app).get('/api/favourites'));

    expect(res.status).toBe(403);
    expect(res.body.error).toMatch(/suspended/i);
  });
});

describe('GET /api/favourites', () => {
  test('returns only the signed-in user\'s rows', async () => {
    signedInAs(TOURIST);
    route({
      favourites: {
        data: [{ destination_id: 1, created_at: '2026-01-01', destinations: { id: 1, name: 'Yala' } }],
        error: null,
      },
    });

    const res = await auth(request(app).get('/api/favourites'));

    expect(res.status).toBe(200);
    expect(res.body.data).toHaveLength(1);
    // The scoping that stops one user reading another's favourites.
    expect(callsOn('favourites', 'eq')).toContainEqual(['eq', 'user_id', TOURIST.id]);
  });

  test('surfaces a database error as 400', async () => {
    signedInAs(TOURIST);
    route({ favourites: { data: null, error: { message: 'relation missing' } } });

    const res = await auth(request(app).get('/api/favourites'));

    expect(res.status).toBe(400);
  });
});

describe('POST /api/favourites/:destinationId', () => {
  test('rejects a non-numeric destination id before querying', async () => {
    signedInAs(TOURIST);
    route({});

    const res = await auth(request(app).post('/api/favourites/abc'));

    expect(res.status).toBe(400);
    expect(mockFrom).not.toHaveBeenCalledWith('favourites');
  });

  test('returns 404 when the destination does not exist', async () => {
    signedInAs(TOURIST);
    route({ destinations: { data: null, error: null } });

    const res = await auth(request(app).post('/api/favourites/999'));

    expect(res.status).toBe(404);
  });

  test('saves the favourite against the signed-in user', async () => {
    signedInAs(TOURIST);
    route({
      destinations: { data: { id: 1 }, error: null },
      favourites: { data: null, error: null },
    });

    const res = await auth(request(app).post('/api/favourites/1'));

    expect(res.status).toBe(201);
    const [, rows] = callsOn('favourites', 'upsert')[0];
    expect(rows[0]).toEqual({ user_id: TOURIST.id, destination_id: 1 });
  });

  test('adding the same favourite twice does not error', async () => {
    signedInAs(TOURIST);
    route({
      destinations: { data: { id: 1 }, error: null },
      favourites: { data: null, error: null },
    });

    await auth(request(app).post('/api/favourites/1'));

    // Upsert on the composite key is what makes the call idempotent.
    const [, , options] = callsOn('favourites', 'upsert')[0];
    expect(options).toEqual({ onConflict: 'user_id,destination_id' });
  });
});

describe('DELETE /api/favourites/:destinationId', () => {
  test('scopes the delete to the signed-in user', async () => {
    signedInAs(TOURIST);
    route({ favourites: { data: null, error: null } });

    const res = await auth(request(app).delete('/api/favourites/1'));

    expect(res.status).toBe(200);
    const eqs = callsOn('favourites', 'eq');
    // Both, or one user could delete another's favourite by id.
    expect(eqs).toContainEqual(['eq', 'user_id', TOURIST.id]);
    expect(eqs).toContainEqual(['eq', 'destination_id', 1]);
  });

  test('rejects a non-numeric id', async () => {
    signedInAs(TOURIST);
    route({});

    const res = await auth(request(app).delete('/api/favourites/1%20or%201=1'));

    expect(res.status).toBe(400);
  });
});

describe('GET /api/destinations/:id/reviews', () => {
  test('is public and returns only approved reviews', async () => {
    route({ reviews: { data: [{ id: 1, rating: 5, status: 'approved' }], count: 1, error: null } });

    const res = await request(app).get('/api/destinations/1/reviews');

    expect(res.status).toBe(200);
    // Unmoderated reviews must never reach a public page.
    expect(callsOn('reviews', 'eq')).toContainEqual(['eq', 'status', 'approved']);
  });

  test('rejects a non-numeric destination id', async () => {
    route({});
    const res = await request(app).get('/api/destinations/abc/reviews');
    expect(res.status).toBe(400);
  });
});

describe('POST /api/destinations/:id/reviews', () => {
  const body = { rating: 5, title: 'Wonderful', text: 'A genuinely excellent trip, well organised.' };

  test('requires a token', async () => {
    route({});
    const res = await request(app).post('/api/destinations/1/reviews').send(body);
    expect(res.status).toBe(401);
  });

  test.each([
    ['zero', 0],
    ['above five', 6],
    ['fractional', 4.5],
    ['not a number', 'five'],
  ])('rejects a rating that is %s', async (_label, rating) => {
    signedInAs(TOURIST);
    route({});

    const res = await auth(request(app).post('/api/destinations/1/reviews')).send({ ...body, rating });

    expect(res.status).toBe(400);
    expect(res.body.error).toMatch(/rating/i);
  });

  test('rejects review text that is too short', async () => {
    signedInAs(TOURIST);
    route({});

    const res = await auth(request(app).post('/api/destinations/1/reviews')).send({ ...body, text: 'short' });

    expect(res.status).toBe(400);
  });

  test('rejects review text that is too long', async () => {
    signedInAs(TOURIST);
    route({});

    const res = await auth(request(app).post('/api/destinations/1/reviews'))
      .send({ ...body, text: 'a'.repeat(2001) });

    expect(res.status).toBe(400);
  });

  test('rejects an over-long title', async () => {
    signedInAs(TOURIST);
    route({});

    const res = await auth(request(app).post('/api/destinations/1/reviews'))
      .send({ ...body, title: 'a'.repeat(101) });

    expect(res.status).toBe(400);
  });

  test('returns 409 when the user already reviewed the destination', async () => {
    signedInAs(TOURIST);
    route({
      destinations: { data: { id: 1 }, error: null },
      reviews: { data: { id: 7 }, error: null },
    });

    const res = await auth(request(app).post('/api/destinations/1/reviews')).send(body);

    expect(res.status).toBe(409);
  });

  test('saves a valid review as pending, attributed to the signed-in user', async () => {
    signedInAs(TOURIST);
    let reviewCall = 0;
    mockFrom.mockImplementation((table) => {
      const router = routeTables({
        destinations: { data: { id: 1 }, error: null },
        profiles: { data: { name: 'Tourist', avatar_url: null }, error: null },
        // First reviews call is the duplicate check (none), second is the insert.
        reviews: () => (++reviewCall === 1
          ? { data: null, error: null }
          : { data: { id: 10, status: 'pending' }, error: null }),
      }, mockProfileSingle);
      const b = router(table);
      (builders[table] = builders[table] || []).push(b);
      return b;
    });

    const res = await auth(request(app).post('/api/destinations/1/reviews')).send(body);

    expect(res.status).toBe(201);
    const [, rows] = callsOn('reviews', 'insert')[0];
    expect(rows[0]).toMatchObject({
      destination_id: 1,
      user_id: TOURIST.id,
      rating: 5,
      // Held for moderation, never published directly.
      status: 'pending',
    });
  });

  test('ignores a client-supplied status so a review cannot self-approve', async () => {
    signedInAs(TOURIST);
    let reviewCall = 0;
    mockFrom.mockImplementation((table) => {
      const router = routeTables({
        destinations: { data: { id: 1 }, error: null },
        profiles: { data: { name: 'Tourist' }, error: null },
        reviews: () => (++reviewCall === 1
          ? { data: null, error: null }
          : { data: { id: 11 }, error: null }),
      }, mockProfileSingle);
      const b = router(table);
      (builders[table] = builders[table] || []).push(b);
      return b;
    });

    await auth(request(app).post('/api/destinations/1/reviews'))
      .send({ ...body, status: 'approved', user_id: 'someone-else' });

    const [, rows] = callsOn('reviews', 'insert')[0];
    expect(rows[0].status).toBe('pending');
    expect(rows[0].user_id).toBe(TOURIST.id);
  });
});
