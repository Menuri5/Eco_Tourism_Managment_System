/**
 * Admin API tests (SRS: TC-006 "Verify admin dashboard statistics display"
 * — the user-management and moderation data behind the dashboard).
 */
const request = require('supertest');
const { builder, routeTables, ADMIN, TOURIST } = require('./helpers/supabaseMock');

const mockFrom = jest.fn();
const mockGetUser = jest.fn();
const mockProfileSingle = jest.fn();
const mockUpdateUserById = jest.fn();

jest.mock('../src/config/supabaseClient', () => ({
  from: (...args) => mockFrom(...args),
  auth: {
    admin: {
      // Suspension bans the user in Supabase Auth as well as flagging the
      // profile row, so the success path needs this mocked.
      updateUserById: (...args) => mockUpdateUserById(...args),
    },
    getSession: async () => ({ error: null }),
    getUser: (...args) => mockGetUser(...args),
  },
  createAuthClient: () => ({ auth: {} }),
}));

const app = require('../src/app');

const signedInAs = (profile) => {
  mockGetUser.mockResolvedValue({ data: { user: { id: profile.id } }, error: null });
  mockProfileSingle.mockResolvedValue({ data: profile, error: null });
};

/**
 * verifyToken reads the session profile via `.single()`, then the controller
 * issues its own `profiles` queries. `profileCall` lets a test return a
 * different result for the controller's calls than for the session lookup.
 */
const routeProfiles = (sequence) => {
  let n = 0;
  mockFrom.mockImplementation((table) => {
    if (table !== 'profiles') return builder({ data: [], error: null });
    n += 1;
    const b = builder(sequence(n));
    b.single = mockProfileSingle;
    return b;
  });
};

const auth = (req) => req.set('Authorization', 'Bearer t');

beforeEach(() => {
  jest.resetAllMocks();
});

describe('TC-006: GET /api/admin/users', () => {
  test('rejects an anonymous request', async () => {
    const res = await request(app).get('/api/admin/users');
    expect(res.status).toBe(401);
  });

  test('rejects a tourist', async () => {
    signedInAs(TOURIST);
    routeProfiles(() => ({ data: TOURIST, error: null }));

    const res = await auth(request(app).get('/api/admin/users'));

    expect(res.status).toBe(403);
  });

  test('returns users with paging metadata for an admin', async () => {
    signedInAs(ADMIN);
    routeProfiles(() => ({ data: [TOURIST, ADMIN], count: 2, error: null }));

    const res = await auth(request(app).get('/api/admin/users'));

    expect(res.status).toBe(200);
    expect(res.body.users).toHaveLength(2);
    expect(res.body.total).toBe(2);
    expect(res.body.page).toBe(1);
    expect(res.body.limit).toBe(10);
  });

  test('caps the page size at 100', async () => {
    signedInAs(ADMIN);
    let captured;
    mockFrom.mockImplementation((table) => {
      const b = builder({ data: [], count: 0, error: null });
      if (table === 'profiles') {
        b.single = mockProfileSingle;
        captured = b;
      }
      return b;
    });

    const res = await auth(request(app).get('/api/admin/users?limit=9999'));

    expect(res.body.limit).toBe(100);
    expect(captured.calls).toContainEqual(['range', 0, 99]);
  });

  test('filters by role and by suspended status', async () => {
    signedInAs(ADMIN);
    let captured;
    mockFrom.mockImplementation((table) => {
      const b = builder({ data: [], count: 0, error: null });
      if (table === 'profiles') {
        b.single = mockProfileSingle;
        captured = b;
      }
      return b;
    });

    await auth(request(app).get('/api/admin/users?role=admin&status=suspended'));

    expect(captured.calls).toContainEqual(['eq', 'user_type', 'admin']);
    expect(captured.calls).toContainEqual(['eq', 'is_active', false]);
  });

  test('strips characters that would break the search filter', async () => {
    signedInAs(ADMIN);
    let captured;
    mockFrom.mockImplementation((table) => {
      const b = builder({ data: [], count: 0, error: null });
      if (table === 'profiles') {
        b.single = mockProfileSingle;
        captured = b;
      }
      return b;
    });

    await auth(request(app).get('/api/admin/users?search=' + encodeURIComponent('a%b,c()')));

    const or = captured.calls.find(([m]) => m === 'or');
    expect(or[1]).toBe('name.ilike.%abc%,email.ilike.%abc%');
  });

  test('never exposes the password or other unlisted columns', async () => {
    signedInAs(ADMIN);
    let captured;
    mockFrom.mockImplementation((table) => {
      const b = builder({ data: [], count: 0, error: null });
      if (table === 'profiles') {
        b.single = mockProfileSingle;
        captured = b;
      }
      return b;
    });

    await auth(request(app).get('/api/admin/users'));

    const select = captured.calls.find(([m]) => m === 'select');
    expect(select[1]).toBe('id, name, email, country, user_type, is_active, created_at');
    expect(select[1]).not.toMatch(/password/i);
  });
});

describe('TC-006: PATCH /api/admin/users/:id/suspend', () => {
  test('an admin cannot suspend their own account', async () => {
    signedInAs(ADMIN);
    routeProfiles(() => ({ data: ADMIN, error: null }));

    const res = await auth(request(app).patch(`/api/admin/users/${ADMIN.id}/suspend`));

    expect(res.status).toBe(400);
    expect(res.body.error).toMatch(/your own account status/i);
  });

  test('returns 404 when the target user does not exist', async () => {
    signedInAs(ADMIN);
    // call 1 = session lookup, call 2 = target lookup (not found)
    routeProfiles((n) => (n === 1 ? { data: ADMIN, error: null } : { data: null, error: null }));

    const res = await auth(request(app).patch('/api/admin/users/nobody/suspend'));

    expect(res.status).toBe(404);
    expect(res.body.error).toMatch(/not found/i);
  });

  test('a tourist cannot suspend anyone', async () => {
    signedInAs(TOURIST);
    routeProfiles(() => ({ data: TOURIST, error: null }));

    const res = await auth(request(app).patch('/api/admin/users/someone/suspend'));

    expect(res.status).toBe(403);
  });
});

describe('TC-006: PATCH /api/admin/users/:id/role', () => {
  test('rejects a role outside the allowed list', async () => {
    signedInAs(ADMIN);
    routeProfiles(() => ({ data: ADMIN, error: null }));

    const res = await auth(
      request(app).patch('/api/admin/users/other/role').send({ user_type: 'superuser' }),
    );

    expect(res.status).toBe(400);
    // the allowed values are the authoritative list the schema also enforces
    expect(res.body.error).toMatch(/tourist, admin, system_manager/);
  });

  test('rejects a missing user_type', async () => {
    signedInAs(ADMIN);
    routeProfiles(() => ({ data: ADMIN, error: null }));

    const res = await auth(request(app).patch('/api/admin/users/other/role').send({}));

    expect(res.status).toBe(400);
  });

  test('an admin cannot change their own role', async () => {
    signedInAs(ADMIN);
    routeProfiles(() => ({ data: ADMIN, error: null }));

    const res = await auth(
      request(app).patch(`/api/admin/users/${ADMIN.id}/role`).send({ user_type: 'tourist' }),
    );

    expect(res.status).toBe(400);
    expect(res.body.error).toMatch(/your own role/i);
  });

  test('accepts a valid role change for another user', async () => {
    signedInAs(ADMIN);
    routeProfiles((n) =>
      n === 1
        ? { data: ADMIN, error: null }
        : { data: { ...TOURIST, user_type: 'system_manager' }, error: null },
    );

    const res = await auth(
      request(app).patch('/api/admin/users/tourist-1/role').send({ user_type: 'system_manager' }),
    );

    expect(res.status).toBe(200);
  });
});

describe('TC-006: suspension also blocks the auth session', () => {
  test('suspending bans the user in Supabase Auth, not just the profile flag', async () => {
    signedInAs(ADMIN);
    mockUpdateUserById.mockResolvedValue({ error: null });
    routeProfiles((n) => (n === 1
      ? { data: ADMIN, error: null }               // verifyToken
      : { data: { id: 'tourist-9', is_active: false }, error: null }));

    const res = await auth(request(app).patch('/api/admin/users/tourist-9/suspend'));

    expect(res.status).toBe(200);
    expect(res.body.message).toMatch(/suspended/i);
    // Without the ban, a suspended user keeps a working token until it expires.
    expect(mockUpdateUserById).toHaveBeenCalledWith('tourist-9', { ban_duration: '876000h' });
  });

  test('restoring lifts the ban', async () => {
    signedInAs(ADMIN);
    mockUpdateUserById.mockResolvedValue({ error: null });
    routeProfiles((n) => (n === 1
      ? { data: ADMIN, error: null }
      : { data: { id: 'tourist-9', is_active: true }, error: null }));

    const res = await auth(request(app).patch('/api/admin/users/tourist-9/restore'));

    expect(res.status).toBe(200);
    expect(res.body.message).toMatch(/restored/i);
    expect(mockUpdateUserById).toHaveBeenCalledWith('tourist-9', { ban_duration: 'none' });
  });

  test('a failure to ban stops the profile flag being changed', async () => {
    signedInAs(ADMIN);
    mockUpdateUserById.mockResolvedValue({ error: { message: 'auth unavailable' } });
    routeProfiles((n) => (n === 1
      ? { data: ADMIN, error: null }
      : { data: { id: 'tourist-9' }, error: null }));

    const res = await auth(request(app).patch('/api/admin/users/tourist-9/suspend'));

    // Otherwise the profile would read "suspended" while the session still works.
    expect(res.status).toBe(400);
    expect(res.body.error).toBe('auth unavailable');
  });
});
