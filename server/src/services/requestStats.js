/**
 * In-memory API request statistics for the System Manager dashboard.
 *
 * Counts requests, 5xx errors and response time, per hour for the last
 * 12 hours. The numbers live in this process only: they reset when the server
 * restarts, and on a serverless host (Vercel) each instance counts separately.
 * That is enough for a live health view; it is not long-term monitoring.
 */
const HOURS = 12;
const startedAt = Date.now();
const buckets = new Map(); // hour start (ms) -> { calls, errors, totalMs }
let total = { calls: 0, errors: 0, totalMs: 0 };

const hourStart = (t) => Math.floor(t / 3600000) * 3600000;

function record(durationMs, statusCode) {
  const key = hourStart(Date.now());
  const b = buckets.get(key) || { calls: 0, errors: 0, totalMs: 0 };
  b.calls += 1;
  b.totalMs += durationMs;
  total.calls += 1;
  total.totalMs += durationMs;
  if (statusCode >= 500) {
    b.errors += 1;
    total.errors += 1;
  }
  buckets.set(key, b);
  // Drop buckets older than the window
  for (const k of buckets.keys()) {
    if (k < key - HOURS * 3600000) buckets.delete(k);
  }
}

/** Express middleware: times every /api request */
function middleware(req, res, next) {
  const t0 = process.hrtime.bigint();
  res.on('finish', () => {
    const ms = Number(process.hrtime.bigint() - t0) / 1e6;
    record(ms, res.statusCode);
  });
  next();
}

function snapshot() {
  const now = hourStart(Date.now());
  const hourly = [];
  for (let i = HOURS - 1; i >= 0; i--) {
    const k = now - i * 3600000;
    const b = buckets.get(k) || { calls: 0, errors: 0, totalMs: 0 };
    const label = new Date(k).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' });
    hourly.push({ hour: label, calls: b.calls });
  }
  return {
    startedAt: new Date(startedAt).toISOString(),
    uptimeSeconds: Math.round((Date.now() - startedAt) / 1000),
    totalCalls: total.calls,
    errorCount: total.errors,
    errorRate: total.calls ? +((total.errors / total.calls) * 100).toFixed(2) : 0,
    avgResponseMs: total.calls ? Math.round(total.totalMs / total.calls) : 0,
    hourly,
  };
}

function reset() {
  buckets.clear();
  total = { calls: 0, errors: 0, totalMs: 0 };
}

module.exports = { middleware, snapshot, record, reset };