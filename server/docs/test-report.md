# Full system test report — EcoLanka

**Date:** 2026-12-04
**Build under test:** branch `kalindu-mithsaka`
**Environment:** backend on `localhost:5001` (see README, *Port 5000 on macOS*), frontend on `localhost:3000`, Supabase project `ecolanka-test` with a **publishable** key.

This is an end-to-end pass over the running system — not the unit suite. It covers
the live API, every route in the browser, links and forms, the chat widget,
responsive layout and accessibility. Four defects were found and fixed; the rest
are recorded as findings.

---

## 1. Summary

| Area | Result |
|---|---|
| Backend unit suite | **258 / 258 pass**, 13 suites, 92% statements |
| Frontend production build | **passes** (`npm run build`, 1.7 s) |
| Public API endpoints | **all 200**, correct 404/400 on bad input |
| Destination filters | **all 7 verified to actually filter**, not just answer |
| Auth boundary | **9 / 9 protected endpoints return 401** without a token |
| Public routes in browser | **11 / 11 render**, 0 console errors, 0 broken images |
| Protected routes | **21 / 21 redirect** to the right login page |
| Dead internal links | **0** (2 found and fixed) |
| Accessibility | **0 outstanding** (8 found and fixed) |
| Chat widget | **works**, falls back silently with no API key |
| CI on the merge with `main` | **green** (1 defect found and fixed) |

**Defects found: 6. Defects fixed: 6. Outstanding findings: 4** (all by design or
out of this module's scope — §6).

---

## 2. API testing

### 2.1 Public catalogue

Every public endpoint returned 200 with a well-formed body:

```
GET /api/categories                 200   6 categories, with destination counts
GET /api/destinations               200   paginated { data, page, limit, total, totalPages }
GET /api/destinations/:id           200
GET /api/destinations/:id/reviews   200
GET /api/guides                     200
GET /api/campaigns                  200
GET /api/stays                      200
GET /api/chat/status                200   { configured: false, model: null }
GET /api/test-db                    200   performs a real read, not just a ping
```

### 2.2 Input validation

| Request | Expected | Actual |
|---|---|---|
| `GET /api/destinations/999999` | 404 | 404 ✅ |
| `GET /api/destinations/abc` | 400 before any query | 400 ✅ |
| `POST /api/chat` with `{"message":""}` | 400 | 400 ✅ |
| `POST /api/chat` with malformed JSON | 400 | 400 ✅ |
| `POST /api/chat` with a 2 MB body | 413 | **500 — defect, see §5.1** |

### 2.3 Filters actually filter

A 200 response only proves the endpoint answered. Each filter was checked by
comparing the returned rows against the filter, not just the status code:

| Filter | Verified |
|---|---|
| `?category=1` (by id) | every row in category 1 ✅ |
| `?category=wildlife-safari` (by slug) | same rows as the id form ✅ |
| `?minPrice=40` | no row under $40 ✅ |
| `?maxPrice=30` | no row over $30 ✅ |
| `?minRating=4.7` | no row under 4.7 ✅ |
| `?featured=true` | only featured rows ✅ |
| `?sort=-rating` | descending, and an unwhitelisted column is ignored ✅ |

### 2.4 Auth boundary

Nine authenticated or admin endpoints were called with **no** token. All nine
returned 401 and none leaked a body:

```
GET    /api/profile              GET  /api/favourites
PUT    /api/profile              POST /api/favourites/1
GET    /api/recommendations      POST /api/destinations/1/reviews
GET    /api/admin/users          PATCH /api/admin/users/:id
GET    /api/admin/reviews
```

---

## 3. Browser testing

### 3.1 Route sweep

All 11 public routes render, with **0 console errors and 0 broken images**:

```
/  /destinations  /categories  /stays  /campaigns  /about
/help  /support  /login  /register  /forgot-password
```

An unknown route (`/no-such-page`) correctly lands on the 404 page rather than a
blank screen.

### 3.2 Route guards

All 21 protected routes redirect rather than rendering an empty shell:

- tourist routes (`/dashboard`, `/profile`, `/favourites`, …) → `/login`
- admin and manager routes (`/admin/*`, `/manager/*`) → `/admin/login`

The role mapping was checked directly: `AuthContext` maps the database's
`system_manager` to the route guard's `manager`, so `requiredRole="manager"` is
correct and not the mismatch it looks like.

### 3.3 Forms

| Form | Result |
|---|---|
| Login with wrong credentials | shows "Invalid login credentials" ✅ |
| Login with a blank field | browser validation blocks submit ✅ |
| Support contact form | submits, fields are not wired to state (§6.3) |

### 3.4 Responsive

At 375 × 812 (iPhone-class): **no horizontal overflow** on any public route, and
the mobile menu opens correctly (9 visible links → 18).

---

## 4. Chat widget

With **no `GEMINI_API_KEY` set** — the configuration this build ships in:

1. `GET /api/chat/status` returns `{ configured: false, model: null }`.
2. `POST /api/chat` returns `503 { error: …, configured: false }`.
3. The widget treats `configured: false` as "not an outage" and **silently
   serves a canned reply**. The user sees a normal answer, never an error.

Verified live in the browser: asked *"What destinations do you recommend?"* and
received the canned destination list, with the input cleared and the typing
indicator resolving correctly.

This is the intended graceful-degradation path. Adding the key switches the same
widget to live Gemini replies with no frontend change.

---

## 5. Defects found and fixed

### 5.1 Oversized request body returned 500 and logged a stack trace

**Severity: medium (log-flooding vector).**

`POST`ing a body over the 1 MB limit produced `500 Internal server error`. The
body-parser throws with `err.type === 'entity.too.large'`, which fell through to
the 500 branch of the error handler — and that branch also `console.error`s the
full stack. Anyone could flood the server logs by repeatedly posting a large
body, and the status code blamed the server for a client mistake.

Fixed in `src/app.js` by handling `entity.too.large` as 413, and by returning
4xx statuses from `err.status` generally instead of collapsing them to 500.
Covered by 3 new tests in `tests/health.test.js`; verified live:

```
413 {"error":"Request body too large"}
```

### 5.2 Two dead footer links

**Severity: low.**

The footer linked to `/contact` and `/faqs`. Neither route exists, so both
landed on the 404 page. Repointed to the real routes `/support` and `/help` in
`src/components/Footer.jsx`.

A script then compared every `<Link to=>` and `navigate()` target in the
codebase against the 50 declared routes: **0 dead links remain.**

### 5.3 Three pages had no `<h1>`

**Severity: low (accessibility).**

`/login`, `/register` and `/forgot-password` used `<h2>` for their page title, so
each page had zero `<h1>`. A screen reader user navigating by heading landed on
the footer's hidden "Footer" heading as the first structural landmark. Promoted
to `<h1>` with identical styling — no visual change.

### 5.4 Eight unlabelled form controls

**Severity: low (accessibility).**

| Where | Controls | Fix |
|---|---|---|
| `/support` contact form | 6 (name, email, category, subject, message, file) | the labels existed visually but had no `htmlFor`/`id` pair, so they were not associated — added `id` + `htmlFor` + `name` |
| `SearchBar` (homepage, shared) | 1 | added `aria-label`, plus `role="search"` on the form |
| `/help` FAQ search | 1 | added `aria-label` |
| Chat send button | 1 (no accessible name at all — icon only) | added `aria-label="Send message"` |

Re-verified across 10 routes plus the open chat panel: **1 `<h1>` per page, 0
unlabelled inputs, 0 unnamed buttons, 0 console errors.** All images already had
`alt` text.

---

### 5.5 A test stubbed "row not found" in a way no client returns

**Severity: medium (a test that could not fail).**

Two admin delete-review tests stubbed a missing row as `data: []`. A real
`maybeSingle()` or `single()` returns `data: null` when nothing matches, and the
difference is not academic: **an empty array is truthy**, so any handler that
guards with `if (!existing) return 404` walks straight past it.

This stayed invisible until `main` rewrote `adminDelete` to pre-read the row
that way. The test then passed on this branch and failed against the merge —
the pull-request check caught a disagreement neither branch could see alone.
Fixed by stubbing `data: null`, which is what the client really returns and
which satisfies both implementations.

### 5.6 Three endpoints on `main` had no tests at all

**Severity: medium (coverage floor breach).**

`main` added `GET /api/reviews/mine`, `PUT /api/reviews/:id` and
`DELETE /api/reviews/:id`, plus the shared `validateReview` and `adjustStats`
helpers — about 73 statements with no test coverage. Merged with this branch
that pushed the build **under the coverage floor** (statements 87.51% against a
floor of 88, branches 75.6% against 76), which is exactly what the floor is for.

Covered by a new suite, `tests/reviews-own.test.js` (26 tests). The security
property these endpoints turn on is ownership scoping, so the tests assert the
`eq('user_id', …)` reached the database rather than trusting the status code, and
check that no write or delete is issued at all once the ownership check fails.
They also cover the destination rating bookkeeping, including the
divide-by-zero case when the last approved review is removed.

Coverage after: **statements 91.87%, branches 80.16%, functions 100%, lines
94.58%** — every floor cleared.

---

## 6. Outstanding findings (not defects)

### 6.1 Most of the homepage is login-gated

24 of the 37 homepage links require a session, **including both primary
call-to-action buttons** — "Explore Destinations" and "Join a Campaign" both
redirect a visitor to `/login`.

This is a product decision, not a bug, but it means a first-time visitor cannot
reach any catalogue page from the landing page. Worth raising with the group:
making `/destinations` and `/campaigns` public would change nothing technically
(the API serves both without a token) and would make the site demonstrable.

### 6.2 Google and Facebook sign-in buttons are placeholders

Both buttons render on `/login` and `/register` and do nothing — no action, no
error, no URL change. OAuth was never wired up. They should either be removed or
be given a "coming soon" state, so they don't read as broken in a demo.

### 6.3 The support form does not persist anything

`SupportPage` has no state bound to its inputs and no API call; submitting
discards the message. The comment in the source says as much. There is no
support-ticket endpoint on the backend, so this is unimplemented scope rather
than a regression.

### 6.4 Two build-size issues

From `npm run build`:

- `wellness-*.jpg` is **4.2 MB** — roughly 20× the other five category images
  (170–240 KB each). It should be resized; it will dominate load time on the
  categories page.
- The JS bundle is **933 KB** (243 KB gzipped), over Vite's 500 KB warning. Route
  -level `React.lazy` would split it, but that is a frontend-module change.

---

## 7. Signed-in coverage limitation

The server is running with a Supabase **publishable** key, which is subject to
row level security. This was established by direct REST calls, not inferred:

| Operation | Result with a publishable key |
|---|---|
| Read catalogue (destinations, categories, campaigns, guides, stays) | works |
| Read `profiles` / `reviews` | returns `[]` |
| Write `profiles` | `42501` — RLS violation |

So the **public half of the app is tested end to end against the real database,
and the signed-in half is not.** Login, profiles, favourites, reviews, the
tourist dashboard and all admin screens are covered only by the mocked unit
suite (which does cover them: 232 tests, including the per-user data-isolation
and role-guard cases).

Dropping a service-role key into `server/.env` as `SUPABASE_SECRET_KEY` is the
single change that unlocks live testing of those flows. See the README,
*Which key*, and `docs/security.md` §5.

---

## 8. How to reproduce

```bash
# backend
cd server && PORT=5001 npm run dev

# frontend (separate shell) — needs VITE_API_URL=http://localhost:5001/api
# in a .env.local at the repository root if the backend is not on 5000
npm run dev
```

```bash
cd server && npm test -- --ci --runInBand --coverage
```

### A note on reproducing CI

CI runs twice per push: once for the `push` event (this branch alone) and once
for the `pull_request` event (**the branch merged with `main`**). Only the second
caught §5.5 and §5.6. To reproduce it locally:

```bash
git worktree add /tmp/mergetest HEAD && cd /tmp/mergetest && git merge --no-commit --no-ff origin/main
```

A green suite on the branch is not evidence the pull request is green.

```bash
npm run build
```
