# Security review — EcoLanka backend

Review of the Express API and its database configuration. Covers what is in
place, what was fixed during the review, and what is accepted or outstanding.

Scope: `server/src`, `server/db`, the GitHub Actions workflow, and dependency
advisories. Out of scope: the deployed Supabase project's dashboard settings and
the hosting platform.

---

## 1. Controls in place

| Area | Control | Where |
|---|---|---|
| Transport headers | `helmet()` sets CSP, HSTS, no-sniff, frame-deny | `src/app.js` |
| Cross-origin | CORS restricted to an allow-list, not `*` | `src/app.js` |
| Body size | JSON capped at 100 kb | `src/app.js` |
| Rate limiting | 300 req / 15 min per IP across `/api` | `src/middleware/rateLimiter.js` |
| Brute force | 20 req / 15 min on login, register, forgot-password, change-password | `src/routes/authRoutes.js` |
| LLM quota abuse | 30 req / 15 min on `/api/chat` | `src/routes/chatRoutes.js` |
| Authentication | Supabase JWT verified server-side on every protected route | `src/middleware/authMiddleware.js` |
| Authorisation | `checkRole('admin')` on every write route | route files |
| Account suspension | `is_active === false` short-circuits to 403 | `src/middleware/authMiddleware.js` |
| Mass assignment | Writes filtered through an explicit field allow-list | `src/utils/crud.js` (`pick`) |
| SQL/filter injection | Ids regex-checked; search sanitised; sort columns whitelisted | `src/utils/crud.js` |
| Content moderation | Reviews stored `pending`; only `approved` served publicly | `src/controllers/reviewController.js` |
| Data isolation | Favourites scoped to `req.user.id` on read, write and delete | `src/controllers/favouriteController.js` |
| Secrets | `.env` git-ignored; no key committed; CI uses no production secrets | `.gitignore`, `.github/workflows/ci.yml` |
| Error hygiene | Malformed JSON returns 400; stack traces never serialised to clients | `src/app.js` |

Row level security is enabled on all eight tables with per-table policies
(`db/001_schema.sql`).

---

## 2. Fixed during this review

### 2.1 `/api/test-db` reported a healthy database with an invalid key — **fixed**

`auth.getSession()` only reads local client state. It returns no error when the
API key is rejected, so the health endpoint returned `{"connected": true}` while
every data route returned `Invalid API key`. A health check that cannot fail is
worse than none: it sends whoever is debugging in the wrong direction.

Now performs a real `count` read against `categories`. Covered by
`tests/health.test.js`, including the failure case.

### 2.2 `change-password` was an unthrottled password-guessing oracle — **fixed**

The endpoint verifies the **current** password via `signInWithPassword` before
allowing a change. It sat behind `verifyToken` but not `authLimiter`, so only
the general 300-per-15-minutes limit applied. Anyone holding a stolen access
token could test 300 candidate passwords per window against the real password.

Now behind `authLimiter` (20 per 15 minutes), matching login.

### 2.3 `.env` variants could be committed — **fixed**

`server/.gitignore` listed `.env` only. A backup such as `.env.local`,
`.env.backup-*` or `.env.production` was therefore **not** ignored and would be
committed by `git add -A`. This was found when a real backup file was caught at
the point of commit.

Widened to `.env.*` with `!.env.example`.

### 2.4 Missing profile-creation trigger — **fixed**

`db/001_schema.sql` was reverse-engineered from the controllers and so contained
no database-side objects. `authController.register` assumes a trigger creates the
`profiles` row. Without it, registration either fails or depends entirely on the
backend holding a service-role key.

`db/003_profile_trigger.sql` adds the canonical `handle_new_user` trigger,
`security definer` with a pinned `search_path`, `on conflict do nothing`.

---

## 3. Outstanding and accepted

### 3.1 Dependency advisories — **open, fix needs a major upgrade**

`npm audit` at the time of review:

| Package | Severity | Issue | Fix |
|---|---|---|---|
| `body-parser` (server) | High | DoS via trailing bytes after a compressed request | Transitive under Express 5 |
| `react-router` | High | Open redirect via backslash in `<Link>` / `useNavigate` | `react-router-dom@7.18.7` (major) |
| `vite` | High | Path traversal in optimized-deps `.map` handling | `vite@8.4.1` (major) |
| `source-map-js` | High | Event-loop DoS via indexed source-map offsets | Transitive under Vite |

Plus 21 moderate (server) and 3 moderate (frontend).

**Not applied, deliberately.** Running `npm audit fix` on this machine stripped
all 16 `libc` fields from `package-lock.json` *and did not resolve the advisory*.
Those fields are how npm selects the correct Linux `rollup` binary; dropping them
is a known cause of Ubuntu CI failures. The lockfile was reverted.

Two of the four are dev/build-time only (`vite`, `source-map-js`) and do not ship
to users. `react-router` is the one that reaches production: an open redirect
needs a user to follow a crafted link, and the app builds its own routes, so
exposure is limited but real.

Recommended: upgrade `react-router-dom` and `vite` deliberately, on a branch,
with the frontend exercised afterwards — not as part of an unattended fix.

CI already runs `npm audit --audit-level=high` with `continue-on-error: true`, so
these are visible on every run without blocking the build.

### 3.2 `POST /api/auth/refresh` is not behind the strict limiter — **accepted**

It takes a refresh token and sits on the general 300-per-15-minutes limit.
Guessing a refresh token is not practically feasible, and applying the
20-per-15-minutes auth limit risks breaking legitimate long sessions, which
refresh routinely. Left as-is deliberately; revisit if refresh tokens are ever
made shorter or more predictable.

### 3.3 CORS allows `http://localhost:3000` unconditionally — **low**

```js
origin: [process.env.FRONTEND_URL, 'http://localhost:3000'].filter(Boolean)
```

The development origin is accepted in production too. Exploiting it requires a
victim to be running something on their own port 3000, so impact is low, but the
entry should be development-only.

### 3.4 `GET /api/auth/admin-only` — **removed**

A leftover demo endpoint returning a greeting. Correctly guarded and leaking
nothing, but not part of the product. Confirmed unreferenced by the frontend and
removed.

### 3.5 Stale debug comments — **removed**

Two `// DEBUG:` comments in `src/middleware/authMiddleware.js`, left where
logging had been taken out. No code and no leak; tidied.

---

## 4. Verified by tests

Security behaviour is pinned by tests so a regression fails CI rather than
shipping quietly:

| Behaviour | Test |
|---|---|
| Unwhitelisted sort column never reaches the database | `catalogue.test.js` |
| Writes drop `id` / `created_at` and other non-allow-listed fields | `catalogue.test.js` |
| Search metacharacters stripped before the PostgREST filter | `catalogue.test.js` |
| Non-numeric ids rejected before any query | `catalogue.test.js`, `engagement.test.js` |
| Favourites scoped to the signed-in user on every operation | `engagement.test.js` |
| Suspended accounts get 403 | `engagement.test.js` |
| Only approved reviews are served publicly | `engagement.test.js` |
| Client-supplied `status` / `user_id` on a review are ignored | `engagement.test.js` |
| Tourists cannot reach admin writes | `catalogue.test.js`, `admin.test.js` |
| Health check fails when the key is rejected | `health.test.js` |
| Malformed JSON returns 400 with no stack trace | `health.test.js` |

---

## 5. Key handling

The backend reads one key, `SUPABASE_SECRET_KEY`. Two kinds can be put there and
the difference matters:

- **Service-role key** — bypasses row level security entirely. Required for
  registration (writing `profiles`), for `verifyToken` to read any user's
  profile, and for all admin writes. Must never reach the frontend or a commit.
- **Publishable / anon key** — subject to RLS. Sufficient for the public
  catalogue (destinations, categories, campaigns, guides, stays) because those
  have `read_all` policies. Not sufficient for anything authenticated: profile
  reads return `[]` and profile writes fail with `42501`.

Running the API on a publishable key is a legitimate way to demo the public site
without handling a secret, as long as the limitation is understood: **the public
half works, the signed-in half does not.**
