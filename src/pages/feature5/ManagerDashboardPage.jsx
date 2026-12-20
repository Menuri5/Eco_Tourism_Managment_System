/**
 * ManagerDashboardPage - live server health for the System Manager.
 * Data comes from GET /api/admin/analytics/system. The request numbers are
 * counted by the running server instance since it started.
 */
import React from 'react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import StatCard from '../../components/StatCard';
import DataState from '../../components/DataState';
import useApiData from '../../hooks/useApiData';
import {
  HiOutlineServer,
  HiOutlineClock,
  HiOutlineExclamationTriangle,
  HiOutlineSignal,
} from 'react-icons/hi2';

function formatUptime(seconds) {
  const d = Math.floor(seconds / 86400);
  const h = Math.floor((seconds % 86400) / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  if (d > 0) return `${d}d ${h}h`;
  if (h > 0) return `${h}h ${m}m`;
  return `${m}m ${seconds % 60}s`;
}

const dotClass = (status) =>
  status === 'healthy' ? 'bg-green-500' : status === 'not configured' ? 'bg-yellow-500' : 'bg-red-500';

const ManagerDashboardPage = () => {
  const { data, loading, error, reload } = useApiData('/admin/analytics/system');

  if (loading || error || !data) {
    return <DataState loading={loading} error={error || (!data ? 'No data' : '')} onRetry={reload} />;
  }

  return (
    <div className="p-6 bg-gray-50 min-h-screen">
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-2xl font-bold text-gray-800">System Dashboard</h1>
        <button type="button" onClick={reload} className="border border-gray-300 rounded-md px-3 py-1.5 text-sm bg-white hover:bg-gray-50">
          Refresh
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
        <StatCard title="Server Uptime" value={formatUptime(data.uptimeSeconds)} icon={<HiOutlineClock className="w-6 h-6 text-eco-forest" />} />
        <StatCard title="Avg Response" value={`${data.avgResponseMs}ms`} icon={<HiOutlineServer className="w-6 h-6 text-eco-ocean" />} />
        <StatCard title="Error Rate" value={`${data.errorRate}%`} icon={<HiOutlineExclamationTriangle className="w-6 h-6 text-eco-sunset" />} />
        <StatCard title="API Calls" value={data.totalCalls.toLocaleString()} icon={<HiOutlineSignal className="w-6 h-6 text-eco-ocean" />} />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8">
        <div className="bg-white p-6 rounded-xl shadow-md">
          <h2 className="text-lg font-semibold mb-4 text-gray-800">Server</h2>
          <dl className="space-y-3 text-sm">
            <div className="flex justify-between"><dt className="text-gray-500">Memory in use</dt><dd className="font-medium text-gray-800">{data.memoryMb} MB</dd></div>
            <div className="flex justify-between"><dt className="text-gray-500">Node.js</dt><dd className="font-medium text-gray-800">{data.nodeVersion}</dd></div>
            <div className="flex justify-between"><dt className="text-gray-500">Started</dt><dd className="font-medium text-gray-800">{new Date(data.startedAt).toLocaleString()}</dd></div>
            <div className="flex justify-between"><dt className="text-gray-500">Failed requests (5xx)</dt><dd className="font-medium text-gray-800">{data.errorCount}</dd></div>
          </dl>
          <p className="text-xs text-gray-400 mt-4">
            Request counts are for the running server instance and reset when it restarts.
          </p>
        </div>

        <div className="bg-white p-6 rounded-xl shadow-md">
          <h2 className="text-lg font-semibold mb-4 text-gray-800">Services Status</h2>
          <div className="space-y-4">
            {data.services.map((service) => (
              <div key={service.name} className="flex justify-between items-center p-3 border border-gray-100 rounded-lg bg-gray-50">
                <span className="font-medium text-gray-700">{service.name}</span>
                <div className="flex items-center space-x-2">
                  <span className="text-xs text-gray-500">
                    {service.status === 'healthy' ? service.responseTime : service.status}
                  </span>
                  <span className={`w-3 h-3 rounded-full ${dotClass(service.status)}`}></span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="bg-white p-6 rounded-xl shadow-md">
        <h2 className="text-lg font-semibold mb-4 text-gray-800">API Calls (last 12 hours)</h2>
        <div className="h-64">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={data.hourly}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="hour" />
              <YAxis allowDecimals={false} />
              <Tooltip />
              <Bar dataKey="calls" name="Calls" fill="#0E7490" />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  );
};

export default ManagerDashboardPage;