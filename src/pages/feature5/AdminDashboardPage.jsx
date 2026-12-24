
import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';

import {
  LineChart,
  Line,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
} from 'recharts';

import StatCard from '../../components/StatCard';
import { apiRequest } from '../../api/api';

import {
  HiOutlineUsers,
  HiOutlineMap,
  HiOutlineMegaphone,
  HiOutlineChatBubbleLeftRight,
} from 'react-icons/hi2';

const AdminDashboardPage = () => {
  const [dashboard, setDashboard] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [reloadKey, setReloadKey] = useState(0);

  // Load live dashboard data from the backend.
  useEffect(() => {
    let cancelled = false;

    const loadDashboard = async () => {
      setLoading(true);
      setError('');

      try {
        const data = await apiRequest('/admin/dashboard');

        if (!cancelled) {
          setDashboard(data);
        }
      } catch (err) {
        if (!cancelled) {
          setDashboard(null);
          setError(
            err.message || 'Failed to load dashboard data'
          );
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    };

    loadDashboard();

    return () => {
      cancelled = true;
    };
  }, [reloadKey]);

  const stats = dashboard?.stats;
  const registrationTrends =
    dashboard?.registrationTrends || [];

  const destinationsByCategory =
    dashboard?.destinationsByCategory || [];

  const recentActivity =
    dashboard?.recentActivity || [];

  const formatCount = (value) =>
    value == null
      ? '—'
      : Number(value).toLocaleString();

  const activityColors = {
    user: 'bg-eco-ocean',
    destination: 'bg-eco-forest',
    review: 'bg-eco-sunset',
  };

  return (
    <div className="p-3 sm:p-6 bg-gray-50 min-h-screen">

      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
        <h1 className="text-2xl font-bold text-gray-800">
          Admin Dashboard
        </h1>

        <button
          type="button"
          disabled={loading}
          onClick={() => setReloadKey(prev => prev + 1)}
          className="px-4 py-2 rounded-lg bg-eco-ocean text-white hover:bg-cyan-800 disabled:opacity-50"
        >
          {loading ? 'Loading...' : 'Refresh Data'}
        </button>
      </div>

      {/* Loading state */}
      {loading && (
        <div className="bg-white rounded-xl shadow-md p-8 mb-6 text-center text-gray-600">
          Loading dashboard data...
        </div>
      )}

      {/* Error state */}
      {!loading && error && (
        <div
          role="alert"
          className="bg-red-50 border border-red-200 rounded-lg p-4 mb-6 text-red-700"
        >
          {error}
        </div>
      )}

      {/* Live Dashboard */}
      {!loading && !error && dashboard && (
        <>

          {/* Statistic Cards */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">

            <StatCard
              title="Total Users"
              value={formatCount(stats?.totalUsers)}
              icon={
                <HiOutlineUsers className="w-6 h-6 text-eco-ocean" />
              }
            />

            <StatCard
              title="Total Destinations"
              value={formatCount(stats?.totalDestinations)}
              icon={
                <HiOutlineMap className="w-6 h-6 text-eco-ocean" />
              }
            />

            <StatCard
              title="Active Campaigns"
              value={formatCount(stats?.activeCampaigns)}
              icon={
                <HiOutlineMegaphone className="w-6 h-6 text-eco-ocean" />
              }
            />

            <StatCard
              title="Pending Reviews"
              value={formatCount(stats?.pendingReviews)}
              icon={
                <HiOutlineChatBubbleLeftRight className="w-6 h-6 text-eco-ocean" />
              }
            />

          </div>

          {/* Live Charts */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8">

            {/* Monthly User Registrations */}
            <div className="bg-white p-6 rounded-xl shadow-md min-w-0">
              <h2 className="text-lg font-semibold mb-4 text-gray-800">
                Monthly User Registrations
              </h2>

              <div className="h-72">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={registrationTrends}>

                    <CartesianGrid strokeDasharray="3 3" />

                    <XAxis
                      dataKey="month"
                      tick={{ fontSize: 11 }}
                    />

                    <YAxis
                      allowDecimals={false}
                    />

                    <Tooltip />
                    <Legend />

                    <Line
                      type="monotone"
                      dataKey="users"
                      name="Registered Users"
                      stroke="#0E7490"
                      strokeWidth={2}
                      activeDot={{ r: 6 }}
                    />

                  </LineChart>
                </ResponsiveContainer>
              </div>
            </div>

            {/* Destinations by Category */}
            <div className="bg-white p-6 rounded-xl shadow-md min-w-0">
              <h2 className="text-lg font-semibold mb-4 text-gray-800">
                Destinations by Category
              </h2>

              <div className="h-80">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={destinationsByCategory}
                    layout="vertical"
                    margin={{
                      top: 5,
                      right: 20,
                      left: 15,
                      bottom: 5,
                    }}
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
            </div>

          </div>

        </>
      )}

      {/* Recent Activity and Quick Actions */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">

        {/* Recent Activity */}
        <div className="lg:col-span-2 bg-white p-6 rounded-xl shadow-md">

          <h2 className="text-lg font-semibold mb-4 text-gray-800">
            Recent Activity
          </h2>

          {loading ? (
            <p className="text-sm text-gray-500">
              Loading recent activity...
            </p>
          ) : error ? (
            <p className="text-sm text-gray-500">
              Recent activity is unavailable.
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
                  className="flex items-start gap-3 text-sm text-gray-600"
                >
                  <span
                    className={`w-2 h-2 mt-1.5 rounded-full flex-shrink-0 ${
                      activityColors[activity.type] ||
                      'bg-gray-400'
                    }`}
                  />

                  <div>
                    <p className="font-medium text-gray-700">
                      {activity.message}
                    </p>

                    <p className="text-xs text-gray-400 mt-1">
                      {new Date(
                        activity.timestamp
                      ).toLocaleString('en-GB')}
                    </p>
                  </div>
                </li>
              ))}
            </ul>
          )}

        </div>

        {/* Quick Actions */}
        <div className="bg-white p-6 rounded-xl shadow-md">

          <h2 className="text-lg font-semibold mb-4 text-gray-800">
            Quick Actions
          </h2>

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
