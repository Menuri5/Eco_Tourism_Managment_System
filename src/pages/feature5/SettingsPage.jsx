import React, { useEffect, useState } from 'react';
import { fetchSystemSettings, saveSystemSettings } from '../../api/api';

const defaultSettings = {
  site_name: 'EcoLanka',
  contact_email: 'support@ecolanka.lk',
  tagline: 'Sustainable Tourism in Sri Lanka',
  maintenance_mode: false,
  maintenance_message: 'We are currently upgrading our systems. Please check back later.',
  session_timeout_minutes: 30,
  api_rate_limit_per_minute: 20,
};

const SettingsPage = () => {
  const [settings, setSettings] = useState(defaultSettings);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  useEffect(() => {
    const loadSettings = async () => {
      try {
        setLoading(true);
        setError('');
        const data = await fetchSystemSettings();
        setSettings({ ...defaultSettings, ...data });
      } catch (err) {
        setError(err.message || 'Unable to load system settings.');
      } finally {
        setLoading(false);
      }
    };

    loadSettings();
  }, []);

  const updateField = (field, value) => {
    setSettings((current) => ({
      ...current,
      [field]: value,
    }));
    setSuccess('');
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    setError('');
    setSuccess('');

    try {
      const payload = {
        ...settings,
        session_timeout_minutes: Number(settings.session_timeout_minutes),
        api_rate_limit_per_minute: Number(settings.api_rate_limit_per_minute),
      };

      const response = await saveSystemSettings(payload);
      setSettings({ ...defaultSettings, ...response.settings });
      setSuccess('System settings saved successfully.');
    } catch (err) {
      setError(err.message || 'Unable to save system settings.');
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="p-6 bg-gray-50 min-h-screen">
        <h1 className="text-2xl font-bold text-gray-800 mb-6">System Settings</h1>
        <div className="bg-white p-6 rounded-xl shadow-md text-gray-500">
          Loading system settings...
        </div>
      </div>
    );
  }

  return (
    <div className="p-6 bg-gray-50 min-h-screen">
      <h1 className="text-2xl font-bold text-gray-800 mb-6">System Settings</h1>

      <form onSubmit={handleSave} className="max-w-4xl space-y-6">

        {error && (
          <div role="alert" className="bg-red-50 border border-red-200 text-red-700 p-3 rounded-lg">
            {error}
          </div>
        )}

        {success && (
          <div role="status" className="bg-green-50 border border-green-200 text-green-700 p-3 rounded-lg">
            {success}
          </div>
        )}

        {/* General settings */}
        <div className="bg-white p-6 rounded-xl shadow-md">
          <h2 className="text-lg font-semibold mb-4 text-gray-800 border-b pb-2">
            General
          </h2>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Site Name
              </label>
              <input
                type="text"
                value={settings.site_name}
                onChange={(e) => updateField('site_name', e.target.value)}
                maxLength={100}
                required
                className="w-full border border-gray-300 rounded-md p-2 focus:ring-eco-ocean"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Contact Email
              </label>
              <input
                type="email"
                value={settings.contact_email}
                onChange={(e) => updateField('contact_email', e.target.value)}
                required
                className="w-full border border-gray-300 rounded-md p-2 focus:ring-eco-ocean"
              />
            </div>

            <div className="md:col-span-2">
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Tagline
              </label>
              <input
                type="text"
                value={settings.tagline}
                onChange={(e) => updateField('tagline', e.target.value)}
                maxLength={200}
                className="w-full border border-gray-300 rounded-md p-2 focus:ring-eco-ocean"
              />
            </div>
          </div>
        </div>

        {/* Maintenance settings */}
        <div className="bg-white p-6 rounded-xl shadow-md border-l-4 border-yellow-400">
          <h2 className="text-lg font-semibold mb-4 text-gray-800 border-b pb-2">
            Maintenance
          </h2>

          <div className="flex items-center justify-between mb-4">
            <div>
              <p className="font-medium text-gray-800">Maintenance Mode</p>
              <p className="text-sm text-gray-500">
                Enable maintenance mode for visitors.
              </p>
            </div>

            <button
              type="button"
              role="switch"
              aria-checked={settings.maintenance_mode}
              onClick={() => updateField('maintenance_mode', !settings.maintenance_mode)}
              className={`relative inline-flex h-6 w-11 flex-shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none ${
                settings.maintenance_mode ? 'bg-yellow-500' : 'bg-gray-200'
              }`}
            >
              <span
                className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow ring-0 transition duration-200 ease-in-out ${
                  settings.maintenance_mode ? 'translate-x-5' : 'translate-x-0'
                }`}
              />
            </button>
          </div>

          {settings.maintenance_mode && (
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Maintenance Message
              </label>
              <textarea
                rows="2"
                value={settings.maintenance_message}
                onChange={(e) => updateField('maintenance_message', e.target.value)}
                maxLength={1000}
                className="w-full border border-gray-300 rounded-md p-2 focus:ring-yellow-500"
              />
            </div>
          )}
        </div>

        {/* Security and API settings */}
        <div className="bg-white p-6 rounded-xl shadow-md">
          <h2 className="text-lg font-semibold mb-4 text-gray-800 border-b pb-2">
            Security & API
          </h2>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Session Timeout (mins)
              </label>
              <input
                type="number"
                min="5"
                max="1440"
                value={settings.session_timeout_minutes}
                onChange={(e) => updateField('session_timeout_minutes', e.target.value)}
                required
                className="w-full border border-gray-300 rounded-md p-2 focus:ring-eco-ocean"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                API Rate Limit (req/min)
              </label>
              <input
                type="number"
                min="1"
                max="10000"
                value={settings.api_rate_limit_per_minute}
                onChange={(e) => updateField('api_rate_limit_per_minute', e.target.value)}
                required
                className="w-full border border-gray-300 rounded-md p-2 focus:ring-eco-ocean"
              />
            </div>
          </div>

          <div className="pt-4 mt-2 border-t border-gray-100">
            <p className="text-sm font-medium text-gray-700 mb-1">
              API Credentials
            </p>
            <p className="text-sm text-gray-500">
              External API credentials are managed securely through backend environment
              variables. Secret keys are not displayed on this page.
            </p>
          </div>
        </div>

        {/* Save settings */}
        <div className="flex justify-end">
          <button
            type="submit"
            disabled={saving}
            className="px-8 py-3 bg-eco-ocean hover:bg-cyan-800 disabled:opacity-60 text-white font-medium rounded-lg shadow-sm transition-colors"
          >
            {saving ? 'Saving...' : 'Save Settings'}
          </button>
        </div>
      </form>
    </div>
  );
};

export default SettingsPage;
