import React, { useEffect, useState } from 'react';
import { apiRequest } from '../../api/api';

export default function ConservationAlertsPage() {
  const [alerts, setAlerts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadAlerts = async () => {
    try {
      setLoading(true);
      setError('');

      const response = await apiRequest('/conservation-alerts', {
        auth: false,
      });

      setAlerts(response.data || []);
    } catch (err) {
      setError(err.message || 'Unable to load conservation alerts.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAlerts();
  }, []);

  const severityStyle = {
    critical: 'bg-red-100 text-red-700 border-red-200',
    warning: 'bg-amber-100 text-amber-700 border-amber-200',
    info: 'bg-blue-100 text-blue-700 border-blue-200',
  };

  return (
    <div className="max-w-7xl mx-auto p-4 md:p-6 space-y-6">
      <div>
        <p className="text-sm font-semibold text-eco-forest uppercase tracking-wider">
          Protect Our Environment
        </p>
        <h1 className="text-3xl font-bold text-gray-800 mt-2">
          Conservation Alerts
        </h1>
        <p className="text-gray-600 mt-2">
          Stay informed about environmental warnings and conservation activities
          across Sri Lanka.
        </p>
      </div>

      {loading ? (
        <div className="bg-white rounded-xl p-10 text-center text-gray-500 shadow-sm">
          Loading conservation alerts...
        </div>
      ) : error ? (
        <div className="bg-red-50 border border-red-200 rounded-xl p-6 text-center">
          <p className="text-red-700">{error}</p>
          <button
            onClick={loadAlerts}
            className="mt-4 px-5 py-2 rounded-lg bg-eco-forest text-white hover:opacity-90"
          >
            Try Again
          </button>
        </div>
      ) : alerts.length === 0 ? (
        <div className="bg-white rounded-xl p-10 text-center shadow-sm">
          <div className="text-4xl mb-3">🌿</div>
          <h2 className="text-xl font-semibold text-gray-800">
            No Active Alerts
          </h2>
          <p className="text-gray-500 mt-2">
            There are currently no active conservation alerts.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {alerts.map((alert) => {
            const severity = (alert.severity || 'info').toLowerCase();

            return (
              <article
                key={alert.id}
                className="bg-white rounded-xl shadow-sm border border-gray-100 p-5 hover:shadow-md transition-shadow"
              >
                <div className="flex items-start justify-between gap-3">
                  <h2 className="text-lg font-bold text-gray-800">
                    {alert.title}
                  </h2>

                  <span
                    className={`shrink-0 px-3 py-1 rounded-full border text-xs font-bold uppercase ${
                      severityStyle[severity] || severityStyle.info
                    }`}
                  >
                    {severity}
                  </span>
                </div>

                <p className="text-gray-600 mt-3 whitespace-pre-line">
                  {alert.message}
                </p>

                {alert.location && (
                  <p className="text-sm text-gray-600 mt-4">
                    <span className="font-semibold">Location:</span>{' '}
                    {alert.location}
                  </p>
                )}

                <div className="mt-4 pt-3 border-t border-gray-100 text-xs text-gray-400">
                  {alert.starts_at
                    ? `Active from ${new Date(alert.starts_at).toLocaleString()}`
                    : 'Active now'}
                </div>
              </article>
            );
          })}
        </div>
      )}

      <div className="text-center">
        <button
          onClick={loadAlerts}
          disabled={loading}
          className="text-sm font-semibold text-eco-ocean hover:underline disabled:opacity-50"
        >
          Refresh Alerts
        </button>
      </div>
    </div>
  );
}
