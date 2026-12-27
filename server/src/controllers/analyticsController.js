
const supabase = require('../config/supabaseClient');
const stats = require('../services/requestStats');

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const ROW_LIMIT = 5000;

const fail = (msg) => new Error(msg);

// Exact row count for a table, optionally narrowed by a filter callback
async function count(table, narrow) {
  let q = supabase.from(table).select('*', { count: 'exact', head: true });
  if (narrow) q = narrow(q);
  const { count: c, error } = await q;
  if (error) throw fail(error.message);
  return c || 0;
}

async function rows(table, columns) {
  const { data, error } = await supabase.from(table).select(columns).limit(ROW_LIMIT);
  if (error) throw fail(error.message);
  return data || [];
}

// Load the latest records for the admin activity feed.
async function recentRows(table, columns) {
  const { data, error } = await supabase
    .from(table)
    .select(columns)
    .order('created_at', {
      ascending: false,
      nullsFirst: false,
    })
    .limit(5);

  if (error) throw fail(error.message);

  return data || [];
}

async function getRecentActivity() {
  try {
    const [recentUsers, recentDestinations, recentReviews] =
      await Promise.all([
        recentRows('profiles', 'created_at'),
        recentRows('destinations', 'name, created_at'),
        recentRows('reviews', 'created_at'),
      ]);

    const activity = [
      ...recentUsers.map((user) => ({
        type: 'user',
        message: 'New user account registered.',
        timestamp: user.created_at,
      })),

      ...recentDestinations.map((destination) => ({
        type: 'destination',
        message: `Destination added: ${destination.name}`,
        timestamp: destination.created_at,
      })),

      ...recentReviews.map((review) => ({
        type: 'review',
        message: 'New review submitted.',
        timestamp: review.created_at,
      })),
    ];

    return activity
      .filter((item) =>
        Number.isFinite(Date.parse(item.timestamp))
      )
      .sort(
        (a, b) =>
          Date.parse(b.timestamp) - Date.parse(a.timestamp)
      )
      .slice(0, 5);

  } catch {
    console.warn('Admin recent activity unavailable.');

    return null;
  }
}

// The last n calendar months, oldest first
function lastMonths(n, now = new Date()) {
  const out = [];

  for (let i = n - 1; i >= 0; i--) {
    const d = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - i, 1));

    out.push({
      key: `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, '0')}`,
      month: MONTHS[d.getUTCMonth()],
    });
  }

  return out;
}

const monthKeyOf = (iso) => (iso ? String(iso).slice(0, 7) : null);

// Group rows by month
function byMonth(list, months, field) {
  const counts = Object.fromEntries(months.map((m) => [m.key, 0]));

  for (const r of list) {
    const k = monthKeyOf(r.created_at);
    if (k in counts) counts[k] += 1;
  }

  return months.map((m) => ({
    month: m.month,
    [field]: counts[m.key],
  }));
}

const pct = (part, whole) => (whole ? Math.round((part / whole) * 100) : 0);

// GET /api/admin/analytics
const getAnalytics = async (_req, res) => {
  try {
    const now = new Date().toISOString();

    // Main dashboard statistics
    const [
      users,
      destinations,
      guides,
      stays,
      favouritesTotal,
      activeCampaigns,
      approvedReviews,
      pendingReviews,
      rejectedReviews,
      totalAlerts,
      activeAlerts,
      criticalAlerts,
      expiredAlerts,
    ] = await Promise.all([
      count('profiles'),
      count('destinations'),
      count('guides'),
      count('stays'),
      count('favourites'),
      count('campaigns', (q) => q.eq('is_active', true)),
      count('reviews', (q) => q.eq('status', 'approved')),
      count('reviews', (q) => q.eq('status', 'pending')),
      count('reviews', (q) => q.eq('status', 'rejected')),

      // Conservation Alerts
      count('conservation_alerts'),

      // Currently active alerts
      count('conservation_alerts', (q) =>
        q.eq('is_active', true)
          .lte('starts_at', now)
          .or(`expires_at.is.null,expires_at.gt.${now}`)
      ),

      // Currently active critical alerts
      count('conservation_alerts', (q) =>
        q.eq('is_active', true)
          .eq('severity', 'critical')
          .lte('starts_at', now)
          .or(`expires_at.is.null,expires_at.gt.${now}`)
      ),

      // Expired alerts
      count('conservation_alerts', (q) =>
        q.not('expires_at', 'is', null)
          .lte('expires_at', now)
      ),
    ]);

    // Data required for charts and dashboard sections
    const [
      profiles,
      destRows,
      favRows,
      reviewRows,
      campaignRows,
      categoryRows,
    ] = await Promise.all([
      rows('profiles', 'country, user_type, created_at'),
      rows('destinations', 'id, name, category_id, rating, review_count'),
      rows('favourites', 'destination_id'),
      rows('reviews', 'created_at, status'),
      rows('campaigns', 'raised, donors, goal'),
      rows('categories', 'id, name'),
    ]);

    // Monthly trends
    const months = lastMonths(12);

    const signupTrends = byMonth(profiles, months, 'signups');
    const reviewTrends = byMonth(reviewRows, months, 'reviews');

    const trends = months.map((m, i) => ({
      month: m.month,
      signups: signupTrends[i].signups,
      reviews: reviewTrends[i].reviews,
    }));

    // Favourites per destination
    const favByDest = {};

    for (const f of favRows) {
      favByDest[f.destination_id] = (favByDest[f.destination_id] || 0) + 1;
    }

    // Category popularity
    const catStats = categoryRows.map((c) => {
      const inCat = destRows.filter((d) => d.category_id === c.id);

      const favs = inCat.reduce(
        (s, d) => s + (favByDest[d.id] || 0),
        0
      );

      const revs = inCat.reduce(
        (s, d) => s + (d.review_count || 0),
        0
      );

      return {
        category: c.name,
        destinations: inCat.length,
        favourites: favs,
        reviews: revs,
        engagement: favs + revs,
      };
    });

    const engagementTotal = catStats.reduce(
      (s, c) => s + c.engagement,
      0
    );

    const categoryPopularity = catStats
      .map((c) => ({
        ...c,
        percentage: pct(c.engagement, engagementTotal),
      }))
      .sort((a, b) => b.engagement - a.engagement);

    // Top destinations by favourites, then rating
    const topDestinations = destRows
      .map((d) => ({
        id: d.id,
        name: d.name,
        rating: Number(d.rating) || 0,
        reviews: d.review_count || 0,
        favourites: favByDest[d.id] || 0,
      }))
      .sort(
        (a, b) =>
          b.favourites - a.favourites || b.rating - a.rating
      )
      .slice(0, 5);

    // Where users come from
    const byCountry = {};

    for (const p of profiles) {
      const c = (p.country || '').trim() || 'Unknown';
      byCountry[c] = (byCountry[c] || 0) + 1;
    }

    const sorted = Object.entries(byCountry).sort(
      (a, b) => b[1] - a[1]
    );

    const head = sorted.slice(0, 7);

    const otherCount = sorted
      .slice(7)
      .reduce((s, [, n]) => s + n, 0);

    if (otherCount) head.push(['Other', otherCount]);

    const touristOrigins = head.map(([country, n]) => ({
      country,
      users: n,
      percentage: pct(n, profiles.length),
    }));

    // Users by role
    const usersByRole = {};

    for (const p of profiles) {
      usersByRole[p.user_type] = (usersByRole[p.user_type] || 0) + 1;
    }

    // Average destination rating
    const rated = destRows.filter((d) => (d.review_count || 0) > 0);

    const averageRating = rated.length
      ? +(
        rated.reduce((s, d) => s + Number(d.rating || 0), 0) /
        rated.length
      ).toFixed(1)
      : 0;

    // New users this week
    const last7 = Date.now() - 7 * 86400000;

    const newUsersThisWeek = profiles.filter(
      (p) =>
        p.created_at &&
        new Date(p.created_at).getTime() >= last7
    ).length;

    const recentActivity = await getRecentActivity();

    // Send dashboard response
    res.json({
      data: {
        generatedAt: new Date().toISOString(),

        stats: {
          totalUsers: users,
          newUsersThisWeek,
          destinations,
          guides,
          stays,
          activeCampaigns,
          totalFavourites: favouritesTotal,
          approvedReviews,
          pendingReviews,
          rejectedReviews,

          // Conservation Alerts statistics
          totalAlerts,
          activeAlerts,
          criticalAlerts,
          expiredAlerts,

          averageRating,

          totalRaised: campaignRows.reduce(
            (s, c) => s + Number(c.raised || 0),
            0
          ),

          totalDonors: campaignRows.reduce(
            (s, c) => s + Number(c.donors || 0),
            0
          ),
        },

        trends,
        categoryPopularity,
        topDestinations,
        touristOrigins,
        usersByRole,
        recentActivity,
      },
    });
  } catch (err) {
    console.error('Admin analytics error:', err);
    res.status(500).json({ error: err.message });
  }
};

// Time one cheap read so the dashboard can show real service health
async function timed(label, fn) {
  const t0 = Date.now();

  try {
    const result = await fn();
    const ok = !(result && result.error);

    return {
      name: label,
      status: ok ? 'healthy' : 'down',
      responseTime: `${Date.now() - t0}ms`,
    };
  } catch {
    return {
      name: label,
      status: 'down',
      responseTime: `${Date.now() - t0}ms`,
    };
  }
}

// GET /api/admin/analytics/system
const getSystemHealth = async (_req, res) => {
  try {
    const services = await Promise.all([
      timed('Database', () =>
        supabase.from('categories').select('id', {
          count: 'exact',
          head: true,
        })
      ),

      timed('Auth Service', () =>
        supabase.auth.admin.listUsers({
          page: 1,
          perPage: 1,
        })
      ),
    ]);

    services.push({
      name: 'Weather API',
      status: process.env.OPENWEATHER_API_KEY ? 'healthy' : 'not configured',
      responseTime: '-',
    });

    services.push({
      name: 'AI Chat (Gemini)',
      status: process.env.GEMINI_API_KEY ? 'healthy' : 'not configured',
      responseTime: '-',
    });

    const s = stats.snapshot();
    const mem = process.memoryUsage();

    res.json({
      data: {
        uptimeSeconds: s.uptimeSeconds,
        startedAt: s.startedAt,
        totalCalls: s.totalCalls,
        errorCount: s.errorCount,
        errorRate: s.errorRate,
        avgResponseMs: s.avgResponseMs,
        hourly: s.hourly,
        memoryMb: Math.round(mem.rss / 1048576),
        nodeVersion: process.version,
        services,
      },
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

module.exports = {
  getAnalytics,
  getSystemHealth,
  lastMonths,
  byMonth,
};
