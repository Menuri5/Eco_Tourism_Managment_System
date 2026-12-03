# Weather API

Current conditions for a destination, used by the Weather Alerts panel in the
tourist sidebar. Implements the environmental-data part of SRS §1.3 and the
data behind TC-005.

## Endpoint

```
GET /api/destinations/:id/weather
```

Public — no token required, because destination pages are public.

### Success — 200

```json
{
  "data": {
    "destinationId": 1,
    "location": "Yala National Park",
    "temperature": 32,
    "feelsLike": 35,
    "humidity": 70,
    "windSpeed": 3.2,
    "condition": "sunny",
    "description": "clear sky",
    "observedAt": "2026-12-03T10:15:00.000Z",
    "cached": false
  }
}
```

`condition` is always one of `sunny`, `rainy`, `cloudy`, matching the three
states the `WeatherAlert` component styles.

### Errors

| Status | When | Client should |
|---|---|---|
| 400 | `:id` is not numeric | Fix the request |
| 404 | No such destination | Show not-found |
| 422 | Destination has no `lat`/`lng` | Hide the weather panel |
| 502 | Provider unreachable or returned an error | Hide the panel |
| 503 | `OPENWEATHER_API_KEY` missing, or rejected by the provider | Hide the panel |

Error bodies include `"configured": false` when the key is not set, so the UI
can distinguish "not set up yet" from "temporarily broken".

## Configuration

Add to `server/.env`:

```
OPENWEATHER_API_KEY=your_key
```

Get a free key at <https://openweathermap.org/api> (Current Weather Data is
included in the free tier, 60 calls/minute).

**The feature is optional.** With no key the endpoint returns 503, the frontend
helper returns `null`, and the sidebar simply omits the panel. Nothing crashes.

## Caching

Responses are cached in-process for 10 minutes per coordinate, rounded to 3
decimal places. With 12 destinations that is at most ~2 provider calls per
minute, far inside the free-tier limit.

The cache is per Node process, so it resets on restart and is not shared
between serverless instances on Vercel.

## Frontend

- `fetchDestinationWeather(id)` in `src/api/api.js` — returns `null` instead of
  throwing when weather is unavailable.
- `LiveWeatherAlert` in `src/components/LiveWeatherAlert.jsx` — fetches and
  renders, showing a skeleton while loading and nothing on failure.
- `WeatherAlert` stays purely presentational and is unchanged.
