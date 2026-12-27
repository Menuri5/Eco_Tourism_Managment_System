/**
 * Shared test doubles for the Supabase client.
 *
 * The controllers use the PostgREST builder style (`from(...).select(...).eq(...)`),
 * where the builder is thenable and resolves to `{ data, count, error }`.
 * `builder()` returns an object that records every call and resolves to the
 * result given, so a test can assert both the outcome and the query that
 * produced it.
 */

const CHAIN_METHODS = [
  'select', 'eq', 'neq', 'gt', 'gte', 'lt', 'lte', 'like', 'ilike', 'is', 'in',
  'contains', 'not', 'or', 'order', 'range', 'limit', 'insert', 'update', 'upsert',
  'delete', 'match',
];

const builder = (result = { data: [], error: null }) => {
  const b = { calls: [] };
  for (const m of CHAIN_METHODS) {
    b[m] = jest.fn((...args) => {
      b.calls.push([m, ...args]);
      return b;
    });
  }
  b.single = jest.fn(async () => result);
  b.maybeSingle = jest.fn(async () => result);
  // Makes the builder awaitable, like a real PostgREST query.
  b.then = (resolve, reject) => Promise.resolve(result).then(resolve, reject);
  return b;
};

/**
 * Routes `from(table)` to a per-table result.
 *
 * @param {object} tables  e.g. { profiles: {...}, destinations: {...} }
 *                         A value may be a result object, or a function
 *                         receiving the call index for sequenced results.
 * @param {jest.Mock} profileSingle  the mock backing `.single()` on profiles,
 *                         which verifyToken uses to load the session user.
 */
const routeTables = (tables, profileSingle) => {
  const counts = {};
  return (table) => {
    counts[table] = (counts[table] || 0) + 1;
    const entry = tables[table];
    const result = typeof entry === 'function' ? entry(counts[table]) : entry;
    const b = builder(result ?? { data: [], error: null });
    if (table === 'profiles' && profileSingle) b.single = profileSingle;
    return b;
  };
};

const ADMIN = { id: 'admin-1', name: 'Admin', email: 'admin@test.lk', user_type: 'admin', is_active: true, preferences: [] };
const TOURIST = { id: 'tourist-1', name: 'Tourist', email: 'tourist@test.lk', user_type: 'tourist', is_active: true, preferences: [] };
const SUSPENDED = { ...TOURIST, id: 'tourist-2', is_active: false };

module.exports = { builder, routeTables, ADMIN, TOURIST, SUSPENDED };
