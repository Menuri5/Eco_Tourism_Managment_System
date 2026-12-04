/**
 * Tests for a user's own reviews: GET /api/reviews/mine, PUT /api/reviews/:id
 * and DELETE /api/reviews/:id.
 *
 * These three endpoints let a signed-in user read, edit and delete their own
 * reviews, so the security-relevant question is not whether they answer but
 * whether every query is scoped to the caller. A review belonging to someone
 * else must be invisible and untouchable, and the only thing standing between
 * the two is an `eq('user_id', …)` on each query — so these tests assert that
 * filter reached the database rather than trusting the status code.
 *
 * They also cover the destination rating/review-count bookkeeping, which runs
 * only when an *approved* review changes, and the shared body validation.
 *
 * Supabase is mocked, so these run with no database and no credentials.
 */
const request = require('supertest');
const { routeTables, TOURIST } = require('./helpers/supabaseMock');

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

const OWN_REVIEW = { id: 7, status: 'pending', rating: 4, destination_id: 3 };
const APPROVED_REVIEW = { ...OWN_REVIEW, status: 'approved' };
const VALID_BODY = { rating: 5, title: 'Wonderful', text: 'A genuinely lovely morning here.' };

// The reviews table is read once (the ownership check) and written once, so the
// stub has to answer differently per call.
const reviewsThen = (first, second) => {
  let n = 0;
  return () => (++n === 1 ? { data: first, error: null } : { data: second, error: null });
};

beforeEach(() => {
  jest.resetAllMocks();
  builders = {};
});

describe('GET /api/reviews/mine', () => {
  test('requires a token', async () => {
    route({});
    const res = await request(app).get('/api/reviews/mine');
    expect(res.status).toBe(401);
  });

  test('returns only the caller\'s own reviews', async () => {
    signedInAs(TOURIST);
    route({ reviews: { data: [OWN_REVIEW], error: null } });

    const res = await auth(request(app).get('/api/reviews/mine'));

    expect(res.status).toBe(200);
    expect(res.body.data).toEqual([OWN_REVIEW]);
    // The scoping is the whole security property, so assert the query itself.
    expect(callsOn('reviews', 'eq')).toContainEqual(['eq', 'user_id', TOURIST.id]);
  });

  test('surfaces a database error as 400, not 500', async () => {
    signedInAs(TOURIST);
    route({ reviews: { data: null, error: { message: 'boom' } } });

    const res = await auth(request(app).get('/api/reviews/mine'));

    expect(res.status).toBe(400);
  });
});

describe('PUT /api/reviews/:id', () => {
  test('requires a token', async () => {
    route({});
    const res = await request(app).put('/api/reviews/7').send(VALID_BODY);
    expect(res.status).toBe(401);
  });

  test('rejects a non-numeric id before querying', async () => {
    signedInAs(TOURIST);
    route({});

    const res = await auth(request(app).put('/api/reviews/abc')).send(VALID_BODY);

    expect(res.status).toBe(400);
    expect(mockFrom).not.toHaveBeenCalledWith('reviews');
  });

  test.each([
    ['a missing rating', { ...VALID_BODY, rating: undefined }],
    ['a zero rating', { ...VALID_BODY, rating: 0 }],
    ['a rating above five', { ...VALID_BODY, rating: 6 }],
    ['a fractional rating', { ...VALID_BODY, rating: 2.5 }],
    ['a title over 100 characters', { ...VALID_BODY, title: 'x'.repeat(101) }],
    ['text under 10 characters', { ...VALID_BODY, text: 'short' }],
    ['text over 2000 characters', { ...VALID_BODY, text: 'x'.repeat(2001) }],
  ])('rejects %s', async (_label, body) => {
    signedInAs(TOURIST);
    route({});

    const res = await auth(request(app).put('/api/reviews/7')).send(body);

    expect(res.status).toBe(400);
  });

  test('returns 404 for a review the caller does not own', async () => {
    signedInAs(TOURIST);
    // maybeSingle() resolves to data: null when the id-plus-owner filter matches
    // nothing — which is the same answer for "no such review" and "not yours".
    route({ reviews: { data: null, error: null } });

    const res = await auth(request(app).put('/api/reviews/7')).send(VALID_BODY);

    expect(res.status).toBe(404);
    expect(callsOn('reviews', 'eq')).toContainEqual(['eq', 'user_id', TOURIST.id]);
    // Nothing may be written once ownership fails.
    expect(callsOn('reviews', 'update')).toEqual([]);
  });

  test('saves the edit, scoped to the caller, and sends it back for moderation', async () => {
    signedInAs(TOURIST);
    route({ reviews: reviewsThen(OWN_REVIEW, { ...OWN_REVIEW, ...VALID_BODY, status: 'pending' }) });

    const res = await auth(request(app).put('/api/reviews/7')).send(VALID_BODY);

    expect(res.status).toBe(200);
    const [update] = callsOn('reviews', 'update');
    expect(update[1]).toEqual({
      rating: 5,
      title: 'Wonderful',
      text: 'A genuinely lovely morning here.',
      status: 'pending',
    });
    // An edited review must not keep an earlier approval.
    expect(update[1].status).toBe('pending');
    expect(callsOn('reviews', 'eq')).toContainEqual(['eq', 'user_id', TOURIST.id]);
    expect(callsOn('reviews', 'eq')).toContainEqual(['eq', 'id', 7]);
  });

  test('stores an empty title as null rather than an empty string', async () => {
    signedInAs(TOURIST);
    route({ reviews: reviewsThen(OWN_REVIEW, OWN_REVIEW) });

    await auth(request(app).put('/api/reviews/7')).send({ ...VALID_BODY, title: '   ' });

    expect(callsOn('reviews', 'update')[0][1].title).toBeNull();
  });

  test('withdraws the old rating from the destination when the review was approved', async () => {
    signedInAs(TOURIST);
    route({
      reviews: reviewsThen(APPROVED_REVIEW, APPROVED_REVIEW),
      destinations: { data: { rating: 4, review_count: 10 }, error: null },
    });

    const res = await auth(request(app).put('/api/reviews/7')).send(VALID_BODY);

    expect(res.status).toBe(200);
    // 10 ratings averaging 4.0 total 40; removing this 4 leaves 36 over 9 = 4.0.
    expect(callsOn('destinations', 'update')[0][1]).toEqual({ rating: 4, review_count: 9 });
    expect(callsOn('destinations', 'eq')).toContainEqual(['eq', 'id', 3]);
  });

  test('leaves the destination alone when the review was never approved', async () => {
    signedInAs(TOURIST);
    route({ reviews: reviewsThen(OWN_REVIEW, OWN_REVIEW) });

    await auth(request(app).put('/api/reviews/7')).send(VALID_BODY);

    expect(mockFrom).not.toHaveBeenCalledWith('destinations');
  });

  test('surfaces a failed write as 400', async () => {
    signedInAs(TOURIST);
    let n = 0;
    route({
      reviews: () => (++n === 1
        ? { data: OWN_REVIEW, error: null }
        : { data: null, error: { message: 'conflict' } }),
    });

    const res = await auth(request(app).put('/api/reviews/7')).send(VALID_BODY);

    expect(res.status).toBe(400);
  });
});

describe('DELETE /api/reviews/:id', () => {
  test('requires a token', async () => {
    route({});
    const res = await request(app).delete('/api/reviews/7');
    expect(res.status).toBe(401);
  });

  test('rejects a non-numeric id before querying', async () => {
    signedInAs(TOURIST);
    route({});

    const res = await auth(request(app).delete('/api/reviews/abc'));

    expect(res.status).toBe(400);
    expect(mockFrom).not.toHaveBeenCalledWith('reviews');
  });

  test('returns 404 for a review the caller does not own', async () => {
    signedInAs(TOURIST);
    route({ reviews: { data: null, error: null } });

    const res = await auth(request(app).delete('/api/reviews/7'));

    expect(res.status).toBe(404);
    // The delete must never be issued for a row the caller does not own.
    expect(callsOn('reviews', 'delete')).toEqual([]);
  });

  test('deletes the review, scoped to both the id and the caller', async () => {
    signedInAs(TOURIST);
    route({ reviews: { data: OWN_REVIEW, error: null } });

    const res = await auth(request(app).delete('/api/reviews/7'));

    expect(res.status).toBe(200);
    expect(callsOn('reviews', 'delete')).toHaveLength(1);
    expect(callsOn('reviews', 'eq')).toContainEqual(['eq', 'id', 7]);
    expect(callsOn('reviews', 'eq')).toContainEqual(['eq', 'user_id', TOURIST.id]);
  });

  test('withdraws the rating from the destination when the review was approved', async () => {
    signedInAs(TOURIST);
    route({
      reviews: { data: APPROVED_REVIEW, error: null },
      destinations: { data: { rating: 5, review_count: 2 }, error: null },
    });

    await auth(request(app).delete('/api/reviews/7'));

    // 2 ratings averaging 5.0 total 10; removing this 4 leaves 6 over 1 = 6.0,
    // which is clamped to the 5.0 maximum.
    expect(callsOn('destinations', 'update')[0][1]).toEqual({ rating: 5, review_count: 1 });
  });

  test('does not divide by zero when the last approved review goes', async () => {
    signedInAs(TOURIST);
    route({
      reviews: { data: APPROVED_REVIEW, error: null },
      destinations: { data: { rating: 4, review_count: 1 }, error: null },
    });

    const res = await auth(request(app).delete('/api/reviews/7'));

    expect(res.status).toBe(200);
    expect(callsOn('destinations', 'update')[0][1]).toEqual({ rating: 0, review_count: 0 });
  });

  test('skips the bookkeeping when the destination has gone', async () => {
    signedInAs(TOURIST);
    route({
      reviews: { data: APPROVED_REVIEW, error: null },
      destinations: { data: null, error: null },
    });

    const res = await auth(request(app).delete('/api/reviews/7'));

    expect(res.status).toBe(200);
    expect(callsOn('destinations', 'update')).toEqual([]);
  });

  test('surfaces a failed delete as 400', async () => {
    signedInAs(TOURIST);
    let n = 0;
    route({
      reviews: () => (++n === 1
        ? { data: OWN_REVIEW, error: null }
        : { data: null, error: { message: 'locked' } }),
    });

    const res = await auth(request(app).delete('/api/reviews/7'));

    expect(res.status).toBe(400);
  });
});
