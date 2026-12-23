import React, { useEffect, useState } from 'react';
import {
  HiOutlinePencilSquare,
  HiOutlineTrash,
  HiOutlinePlusCircle,
  HiOutlineMagnifyingGlass,
  HiXMark,
  HiShieldCheck,
} from 'react-icons/hi2';
import { apiRequest } from '../../api/api';

const emptyForm = {
  title: '',
  message: '',
  severity: 'info',
  location: '',
  destination_id: '',
  is_active: true,
  starts_at: new Date(Date.now() - new Date().getTimezoneOffset() * 60000)
    .toISOString()
    .slice(0, 16),
  expires_at: '',
};

const toLocalDateTime = (value) => {
  if (!value) return '';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '';
  return new Date(date.getTime() - date.getTimezoneOffset() * 60000)
    .toISOString()
    .slice(0, 16);
};

const severityStyles = {
  info: 'bg-green-100 text-green-700',
  warning: 'bg-amber-100 text-amber-700',
  critical: 'bg-red-100 text-red-700',
};

export default function ManageConservationAlertsPage() {
  const [alerts, setAlerts] = useState([]);
  const [search, setSearch] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(emptyForm);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  const loadAlerts = async () => {
    try {
      setLoading(true);
      setError('');
      const result = await apiRequest('/conservation-alerts/admin');
      setAlerts(Array.isArray(result.data) ? result.data : []);
    } catch (err) {
      setError(err.message || 'Failed to load conservation alerts.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAlerts();
  }, []);

  const showSuccess = (message) => {
    setSuccessMsg(message);
    setTimeout(() => setSuccessMsg(''), 3000);
  };

  const handleAdd = () => {
    setEditingId(null);
    setForm({ ...emptyForm });
    setError('');
    setModalOpen(true);
  };

  const handleEdit = (alert) => {
    setEditingId(alert.id);
    setForm({
      title: alert.title || '',
      message: alert.message || '',
      severity: alert.severity || 'info',
      location: alert.location || '',
      destination_id: alert.destination_id || '',
      is_active: alert.is_active,
      starts_at: toLocalDateTime(alert.starts_at),
      expires_at: toLocalDateTime(alert.expires_at),
    });
    setError('');
    setModalOpen(true);
  };

  const handleChange = (field, value) => {
    setForm((previous) => ({ ...previous, [field]: value }));
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setSaving(true);
    setError('');

    const payload = {
      title: form.title.trim(),
      message: form.message.trim(),
      severity: form.severity,
      location: form.location.trim() || null,
      destination_id: form.destination_id
        ? Number(form.destination_id)
        : null,
      is_active: form.is_active,
      starts_at: form.starts_at
        ? new Date(form.starts_at).toISOString()
        : new Date().toISOString(),
      expires_at: form.expires_at
        ? new Date(form.expires_at).toISOString()
        : null,
    };

    try {
      if (editingId) {
        await apiRequest(`/conservation-alerts/${editingId}`, {
          method: 'PUT',
          body: payload,
        });
        showSuccess('Conservation alert updated successfully!');
      } else {
        await apiRequest('/conservation-alerts', {
          method: 'POST',
          body: payload,
        });
        showSuccess('Conservation alert created successfully!');
      }

      setModalOpen(false);
      setEditingId(null);
      setForm({ ...emptyForm });
      await loadAlerts();
    } catch (err) {
      setError(err.message || 'Failed to save conservation alert.');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (alert) => {
    if (!window.confirm(`Delete "${alert.title}"?`)) return;

    try {
      await apiRequest(`/conservation-alerts/${alert.id}`, {
        method: 'DELETE',
      });
      showSuccess('Conservation alert deleted successfully!');
      await loadAlerts();
    } catch (err) {
      setError(err.message || 'Failed to delete conservation alert.');
    }
  };

  const handleToggleStatus = async (alert) => {
    try {
      const payload = {
        title: alert.title,
        message: alert.message,
        severity: alert.severity,
        location: alert.location || null,
        destination_id: alert.destination_id || null,
        is_active: !alert.is_active,
        starts_at: alert.starts_at,
        expires_at: alert.expires_at,
      };

      await apiRequest(`/conservation-alerts/${alert.id}`, {
        method: 'PUT',
        body: payload,
      });

      showSuccess('Alert status updated successfully!');
      await loadAlerts();
    } catch (err) {
      setError(err.message || 'Failed to update alert status.');
    }
  };

  const filteredAlerts = alerts.filter((alert) =>
    `${alert.title} ${alert.message} ${alert.location || ''}`
      .toLowerCase()
      .includes(search.toLowerCase())
  );

  return (
    <div className="animate-fade-in">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between mb-6 gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-800">
            Manage Conservation Alerts
          </h1>
          <p className="text-sm text-gray-500 mt-1">
            {alerts.length} conservation alerts total
          </p>
        </div>

        <button
          onClick={handleAdd}
          className="flex items-center gap-2 bg-eco-ocean hover:bg-cyan-800 text-white font-medium rounded-lg px-5 py-2.5 transition-colors"
        >
          <HiOutlinePlusCircle className="h-5 w-5" />
          Add New Alert
        </button>
      </div>

      {successMsg && (
        <div className="bg-green-50 border border-green-200 text-green-700 px-4 py-3 rounded-lg mb-4 text-sm">
          {successMsg}
        </div>
      )}

      {error && (
        <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg mb-4 text-sm">
          {error}
        </div>
      )}

      <div className="relative mb-6">
        <HiOutlineMagnifyingGlass className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-gray-400" />
        <input
          type="text"
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          placeholder="Search by title, message, or location..."
          className="w-full pl-10 pr-4 py-2.5 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-eco-ocean text-sm"
        />
      </div>

      <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-gray-50 border-b border-gray-200">
              <tr>
                <th className="text-left px-5 py-3 font-semibold text-gray-600">Alert</th>
                <th className="text-left px-5 py-3 font-semibold text-gray-600">Severity</th>
                <th className="text-left px-5 py-3 font-semibold text-gray-600">Location</th>
                <th className="text-left px-5 py-3 font-semibold text-gray-600">Status</th>
                <th className="text-right px-5 py-3 font-semibold text-gray-600">Actions</th>
              </tr>
            </thead>

            <tbody className="divide-y divide-gray-100">
              {loading ? (
                <tr>
                  <td colSpan={5} className="text-center py-12 text-gray-400">
                    Loading conservation alerts...
                  </td>
                </tr>
              ) : filteredAlerts.length === 0 ? (
                <tr>
                  <td colSpan={5} className="text-center py-12 text-gray-400">
                    No conservation alerts found.
                  </td>
                </tr>
              ) : (
                filteredAlerts.map((alert) => (
                  <tr key={alert.id} className="hover:bg-gray-50 transition-colors">
                    <td className="px-5 py-4 max-w-sm">
                      <p className="font-semibold text-gray-800">{alert.title}</p>
                      <p className="text-gray-500 text-xs mt-1 line-clamp-2">
                        {alert.message}
                      </p>
                    </td>

                    <td className="px-5 py-4">
                      <span className={`inline-block px-2.5 py-1 rounded-full text-xs font-medium ${severityStyles[alert.severity] || severityStyles.info}`}>
                        {alert.severity}
                      </span>
                    </td>

                    <td className="px-5 py-4 text-gray-600">
                      {alert.location || 'All locations'}
                    </td>

                    <td className="px-5 py-4">
                      <button
                        onClick={() => handleToggleStatus(alert)}
                        className={`px-3 py-1 rounded-full text-xs font-medium ${
                          alert.is_active
                            ? 'bg-green-100 text-green-700 hover:bg-green-200'
                            : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                        }`}
                      >
                        {alert.is_active ? 'Active' : 'Inactive'}
                      </button>
                    </td>

                    <td className="px-5 py-4">
                      <div className="flex items-center justify-end gap-2">
                        <button
                          onClick={() => handleEdit(alert)}
                          className="p-2 text-blue-600 hover:bg-blue-50 rounded-lg"
                          title="Edit"
                        >
                          <HiOutlinePencilSquare className="h-5 w-5" />
                        </button>

                        <button
                          onClick={() => handleDelete(alert)}
                          className="p-2 text-red-600 hover:bg-red-50 rounded-lg"
                          title="Delete"
                        >
                          <HiOutlineTrash className="h-5 w-5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="bg-white rounded-xl shadow-xl w-full max-w-2xl max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between px-6 py-4 border-b">
              <div>
                <h2 className="text-xl font-bold text-gray-800">
                  {editingId ? 'Edit Conservation Alert' : 'Add New Conservation Alert'}
                </h2>
                <p className="text-sm text-gray-500 mt-1">
                  Create an environmental alert for tourists.
                </p>
              </div>
              <button
                onClick={() => setModalOpen(false)}
                className="p-2 text-gray-500 hover:bg-gray-100 rounded-lg"
              >
                <HiXMark className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="p-6 space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Alert Title *
                </label>
                <input
                  required
                  value={form.title}
                  onChange={(event) => handleChange('title', event.target.value)}
                  placeholder="Example: High Tide Warning"
                  className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-eco-ocean outline-none"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Alert Message *
                </label>
                <textarea
                  required
                  rows={3}
                  value={form.message}
                  onChange={(event) => handleChange('message', event.target.value)}
                  placeholder="Enter the conservation alert details..."
                  className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-eco-ocean outline-none"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Severity *
                  </label>
                  <select
                    value={form.severity}
                    onChange={(event) => handleChange('severity', event.target.value)}
                    className="w-full border border-gray-300 rounded-lg px-3 py-2 bg-white"
                  >
                    <option value="info">Info</option>
                    <option value="warning">Warning</option>
                    <option value="critical">Critical</option>
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Location
                  </label>
                  <input
                    value={form.location}
                    onChange={(event) => handleChange('location', event.target.value)}
                    placeholder="Example: Mirissa Beach"
                    className="w-full border border-gray-300 rounded-lg px-3 py-2"
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Destination ID (optional)
                </label>
                <input
                  type="number"
                  min="1"
                  value={form.destination_id}
                  onChange={(event) => handleChange('destination_id', event.target.value)}
                  placeholder="Enter destination database ID"
                  className="w-full border border-gray-300 rounded-lg px-3 py-2"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Start Date & Time *
                  </label>
                  <input
                    type="datetime-local"
                    required
                    value={form.starts_at}
                    onChange={(event) => handleChange('starts_at', event.target.value)}
                    className="w-full border border-gray-300 rounded-lg px-3 py-2"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Expiry Date & Time
                  </label>
                  <input
                    type="datetime-local"
                    value={form.expires_at}
                    onChange={(event) => handleChange('expires_at', event.target.value)}
                    className="w-full border border-gray-300 rounded-lg px-3 py-2"
                  />
                </div>
              </div>

              <label className="flex items-center gap-3 p-3 bg-gray-50 rounded-lg cursor-pointer">
                <input
                  type="checkbox"
                  checked={form.is_active}
                  onChange={(event) => handleChange('is_active', event.target.checked)}
                  className="h-4 w-4 accent-cyan-700"
                />
                <span className="text-sm text-gray-700 font-medium">
                  Activate this alert
                </span>
              </label>

              {error && (
                <p className="text-sm text-red-600">{error}</p>
              )}

              <div className="flex justify-end gap-3 pt-3 border-t">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="px-5 py-2.5 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50"
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  disabled={saving}
                  className="px-5 py-2.5 bg-eco-ocean hover:bg-cyan-800 text-white rounded-lg disabled:opacity-60"
                >
                  {saving ? 'Saving...' : editingId ? 'Update Alert' : 'Create Alert'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
