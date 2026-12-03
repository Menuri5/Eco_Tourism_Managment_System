/**
 * Health endpoint tests.
 *
 * /api/test-db previously called auth.getSession(), which only reads local
 * state and returns no error even when the API key is rejected. It therefore
 * reported a healthy database while every data route returned "Invalid API key".
 * These tests pin the endpoint to a real read.
 */
const request = require('supertest');
const { builder } = require('./helpers/supabaseMock');

const mockFrom = jest.fn();

jest.mock('../src/config/supabaseClient', () => ({
  from: (...args) => mockFrom(...args),
  auth: { admin: {}, getSession: async () => ({ error: null }), getUser: jest.fn() },
  createAuthClient: () => ({ auth: {} }),
}));

const app = require('../src/app');

beforeEach(() => jest.resetAllMocks());

describe('GET /api/test-db', () => {
  test('reports connected when a real read succeeds', async () => {
    mockFrom.mockImplementation(() => builder({ data: [], count: 6, error: null }));

    const res = await request(app).get('/api/test-db');

    expect(res.status).toBe(200);
    expect(res.body.connected).toBe(true);
  });

  test('reports NOT connected when the key is rejected', async () => {
    mockFrom.mockImplementation(() => builder({ data: null, count: null, error: { message: 'Invalid API key' } }));

    const res = await request(app).get('/api/test-db');

    expect(res.status).toBe(500);
    expect(res.body.connected).toBe(false);
    expect(res.body.error).toBe('Invalid API key');
  });

  test('checks a real table rather than only local auth state', async () => {
    mockFrom.mockImplementation(() => builder({ data: [], count: 0, error: null }));

    await request(app).get('/api/test-db');

    expect(mockFrom).toHaveBeenCalledWith('categories');
  });
});

describe('GET /', () => {
  test('responds without touching the database', async () => {
    const res = await request(app).get('/');
    expect(res.status).toBe(200);
    expect(mockFrom).not.toHaveBeenCalled();
  });
});

describe('unknown routes', () => {
  test('return a JSON 404, not an HTML error page', async () => {
    const res = await request(app).get('/api/does-not-exist');
    expect(res.status).toBe(404);
    expect(res.body.error).toBe('Route not found');
  });
});

describe('malformed input', () => {
  test('invalid JSON is a 400, and never leaks a stack trace', async () => {
    const res = await request(app)
      .post('/api/chat')
      .set('content-type', 'application/json')
      .send('{"message": ');

    expect(res.status).toBe(400);
    expect(res.body.error).toBe('Invalid JSON body');
    expect(JSON.stringify(res.body)).not.toMatch(/at .*\(/); // no stack frames
  });
});

describe('oversized and unsupported bodies', () => {
  test('a body over the 100kb limit returns 413, not 500', async () => {
    const res = await request(app)
      .post('/api/chat')
      .set('content-type', 'application/json')
      .send(JSON.stringify({ message: 'a'.repeat(200_000) }));

    // 500 would report a client mistake as a server fault, and the handler
    // would log a full stack trace for every oversized request.
    expect(res.status).toBe(413);
    expect(res.body.error).toMatch(/too large/i);
  });

  test('an oversized body is not logged as a server error', async () => {
    const spy = jest.spyOn(console, 'error').mockImplementation(() => {});

    await request(app)
      .post('/api/chat')
      .set('content-type', 'application/json')
      .send(JSON.stringify({ message: 'a'.repeat(200_000) }));

    expect(spy).not.toHaveBeenCalled();
    spy.mockRestore();
  });

  test('an unsupported content type is a 4xx, not a 500', async () => {
    const res = await request(app)
      .post('/api/chat')
      .set('content-type', 'application/json')
      .set('content-encoding', 'bogus')
      .send('{"message":"hi"}');

    expect(res.status).toBeGreaterThanOrEqual(400);
    expect(res.status).toBeLessThan(500);
  });
});
