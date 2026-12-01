/**
 * Auth API tests (SRS: TC-001 Register, TC-002 Login)
 * Supabase is mocked so the tests never touch the real database or send emails.
 */
const request = require('supertest');

// Variables used inside jest.mock must start with "mock"
const mockSignUp = jest.fn();
const mockSignIn = jest.fn();
const mockUpsert = jest.fn();
const mockSingle = jest.fn();

jest.mock('../src/config/supabaseClient', () => {
  const supabase = {
    from: () => ({
      upsert: (...args) => mockUpsert(...args),
      select: () => ({ eq: () => ({ single: () => mockSingle() }) }),
    }),
    auth: { admin: {}, getSession: async () => ({ error: null }) },
  };
  supabase.createAuthClient = () => ({
    auth: {
      signUp: (...args) => mockSignUp(...args),
      signInWithPassword: (...args) => mockSignIn(...args),
    },
  });
  return supabase;
});

const app = require('../src/app');

beforeEach(() => {
  jest.resetAllMocks();
});

describe('TC-001: POST /api/auth/register', () => {
  const validBody = {
    name: 'Menuri Nethsara',
    email: 'Test.User@Example.com',
    password: 'Test1234',
    country: 'Sri Lanka',
  };

  test('registers a new tourist with valid data', async () => {
    mockSignUp.mockResolvedValue({ data: { user: { id: 'user-123' } }, error: null });
    mockUpsert.mockResolvedValue({ error: null });

    const res = await request(app).post('/api/auth/register').send(validBody);

    expect(res.status).toBe(201);
    expect(res.body.userId).toBe('user-123');
    expect(res.body.message).toMatch(/registration successful/i);
    // email is trimmed and lower-cased by validation
    expect(mockSignUp.mock.calls[0][0].email).toBe('test.user@example.com');
    // new users are always tourists
    expect(mockUpsert.mock.calls[0][0][0].user_type).toBe('tourist');
  });

  test('rejects a missing name', async () => {
    const res = await request(app)
      .post('/api/auth/register')
      .send({ ...validBody, name: '' });
    expect(res.status).toBe(400);
    expect(mockSignUp).not.toHaveBeenCalled();
  });

  test('rejects an invalid email', async () => {
    const res = await request(app)
      .post('/api/auth/register')
      .send({ ...validBody, email: 'not-an-email' });
    expect(res.status).toBe(400);
    expect(res.body.error).toMatch(/email/i);
  });

  test('rejects a password shorter than 8 characters', async () => {
    const res = await request(app)
      .post('/api/auth/register')
      .send({ ...validBody, password: 'Ab1' });
    expect(res.status).toBe(400);
    expect(res.body.error).toMatch(/8 characters/i);
  });

  test('rejects a password without numbers', async () => {
    const res = await request(app)
      .post('/api/auth/register')
      .send({ ...validBody, password: 'onlyletters' });
    expect(res.status).toBe(400);
    expect(res.body.error).toMatch(/letters and numbers/i);
  });

  test('strips < and > from the name (XSS protection)', async () => {
    mockSignUp.mockResolvedValue({ data: { user: { id: 'user-123' } }, error: null });
    mockUpsert.mockResolvedValue({ error: null });

    await request(app)
      .post('/api/auth/register')
      .send({ ...validBody, name: '<script>Menuri</script>' });

    expect(mockSignUp.mock.calls[0][0].options.data.name).not.toMatch(/[<>]/);
  });

  test('returns 400 when the email is already registered', async () => {
    mockSignUp.mockResolvedValue({
      data: { user: null },
      error: { message: 'User already registered' },
    });

    const res = await request(app).post('/api/auth/register').send(validBody);

    expect(res.status).toBe(400);
    expect(res.body.error).toBe('User already registered');
  });
});

describe('TC-002: POST /api/auth/login', () => {
  const credentials = { email: 'test@example.com', password: 'Test1234' };

  test('logs in with correct credentials and returns session + profile', async () => {
    mockSignIn.mockResolvedValue({
      data: {
        user: { id: 'user-123' },
        session: { access_token: 'access-abc', refresh_token: 'refresh-abc' },
      },
      error: null,
    });
    mockSingle.mockResolvedValue({
      data: { id: 'user-123', name: 'Menuri', email: 'test@example.com', user_type: 'tourist' },
      error: null,
    });

    const res = await request(app).post('/api/auth/login').send(credentials);

    expect(res.status).toBe(200);
    expect(res.body.session.access_token).toBe('access-abc');
    expect(res.body.user.user_type).toBe('tourist');
  });

  test('returns 401 for wrong credentials', async () => {
    mockSignIn.mockResolvedValue({
      data: { user: null, session: null },
      error: { message: 'Invalid login credentials' },
    });

    const res = await request(app).post('/api/auth/login').send(credentials);

    expect(res.status).toBe(401);
    expect(res.body.error).toBe('Invalid login credentials');
  });

  test('rejects a missing password', async () => {
    const res = await request(app)
      .post('/api/auth/login')
      .send({ email: 'test@example.com' });
    expect(res.status).toBe(400);
    expect(mockSignIn).not.toHaveBeenCalled();
  });

  test('rejects an invalid email format', async () => {
    const res = await request(app)
      .post('/api/auth/login')
      .send({ email: 'bad-email', password: 'Test1234' });
    expect(res.status).toBe(400);
  });
});

describe('Protected routes and 404', () => {
  test('GET /api/profile without a token returns 401', async () => {
    const res = await request(app).get('/api/profile');
    expect(res.status).toBe(401);
  });

  test('GET /api/admin/users without a token returns 401', async () => {
    const res = await request(app).get('/api/admin/users');
    expect(res.status).toBe(401);
  });

  test('unknown route returns 404', async () => {
    const res = await request(app).get('/api/does-not-exist');
    expect(res.status).toBe(404);
  });
});