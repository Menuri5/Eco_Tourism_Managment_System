
const supabase = require('../config/supabaseClient');

// Get the exact number of matching database records.
async function countRows(table, filter = query => query) {
  const query = supabase
    .from(table)
    .select('id', { count: 'exact', head: true });

  const { count, error } = await filter(query);

  if (error) throw error;

  return count;
}

// Read every page without relying on the default API row limit.
async function readAll(table, fields, filter = query => query) {
  const pageSize = 500;
  const rows = [];

  for (let offset = 0; ; offset += pageSize) {
    const query = supabase
      .from(table)
      .select(fields)
      .order('id', { ascending: true })
      .range(offset, offset + pageSize - 1);

    const { data, error } = await filter(query);

    if (error) throw error;

    rows.push(...data);

    if (data.length < pageSize) break;
  }

  return rows;
}

const getDashboard = async (req, res) => {
  try {
    const now = new Date();

    // Current month and previous 11 months, using UTC.
    const firstMonth = new Date(
      Date.UTC(
        now.getUTCFullYear(),
        now.getUTCMonth() - 11,
        1
      )
    );

    const nextMonth = new Date(
      Date.UTC(
        now.getUTCFullYear(),
        now.getUTCMonth() + 1,
        1
      )
    );

    const [
      totalUsers,
      totalDestinations,
      activeCampaigns,
      pendingReviews,
      categories,
      destinations,
      registrations,
      recentUsers,
      recentDestinations,
      recentReviews,
    ] = await Promise.all([
      countRows('profiles'),

      countRows('destinations'),

      countRows('campaigns',
        query => query.eq('is_active', true)
      ),

      countRows('reviews',
        query => query.eq('status', 'pending')
      ),

      readAll('categories', 'id, name'),

      readAll('destinations', 'id, category_id'),

      readAll('profiles', 'id, created_at', query =>
        query
          .gte('created_at', firstMonth.toISOString())
          .lt('created_at', nextMonth.toISOString())
      ),

      supabase.from('profiles')
        .select('created_at')
        .not('created_at', 'is', null)
        .order('created_at', { ascending: false })
        .limit(5),

      supabase.from('destinations')
        .select('name, created_at')
        .not('created_at', 'is', null)
        .order('created_at', { ascending: false })
        .limit(5),

      supabase.from('reviews')
        .select('status, created_at')
        .not('created_at', 'is', null)
        .order('created_at', { ascending: false })
        .limit(5),
    ]);

    for (const result of [
      recentUsers,
      recentDestinations,
      recentReviews,
    ]) {
      if (result.error) throw result.error;
    }

    // Monthly registration chart.
    const monthlyCounts = new Map();

    for (let i = 0; i < 12; i++) {
      const date = new Date(
        Date.UTC(
          firstMonth.getUTCFullYear(),
          firstMonth.getUTCMonth() + i,
          1
        )
      );

      const key = date.toISOString().slice(0, 7);

      monthlyCounts.set(key, {
        month: date.toLocaleString('en-US', {
          month: 'short',
          year: '2-digit',
          timeZone: 'UTC',
        }),
        users: 0,
      });
    }

    for (const user of registrations) {
      const key = new Date(user.created_at)
        .toISOString()
        .slice(0, 7);

      if (monthlyCounts.has(key)) {
        monthlyCounts.get(key).users += 1;
      }
    }

    const registrationTrends = [...monthlyCounts.values()];

    // Number of destinations in each category.
    const categoryCounts = new Map();

    for (const destination of destinations) {
      const id = String(destination.category_id);

      categoryCounts.set(
        id,
        (categoryCounts.get(id) || 0) + 1
      );
    }

    const destinationsByCategory = categories.map(category => ({
      category: category.name,
      destinations: categoryCounts.get(String(category.id)) || 0,
    }));

    // Include uncategorized destinations if any exist.
    const categorizedTotal = destinationsByCategory.reduce(
      (sum, item) => sum + item.destinations,
      0
    );

    if (destinations.length > categorizedTotal) {
      destinationsByCategory.push({
        category: 'Uncategorized',
        destinations: destinations.length - categorizedTotal,
      });
    }

    // Recent records from the database.
    const recentActivity = [
      ...recentUsers.data.map(user => ({
        type: 'user',
        message: 'New user account registered.',
        timestamp: user.created_at,
      })),

      ...recentDestinations.data.map(destination => ({
        type: 'destination',
        message: `Destination added: ${destination.name}`,
        timestamp: destination.created_at,
      })),

      ...recentReviews.data.map(review => ({
        type: 'review',
        message: `New review submitted. Status: ${review.status}`,
        timestamp: review.created_at,
      })),
    ]
      .sort((a, b) =>
        new Date(b.timestamp) - new Date(a.timestamp)
      )
      .slice(0, 5);

    return res.status(200).json({
      stats: {
        totalUsers,
        totalDestinations,
        activeCampaigns,
        pendingReviews,
      },
      registrationTrends,
      destinationsByCategory,
      recentActivity,
    });
  } catch (error) {
    console.error('Dashboard API error:', error.message);

    return res.status(500).json({
      error: 'Failed to load dashboard data',
    });
  }
};

module.exports = { getDashboard };
