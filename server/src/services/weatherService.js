/**
 * OpenWeatherMap client.
 *
 * Kept separate from the controller so the HTTP shape of the provider is in
 * one place and can be mocked in tests without touching Express.
 */

const BASE_URL = 'https://api.openweathermap.org/data/2.5/weather';

// Free-tier OpenWeatherMap allows 60 calls/minute. Destinations are static and
// weather does not change by the second, so a short in-process cache keeps us
// well inside the limit even with several users browsing at once.
const CACHE_TTL_MS = 10 * 60 * 1000;
const cache = new Map();

const isConfigured = () => Boolean(process.env.OPENWEATHER_API_KEY);

/**
 * Maps OpenWeatherMap's condition groups onto the three states the existing
 * WeatherAlert component already styles: sunny, rainy, cloudy.
 * Ids: https://openweathermap.org/weather-conditions
 */
const toCondition = (id, main) => {
  if (id >= 200 && id < 600) return 'rainy';   // thunderstorm, drizzle, rain
  if (id >= 600 && id < 700) return 'cloudy';  // snow (not in Sri Lanka, but be safe)
  if (id >= 700 && id < 800) return 'cloudy';  // mist, haze, fog
  if (id === 800) return 'sunny';              // clear sky
  if (id > 800) return 'cloudy';               // broken/overcast clouds
  return String(main || '').toLowerCase() === 'clear' ? 'sunny' : 'cloudy';
};

const cacheKey = (lat, lng) => `${Number(lat).toFixed(3)},${Number(lng).toFixed(3)}`;

/**
 * Fetches current weather for a coordinate.
 * @returns {Promise<object>} normalised weather, or throws with .status set.
 */
const getWeatherFor = async (lat, lng, { fetchImpl = fetch, now = Date.now } = {}) => {
  if (!isConfigured()) {
    const err = new Error('Weather service is not configured');
    err.status = 503;
    throw err;
  }

  const key = cacheKey(lat, lng);
  const hit = cache.get(key);
  if (hit && now() - hit.at < CACHE_TTL_MS) {
    return { ...hit.value, cached: true };
  }

  const url = `${BASE_URL}?lat=${encodeURIComponent(lat)}&lon=${encodeURIComponent(lng)}`
    + `&units=metric&appid=${encodeURIComponent(process.env.OPENWEATHER_API_KEY)}`;

  let res;
  try {
    res = await fetchImpl(url, { signal: AbortSignal.timeout(8000) });
  } catch (cause) {
    // Network failure or timeout: the destination page should still render.
    const err = new Error('Weather provider unreachable');
    err.status = 502;
    throw err;
  }

  if (!res.ok) {
    const err = new Error(
      res.status === 401
        ? 'Weather provider rejected the API key'
        : `Weather provider returned ${res.status}`,
    );
    // A bad key is our misconfiguration, not the client's fault.
    err.status = res.status === 401 ? 503 : 502;
    throw err;
  }

  const body = await res.json();
  const w = (body.weather && body.weather[0]) || {};

  const value = {
    temperature: Math.round(body.main?.temp ?? 0),
    feelsLike: Math.round(body.main?.feels_like ?? 0),
    humidity: body.main?.humidity ?? null,
    windSpeed: body.wind?.speed ?? null,
    condition: toCondition(w.id, w.main),
    description: w.description || null,
    observedAt: body.dt ? new Date(body.dt * 1000).toISOString() : null,
  };

  cache.set(key, { at: now(), value });
  return { ...value, cached: false };
};

// Exposed for tests; the cache is process-wide and would otherwise leak state.
const clearCache = () => cache.clear();

module.exports = { getWeatherFor, isConfigured, toCondition, clearCache, CACHE_TTL_MS };
