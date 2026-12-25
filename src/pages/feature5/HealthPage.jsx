import React from 'react';
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from 'recharts';
import DataState from '../../components/DataState';
import useApiData from '../../hooks/useApiData';
import {
  HiOutlineServer,
  HiOutlineClock,
  HiOutlineExclamationTriangle,
  HiOutlineSignal,
} from 'react-icons/hi2';

const HealthPage = () => {
  const { data, loading, error, reload } = useApiData('/admin/analytics/system');

  if (loading || error || !data) {
    return (
      <DataState
        loading={loading}
        error={error || (!data ? 'No system health data available' : '')}
        onRetry={reload}
      />
    );
  }

  const healthyServices = data.services.filter(
    (service) => service.status === 'healthy'
  ).length;

  const getStatusStyle = (status) => {
    if (status === 'healthy') return 'bg-green-100 text-green-800';
    if (status === 'not configured') return 'bg-yellow-100 text-yellow-800';
    return 'bg-red-100 text-red-800';
  };

  const uptimeHours = Math.floor(data.uptimeSeconds / 3600);
  const uptimeMinutes = Math.floor((data.uptimeSeconds % 3600) / 60);

  return (
    <div className="p-6 bg-gray-50 min-h-screen">
      <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center gap-4 mb-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-800">
            System Health
          </h1>
          <p className="text-sm text-gray-500 mt-1">
            Live server and service monitoring
          </p>
        </div>

        <button
          type="button"
          onClick={reload}
          className="border border-gray-300 rounded-md px-4 py-2 bg-white hover:bg-gray-50"
        >
          Refresh
        </button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
        <div className="bg-white p-5 rounded-xl shadow-sm">
          <HiOutlineServer className="w-7 h-7 text-eco-ocean mb-3" />
          <p className="text-sm text-gray-500">Healthy Services</p>
          <p className="text-2xl font-bold text-gray-800">
            {healthyServices}/{data.services.length}
          </p>
        </div>

        <div className="bg-white p-5 rounded-xl shadow-sm">
          <HiOutlineClock className="w-7 h-7 text-eco-ocean mb-3" />
          <p className="text-sm text-gray-500">Server Uptime</p>
          <p className="text-2xl font-bold text-gray-800">
            {uptimeHours}h {uptimeMinutes}m
          </p>
        </div>

        <div className="bg-white p-5 rounded-xl shadow-sm">
          <HiOutlineSignal className="w-7 h-7 text-eco-ocean mb-3" />
          <p className="text-sm text-gray-500">Total API Calls</p>
          <p className="text-2xl font-bold text-gray-800">
            {data.totalCalls.toLocaleString()}
          </p>
        </div>

        <div className="bg-white p-5 rounded-xl shadow-sm">
          <HiOutlineExclamationTriangle className="w-7 h-7 text-eco-sunset mb-3" />
          <p className="text-sm text-gray-500">Error Rate</p>
          <p className="text-2xl font-bold text-gray-800">
            {data.errorRate}%
          </p>
        </div>
      </div>

      <div className="bg-white p-6 rounded-xl shadow-md mb-8">
        <h2 className="text-lg font-semibold text-gray-800 mb-4">
          Service Status
        </h2>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {data.services.map((service) => (
            <div
              key={service.name}
              className="flex justify-between items-center p-4 border border-gray-100 rounded-lg"
            >
              <div>
                <h3 className="font-medium text-gray-800">
                  {service.name}
                </h3>
                <p className="text-sm text-gray-500 mt-1">
                  Response Time: {service.responseTime}
                </p>
              </div>

              <span
                className={`px-3 py-1 text-xs font-semibold rounded-full ${getStatusStyle(service.status)}`}
              >
                {service.status}
              </span>
            </div>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8">
        <div className="bg-white p-6 rounded-xl shadow-md">
          <h2 className="text-lg font-semibold text-gray-800 mb-4">
            API Calls – Last 12 Hours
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
          <h2 className="text-lg font-semibold text-gray-800 mb-4">
            Server Performance
          </h2>

          <div className="space-y-5">
            <div>
              <p className="text-sm text-gray-500">Average Response Time</p>
              <p className="text-xl font-semibold text-gray-800">
                {data.avgResponseMs} ms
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
        </div>
      </div>

      <div className="bg-white p-5 rounded-xl shadow-sm">
        <h2 className="text-lg font-semibold text-gray-800 mb-2">
          Monitoring Information
        </h2>
        <p className="text-sm text-gray-500">
          These statistics are collected by the running server instance.
          Monitoring counters reset when the server restarts. On serverless
          hosting, each instance maintains separate statistics.
        </p>
      </div>
    </div>
  );
};

export default HealthPage;
