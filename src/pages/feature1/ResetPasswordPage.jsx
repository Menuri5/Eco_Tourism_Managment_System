import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { HiOutlineKey } from 'react-icons/hi2';
import { apiRequest } from '../../api/api';

// Supabase email link: /reset-password#access_token=...&type=recovery
const getRecoveryToken = () => {
  const params = new URLSearchParams(window.location.hash.replace(/^#/, ''));
  return params.get('access_token');
};

export default function ResetPasswordPage() {
  const [token] = useState(getRecoveryToken);
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (password !== confirm) return setError('Passwords do not match');
    if (password.length < 8 || !/[A-Za-z]/.test(password) || !/\d/.test(password)) {
      return setError('Password must be at least 8 characters with letters and numbers');
    }
    setLoading(true);
    try {
      await apiRequest('/auth/reset-password', {
        method: 'POST', body: { password }, token,
      });
      navigate('/login', { state: { message: 'Password updated. Please log in.' } });
    } catch (err) {
      setError(err.message);
      setLoading(false);
    }
  };

  const inputClass =
    'appearance-none block w-full px-3 py-3 border border-gray-300 rounded-md shadow-sm placeholder-gray-400 focus:outline-none focus:ring-eco-ocean focus:border-eco-ocean sm:text-sm';

  return (
    <div className="min-h-screen bg-gradient-to-b from-[#FFF3DF] via-[#FFFAF0] to-[#EAF4DE] flex flex-col justify-center py-12 sm:px-6 lg:px-8">
      <div className="sm:mx-auto sm:w-full sm:max-w-md">
        <div className="bg-white py-10 px-4 shadow sm:rounded-2xl sm:px-10 border border-gray-100 text-center">
          <div className="mx-auto flex items-center justify-center h-16 w-16 rounded-full bg-cyan-50 mb-6">
            <HiOutlineKey className="h-8 w-8 text-eco-ocean" />
          </div>
          <h2 className="text-2xl font-bold text-gray-900 mb-2">Set a new password</h2>

          {!token ? (
            <div className="mt-6 bg-red-50 border border-red-200 text-red-600 px-4 py-3 rounded-md text-sm">
              This reset link is invalid or has expired.{' '}
              <Link to="/forgot-password" className="underline font-medium">Request a new one</Link>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-6 mt-6">
              {error && (
                <div className="bg-red-50 border border-red-200 text-red-600 px-4 py-3 rounded-md text-sm">{error}</div>
              )}
              <input type="password" required placeholder="New password" value={password}
                onChange={(e) => setPassword(e.target.value)} className={inputClass} />
              <input type="password" required placeholder="Confirm new password" value={confirm}
                onChange={(e) => setConfirm(e.target.value)} className={inputClass} />
              <button type="submit" disabled={loading}
                className="w-full flex justify-center py-3 px-4 rounded-lg shadow-sm text-sm font-medium text-white bg-eco-ocean hover:bg-cyan-800 transition-colors disabled:opacity-70">
                {loading ? 'Updating...' : 'Update password'}
              </button>
            </form>
          )}

          <div className="mt-8 text-sm">
            <Link to="/login" className="font-medium text-gray-600 hover:text-gray-900">&larr; Back to login</Link>
          </div>
        </div>
      </div>
    </div>
  );
}