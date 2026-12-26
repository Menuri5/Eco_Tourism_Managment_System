/**
 * Analytics + system health API tests (admin dashboard, TC-006 data source).
 */
const request = require('supertest');
const { builder, ADMIN, TOURIST } = require('./helpers/supabaseMock');

const mockFrom = jest.fn();
const mockGetUser = jest.fn();
const mockProfileSingle = jest.fn();
const mockListUsers = jest.fn();

jest.mock('../src/config/supabaseClient', () => ({
  from: (...args) => mockFrom(...args),
  auth: {
    admin: { listUsers: (...a) => mockListUsers(...a) },
    getSession: async () => ({ error: null }),
    getUser: (...a) => mockGetUser(...a),
  },
  createAuthClient: () => ({ auth: {} }),
}));

const app = require('../src/app');
const { lastMonths, byMonth } = require('../src/controllers/analyticsController');
const stats = require('../src/services/requestStats');

const MANAGER = { ...ADMIN, id: 'mgr-1', user_type: 'system_manager' };

const signedInAs = (profile) => {
  mockGetUser.mockResolvedValue({ data: { user: { id: profile.id } }, error: null });
  mockProfileSingle.mockResolvedValue({ data: profile, error: null });
};

const nowIso = new Date().toISOString();

// Table data the analytics queries read
const TABLES = {
  profiles: {
    data: [
      { country: 'Sri Lanka', user_type: 'tourist', created_at: nowIso },
      { country: 'Sri Lanka', user_type: 'tourist', created_at: nowIso },
      { country: 'Germany', user_type: 'admin', created_at: '2020-01-05T00:00:00Z' },
      { country: null, user_type: 'tourist', created_at: nowIso },
    ], count: 4, error: null
  },
  destinations: {
    data: [
      { id: 1, name: 'Yala', category_id: 1, rating: 4.8, review_count: 10 },
      { id: 2, name: 'Mirissa', category_id: 2, rating: 4.6, review_count: 4 },
    ], count: 2, error: null
  },
  favourites: { data: [{ destination_id: 1 }, { destination_id: 1 }, { destination_id: 2 }], count: 3, error: null },
  reviews: { data: [{ created_at: nowIso, status: 'approved' }], count: 1, error: null },
  campaigns: { data: [{ raised: 100, donors: 3, goal: 500 }, { raised: 50, donors: 2, goal: 100 }], count: 2, error: null },
  categories: { data: [{ id: 1, name: 'Wildlife Safari' }, { id: 2, name: 'Marine & Coastal' }], count: 2, error: null },
  guides: { data: [], count: 8, error: null },
  stays: { data: [], count: 5, error: null },
};

const routeTables = (tables = TABLES) => {
  mockFrom.mockImplementation((table) => {
    const b = builder(tables[table] || { data: [], count: 0, error: null });
    b.not = jest.fn().mockReturnValue(b);
    if (table === 'profiles') {
      // verifyToken loads the session user through .single()
      b.single = mockProfileSingle;
    }
    return b;
  });
};

const auth = (req) => req.set('Authorization', 'Bearer t');

beforeEach(() => {
  jest.resetAllMocks();
  stats.reset();
});

describe('GET /api/admin/analytics', () => {
  test('rejects an anonymous request', async () => {
    const res = await request(app).get('/api/admin/analytics');
    expect(res.status).toBe(401);
  });

  test('rejects a tourist and a system manager', async () => {
    signedInAs(TOURIST);
    routeTables();
    expect((await auth(request(app).get('/api/admin/analytics'))).status).toBe(403);

    signedInAs(MANAGER);
    expect((await auth(request(app).get('/api/admin/analytics'))).status).toBe(403);
  });

  test('returns real totals, trends and rankings for an admin', async () => {
    signedInAs(ADMIN);
    routeTables();

    const res = await auth(request(app).get('/api/admin/analytics'));
    expect(res.status).toBe(200);

    const d = res.body.data;
    expect(d.stats.totalRaised).toBe(150);
    expect(d.stats.totalDonors).toBe(5);
    expect(d.stats.totalFavourites).toBe(3);
    expect(d.stats.newUsersThisWeek).toBe(3);
    expect(d.stats.averageRating).toBe(4.7);
    expect(d.trends).toHaveLength(12);
    expect(d.trends[11].signups).toBe(3); // current month
    expect(d.topDestinations[0]).toMatchObject({ name: 'Yala', favourites: 2 });
    expect(d.categoryPopularity[0].category).toBe('Wildlife Safari');
    expect(d.categoryPopularity.reduce((s, c) => s + c.percentage, 0)).toBeGreaterThanOrEqual(99);
    expect(d.touristOrigins.find((o) => o.country === 'Unknown').users).toBe(1);
    expect(d.usersByRole).toEqual({ tourist: 3, admin: 1 });
  });

  test('returns 500 with the database message when a query fails', async () => {
    signedInAs(ADMIN);
    routeTables({ ...TABLES, destinations: { data: null, count: null, error: { message: 'boom' } } });

    const res = await auth(request(app).get('/api/admin/analytics'));
    expect(res.status).toBe(500);
    expect(res.body.error).toBe('boom');
  });
});

describe('GET /api/admin/analytics/system', () => {
  test('is open to a system manager and reports service health', async () => {
    signedInAs(MANAGER);
    routeTables();
    mockListUsers.mockResolvedValue({ data: {}, error: null });

    // The request being served is only counted once it finishes, so make one first
    await request(app).get('/api/nothing-here'); // 404 still passes through the stats middleware
    const res = await auth(request(app).get('/api/admin/analytics/system'));

    expect(res.status).toBe(200);
    const names = res.body.data.services.map((s) => s.name);
    expect(names).toEqual(expect.arrayContaining(['Database', 'Auth Service', 'Weather API', 'AI Chat (Gemini)']));
    expect(res.body.data.services.find((s) => s.name === 'Database').status).toBe('healthy');
    expect(res.body.data.hourly).toHaveLength(12);
    expect(res.body.data.totalCalls).toBeGreaterThanOrEqual(1);
  });

  test('marks a failing service as down', async () => {
    signedInAs(ADMIN);
    routeTables();
    mockListUsers.mockResolvedValue({ data: null, error: { message: 'down' } });

    const res = await auth(request(app).get('/api/admin/analytics/system'));
    expect(res.body.data.services.find((s) => s.name === 'Auth Service').status).toBe('down');
  });

  test('rejects a tourist', async () => {
    signedInAs(TOURIST);
    routeTables();
    expect((await auth(request(app).get('/api/admin/analytics/system'))).status).toBe(403);
  });
});

describe('helpers', () => {
  test('lastMonths returns 12 months ending now, oldest first', () => {
    const m = lastMonths(12, new Date(Date.UTC(2026, 11, 15)));
    expect(m).toHaveLength(12);
    expect(m[0]).toEqual({ key: '2026-01', month: 'Jan' });
    expect(m[11]).toEqual({ key: '2026-12', month: 'Dec' });
  });

  test('byMonth ignores rows outside the window', () => {
    const months = lastMonths(2, new Date(Date.UTC(2026, 11, 1)));
    const out = byMonth([{ created_at: '2026-12-03' }, { created_at: '2019-01-01' }, { created_at: null }], months, 'n');
    expect(out).toEqual([{ month: 'Nov', n: 0 }, { month: 'Dec', n: 1 }]);
  });

  test('requestStats tracks calls and 5xx errors', () => {
    stats.record(20, 200);
    stats.record(40, 500);
    const s = stats.snapshot();
    expect(s.totalCalls).toBe(2);
    expect(s.errorRate).toBe(50);
    expect(s.avgResponseMs).toBe(30);
  });
});
describe('Admin dashboard recent activity', () => {
  test('returns the latest five activity events in descending order', async () => {
    signedInAs(ADMIN);

    routeTables({
      ...TABLES,

      profiles: {
        ...TABLES.profiles,
        data: [
          { created_at: '2026-12-20T08:00:00Z' },
          { created_at: '2026-12-21T08:00:00Z' },
          { created_at: '2026-12-22T08:00:00Z' },
        ],
      },

      destinations: {
        ...TABLES.destinations,
        data: [
          {
            id: 1,
            name: 'Yala',
            category_id: 1,
            created_at: '2026-12-24T08:00:00Z',
          },
          {
            id: 2,
            name: 'Mirissa',
            category_id: 2,
            created_at: '2026-12-19T08:00:00Z',
          },
        ],
      },

      reviews: {
        ...TABLES.reviews,
        data: [
          {
            created_at: '2026-12-23T08:00:00Z',
            status: 'approved',
          },
        ],
      },
    });

    const res = await auth(
      request(app).get('/api/admin/analytics')
    );

    expect(res.status).toBe(200);

    const activities = res.body.data.recentActivity;

    expect(activities).toHaveLength(5);

    expect(activities[0]).toMatchObject({
      type: 'destination',
      message: 'Destination added: Yala',
    });

    expect(activities[1].type).toBe('review');

    const timestamps = activities.map(
      (activity) => Date.parse(activity.timestamp)
    );

    expect(timestamps).toEqual(
      [...timestamps].sort((a, b) => b - a)
    );
  });

  test('returns an empty activity list when no events exist', async () => {
    signedInAs(ADMIN);

    routeTables({
      ...TABLES,
      profiles: { data: [], count: 0, error: null },
      destinations: { data: [], count: 0, error: null },
      reviews: { data: [], count: 0, error: null },
    });

    const res = await auth(
      request(app).get('/api/admin/analytics')
    );

    expect(res.status).toBe(200);
    expect(res.body.data.recentActivity).toEqual([]);
  });
});