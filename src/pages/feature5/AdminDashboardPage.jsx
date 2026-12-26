/**
 * AdminDashboardPage - live overview for administrators.
 * All numbers come from GET /api/admin/analytics (real database counts).
 */
import React from 'react';
import { Link } from 'react-router-dom';
import {
  LineChart, Line, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer,
} from 'recharts';
import StatCard from '../../components/StatCard';
import DataState from '../../components/DataState';
import useApiData from '../../hooks/useApiData';
import {
  HiOutlineUsers,
  HiOutlineMap,
  HiOutlineChatBubbleLeftRight,
  HiOutlineCurrencyDollar,
  HiOutlineMegaphone,
  HiOutlineBellAlert,
  HiOutlineExclamationTriangle,
  HiOutlineShieldCheck,
  HiOutlineClock,
} from 'react-icons/hi2';
const AdminDashboardPage = () => {
  const { data, loading, error, reload } = useApiData('/admin/analytics');

  if (loading || error || !data) {
    return <DataState loading={loading} error={error || (!data ? 'No data' : '')} onRetry={reload} />;
  }

  const {
    stats,
    trends,
    categoryPopularity,
    topDestinations,
    recentActivity = null,
  } = data;

  const activityColors = {
    user: 'bg-eco-ocean',
    destination: 'bg-eco-forest',
    review: 'bg-orange-500',
  };

  return (
    <div className="p-3 sm:p-6 bg-gray-50 min-h-screen">
      <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
        <h1 className="text-2xl font-bold text-gray-800">
          Admin Dashboard
        </h1>

        <button
          type="button"
          onClick={() => reload()}
          disabled={loading}
          className="px-4 py-2 rounded-lg bg-eco-ocean text-white hover:bg-cyan-800 disabled:opacity-50"
        >
          {loading ? 'Loading...' : 'Refresh Data'}
        </button>
      </div>


      {/* Headline numbers */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 mb-8">
        <StatCard
          title="Total Users"
          value={stats.totalUsers.toLocaleString()}
          icon={<HiOutlineUsers className="w-6 h-6 text-eco-ocean" />}
        />
        <StatCard
          title="Destinations"
          value={stats.destinations.toLocaleString()}
          icon={<HiOutlineMap className="w-6 h-6 text-eco-ocean" />}
        />
        <StatCard
          title="Approved Reviews"
          value={stats.approvedReviews.toLocaleString()}
          icon={<HiOutlineChatBubbleLeftRight className="w-6 h-6 text-eco-ocean" />}
        />
        <StatCard
          title="Campaign Funds Raised"
          value={`LKR ${Number(stats.totalRaised).toLocaleString()}`}
          icon={<HiOutlineCurrencyDollar className="w-6 h-6 text-eco-ocean" />}
        />
        <StatCard
          title="Active Campaigns"
          value={stats.activeCampaigns.toLocaleString()}
          icon={<HiOutlineMegaphone className="w-6 h-6 text-eco-ocean" />}
        />

        <StatCard
          title="Pending Reviews"
          value={stats.pendingReviews.toLocaleString()}
          icon={<HiOutlineChatBubbleLeftRight className="w-6 h-6 text-eco-ocean" />}
        />
      </div>

      {/* Conservation Alerts Statistics */}
      <h2 className="text-lg font-semibold text-gray-800 mb-4">
        Conservation Alerts Overview
      </h2>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
        <StatCard
          title="Total Alerts"
          value={(stats.totalAlerts ?? 0).toLocaleString()}
          icon={<HiOutlineBellAlert className="w-6 h-6 text-eco-ocean" />}
        />

        <StatCard
          title="Active Alerts"
          value={(stats.activeAlerts ?? 0).toLocaleString()}
          icon={<HiOutlineShieldCheck className="w-6 h-6 text-eco-ocean" />}
        />

        <StatCard
          title="Critical Alerts"
          value={(stats.criticalAlerts ?? 0).toLocaleString()}
          icon={<HiOutlineExclamationTriangle className="w-6 h-6 text-eco-ocean" />}
        />

        <StatCard
          title="Expired Alerts"
          value={(stats.expiredAlerts ?? 0).toLocaleString()}
          icon={<HiOutlineClock className="w-6 h-6 text-eco-ocean" />}
        />
      </div>

      {/* Reviews waiting for moderation */}
      {stats.pendingReviews > 0 && (
        <Link
          to="/admin/moderation"
          className="block mb-8 bg-amber-50 border border-amber-200 text-amber-800 rounded-xl px-5 py-3 hover:bg-amber-100"
        >
          {stats.pendingReviews} review{stats.pendingReviews === 1 ? '' : 's'} waiting for moderation. Click to review.
        </Link>
      )}

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8">
        <div className="bg-white p-6 rounded-xl shadow-md">
          <h2 className="text-lg font-semibold mb-4 text-gray-800">Sign-ups and Reviews (12 months)</h2>
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={trends}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="month" />
                <YAxis allowDecimals={false} />
                <Tooltip />
                <Legend />
                <Line type="monotone" dataKey="signups" name="New users" stroke="#0E7490" activeDot={{ r: 8 }} />
                <Line type="monotone" dataKey="reviews" name="Reviews" stroke="#15803D" />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="bg-white p-6 rounded-xl shadow-md">
          <h2 className="text-lg font-semibold mb-4 text-gray-800">Category Popularity</h2>
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={categoryPopularity}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="category" tick={{ fontSize: 11 }} />
                <YAxis allowDecimals={false} />
                <Tooltip />
                <Legend />
                <Bar dataKey="favourites" name="Favourites" fill="#15803D" />
                <Bar dataKey="reviews" name="Reviews" fill="#22C55E" />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>
      {/* Destinations by Category */}
      <div className="bg-white p-4 sm:p-6 rounded-xl shadow-md mb-8 min-w-0">
        <h2 className="text-lg font-semibold mb-4 text-gray-800">
          Destinations by Category
        </h2>

        {categoryPopularity.length === 0 ? (
          <p className="text-sm text-gray-500">
            No category data available.
          </p>
        ) : (
          <div
            className="w-full"
            style={{
              height: Math.max(280, categoryPopularity.length * 45)
            }}
          >
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={categoryPopularity}
                layout="vertical"
                margin={{ top: 10, right: 20, bottom: 10, left: 10 }}
              >
                <CartesianGrid strokeDasharray="3 3" />

                <XAxis
                  type="number"
                  allowDecimals={false}
                />

                <YAxis
                  type="category"
                  dataKey="category"
                  width={125}
                  tick={{ fontSize: 11 }}
                />

                <Tooltip />
                <Legend />

                <Bar
                  dataKey="destinations"
                  name="Destinations"
                  fill="#15803D"
                  radius={[0, 4, 4, 0]}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        )}
      </div>

      {/* Recent Activity */}
      <div className="bg-white p-4 sm:p-6 rounded-xl shadow-md mb-8">

        <h2 className="text-lg font-semibold mb-4 text-gray-800">
          Recent Activity
        </h2>

        {recentActivity === null ? (
          <p className="text-sm text-gray-500">
            Recent activity is currently unavailable.
          </p>
        ) : recentActivity.length === 0 ? (
          <p className="text-sm text-gray-500">
            No recent activity found.
          </p>
        ) : (
          <ul className="space-y-4">
            {recentActivity.map((activity, index) => (
              <li
                key={`${activity.type}-${activity.timestamp}-${index}`}
                className="flex items-start gap-3 text-sm"
              >
                <span
                  className={`w-2 h-2 mt-1.5 rounded-full flex-shrink-0 ${activityColors[activity.type] || 'bg-gray-400'
                    }`}
                />

                <div>
                  <p className="font-medium text-gray-700">
                    {activity.message}
                  </p>

                  <p className="text-xs text-gray-500 mt-1">
                    {new Date(activity.timestamp).toLocaleString('en-GB')}
                  </p>
                </div>
              </li>
            ))}
          </ul>
        )}

      </div>

      {/* Top destinations + quick actions */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 bg-white p-6 rounded-xl shadow-md">
          <h2 className="text-lg font-semibold mb-4 text-gray-800">Top Destinations</h2>
          {topDestinations.length === 0 ? (
            <p className="text-sm text-gray-500">No destinations yet.</p>
          ) : (
            <ul className="divide-y divide-gray-100">
              {topDestinations.map((d) => (
                <li key={d.id} className="flex items-center justify-between py-3 text-sm">
                  <Link to={`/destinations/${d.id}`} className="font-medium text-gray-800 hover:text-eco-ocean">
                    {d.name}
                  </Link>
                  <span className="text-gray-500">
                    ★ {d.rating.toFixed(1)} · {d.favourites} favourite{d.favourites === 1 ? '' : 's'} · {d.reviews} review{d.reviews === 1 ? '' : 's'}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className="bg-white p-6 rounded-xl shadow-md">
          <h2 className="text-lg font-semibold mb-4 text-gray-800">Quick Actions</h2>
          <div className="flex flex-col space-y-3">
            <Link
              to="/admin/manage-destinations/add"
              className="w-full text-center bg-eco-ocean hover:bg-cyan-800 text-white rounded-lg px-6 py-2.5 font-medium transition-colors"
            >
              Add Destination
            </Link>
            <Link
              to="/admin/moderation"
              className="w-full text-center border border-eco-ocean text-eco-ocean hover:bg-cyan-50 rounded-lg px-6 py-2.5 font-medium transition-colors"
            >
              Moderate Reviews
            </Link>
            <Link
              to="/admin/export"
              className="w-full text-center border border-gray-300 text-gray-700 hover:bg-gray-50 rounded-lg px-6 py-2.5 font-medium transition-colors"
            >
              Export Data
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
};

export default AdminDashboardPage;