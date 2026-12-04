# EcoLanka — backend

Express 5 API backed by Supabase (PostgreSQL 17). Serves the eco-tourism
catalogue, authentication, admin tooling, personalised recommendations, live
weather and the AI assistant.

---

## Quick start

```bash
cd server
npm install
cp .env.example .env     # then fill in the values below
npm run dev              # nodemon on http://localhost:5000
```

Tests need none of this and run straight away:

```bash
npm test
```

---

## Environment

| Variable | Required | Purpose |
|---|---|---|
| `PORT` | no | Defaults to 5000 |
| `SUPABASE_URL` | **yes** | Project URL, `https://<ref>.supabase.co` |
| `SUPABASE_SECRET_KEY` | **yes** | See *Which key* below — the server will not start without it |
| `JWT_SECRET` | yes | Signing secret |
| `JWT_EXPIRES_IN` | no | Defaults to `24h` |
| `FRONTEND_URL` | yes | CORS origin. Must match Vite's port, which `vite.config.js` sets to **3000** |
| `OPENWEATHER_API_KEY` | no | Live weather. Blank disables the feature cleanly |
| `GEMINI_API_KEY` | no | AI assistant. Blank falls back to canned replies |
| `GEMINI_MODEL` | no | Defaults to `gemini-3.5-flash-lite` |

Both optional keys **degrade gracefully**: the endpoint returns 503 with
`configured: false` and the UI hides or falls back. The app is fully
demonstrable without either.

### Which key

`SUPABASE_SECRET_KEY` accepts two kinds of key and the difference decides how
much of the app works:

| Key | Public catalogue | Login, profiles, favourites, reviews, admin |
|---|---|---|
| **Service-role** (`sb_secret_…`) | works | works |
| **Publishable / anon** (`sb_publishable_…`) | works | **does not** — blocked by row level security |

The service-role key bypasses RLS entirely. Keep it out of the frontend and out
of commits. Details in [`docs/security.md`](docs/security.md) §5.

### Port 5000 on macOS

macOS Control Center (AirPlay Receiver) listens on port 5000. Node binds, prints
`Server running`, then exits — nodemon reports a "clean exit" and the API answers
nothing. Either turn off AirPlay Receiver in System Settings → General → AirDrop
& Handoff, or run on another port:

```bash
PORT=5001 npm run dev
```

If you change the port, point the frontend at it with `VITE_API_URL` in a
`.env.local` at the repository root (git-ignored).

---

## Database

```
db/001_schema.sql           8 tables, FKs, indexes, CHECK constraints, RLS policies
db/002_seed_categories.sql  the 6 categories, with ids pinned
db/003_profile_trigger.sql  creates a profiles row for each new auth user
```

Apply in order against a fresh project. `001` was reverse-engineered from the
controllers, so it reflects what the code requires; `003` adds the one
database-side object the controllers assume but could not be read back.

Tables: `profiles`, `categories`, `destinations`, `reviews`, `favourites`,
`guides`, `campaigns`, `stays`.

---

## Layout

```
src/
  app.js                 express app: helmet, CORS, rate limiting, routes
  config/                supabase client
  controllers/           one per resource
  middleware/            auth, validation, rate limiters
  routes/                route tables, auth and role guards applied here
  services/              external providers (weather, chat)
  utils/crud.js          shared resource builder — backs 5 controllers
tests/                   258 tests, fully mocked, 92% coverage
docs/                    per-feature documentation
db/                      schema and seeds
```

`src/utils/crud.js` is the piece worth reading first: `makeResource()` builds
list/getOne/create/update/remove for a table, with paging, whitelisted sorting
and filtering, search sanitising and a write field allow-list. Campaigns, guides
and stays are little more than a configuration object passed to it.

---

## API

Public:

```
GET  /api/categories                    GET  /api/destinations
GET  /api/destinations/:id              GET  /api/destinations/:id/reviews
GET  /api/destinations/:id/weather      GET  /api/guides
GET  /api/campaigns                     GET  /api/stays
POST /api/chat                          GET  /api/chat/status
GET  /api/test-db
```

Authenticated:

```
POST   /api/auth/register | login | logout | refresh
GET    /api/profile                     PUT  /api/profile
GET    /api/favourites                  POST/DELETE /api/favourites/:destinationId
POST   /api/destinations/:id/reviews
GET    /api/recommendations
GET    /api/reviews/mine                PUT/DELETE /api/reviews/:id
```

Admin only:

```
POST/PUT/DELETE  /api/categories | destinations | guides | campaigns | stays
GET/PATCH        /api/admin/users
GET/PATCH        /api/admin/reviews
```

Lists are paginated: `?page=1&limit=12` (capped at 50), returning
`{ data, page, limit, total, totalPages }`. Sorting is `?sort=rating` or
`?sort=-rating`, restricted to a per-resource whitelist. Search is `?q=`.

---

## Documentation

| Document | Contents |
|---|---|
| [`docs/auth.md`](docs/auth.md) | Registration, login, tokens, roles |
| [`docs/weather.md`](docs/weather.md) | Live weather endpoint, caching, errors |
| [`docs/chat.md`](docs/chat.md) | AI assistant, catalogue grounding, providers |
| [`docs/testing.md`](docs/testing.md) | How the mocking works, writing new suites |
| [`docs/security.md`](docs/security.md) | Controls, findings, outstanding risks |
| [`docs/test-report.md`](docs/test-report.md) | Full end-to-end system test report |

---

## CI

`.github/workflows/ci.yml` runs backend tests, the frontend build and
`npm audit` on every push and PR to `main`.

> Do not commit a `package-lock.json` regenerated by `npm audit fix` or a bare
> `npm install` on macOS — it strips `libc` fields and breaks the Linux build.
> See [`docs/security.md`](docs/security.md) §3.1.
