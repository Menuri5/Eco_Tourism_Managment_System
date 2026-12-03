# Testing guide — EcoLanka backend

258 tests across 13 suites, at 92% statement and 100% function coverage.
**No database, no credentials and no network access are required**: Supabase and every external provider are mocked, so the suite
runs identically on a laptop with an empty `.env` and on a clean CI runner.

```bash
npm test                      # all suites
npm test -- --ci --runInBand  # as CI runs them
npx jest tests/chat.test.js   # one suite
npm test -- --coverage        # with a coverage report (CI runs this)
```

---

## Suites

| Suite | Tests | Covers | SRS |
|---|---|---|---|
| `auth.test.js` | 14 | Register, login, token handling, role guards | TC-001, TC-002 |
| `auth-flows.test.js` | 27 | Logout, refresh, forgot/reset/change password, `/me` | — |
| `destinations.test.js` | 18 | Browsing, filtering, search, pagination | TC-003 |
| `categories.test.js` | 8 | Listing with counts, admin CRUD, in-use guard | — |
| `recommendations.test.js` | 7 | Personalised scoring and explanations | TC-004 |
| `weather.test.js` | 16 | Live environmental data, condition mapping, caching | TC-005 |
| `admin.test.js` | 17 | User management, role changes, suspension + auth ban | TC-006 |
| `profile.test.js` | 35 | Profile read/update, review moderation | — |
| `chat.test.js` | 27 | AI assistant, catalogue grounding, provider failures | — |
| `catalogue.test.js` | 29 | Shared CRUD helper via campaigns, guides, stays | — |
| `engagement.test.js` | 25 | Favourites and reviews, per-user data isolation | — |
| `reviews-own.test.js` | 26 | A user's own reviews: read, edit, delete, rating bookkeeping | — |
| `health.test.js` | 9 | Health check, 404s, malformed and oversized bodies | — |

Counts are kept accurate; `npx jest --listTests` and the summary line after a run
will confirm them.

---

## How the mocking works

Every suite replaces `src/config/supabaseClient` with a double, so no suite can
reach a real project even by accident.

```js
jest.mock('../src/config/supabaseClient', () => ({
  from: (...args) => mockFrom(...args),
  auth: {
    admin: {},
    getSession: async () => ({ error: null }),
    getUser: (...args) => mockGetUser(...args),
  },
  createAuthClient: () => ({ auth: {} }),
}));
```

### The builder double

Controllers use the PostgREST chaining style — `from(t).select().eq().range()` —
where the final object is *thenable* and resolves to `{ data, count, error }`.
`tests/helpers/supabaseMock.js` provides `builder()`, which returns a chainable
object that records every call and resolves to the result you give it:

```js
const b = builder({ data: [row], count: 1, error: null });
b.calls; // [['select', '*', {count:'exact'}], ['eq', 'id', 1], ...]
```

Because the calls are recorded, a test can assert **the query**, not just the
response. That is what lets the security tests prove an unwhitelisted sort
column never reached the database, rather than only that the response looked
sensible.

`routeTables({ destinations: ..., profiles: ... })` routes `from(table)` to a
per-table result. A value may be a function receiving the call index, for
endpoints that query the same table twice with different expectations:

```js
reviews: () => (++call === 1
  ? { data: null, error: null }        // duplicate check: none found
  : { data: { id: 10 }, error: null }) // the insert
```

### Signing a request in

`verifyToken` calls `auth.getUser(token)` then reads the profile, so a test
stubs both:

```js
const signedInAs = (profile) => {
  mockGetUser.mockResolvedValue({ data: { user: { id: profile.id } }, error: null });
  mockProfileSingle.mockResolvedValue({ data: profile, error: null });
};

signedInAs(ADMIN);
await request(app).post('/api/campaigns').set('authorization', 'Bearer t').send(body);
```

`ADMIN`, `TOURIST` and `SUSPENDED` fixtures come from the shared helper.

### External providers

Weather and chat take an injectable `fetchImpl`, so their tests stub HTTP at the
seam rather than patching global `fetch`:

```js
const fetchImpl = jest.fn(async () => ({ ok: true, status: 200, json: async () => SAMPLE }));
await getWeatherFor(6.37, 81.50, { fetchImpl });
```

This is also why no API key is needed: the suites assert the *request shape* —
that the Gemini key travels in the `x-goog-api-key` header and never in the URL,
that history roles are mapped to Gemini's `model`, that the catalogue reaches the
system instruction.

---

## Coverage

`jest.config.js` sets a **floor**, not a target:

```js
coverageThreshold: { global: { statements: 88, branches: 76, functions: 95, lines: 90 } }
```

CI runs `npm test -- --ci --runInBand --coverage`, so a drop below the floor
fails the build instead of passing unnoticed. Current: 92% statements, 80%
branches, 100% functions, 95% lines.

`src/config/supabaseClient.js` is excluded. Every suite replaces it with a test
double, so it never executes; including it would report 0% for a file that by
design only reads env vars and calls `createClient`.

If coverage rises, raise the floor. Do not lower it to turn a red build green —
that is the one change that makes the threshold pointless.

## Conventions

- **`helpers/` is not a suite.** Jest's default `testMatch` does not pick up
  `tests/helpers/*`, so shared fixtures live there without being collected.
- **`jest.resetAllMocks()` in `beforeEach`.** Suites share module state; without
  this, one test's stub leaks into the next.
- **Assert the query for anything security-relevant.** A 200 response proves the
  endpoint answered, not that it was scoped correctly.
- **Name the SRS test case** in the file header where one applies.

---

## Writing a new suite

1. Copy the `jest.mock` block above — it must appear before `require('../src/app')`,
   because Jest hoists `jest.mock` but not `require`.
2. Build results with `builder()` / `routeTables()` instead of hand-rolling a
   chainable object.
3. Cover the failure paths: a database error should be a 400, not a 500; a
   missing row a 404; a bad id a 400 *before* any query runs.
4. If the endpoint touches user-owned data, assert the `eq('user_id', ...)`
   scoping explicitly.

---

## CI

`.github/workflows/ci.yml` runs on every push and every PR to `main`:

| Job | Command |
|---|---|
| `backend-tests` | `npm ci && npm test -- --ci --runInBand` in `server/` |
| `frontend-build` | `npm ci && npm run build` |
| `audit` | `npm audit --audit-level=high` (`continue-on-error: true`) |

`--runInBand` keeps suites sequential, which matters because they share module
state via `jest.mock`. Concurrency is set to cancel superseded runs on the same
ref.

> **Lockfile warning.** Do not run `npm audit fix` or a bare `npm install` on
> macOS and commit the result. It strips the `libc` fields from
> `package-lock.json`, which is how npm picks the right Linux `rollup` binary —
> a known cause of Ubuntu CI failures. See `docs/security.md` §3.1.
