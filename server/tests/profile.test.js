/**
 * Profile and review-moderation tests.
 *
 * Both are places where a client could try to change something it should not:
 * a user escalating their own role through the profile endpoint, or a non-admin
 * approving their own review. The assertions check the payload that reaches the
 * database, not just the status code.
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

describe('GET /api/profile', () => {
  test('requires a token', async () => {
    route({});
    const res = await request(app).get('/api/profile');
    expect(res.status).toBe(401);
  });

  test('returns the signed-in user', async () => {
    signedInAs(TOURIST);
    route({});

    const res = await auth(request(app).get('/api/profile'));

    expect(res.status).toBe(200);
    expect(res.body.user.id).toBe(TOURIST.id);
    expect(res.body.user.email).toBe(TOURIST.email);
  });
});

describe('PUT /api/profile', () => {
  const okUpdate = { data: { ...TOURIST, name: 'New Name' }, error: null };

  test('requires a token', async () => {
    route({});
    const res = await request(app).put('/api/profile').send({ name: 'X' });
    expect(res.status).toBe(401);
  });

  test('updates the allowed fields', async () => {
    signedInAs(TOURIST);
    route({ profiles: okUpdate });

    const res = await auth(request(app).put('/api/profile'))
      .send({ name: 'New Name', country: 'Sri Lanka', bio: 'Loves turtles' });

    expect(res.status).toBe(200);
    const [, payload] = callsOn('profiles', 'update')[0];
    expect(payload).toEqual({ name: 'New Name', country: 'Sri Lanka', bio: 'Loves turtles' });
  });

  test('scopes the update to the signed-in user', async () => {
    signedInAs(TOURIST);
    route({ profiles: okUpdate });

    await auth(request(app).put('/api/profile')).send({ name: 'New Name' });

    // Without this, a user could edit someone else's profile.
    expect(callsOn('profiles', 'eq')).toContainEqual(['eq', 'id', TOURIST.id]);
  });

  test('ignores user_type, so a tourist cannot promote themselves', async () => {
    signedInAs(TOURIST);
    route({ profiles: okUpdate });

    const res = await auth(request(app).put('/api/profile'))
      .send({ name: 'New Name', user_type: 'admin' });

    expect(res.status).toBe(200);
    const [, payload] = callsOn('profiles', 'update')[0];
    expect(payload).not.toHaveProperty('user_type');
  });

  test('ignores id, email and is_active', async () => {
    signedInAs(TOURIST);
    route({ profiles: okUpdate });

    await auth(request(app).put('/api/profile')).send({
      name: 'New Name',
      id: 'someone-else',
      email: 'attacker@example.com',
      is_active: true,
    });

    const [, payload] = callsOn('profiles', 'update')[0];
    expect(payload).toEqual({ name: 'New Name' });
  });

  test('rejects an update with no recognised fields', async () => {
    signedInAs(TOURIST);
    route({ profiles: okUpdate });

    const res = await auth(request(app).put('/api/profile')).send({ nonsense: 1 });

    expect(res.status).toBe(400);
    expect(res.body.error).toBe('No valid fields to update');
  });

  test('rejects an empty name', async () => {
    signedInAs(TOURIST);
    route({ profiles: okUpdate });

    const res = await auth(request(app).put('/api/profile')).send({ name: '   ' });

    expect(res.status).toBe(400);
    expect(res.body.error).toMatch(/name/i);
  });

  test('rejects preferences that are not an array', async () => {
    signedInAs(TOURIST);
    route({ profiles: okUpdate });

    const res = await auth(request(app).put('/api/profile')).send({ preferences: 'wildlife' });

    expect(res.status).toBe(400);
    expect(res.body.error).toMatch(/array/i);
  });

  test('strips angle brackets from free text (XSS)', async () => {
    signedInAs(TOURIST);
    route({ profiles: okUpdate });

    await auth(request(app).put('/api/profile'))
      .send({ name: '<script>alert(1)</script>Nimal' });

    const [, payload] = callsOn('profiles', 'update')[0];
    expect(payload.name).not.toMatch(/[<>]/);
    expect(payload.name).toContain('Nimal');
  });

  test('rejects an avatar_url that is not http(s)', async () => {
    signedInAs(TOURIST);
    route({ profiles: okUpdate });

    const res = await auth(request(app).put('/api/profile'))
      .send({ avatar_url: 'javascript:alert(1)' });

    expect(res.status).toBe(400);
  });

  test('accepts a valid avatar_url', async () => {
    signedInAs(TOURIST);
    route({ profiles: okUpdate });

    const res = await auth(request(app).put('/api/profile'))
      .send({ avatar_url: 'https://example.com/a.png' });

    expect(res.status).toBe(200);
  });

  test('caps long free-text fields instead of rejecting them', async () => {
    signedInAs(TOURIST);
    route({ profiles: okUpdate });

    await auth(request(app).put('/api/profile')).send({ bio: 'a'.repeat(900) });

    const [, payload] = callsOn('profiles', 'update')[0];
    expect(payload.bio).toHaveLength(500);
  });

  test('caps the preferences list', async () => {
    signedInAs(TOURIST);
    route({ profiles: okUpdate });

    await auth(request(app).put('/api/profile'))
      .send({ preferences: Array.from({ length: 40 }, (_, i) => `pref-${i}`) });

    const [, payload] = callsOn('profiles', 'update')[0];
    expect(payload.preferences).toHaveLength(20);
  });

  test('surfaces a database error as 400', async () => {
    signedInAs(TOURIST);
    route({ profiles: { data: null, error: { message: 'column missing' } } });
    // Both verifyToken and updateProfile end in .single() on profiles, and the
    // mock helper routes that to one stub. Sequence them: the auth lookup
    // succeeds, then the update fails.
    mockProfileSingle
      .mockReset()
      .mockResolvedValueOnce({ data: TOURIST, error: null })
      .mockResolvedValueOnce({ data: null, error: { message: 'column missing' } });

    const res = await auth(request(app).put('/api/profile')).send({ name: 'New Name' });

    expect(res.status).toBe(400);
    expect(res.body.error).toBe('column missing');
  });
});

describe('GET /api/admin/reviews', () => {
  const PENDING = { id: 1, rating: 5, status: 'pending', destinations: { id: 1, name: 'Yala' } };

  test('requires a token', async () => {
    route({});
    const res = await request(app).get('/api/admin/reviews');
    expect(res.status).toBe(401);
  });

  test('refuses a tourist', async () => {
    signedInAs(TOURIST);
    route({ reviews: { data: [], count: 0, error: null } });

    const res = await auth(request(app).get('/api/admin/reviews'));

    expect(res.status).toBe(403);
  });

  test('lists reviews for an admin, including unapproved ones', async () => {
    signedInAs(ADMIN);
    route({ reviews: { data: [PENDING], count: 1, error: null } });

    const res = await auth(request(app).get('/api/admin/reviews'));

    expect(res.status).toBe(200);
    expect(res.body.data[0].status).toBe('pending');
    // The moderation queue must NOT be limited to approved rows.
    expect(callsOn('reviews', 'eq')).not.toContainEqual(['eq', 'status', 'approved']);
  });

  test('filters by a valid status', async () => {
    signedInAs(ADMIN);
    route({ reviews: { data: [PENDING], count: 1, error: null } });

    await auth(request(app).get('/api/admin/reviews?status=pending'));

    expect(callsOn('reviews', 'eq')).toContainEqual(['eq', 'status', 'pending']);
  });

  test('rejects an unknown status', async () => {
    signedInAs(ADMIN);
    route({ reviews: { data: [], count: 0, error: null } });

    const res = await auth(request(app).get('/api/admin/reviews?status=everything'));

    expect(res.status).toBe(400);
    expect(res.body.error).toBe('Invalid status');
  });

  test('paginates', async () => {
    signedInAs(ADMIN);
    route({ reviews: { data: [], count: 0, error: null } });

    const res = await auth(request(app).get('/api/admin/reviews?page=2&limit=5'));

    expect(res.body).toMatchObject({ page: 2, limit: 5 });
    expect(callsOn('reviews', 'range')).toContainEqual(['range', 5, 9]);
  });
});

describe('PATCH /api/admin/reviews/:id', () => {
  test('refuses a tourist', async () => {
    signedInAs(TOURIST);
    route({ reviews: { data: null, error: null } });

    const res = await auth(request(app).patch('/api/admin/reviews/1')).send({ status: 'approved' });

    expect(res.status).toBe(403);
  });

  test('approves a review', async () => {
    signedInAs(ADMIN);
    route({ reviews: { data: { id: 1, status: 'approved' }, error: null } });

    const res = await auth(request(app).patch('/api/admin/reviews/1')).send({ status: 'approved' });

    expect(res.status).toBe(200);
    expect(callsOn('reviews', 'update')[0][1]).toEqual({ status: 'approved' });
  });

  test.each(['pending', 'approved', 'rejected'])('accepts the %s status', async (status) => {
    signedInAs(ADMIN);
    route({ reviews: { data: { id: 1, status }, error: null } });

    const res = await auth(request(app).patch('/api/admin/reviews/1')).send({ status });

    expect(res.status).toBe(200);
  });

  test('rejects a status outside the allowed set', async () => {
    signedInAs(ADMIN);
    route({ reviews: { data: null, error: null } });

    const res = await auth(request(app).patch('/api/admin/reviews/1')).send({ status: 'featured' });

    expect(res.status).toBe(400);
  });

  test('rejects a missing status', async () => {
    signedInAs(ADMIN);
    route({ reviews: { data: null, error: null } });

    const res = await auth(request(app).patch('/api/admin/reviews/1')).send({});

    expect(res.status).toBe(400);
  });

  test('updates only the status, never the review text', async () => {
    signedInAs(ADMIN);
    route({ reviews: { data: { id: 1, status: 'approved' }, error: null } });

    await auth(request(app).patch('/api/admin/reviews/1'))
      .send({ status: 'approved', text: 'rewritten by a moderator', rating: 1 });

    expect(callsOn('reviews', 'update')[0][1]).toEqual({ status: 'approved' });
  });

  test('returns 404 for a review that does not exist', async () => {
    signedInAs(ADMIN);
    route({ reviews: { data: null, error: null } });

    const res = await auth(request(app).patch('/api/admin/reviews/999')).send({ status: 'approved' });

    expect(res.status).toBe(404);
  });

  test('rejects a non-numeric id', async () => {
    signedInAs(ADMIN);
    route({ reviews: { data: null, error: null } });

    const res = await auth(request(app).patch('/api/admin/reviews/abc')).send({ status: 'approved' });

    expect(res.status).toBe(400);
  });
});

describe('DELETE /api/admin/reviews/:id', () => {
  test('refuses a tourist', async () => {
    signedInAs(TOURIST);
    route({ reviews: { data: null, error: null } });

    const res = await auth(request(app).delete('/api/admin/reviews/1'));

    expect(res.status).toBe(403);
  });

  test('deletes an existing review', async () => {
    signedInAs(ADMIN);
    route({ reviews: { data: { id: 1, status: 'pending', rating: 4, destination_id: 1 }, error: null } });

    const res = await auth(request(app).delete('/api/admin/reviews/1'));

    expect(res.status).toBe(200);
    expect(callsOn('reviews', 'eq')).toContainEqual(['eq', 'id', 1]);
  });

  test('returns 404 when nothing was deleted', async () => {
    signedInAs(ADMIN);
    // `data: null` is what maybeSingle()/single() really return when no row
    // matches. `data: []` is a lie the handler cannot detect: an empty array
    // is truthy, so an `if (!existing)` 404 guard sails straight past it.
    route({ reviews: { data: null, error: null } });

    const res = await auth(request(app).delete('/api/admin/reviews/999'));

    expect(res.status).toBe(404);
  });
});
