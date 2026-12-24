import React from 'react';
import {
  LineChart,
  Line,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from 'recharts';
import StatCard from '../../components/StatCard';
import DataState from '../../components/DataState';
import useApiData from '../../hooks/useApiData';
import {
  HiOutlineChartBar,
  HiOutlineClock,
  HiOutlineExclamationTriangle,
  HiOutlineServer,
  HiOutlineSignal,
} from 'react-icons/hi2';

const ManagerAnalyticsPage = () => {
  const { data, loading, error, reload } = useApiData('/admin/analytics/system');

  if (loading || error || !data) {
    return (
      <DataState
        loading={loading}
        error={error || (!data ? 'No data' : '')}
        onRetry={reload}
      />
    );
  }

  const healthyServices = data.services.filter(
    (service) => service.status === 'healthy'
  ).length;

  const icon = <HiOutlineChartBar className="w-6 h-6 text-eco-ocean" />;

  return (
    <div className="p-6 bg-gray-50 min-h-screen">
      <div className="flex justify-between items-center mb-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-800">
            Usage Analytics
          </h1>
          <p className="text-sm text-gray-500 mt-1">
            Live system usage and API performance
          </p>
        </div>

        <button
          type="button"
          onClick={reload}
          className="border border-gray-300 rounded-md px-3 py-1.5 text-sm bg-white hover:bg-gray-50"
        >
          Refresh
        </button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
        <StatCard
          title="Total API Calls"
          value={data.totalCalls.toLocaleString()}
          icon={icon}
        />
        <StatCard
          title="Average Response"
          value={`${data.avgResponseMs}ms`}
          icon={<HiOutlineClock className="w-6 h-6 text-eco-ocean" />}
        />
        <StatCard
          title="Error Rate"
          value={`${data.errorRate}%`}
          icon={<HiOutlineExclamationTriangle className="w-6 h-6 text-eco-sunset" />}
        />
        <StatCard
          title="Healthy Services"
          value={`${healthyServices}/${data.services.length}`}
          icon={<HiOutlineServer className="w-6 h-6 text-eco-forest" />}
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8">
        <div className="bg-white p-6 rounded-xl shadow-md">
          <h2 className="text-lg font-semibold mb-4 text-gray-800">
            API Call Volume (Last 12 Hours)
          </h2>

          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={data.hourly}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="hour" />
                <YAxis allowDecimals={false} />
                <Tooltip />
                <Line
                  type="monotone"
                  dataKey="calls"
                  name="API Calls"
                  stroke="#0E7490"
                  strokeWidth={2}
                  dot={false}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="bg-white p-6 rounded-xl shadow-md">
          <h2 className="text-lg font-semibold mb-4 text-gray-800">
            Service Health
          </h2>

          <div className="space-y-3">
            {data.services.map((service) => (
              <div
                key={service.name}
                className="flex justify-between items-center p-3 border border-gray-100 rounded-lg bg-gray-50"
              >
                <span className="font-medium text-gray-700">
                  {service.name}
                </span>

                <div className="flex items-center gap-2">
                  <span className="text-xs text-gray-500">
                    {service.status === 'healthy'
                      ? service.responseTime
                      : service.status}
                  </span>

                  <span
                    className={`w-3 h-3 rounded-full ${
                      service.status === 'healthy'
                        ? 'bg-green-500'
                        : service.status === 'not configured'
                          ? 'bg-yellow-500'
                          : 'bg-red-500'
                    }`}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="bg-white p-6 rounded-xl shadow-md">
        <h2 className="text-lg font-semibold mb-4 text-gray-800">
          Server Performance
        </h2>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          <div>
            <p className="text-sm text-gray-500">Server Uptime</p>
            <p className="text-xl font-semibold text-gray-800">
              {Math.floor(data.uptimeSeconds / 3600)}h{' '}
              {Math.floor((data.uptimeSeconds % 3600) / 60)}m
            </p>
          </div>

          <div>
            <p className="text-sm text-gray-500">Memory Usage</p>
            <p className="text-xl font-semibold text-gray-800">
              {data.memoryMb} MB
            </p>
          </div>

          <div>
            <p className="text-sm text-gray-500">Failed Requests</p>
            <p className="text-xl font-semibold text-gray-800">
              {data.errorCount.toLocaleString()}
            </p>
          </div>

          <div>
            <p className="text-sm text-gray-500">Node.js Version</p>
            <p className="text-xl font-semibold text-gray-800">
              {data.nodeVersion}
            </p>
          </div>
        </div>

        <p className="text-xs text-gray-400 mt-5">
          Statistics are collected by the running server instance and reset
          when the server restarts. On serverless hosting, each instance
          maintains separate statistics.
        </p>
      </div>
    </div>
  );
};

export default ManagerAnalyticsPage;
