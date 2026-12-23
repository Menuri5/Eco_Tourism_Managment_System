import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { apiRequest } from '../../api/api';
import {
  HiOutlineClipboardDocumentList,
  HiOutlineHeart,
  HiOutlineUserGroup,
  HiOutlineArrowPath,
} from 'react-icons/hi2';

export default function MyRequestsPage() {
  const [requests, setRequests] = useState({
    volunteer_requests: [],
    donation_requests: [],
  });
  const [activeTab, setActiveTab] = useState('volunteer');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadRequests = async () => {
    setLoading(true);
    setError('');

    try {
      const data = await apiRequest('/campaign-requests/mine');
      setRequests({
        volunteer_requests: data.volunteer_requests || [],
        donation_requests: data.donation_requests || [],
      });
    } catch (err) {
      setError(err.message || 'Unable to load your requests.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadRequests();
  }, []);

  const currentRequests =
    activeTab === 'volunteer'
      ? requests.volunteer_requests
      : requests.donation_requests;

  const statusStyle = {
    pending: 'bg-amber-100 text-amber-800',
    approved: 'bg-green-100 text-green-800',
    rejected: 'bg-red-100 text-red-800',
  };

  const formatDate = (date) =>
    date
      ? new Date(date).toLocaleDateString('en-GB', {
          day: '2-digit',
          month: 'short',
          year: 'numeric',
        })
      : 'N/A';

  return (
    <div className="max-w-6xl mx-auto py-8">
      <div className="rounded-2xl bg-[#14260F] p-8 md:p-10 text-white mb-8">
        <div className="flex items-center gap-3 mb-4">
          <HiOutlineClipboardDocumentList className="w-9 h-9 text-green-300" />
          <span className="text-sm font-semibold uppercase tracking-wider text-green-200">
            Your Activity
          </span>
        </div>
        <h1 className="text-3xl md:text-4xl font-bold mb-3">My Requests</h1>
        <p className="text-green-100 max-w-2xl">
          View your volunteer registrations and donation requests and track their status.
        </p>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
        <div className="flex gap-2">
          <button
            onClick={() => setActiveTab('volunteer')}
            className={`px-5 py-3 rounded-lg font-semibold flex items-center gap-2 ${
              activeTab === 'volunteer'
                ? 'bg-[#14260F] text-white'
                : 'bg-white text-gray-600 border border-gray-200'
            }`}
          >
            <HiOutlineUserGroup className="w-5 h-5" />
            Volunteer ({requests.volunteer_requests.length})
          </button>
          <button
            onClick={() => setActiveTab('donation')}
            className={`px-5 py-3 rounded-lg font-semibold flex items-center gap-2 ${
              activeTab === 'donation'
                ? 'bg-[#14260F] text-white'
                : 'bg-white text-gray-600 border border-gray-200'
            }`}
          >
            <HiOutlineHeart className="w-5 h-5" />
            Donations ({requests.donation_requests.length})
          </button>
        </div>

        <button
          onClick={loadRequests}
          disabled={loading}
          className="px-4 py-2 rounded-lg border border-gray-200 bg-white text-gray-700 hover:bg-gray-50 flex items-center gap-2 disabled:opacity-50"
        >
          <HiOutlineArrowPath className="w-5 h-5" />
          Refresh
        </button>
      </div>

      {error && (
        <div className="mb-5 rounded-lg bg-red-50 border border-red-200 p-4 text-red-700">
          {error}
        </div>
      )}

      {loading ? (
        <div className="bg-white rounded-xl p-12 text-center text-gray-500">
          Loading your requests...
        </div>
      ) : currentRequests.length === 0 ? (
        <div className="bg-white rounded-2xl border border-gray-100 p-12 text-center">
          {activeTab === 'volunteer' ? (
            <HiOutlineUserGroup className="w-12 h-12 text-gray-300 mx-auto mb-4" />
          ) : (
            <HiOutlineHeart className="w-12 h-12 text-gray-300 mx-auto mb-4" />
          )}
          <h2 className="text-xl font-bold text-gray-800 mb-2">
            No {activeTab === 'volunteer' ? 'volunteer' : 'donation'} requests yet
          </h2>
          <p className="text-gray-500 mb-6">
            Your submitted requests will appear here.
          </p>
          <Link
            to={activeTab === 'volunteer' ? '/volunteer-registration' : '/donation-request'}
            className="inline-block rounded-lg bg-[#14260F] text-white px-6 py-3 font-semibold hover:bg-green-900"
          >
            {activeTab === 'volunteer' ? 'Register as Volunteer' : 'Make a Donation Request'}
          </Link>
        </div>
      ) : (
        <div className="space-y-4">
          {currentRequests.map((request) => (
            <div
              key={request.id}
              className="bg-white rounded-xl border border-gray-100 shadow-sm p-6"
            >
              <div className="flex flex-wrap justify-between items-start gap-3 mb-4">
                <div>
                  <h3 className="text-lg font-bold text-gray-800">
                    {request.campaigns?.title ||
                      (activeTab === 'volunteer' ? 'Beach Clean Volunteer Activity' : 'Conservation Donation')}
                  </h3>
                  <p className="text-sm text-gray-500 mt-1">
                    Request #{request.id} · Submitted {formatDate(request.created_at)}
                  </p>
                </div>
                <span
                  className={`px-3 py-1 rounded-full text-xs font-semibold capitalize ${
                    statusStyle[request.status] || 'bg-gray-100 text-gray-700'
                  }`}
                >
                  {request.status || 'pending'}
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
                <div>
                  <span className="text-gray-500">Name</span>
                  <p className="font-medium text-gray-800">{request.full_name}</p>
                </div>
                <div>
                  <span className="text-gray-500">Email</span>
                  <p className="font-medium text-gray-800">{request.email}</p>
                </div>

                {activeTab === 'volunteer' ? (
                  <div>
                    <span className="text-gray-500">Participants</span>
                    <p className="font-medium text-gray-800">{request.participants}</p>
                  </div>
                ) : (
                  <div>
                    <span className="text-gray-500">Requested Amount</span>
                    <p className="font-medium text-gray-800">
                      LKR {Number(request.amount).toLocaleString('en-LK', {
                        minimumFractionDigits: 2,
                      })}
                    </p>
                  </div>
                )}

                {request.phone && (
                  <div>
                    <span className="text-gray-500">Phone</span>
                    <p className="font-medium text-gray-800">{request.phone}</p>
                  </div>
                )}
              </div>

              {request.message && (
                <div className="mt-4 pt-4 border-t border-gray-100">
                  <span className="text-gray-500 text-sm">Message</span>
                  <p className="text-gray-700 mt-1">{request.message}</p>
                </div>
              )}

              {activeTab === 'donation' && (
                <p className="mt-4 text-xs text-amber-700">
                  This is a donation request only, not a payment confirmation.
                </p>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
