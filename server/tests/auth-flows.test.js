/**
 * Session and password flow tests: logout, refresh, forgot-password,
 * reset-password and change-password.
 *
 * auth.test.js covers register and login (TC-001, TC-002); this covers what
 * happens to a session afterwards. The privacy-sensitive case is
 * forgot-password, which must answer identically whether or not the email is
 * registered, or it becomes an account-enumeration oracle.
 *
 * Supabase is mocked, so these run with no database and no credentials.
 */
const request = require('supertest');
const { routeTables, TOURIST } = require('./helpers/supabaseMock');

const mockFrom = jest.fn();
const mockGetUser = jest.fn();
const mockProfileSingle = jest.fn();
const mockSignOut = jest.fn();
const mockUpdateUserById = jest.fn();
const mockRefreshSession = jest.fn();
const mockResetPasswordForEmail = jest.fn();
const mockSignInWithPassword = jest.fn();

jest.mock('../src/config/supabaseClient', () => ({
  from: (...args) => mockFrom(...args),
  auth: {
    admin: {
      signOut: (...args) => mockSignOut(...args),
      updateUserById: (...args) => mockUpdateUserById(...args),
    },
    getSession: async () => ({ error: null }),
    getUser: (...args) => mockGetUser(...args),
  },
  createAuthClient: () => ({
    auth: {
      refreshSession: (...args) => mockRefreshSession(...args),
      resetPasswordForEmail: (...args) => mockResetPasswordForEmail(...args),
      signInWithPassword: (...args) => mockSignInWithPassword(...args),
    },
  }),
}));

const app = require('../src/app');

const signedInAs = (profile) => {
  mockGetUser.mockResolvedValue({ data: { user: { id: profile.id } }, error: null });
  mockProfileSingle.mockResolvedValue({ data: profile, error: null });
  mockFrom.mockImplementation(routeTables({ profiles: { data: profile, error: null } }, mockProfileSingle));
};

const auth = (req) => req.set('authorization', 'Bearer test-token');

beforeEach(() => {
  jest.resetAllMocks();
  mockFrom.mockImplementation(routeTables({}, mockProfileSingle));
});

describe('POST /api/auth/logout', () => {
  test('requires a token', async () => {
    const res = await request(app).post('/api/auth/logout');
    expect(res.status).toBe(401);
  });

  test('signs the session out', async () => {
    signedInAs(TOURIST);
    mockSignOut.mockResolvedValue({ error: null });

    const res = await auth(request(app).post('/api/auth/logout'));

    expect(res.status).toBe(200);
    // The token must actually be revoked, not just forgotten by the client.
    expect(mockSignOut).toHaveBeenCalledWith('test-token');
  });

  test('surfaces a provider failure as 400', async () => {
    signedInAs(TOURIST);
    mockSignOut.mockResolvedValue({ error: { message: 'already signed out' } });

    const res = await auth(request(app).post('/api/auth/logout'));

    expect(res.status).toBe(400);
  });
});

describe('POST /api/auth/refresh', () => {
  test('requires a refresh_token', async () => {
    const res = await request(app).post('/api/auth/refresh').send({});

    expect(res.status).toBe(400);
    expect(res.body.error).toMatch(/refresh_token/);
    expect(mockRefreshSession).not.toHaveBeenCalled();
  });

  test('returns a new session for a valid token', async () => {
    mockRefreshSession.mockResolvedValue({
      data: { session: { access_token: 'new-access', refresh_token: 'new-refresh' } },
      error: null,
    });

    const res = await request(app).post('/api/auth/refresh').send({ refresh_token: 'r' });

    expect(res.status).toBe(200);
    expect(res.body.session.access_token).toBe('new-access');
  });

  test('returns 401 for an expired token', async () => {
    mockRefreshSession.mockResolvedValue({ data: {}, error: { message: 'expired' } });

    const res = await request(app).post('/api/auth/refresh').send({ refresh_token: 'r' });

    expect(res.status).toBe(401);
  });

  test('returns 401 when the provider returns no session and no error', async () => {
    mockRefreshSession.mockResolvedValue({ data: {}, error: null });

    const res = await request(app).post('/api/auth/refresh').send({ refresh_token: 'r' });

    expect(res.status).toBe(401);
  });

  test('does not echo the refresh token back', async () => {
    mockRefreshSession.mockResolvedValue({ data: {}, error: { message: 'expired' } });

    const res = await request(app).post('/api/auth/refresh').send({ refresh_token: 'secret-token' });

    expect(JSON.stringify(res.body)).not.toContain('secret-token');
  });
});

describe('POST /api/auth/forgot-password', () => {
  test('requires an email', async () => {
    const res = await request(app).post('/api/auth/forgot-password').send({});
    expect(res.status).toBe(400);
  });

  test('rejects a malformed email', async () => {
    const res = await request(app).post('/api/auth/forgot-password').send({ email: 'not-an-email' });
    expect(res.status).toBe(400);
  });

  test('sends a reset link for a registered email', async () => {
    mockResetPasswordForEmail.mockResolvedValue({ error: null });

    const res = await request(app).post('/api/auth/forgot-password')
      .send({ email: 'tourist@test.lk' });

    expect(res.status).toBe(200);
    expect(mockResetPasswordForEmail).toHaveBeenCalled();
  });

  test('answers identically for an unregistered email, so accounts cannot be enumerated', async () => {
    mockResetPasswordForEmail.mockResolvedValue({ error: null });
    const registered = await request(app).post('/api/auth/forgot-password')
      .send({ email: 'tourist@test.lk' });

    jest.clearAllMocks();
    mockResetPasswordForEmail.mockResolvedValue({ error: { message: 'User not found' } });
    const unknown = await request(app).post('/api/auth/forgot-password')
      .send({ email: 'nobody@test.lk' });

    expect(unknown.status).toBe(registered.status);
    expect(unknown.body).toEqual(registered.body);
  });

  test('points the reset link at the configured frontend', async () => {
    mockResetPasswordForEmail.mockResolvedValue({ error: null });

    await request(app).post('/api/auth/forgot-password').send({ email: 'tourist@test.lk' });

    const [, options] = mockResetPasswordForEmail.mock.calls[0];
    expect(options.redirectTo).toMatch(/\/reset-password$/);
    // The project's dev server is on 3000; 5173 is Vite's default and wrong here.
    expect(options.redirectTo).not.toContain('5173');
  });
});

describe('POST /api/auth/reset-password', () => {
  test('requires a token', async () => {
    const res = await request(app).post('/api/auth/reset-password').send({ password: 'NewPass123' });
    expect(res.status).toBe(401);
  });

  test('rejects a weak password', async () => {
    signedInAs(TOURIST);

    const res = await auth(request(app).post('/api/auth/reset-password')).send({ password: 'short' });

    expect(res.status).toBe(400);
    expect(mockUpdateUserById).not.toHaveBeenCalled();
  });

  test('rejects a password with no digits', async () => {
    signedInAs(TOURIST);

    const res = await auth(request(app).post('/api/auth/reset-password'))
      .send({ password: 'onlyletters' });

    expect(res.status).toBe(400);
  });

  test('updates the password for the signed-in user only', async () => {
    signedInAs(TOURIST);
    mockUpdateUserById.mockResolvedValue({ error: null });

    const res = await auth(request(app).post('/api/auth/reset-password'))
      .send({ password: 'NewPass123' });

    expect(res.status).toBe(200);
    // The id comes from the verified token, never from the request body.
    expect(mockUpdateUserById).toHaveBeenCalledWith(TOURIST.id, { password: 'NewPass123' });
  });

  test('ignores a user id supplied in the body', async () => {
    signedInAs(TOURIST);
    mockUpdateUserById.mockResolvedValue({ error: null });

    await auth(request(app).post('/api/auth/reset-password'))
      .send({ password: 'NewPass123', id: 'someone-else', user_id: 'someone-else' });

    expect(mockUpdateUserById).toHaveBeenCalledWith(TOURIST.id, { password: 'NewPass123' });
  });
});

describe('POST /api/auth/change-password', () => {
  const body = { currentPassword: 'OldPass123', newPassword: 'NewPass123' };

  test('requires a token', async () => {
    const res = await request(app).post('/api/auth/change-password').send(body);
    expect(res.status).toBe(401);
  });

  test('requires both passwords', async () => {
    signedInAs(TOURIST);

    const res = await auth(request(app).post('/api/auth/change-password'))
      .send({ newPassword: 'NewPass123' });

    expect(res.status).toBe(400);
  });

  test('rejects a weak new password', async () => {
    signedInAs(TOURIST);

    const res = await auth(request(app).post('/api/auth/change-password'))
      .send({ ...body, newPassword: 'weak' });

    expect(res.status).toBe(400);
    expect(mockUpdateUserById).not.toHaveBeenCalled();
  });

  test('rejects reusing the current password', async () => {
    signedInAs(TOURIST);

    const res = await auth(request(app).post('/api/auth/change-password'))
      .send({ currentPassword: 'SamePass123', newPassword: 'SamePass123' });

    expect(res.status).toBe(400);
    expect(res.body.error).toMatch(/different/i);
  });

  test('verifies the current password before changing it', async () => {
    signedInAs(TOURIST);
    mockSignInWithPassword.mockResolvedValue({ error: { message: 'bad credentials' } });

    const res = await auth(request(app).post('/api/auth/change-password')).send(body);

    expect(res.status).toBe(400);
    expect(res.body.error).toMatch(/current password is incorrect/i);
    // Crucially, the change must not happen when verification failed.
    expect(mockUpdateUserById).not.toHaveBeenCalled();
  });

  test('changes the password once the current one checks out', async () => {
    signedInAs(TOURIST);
    mockSignInWithPassword.mockResolvedValue({ error: null });
    mockUpdateUserById.mockResolvedValue({ error: null });

    const res = await auth(request(app).post('/api/auth/change-password')).send(body);

    expect(res.status).toBe(200);
    expect(mockSignInWithPassword).toHaveBeenCalledWith({
      email: TOURIST.email,
      password: 'OldPass123',
    });
    expect(mockUpdateUserById).toHaveBeenCalledWith(TOURIST.id, { password: 'NewPass123' });
  });

  test('does not reveal whether the current password was wrong beyond a generic message', async () => {
    signedInAs(TOURIST);
    mockSignInWithPassword.mockResolvedValue({ error: { message: 'Invalid login credentials for user x' } });

    const res = await auth(request(app).post('/api/auth/change-password')).send(body);

    // The provider's message is replaced, not forwarded.
    expect(res.body.error).toBe('Current password is incorrect');
  });
});

describe('GET /api/auth/me', () => {
  test('requires a token', async () => {
    const res = await request(app).get('/api/auth/me');
    expect(res.status).toBe(401);
  });

  test('returns the profile attached by verifyToken', async () => {
    signedInAs(TOURIST);

    const res = await auth(request(app).get('/api/auth/me'));

    expect(res.status).toBe(200);
    expect(res.body.user).toMatchObject({ id: TOURIST.id, user_type: 'tourist' });
  });
});
