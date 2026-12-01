/**
 * VerifyEmailPage component for the EcoLanka project.
 * Shown after registering ("check your email") and when the user comes back
 * from the confirmation link in the email (URL hash contains type=signup).
 */
import React, { useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { HiOutlineEnvelopeOpen, HiOutlineCheckCircle } from 'react-icons/hi2';

export default function VerifyEmailPage() {
  const location = useLocation();
  const email = location.state?.email;
  const [verified, setVerified] = useState(false);
  const [linkError, setLinkError] = useState('');

  // Supabase redirects back with #access_token=...&type=signup  (or #error=...&error_description=...)
  useEffect(() => {
    const params = new URLSearchParams(window.location.hash.replace(/^#/, ''));
    if (params.get('error')) {
      setLinkError(params.get('error_description')?.replace(/\+/g, ' ') || 'This link is invalid or has expired.');
    } else if (params.get('type') === 'signup' || params.get('access_token')) {
      setVerified(true);
    }
    // Remove the token from the address bar. We do not use it to log in.
    if (window.location.hash) {
      window.history.replaceState(null, '', window.location.pathname);
    }
  }, []);

  return (
    <div className="min-h-screen bg-gray-50 flex flex-col justify-center py-12 sm:px-6 lg:px-8">
      <div className="sm:mx-auto sm:w-full sm:max-w-md">
        <div className="bg-white py-10 px-4 shadow sm:rounded-2xl sm:px-10 border border-gray-100 text-center">
          {verified ? (
            <>
              <div className="mx-auto flex items-center justify-center h-16 w-16 rounded-full bg-green-50 mb-6">
                <HiOutlineCheckCircle className="h-8 w-8 text-green-600" />
              </div>
              <h2 className="text-2xl font-bold text-gray-900 mb-2">Email verified!</h2>
              <p className="text-sm text-gray-600 mb-8">
                Your account is ready. You can now log in.
              </p>
              <Link
                to="/login"
                state={{ message: 'Email verified successfully! Please log in.' }}
                className="w-full flex justify-center py-3 px-4 rounded-lg shadow-sm text-sm font-medium text-white bg-eco-ocean hover:bg-cyan-800 transition-colors"
              >
                Go to login
              </Link>
            </>
          ) : (
            <>
              <div className="mx-auto flex items-center justify-center h-16 w-16 rounded-full bg-cyan-50 mb-6">
                <HiOutlineEnvelopeOpen className="h-8 w-8 text-eco-ocean" />
              </div>
              <h2 className="text-2xl font-bold text-gray-900 mb-2">Check your email</h2>

              {linkError && (
                <div className="mb-4 bg-red-50 border border-red-200 text-red-600 px-4 py-3 rounded-md text-sm">
                  {linkError}
                </div>
              )}

              <p className="text-sm text-gray-600 mb-2">
                We've sent a verification link to{' '}
                {email ? <strong>{email}</strong> : 'your email address'}.
              </p>
              <p className="text-sm text-gray-600 mb-8">
                Click the link in the email to activate your account. If you can't find it, check your spam folder.
              </p>

              <Link to="/login" className="font-medium text-eco-ocean hover:text-cyan-700 text-sm">
                &larr; Back to login
              </Link>
            </>
          )}
        </div>
      </div>
    </div>
  );
}