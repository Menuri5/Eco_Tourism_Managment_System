
/**
 * AnalyticsPage - detailed live statistics (GET /api/admin/analytics).
 */
import React from 'react';
import {
  LineChart, Line, BarChart, Bar, AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer,
} from 'recharts';
import StatCard from '../../components/StatCard';
import DataState from '../../components/DataState';
import useApiData from '../../hooks/useApiData';
import { HiOutlineChartBar } from 'react-icons/hi2';

const AnalyticsPage = () => {
  const { data, loading, error, reload } = useApiData('/admin/analytics');

  const exportCSV = () => {
    if (!data) return;

    const rows = [
      ['EcoLanka Analytics Report'],
      ['Generated At', new Date(data.generatedAt).toLocaleString()],
      [],
      ['Statistics', 'Value'],
      ['Total Users', data.stats.totalUsers],
      ['New Users (7 days)', data.stats.newUsersThisWeek],
      ['Total Favourites', data.stats.totalFavourites],
      ['Average Rating', data.stats.averageRating],
      [],
      ['Monthly Trends'],
      ['Month', 'New Users', 'Reviews'],
      ...data.trends.map(item => [
        item.month,
        item.signups,
        item.reviews,
      ]),
      [],
      ['Category Popularity'],
      ['Category', 'Favourites', 'Reviews'],
      ...data.categoryPopularity.map(item => [
        item.category,
        item.favourites,
        item.reviews,
      ]),
      [],
      ['Tourist Origins'],
      ['Country', 'Users', 'Percentage'],
      ...data.touristOrigins.map(item => [
        item.country,
        item.users,
        `${item.percentage}%`,
      ]),
      [],
      ['Users by Role'],
      ['Role', 'Users'],
      ...Object.entries(data.usersByRole).map(([role, users]) => [
        role,
        users,
      ]),
    ];

    const csvContent = rows
      .map(row => row.map(value => {
        const safeValue = String(value ?? '').replace(/"/g, '""');
        return `"${safeValue}"`;
      }).join(','))
      .join('\r\n');

    const blob = new Blob(
      ['\uFEFF', csvContent],
      { type: 'text/csv;charset=utf-8;' }
    );

    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');

    link.href = url;
    link.download = `ecolanka-analytics-${new Date().toISOString().slice(0, 10)}.csv`;

    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  if (loading || error || !data) {
    return <DataState loading={loading} error={error || (!data ? 'No data' : '')} onRetry={reload} />;
  }

  const { stats, trends, categoryPopularity, touristOrigins, usersByRole } = data;
  const roles = Object.entries(usersByRole).map(([role, users]) => ({ role, users }));
  const icon = <HiOutlineChartBar className="w-6 h-6 text-eco-ocean" />;

  return (
    <div className="p-6 bg-gray-50 min-h-screen">
      <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center gap-4 mb-6">
        <h1 className="text-2xl font-bold text-gray-800">Analytics & Reports</h1>
        <div className="flex flex-wrap items-center gap-3 text-sm text-gray-500">
          <span>Updated {new Date(data.generatedAt).toLocaleTimeString()}</span>
          <button
            type="button"
            onClick={exportCSV}
            className="border border-eco-ocean text-eco-ocean rounded-md px-3 py-1.5 bg-white hover:bg-eco-ocean hover:text-white transition"
          >
            Download CSV
          </button>
          <button type="button" onClick={reload} className="border border-gray-300 rounded-md px-3 py-1.5 bg-white hover:bg-gray-50">
            Refresh
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
        <StatCard title="Total Users" value={stats.totalUsers.toLocaleString()} icon={icon} />
        <StatCard title="New Users (7 days)" value={stats.newUsersThisWeek.toLocaleString()} icon={icon} />
        <StatCard title="Total Favourites" value={stats.totalFavourites.toLocaleString()} icon={icon} />
        <StatCard title="Average Rating" value={`${stats.averageRating} / 5`} icon={icon} />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8">
        <div className="bg-white p-6 rounded-xl shadow-md">
          <h2 className="text-lg font-semibold mb-4 text-gray-800">New Users per Month</h2>
          <div className="h-80">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={trends}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="month" />
                <YAxis allowDecimals={false} />
                <Tooltip />
                <Legend />
                <Line type="monotone" dataKey="signups" name="New users" stroke="#0E7490" strokeWidth={2} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="bg-white p-6 rounded-xl shadow-md">
          <h2 className="text-lg font-semibold mb-4 text-gray-800">Reviews per Month</h2>
          <div className="h-80">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={trends}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="month" />
                <YAxis allowDecimals={false} />
                <Tooltip />
                <Legend />
                <Area type="monotone" dataKey="reviews" name="Reviews" fill="#06B6D4" stroke="#0E7490" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8">
        <div className="bg-white p-6 rounded-xl shadow-md">
          <h2 className="text-lg font-semibold mb-4 text-gray-800">Category Popularity</h2>
          <div className="h-80">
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

        <div className="bg-white p-6 rounded-xl shadow-md">
          <h2 className="text-lg font-semibold mb-4 text-gray-800">User Countries</h2>
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-200">
              <thead>
                <tr>
                  <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase">Country</th>
                  <th className="px-4 py-2 text-right text-xs font-medium text-gray-500 uppercase">Users</th>
                  <th className="px-4 py-2 text-right text-xs font-medium text-gray-500 uppercase">% of Total</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200">
                {touristOrigins.map((t) => (
                  <tr key={t.country}>
                    <td className="px-4 py-3 text-sm text-gray-900">{t.country}</td>
                    <td className="px-4 py-3 text-sm text-right text-gray-500">{t.users.toLocaleString()}</td>
                    <td className="px-4 py-3 text-sm text-right text-gray-500">{t.percentage}%</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      <div className="bg-white p-6 rounded-xl shadow-md">
        <h2 className="text-lg font-semibold mb-4 text-gray-800">Users by Role</h2>
        <div className="h-72">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={roles}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="role" />
              <YAxis allowDecimals={false} />
              <Tooltip />
              <Bar dataKey="users" name="Users" fill="#F59E0B" />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  );
};

export default AnalyticsPage;
