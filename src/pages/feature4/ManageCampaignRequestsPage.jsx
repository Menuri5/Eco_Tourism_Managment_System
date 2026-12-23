import React, { useEffect, useMemo, useState } from 'react';
import { HiArrowPath, HiCheckCircle, HiXCircle, HiClipboardDocumentList } from 'react-icons/hi2';
import { apiRequest } from '../../api/api';

const statusStyles = {
  pending: 'bg-amber-100 text-amber-700',
  approved: 'bg-green-100 text-green-700',
  rejected: 'bg-red-100 text-red-700',
};

export default function ManageCampaignRequestsPage() {
  const [volunteerRequests, setVolunteerRequests] = useState([]);
  const [donationRequests, setDonationRequests] = useState([]);
  const [typeFilter, setTypeFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [updatingId, setUpdatingId] = useState(null);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const loadRequests = async () => {
    try {
      setLoading(true);
      setError('');
      const result = await apiRequest('/campaign-requests/admin');

      setVolunteerRequests(
        Array.isArray(result.volunteer_requests) ? result.volunteer_requests : []
      );
      setDonationRequests(
        Array.isArray(result.donation_requests) ? result.donation_requests : []
      );
    } catch (err) {
      setError(err.message || 'Failed to load requests.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadRequests();
  }, []);

  const allRequests = useMemo(() => {
    const volunteers = volunteerRequests.map((request) => ({
      ...request,
      requestType: 'volunteer',
    }));

    const donations = donationRequests.map((request) => ({
      ...request,
      requestType: 'donation',
    }));

    return [...volunteers, ...donations].sort(
      (a, b) => new Date(b.created_at) - new Date(a.created_at)
    );
  }, [volunteerRequests, donationRequests]);

  const filteredRequests = allRequests.filter((request) => {
    const matchesType =
      typeFilter === 'all' || request.requestType === typeFilter;

    const matchesStatus =
      statusFilter === 'all' || request.status === statusFilter;

    const searchText = [
      request.full_name,
      request.email,
      request.phone,
      request.campaigns?.title,
    ].join(' ').toLowerCase();

    return matchesType && matchesStatus && searchText.includes(search.toLowerCase());
  });

  const updateStatus = async (request, status) => {
    const action = status === 'approved' ? 'approve' : 'reject';

    if (!window.confirm(`Are you sure you want to ${action} this request?`)) {
      return;
    }

    try {
      setUpdatingId(`${request.requestType}-${request.id}`);
      setError('');
      setSuccess('');

      await apiRequest(`/campaign-requests/admin/${request.id}/status`, {
        method: 'PATCH',
        body: {
          type: request.requestType,
          status,
        },
      });

      setSuccess(`Request successfully ${status}.`);
      await loadRequests();
    } catch (err) {
      setError(err.message || 'Failed to update request status.');
    } finally {
      setUpdatingId(null);
    }
  };

  const formatDate = (value) => {
    if (!value) return '—';
    const date = new Date(value);
    return Number.isNaN(date.getTime()) ? '—' : date.toLocaleString();
  };

  const pendingCount = allRequests.filter((r) => r.status === 'pending').length;
  const approvedCount = allRequests.filter((r) => r.status === 'approved').length;
  const rejectedCount = allRequests.filter((r) => r.status === 'rejected').length;

  return (
    <div className="min-h-screen bg-gray-50 p-4 sm:p-6 lg:p-8">
      <div className="mx-auto max-w-7xl space-y-6">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="text-sm font-semibold uppercase tracking-wider text-eco-forest">
              Campaign Management
            </p>
            <h1 className="mt-1 text-2xl font-bold text-gray-900 sm:text-3xl">
              Campaign Requests
            </h1>
            <p className="mt-2 text-sm text-gray-500">
              Review volunteer registrations and donation requests.
            </p>
          </div>

          <button
            onClick={loadRequests}
            disabled={loading}
            className="inline-flex items-center justify-center gap-2 rounded-xl border border-gray-200 bg-white px-4 py-2.5 text-sm font-semibold text-gray-700 hover:bg-gray-100 disabled:opacity-50"
          >
            <HiArrowPath className={loading ? 'animate-spin' : ''} />
            Refresh
          </button>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div className="rounded-2xl border border-gray-100 bg-white p-5 shadow-sm">
            <p className="text-sm text-gray-500">Pending Requests</p>
            <p className="mt-2 text-3xl font-bold text-amber-600">{pendingCount}</p>
          </div>
          <div className="rounded-2xl border border-gray-100 bg-white p-5 shadow-sm">
            <p className="text-sm text-gray-500">Approved Requests</p>
            <p className="mt-2 text-3xl font-bold text-green-600">{approvedCount}</p>
          </div>
          <div className="rounded-2xl border border-gray-100 bg-white p-5 shadow-sm">
            <p className="text-sm text-gray-500">Rejected Requests</p>
            <p className="mt-2 text-3xl font-bold text-red-600">{rejectedCount}</p>
          </div>
        </div>

        {error && (
          <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
            {error}
          </div>
        )}

        {success && (
          <div className="rounded-xl border border-green-200 bg-green-50 p-4 text-sm text-green-700">
            {success}
          </div>
        )}

        <div className="flex flex-col gap-3 rounded-2xl border border-gray-100 bg-white p-4 shadow-sm sm:flex-row">
          <input
            type="text"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search name, email or campaign..."
            className="min-w-0 flex-1 rounded-xl border border-gray-200 px-4 py-2.5 text-sm outline-none focus:border-green-600"
          />

          <select
            value={typeFilter}
            onChange={(event) => setTypeFilter(event.target.value)}
            className="rounded-xl border border-gray-200 px-4 py-2.5 text-sm outline-none focus:border-green-600"
          >
            <option value="all">All Request Types</option>
            <option value="volunteer">Volunteer</option>
            <option value="donation">Donation</option>
          </select>

          <select
            value={statusFilter}
            onChange={(event) => setStatusFilter(event.target.value)}
            className="rounded-xl border border-gray-200 px-4 py-2.5 text-sm outline-none focus:border-green-600"
          >
            <option value="all">All Statuses</option>
            <option value="pending">Pending</option>
            <option value="approved">Approved</option>
            <option value="rejected">Rejected</option>
          </select>
        </div>

        {loading ? (
          <div className="rounded-2xl bg-white p-12 text-center text-gray-500 shadow-sm">
            Loading campaign requests...
          </div>
        ) : filteredRequests.length === 0 ? (
          <div className="rounded-2xl border border-gray-100 bg-white p-12 text-center shadow-sm">
            <HiClipboardDocumentList className="mx-auto h-12 w-12 text-gray-300" />
            <h2 className="mt-3 font-semibold text-gray-800">No requests found</h2>
            <p className="mt-1 text-sm text-gray-500">
              No requests match the selected filters.
            </p>
          </div>
        ) : (
          <div className="space-y-4">
            {filteredRequests.map((request) => {
              const requestKey = `${request.requestType}-${request.id}`;
              const isUpdating = updatingId === requestKey;

              return (
                <div
                  key={requestKey}
                  className="rounded-2xl border border-gray-100 bg-white p-5 shadow-sm"
                >
                  <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <h2 className="text-lg font-bold text-gray-900">
                          {request.full_name || 'Unknown user'}
                        </h2>
                        <span className="rounded-full bg-green-50 px-3 py-1 text-xs font-semibold capitalize text-green-700">
                          {request.requestType}
                        </span>
                        <span className={`rounded-full px-3 py-1 text-xs font-semibold capitalize ${statusStyles[request.status] || 'bg-gray-100 text-gray-600'}`}>
                          {request.status || 'unknown'}
                        </span>
                      </div>

                      <p className="mt-2 text-sm text-gray-600">
                        {request.email || 'No email'} {request.phone ? `• ${request.phone}` : ''}
                      </p>

                      <div className="mt-4 grid grid-cols-1 gap-3 text-sm sm:grid-cols-2">
                        <div>
                          <span className="text-gray-400">Campaign</span>
                          <p className="mt-1 font-medium text-gray-800">
                            {request.campaigns?.title || 'General Beach Clean'}
                          </p>
                        </div>

                        <div>
                          <span className="text-gray-400">Submitted</span>
                          <p className="mt-1 font-medium text-gray-800">
                            {formatDate(request.created_at)}
                          </p>
                        </div>

                        <div>
                          <span className="text-gray-400">
                            {request.requestType === 'volunteer' ? 'Participants' : 'Requested Amount'}
                          </span>
                          <p className="mt-1 font-semibold text-gray-800">
                            {request.requestType === 'volunteer'
                              ? request.participants || 1
                              : `LKR ${Number(request.amount || 0).toLocaleString()}`}
                          </p>
                        </div>

                        {request.message && (
                          <div>
                            <span className="text-gray-400">Message</span>
                            <p className="mt-1 whitespace-pre-wrap text-gray-700">
                              {request.message}
                            </p>
                          </div>
                        )}
                      </div>
                    </div>

                    {request.status === 'pending' && (
                      <div className="flex shrink-0 gap-2 lg:flex-col">
                        <button
                          onClick={() => updateStatus(request, 'approved')}
                          disabled={isUpdating}
                          className="inline-flex items-center justify-center gap-2 rounded-xl bg-green-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-green-700 disabled:opacity-50"
                        >
                          <HiCheckCircle className="h-5 w-5" />
                          Approve
                        </button>
                        <button
                          onClick={() => updateStatus(request, 'rejected')}
                          disabled={isUpdating}
                          className="inline-flex items-center justify-center gap-2 rounded-xl bg-red-50 px-4 py-2.5 text-sm font-semibold text-red-700 hover:bg-red-100 disabled:opacity-50"
                        >
                          <HiXCircle className="h-5 w-5" />
                          Reject
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}

        <p className="text-center text-xs text-gray-400">
          Donation requests are pledges only. They do not confirm or process payments.
        </p>
      </div>
    </div>
  );
}
