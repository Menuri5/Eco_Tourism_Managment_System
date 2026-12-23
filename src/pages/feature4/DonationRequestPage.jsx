import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { useCampaigns } from '../../context/GlobalDataContext';
import { apiRequest } from '../../api/api';
import { HiOutlineHeart, HiOutlineCurrencyDollar } from 'react-icons/hi2';

export default function DonationRequestPage() {
  const { user } = useAuth();
  const { campaigns = [] } = useCampaigns();

  const [form, setForm] = useState({
    campaign_id: '',
    full_name: user?.name || '',
    email: user?.email || '',
    phone: user?.phone || '',
    amount: '',
    message: '',
  });

  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState('');
  const [error, setError] = useState('');

  const inputClass =
    'w-full rounded-lg border border-gray-300 px-4 py-3 outline-none focus:border-eco-ocean focus:ring-2 focus:ring-eco-ocean/20';

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setSuccess('');
    setError('');

    try {
      await apiRequest('/campaign-requests/donation', {
        method: 'POST',
        body: {
          campaign_id: Number(form.campaign_id),
          full_name: form.full_name,
          email: form.email,
          phone: form.phone,
          amount: Number(form.amount),
          message: form.message,
        },
      });

      setSuccess('Your donation request was submitted successfully. The EcoLanka team will review it.');
      setForm((prev) => ({
        ...prev,
        amount: '',
        message: '',
      }));
    } catch (err) {
      setError(err.message || 'Unable to submit your donation request. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto py-8">
      <div className="rounded-2xl bg-[#14260F] p-8 md:p-10 text-white mb-8">
        <div className="flex items-center gap-3 mb-4">
          <HiOutlineHeart className="w-9 h-9 text-green-300" />
          <span className="text-sm font-semibold uppercase tracking-wider text-green-200">
            Support Conservation
          </span>
        </div>
        <h1 className="text-3xl md:text-4xl font-bold mb-4">
          Make a Donation Request
        </h1>
        <p className="text-green-100 leading-relaxed max-w-2xl">
          Support environmental conservation and community projects across Sri Lanka.
          Submit your donation pledge for review by the EcoLanka team.
        </p>
      </div>

      <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6 md:p-8">
        <div className="flex items-center gap-3 mb-6">
          <HiOutlineCurrencyDollar className="w-7 h-7 text-eco-ocean" />
          <h2 className="text-xl font-bold text-gray-800">Donation Details</h2>
        </div>

        {success && (
          <div className="mb-5 rounded-lg bg-green-50 border border-green-200 p-4 text-green-800">
            {success}
            <p className="mt-2 text-sm">
              Track your request in <Link to="/my-requests" className="font-semibold underline">My Requests</Link>.
            </p>
          </div>
        )}

        {error && (
          <div className="mb-5 rounded-lg bg-red-50 border border-red-200 p-4 text-red-700">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-5">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Select Campaign *
            </label>
            <select
              name="campaign_id"
              value={form.campaign_id}
              onChange={handleChange}
              required
              className={inputClass}
            >
              <option value="">Choose a campaign</option>
              {campaigns.filter((campaign) => Number(campaign.id) > 0).map((campaign) => (
                <option key={campaign.id} value={campaign.id}>
                  {campaign.title || campaign.name || `Campaign ${campaign.id}`}
                </option>
              ))}
            </select>
            {campaigns.length === 0 && (
              <p className="text-xs text-amber-700 mt-1">
                No campaigns are currently available.
              </p>
            )}
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">Full Name *</label>
            <input
              name="full_name"
              value={form.full_name}
              onChange={handleChange}
              required
              minLength={2}
              maxLength={100}
              className={inputClass}
              placeholder="Enter your full name"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">Email Address *</label>
            <input
              type="email"
              name="email"
              value={form.email}
              onChange={handleChange}
              required
              className={inputClass}
              placeholder="Enter your email"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">Phone Number</label>
            <input
              type="tel"
              name="phone"
              value={form.phone}
              onChange={handleChange}
              maxLength={30}
              className={inputClass}
              placeholder="Enter your contact number"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Donation Amount (LKR) *
            </label>
            <input
              type="number"
              name="amount"
              value={form.amount}
              onChange={handleChange}
              min="0.01"
              step="0.01"
              required
              className={inputClass}
              placeholder="Enter amount in LKR"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">Message (Optional)</label>
            <textarea
              name="message"
              value={form.message}
              onChange={handleChange}
              maxLength={1000}
              rows={4}
              className={inputClass}
              placeholder="Add a message about your donation..."
            />
          </div>

          <div className="rounded-lg border border-amber-200 bg-amber-50 p-4 text-sm text-amber-800">
            This form submits a donation request only. No money will be transferred and this is not a payment confirmation.
          </div>

          <button
            type="submit"
            disabled={loading || campaigns.length === 0}
            className="w-full rounded-lg bg-[#14260F] hover:bg-green-900 text-white font-semibold py-3 px-6 transition disabled:opacity-60"
          >
            {loading ? 'Submitting...' : 'Submit Donation Request'}
          </button>
        </form>
      </div>
    </div>
  );
}
