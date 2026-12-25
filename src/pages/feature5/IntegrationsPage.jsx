import React, { useEffect, useState } from 'react';
import {
  HiOutlineCheckCircle,
  HiOutlineXCircle,
  HiOutlineArrowPath,
  HiOutlineCloud,
  HiOutlineSparkles,
} from 'react-icons/hi2';

import {
  fetchIntegrations,
  fetchIntegrationHistory,
  testIntegration,
} from '../../api/api';

const formatDate = (date) => {
  if (!date) return 'Never';
  const parsed = new Date(date);
  return Number.isNaN(parsed.getTime()) ? 'Unknown' : parsed.toLocaleString();
};

const IntegrationsPage = () => {
  const [integrations, setIntegrations] = useState([]);
  const [history, setHistory] = useState([]);
  const [loading, setLoading] = useState(true);
  const [testing, setTesting] = useState({});
  const [results, setResults] = useState({});
  const [error, setError] = useState('');

  const loadIntegrations = async () => {
    try {
      setError('');
      const [integrationResponse, historyResponse] = await Promise.all([
        fetchIntegrations(),
        fetchIntegrationHistory(),
      ]);

      setIntegrations(integrationResponse.integrations || []);
      setHistory(historyResponse.history || []);
    } catch (err) {
      setError(err.message || 'Unable to load integrations.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadIntegrations();
  }, []);

  const handleTest = async (provider) => {
    setTesting((prev) => ({ ...prev, [provider]: true }));
    setResults((prev) => ({ ...prev, [provider]: null }));

    try {
      const result = await testIntegration(provider);
      setResults((prev) => ({ ...prev, [provider]: result }));

      if (result.historySaved) {
        const historyResponse = await fetchIntegrationHistory();
        setHistory(historyResponse.history || []);
      } else {
        setError('Test completed, but its history could not be saved.');
      }
    } catch (err) {
      setResults((prev) => ({
        ...prev,
        [provider]: {
          success: false,
          message: err.message || 'Connection test failed.',
        },
      }));
    } finally {
      setTesting((prev) => ({ ...prev, [provider]: false }));
    }
  };

  const getIcon = (id) => {
    if (id === 'openweather') {
      return <HiOutlineCloud className="w-7 h-7 text-eco-ocean" />;
    }

    return <HiOutlineSparkles className="w-7 h-7 text-eco-ocean" />;
  };

  const getLatestHistory = (provider) =>
    history.find((item) => item.provider === provider);

  return (
    <div className="p-6 bg-gray-50 min-h-screen">
      <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center gap-4 mb-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-800">
            Third-Party Integrations
          </h1>
          <p className="text-sm text-gray-500 mt-1">
            Monitor and test external services used by EcoLanka.
          </p>
        </div>

        <button
          onClick={() => {
            setLoading(true);
            loadIntegrations();
          }}
          disabled={loading}
          className="inline-flex items-center justify-center gap-2 bg-eco-ocean hover:bg-cyan-800 text-white rounded-lg px-5 py-2.5 font-medium transition-colors disabled:opacity-50"
        >
          <HiOutlineArrowPath className={`w-5 h-5 ${loading ? 'animate-spin' : ''}`} />
          Refresh
        </button>
      </div>

      {error && (
        <div className="bg-red-50 border border-red-200 text-red-700 rounded-lg p-4 mb-6">
          {error}
        </div>
      )}

      {loading ? (
        <div className="bg-white rounded-xl p-10 text-center text-gray-500 shadow-sm">
          Loading integrations...
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {integrations.map((integration) => {
            const latest = getLatestHistory(integration.id);
            const result = results[integration.id] || (latest ? {
              success: latest.success,
              configured: latest.configured,
              latency: latest.latency_ms,
              message: latest.message,
            } : null);
            const isTesting = testing[integration.id];

            return (
              <div
                key={integration.id}
                className="bg-white p-6 rounded-xl shadow-md border border-gray-100"
              >
                <div className="flex justify-between items-start mb-5">
                  <div className="flex items-center gap-3">
                    <div className="bg-cyan-50 p-3 rounded-lg">
                      {getIcon(integration.id)}
                    </div>
                    <div>
                      <h3 className="text-lg font-semibold text-gray-800">
                        {integration.name}
                      </h3>
                      <p className="text-sm text-gray-500">
                        {integration.provider}
                      </p>
                    </div>
                  </div>

                  {integration.configured ? (
                    <span className="px-3 py-1 rounded-full text-xs font-medium bg-green-50 text-green-700">
                      Configured
                    </span>
                  ) : (
                    <span className="px-3 py-1 rounded-full text-xs font-medium bg-gray-100 text-gray-500">
                      Not Configured
                    </span>
                  )}
                </div>

                <div className="space-y-3 mb-6">
                  <div className="flex justify-between text-sm">
                    <span className="text-gray-500">Provider</span>
                    <span className="text-gray-800 font-medium">
                      {integration.provider}
                    </span>
                  </div>

                  <div className="flex justify-between text-sm">
                    <span className="text-gray-500">API Credentials</span>
                    <span className="text-gray-800">
                      {integration.configured ? 'Stored securely on server' : 'Not available'}
                    </span>
                  </div>

                  <div className="flex justify-between text-sm">
                    <span className="text-gray-500">Connection</span>
                    <span className="flex items-center gap-1">
                      {result ? (
                        result.success ? (
                          <>
                            <HiOutlineCheckCircle className="w-4 h-4 text-green-500" />
                            <span className="text-green-600 font-medium">Connected</span>
                          </>
                        ) : (
                          <>
                            <HiOutlineXCircle className="w-4 h-4 text-red-500" />
                            <span className="text-red-600 font-medium">Failed</span>
                          </>
                        )
                      ) : (
                        <span className="text-gray-500">Not tested</span>
                      )}
                    </span>
                  </div>

                  <div className="flex justify-between text-sm gap-3">
                    <span className="text-gray-500">Last Tested</span>
                    <span className="text-gray-800 text-right">
                      {formatDate(latest?.tested_at)}
                    </span>
                  </div>

                  {result?.latency !== undefined && result?.latency !== null && (
                    <div className="flex justify-between text-sm">
                      <span className="text-gray-500">Response Time</span>
                      <span className="text-gray-800">{result.latency} ms</span>
                    </div>
                  )}
                </div>

                {result?.message && (
                  <div className={`rounded-lg p-3 text-sm mb-5 ${
                    result.success
                      ? 'bg-green-50 text-green-700'
                      : 'bg-red-50 text-red-700'
                  }`}>
                    {result.message}
                  </div>
                )}

                <div className="pt-4 border-t border-gray-100 flex justify-end">
                  <button
                    onClick={() => handleTest(integration.id)}
                    disabled={!integration.configured || isTesting}
                    className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-eco-ocean bg-cyan-50 rounded-md hover:bg-cyan-100 disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    <HiOutlineArrowPath className={`w-4 h-4 ${isTesting ? 'animate-spin' : ''}`} />
                    {isTesting ? 'Testing...' : 'Test Connection'}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {!loading && integrations.length === 0 && !error && (
        <div className="bg-white rounded-xl p-8 text-center text-gray-500 shadow-sm">
          No integrations are available.
        </div>
      )}

      {!loading && (
        <div className="mt-8 bg-white rounded-xl shadow-md border border-gray-100 overflow-hidden">
          <div className="p-5 border-b border-gray-100">
            <h2 className="text-lg font-semibold text-gray-800">
              Connection History
            </h2>
            <p className="text-sm text-gray-500 mt-1">
              Recent integration connection tests and their results.
            </p>
          </div>

          {history.length === 0 ? (
            <div className="p-8 text-center text-gray-500">
              No connection history available. Test an integration to create the first record.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm text-left">
                <thead className="bg-gray-50 text-gray-500">
                  <tr>
                    <th className="px-5 py-3 font-medium">Provider</th>
                    <th className="px-5 py-3 font-medium">Status</th>
                    <th className="px-5 py-3 font-medium">Response Time</th>
                    <th className="px-5 py-3 font-medium">Tested At</th>
                    <th className="px-5 py-3 font-medium">Message</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {history.map((item) => (
                    <tr key={item.id} className="hover:bg-gray-50">
                      <td className="px-5 py-4 font-medium text-gray-800">
                        {item.provider === 'openweather' ? 'OpenWeather' : 'Google Gemini'}
                      </td>
                      <td className="px-5 py-4">
                        {item.success ? (
                          <span className="inline-flex items-center gap-1 text-green-600 font-medium">
                            <HiOutlineCheckCircle className="w-4 h-4" />
                            Success
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 text-red-600 font-medium">
                            <HiOutlineXCircle className="w-4 h-4" />
                            Failed
                          </span>
                        )}
                      </td>
                      <td className="px-5 py-4 text-gray-700">
                        {item.latency_ms !== null && item.latency_ms !== undefined
                          ? `${item.latency_ms} ms`
                          : 'N/A'}
                      </td>
                      <td className="px-5 py-4 text-gray-700 whitespace-nowrap">
                        {formatDate(item.tested_at)}
                      </td>
                      <td className="px-5 py-4 text-gray-600 min-w-48">
                        {item.message || 'No message'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      <div className="mt-6 bg-cyan-50 border border-cyan-100 rounded-xl p-4">
        <p className="text-sm text-cyan-900">
          <strong>Security:</strong> API credentials are stored in the backend environment.
          Secret keys are never displayed or sent to the frontend.
        </p>
      </div>
    </div>
  );
};

export default IntegrationsPage;
