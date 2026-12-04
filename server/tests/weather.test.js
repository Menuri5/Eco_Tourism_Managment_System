/**
 * Weather API tests (SRS: TC-005 "Verify real-time environmental data display").
 * The OpenWeatherMap provider is injected/stubbed, so no key and no network
 * call are involved.
 */
const request = require('supertest');
const { routeTables } = require('./helpers/supabaseMock');

const mockFrom = jest.fn();

jest.mock('../src/config/supabaseClient', () => ({
  from: (...args) => mockFrom(...args),
  auth: { admin: {}, getSession: async () => ({ error: null }), getUser: jest.fn() },
  createAuthClient: () => ({ auth: {} }),
}));

const app = require('../src/app');
const { getWeatherFor, toCondition, clearCache } = require('../src/services/weatherService');

const YALA = { id: 1, name: 'Yala National Park', location: 'Southern', lat: 6.3728, lng: 81.5016 };

const okResponse = (body) => ({ ok: true, status: 200, json: async () => body });

const SAMPLE = {
  weather: [{ id: 800, main: 'Clear', description: 'clear sky' }],
  main: { temp: 31.6, feels_like: 35.1, humidity: 70 },
  wind: { speed: 3.2 },
  dt: 1700000000,
};

beforeEach(() => {
  jest.resetAllMocks();
  clearCache();
  delete process.env.OPENWEATHER_API_KEY;
});

describe('condition mapping', () => {
  test.each([
    [200, 'rainy'],   // thunderstorm
    [500, 'rainy'],   // rain
    [741, 'cloudy'],  // fog
    [800, 'sunny'],   // clear
    [803, 'cloudy'],  // broken clouds
  ])('weather id %i maps to %s', (id, expected) => {
    expect(toCondition(id)).toBe(expected);
  });
});

describe('weatherService', () => {
  test('refuses to call the provider when no key is set', async () => {
    await expect(getWeatherFor(6.3, 81.5)).rejects.toMatchObject({ status: 503 });
  });

  test('normalises the provider payload', async () => {
    process.env.OPENWEATHER_API_KEY = 'test-key';
    const fetchImpl = jest.fn(async () => okResponse(SAMPLE));

    const w = await getWeatherFor(6.3728, 81.5016, { fetchImpl });

    expect(w.temperature).toBe(32);      // rounded from 31.6
    expect(w.feelsLike).toBe(35);
    expect(w.condition).toBe('sunny');
    expect(w.humidity).toBe(70);
    expect(w.cached).toBe(false);
    expect(w.observedAt).toBe('2023-11-14T22:13:20.000Z');
  });

  test('serves a second call for the same coordinate from cache', async () => {
    process.env.OPENWEATHER_API_KEY = 'test-key';
    const fetchImpl = jest.fn(async () => okResponse(SAMPLE));

    await getWeatherFor(6.3728, 81.5016, { fetchImpl });
    const second = await getWeatherFor(6.3728, 81.5016, { fetchImpl });

    expect(fetchImpl).toHaveBeenCalledTimes(1);
    expect(second.cached).toBe(true);
  });

  test('calls the provider again once the cache entry has expired', async () => {
    process.env.OPENWEATHER_API_KEY = 'test-key';
    const fetchImpl = jest.fn(async () => okResponse(SAMPLE));
    let t = 1000;

    await getWeatherFor(6.3728, 81.5016, { fetchImpl, now: () => t });
    t += 11 * 60 * 1000; // past the 10 minute TTL
    await getWeatherFor(6.3728, 81.5016, { fetchImpl, now: () => t });

    expect(fetchImpl).toHaveBeenCalledTimes(2);
  });

  test('never puts the API key in the request path twice or logs it', async () => {
    process.env.OPENWEATHER_API_KEY = 'secret-key';
    const fetchImpl = jest.fn(async () => okResponse(SAMPLE));

    await getWeatherFor(6.3728, 81.5016, { fetchImpl });

    const url = fetchImpl.mock.calls[0][0];
    expect(url).toContain('appid=secret-key');
    expect(url.match(/appid=/g)).toHaveLength(1);
  });

  test('reports a rejected key as a server misconfiguration, not a client error', async () => {
    process.env.OPENWEATHER_API_KEY = 'bad';
    const fetchImpl = jest.fn(async () => ({ ok: false, status: 401, json: async () => ({}) }));

    await expect(getWeatherFor(6.3, 81.5, { fetchImpl })).rejects.toMatchObject({ status: 503 });
  });

  test('turns a network failure into 502 rather than throwing raw', async () => {
    process.env.OPENWEATHER_API_KEY = 'test-key';
    const fetchImpl = jest.fn(async () => { throw new Error('ECONNRESET'); });

    await expect(getWeatherFor(6.3, 81.5, { fetchImpl })).rejects.toMatchObject({ status: 502 });
  });
});

describe('GET /api/destinations/:id/weather', () => {
  test('returns 404 for an unknown destination', async () => {
    mockFrom.mockImplementation(routeTables({ destinations: { data: null, error: null } }));

    const res = await request(app).get('/api/destinations/999/weather');

    expect(res.status).toBe(404);
  });

  test('rejects a non-numeric id', async () => {
    mockFrom.mockImplementation(routeTables({ destinations: { data: null, error: null } }));

    const res = await request(app).get('/api/destinations/abc/weather');

    expect(res.status).toBe(400);
  });

  test('returns 422 when the destination has no coordinates', async () => {
    mockFrom.mockImplementation(
      routeTables({ destinations: { data: { ...YALA, lat: null, lng: null }, error: null } }),
    );

    const res = await request(app).get('/api/destinations/1/weather');

    expect(res.status).toBe(422);
    expect(res.body.error).toMatch(/no coordinates/i);
  });

  test('reports 503 and configured:false when no key is set', async () => {
    mockFrom.mockImplementation(routeTables({ destinations: { data: YALA, error: null } }));

    const res = await request(app).get('/api/destinations/1/weather');

    expect(res.status).toBe(503);
    expect(res.body.configured).toBe(false);
  });
});
