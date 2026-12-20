import React, { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  applyActionCode,
  verifyPasswordResetCode,
  confirmPasswordReset,
} from 'firebase/auth';
import { Lock, CheckCircle2, AlertCircle, Loader2 } from 'lucide-react';
import { auth } from '../lib/firebase';

export const ResetPasswordPage: React.FC = () => {
  const [searchParams] = useSearchParams();
  const mode = searchParams.get('mode');
  const oobCode = searchParams.get('oobCode');

  const [status, setStatus] = useState<'loading' | 'ready' | 'done' | 'error'>('loading');
  const [email, setEmail] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPass, setConfirmPass] = useState('');
  const [message, setMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!auth || !oobCode || !mode) {
      setStatus('error');
      setMessage('Invalid or incomplete verification / password reset link.');
      return;
    }

    if (mode === 'verifyEmail') {
      applyActionCode(auth, oobCode)
        .then(() => {
          setStatus('done');
          setMessage('Your email address has been verified successfully!');
        })
        .catch((err) => {
          setStatus('error');
          setMessage(err instanceof Error ? err.message : 'Verification link is invalid or expired.');
        });
      return;
    }

    if (mode === 'resetPassword') {
      verifyPasswordResetCode(auth, oobCode)
        .then((userEmail) => {
          setEmail(userEmail);
          setStatus('ready');
        })
        .catch((err) => {
          setStatus('error');
          setMessage(err instanceof Error ? err.message : 'Reset link is invalid or expired.');
        });
      return;
    }

    setStatus('error');
    setMessage('Unsupported action link mode.');
  }, [mode, oobCode]);

  const handleReset = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!auth || !oobCode) return;
    if (newPassword.length < 8) {
      setMessage('Password must be at least 8 characters long.');
      return;
    }
    if (newPassword !== confirmPass) {
      setMessage('Passwords do not match.');
      return;
    }
    setSubmitting(true);
    try {
      await confirmPasswordReset(auth, oobCode, newPassword);
      setStatus('done');
      setMessage('Your password has been updated. You can now sign in with your new password.');
    } catch (err) {
      setMessage(err instanceof Error ? err.message : 'Failed to reset password.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="flex min-h-[75vh] items-center justify-center bg-steel-50 px-4 py-12">
      <div className="w-full max-w-md rounded-2xl border border-steel-200 bg-white p-8 shadow-industrial">
        {status === 'loading' && (
          <div className="py-10 text-center">
            <Loader2 className="mx-auto h-8 w-8 animate-spin text-alloy-orange" />
            <p className="mt-3 text-sm text-steel-600">Validating secure link...</p>
          </div>
        )}

        {status === 'done' && (
          <div className="py-6 text-center">
            <CheckCircle2 className="mx-auto h-12 w-12 text-emerald-600" />
            <h1 className="mt-4 font-display text-2xl font-bold text-navy-900">Success</h1>
            <p className="mt-2 text-sm text-steel-600">{message}</p>
            <div className="mt-6 flex justify-center gap-3">
              <Link to="/dashboard" className="btn-outline">
                Dashboard
              </Link>
              <Link to="/login" className="btn-primary">
                Sign In
              </Link>
            </div>
          </div>
        )}

        {status === 'error' && (
          <div className="py-6 text-center">
            <AlertCircle className="mx-auto h-12 w-12 text-red-500" />
            <h1 className="mt-4 font-display text-2xl font-bold text-navy-900">Link Error</h1>
            <p className="mt-2 text-sm text-steel-600">{message}</p>
            <Link to="/forgot-password" className="btn-primary mt-6">
              Request New Link
            </Link>
          </div>
        )}

        {status === 'ready' && (
          <>
            <h1 className="font-display text-2xl font-bold text-navy-900">Reset Password</h1>
            <p className="mt-1 text-sm text-steel-500">
              Setting a new password for <strong>{email}</strong>
            </p>
            {message && (
              <div className="mt-4 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">
                {message}
              </div>
            )}
            <form onSubmit={handleReset} className="mt-5 space-y-4">
              <div>
                <label className="label-field">New Password</label>
                <div className="relative">
                  <Lock className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-steel-400" />
                  <input
                    required
                    type="password"
                    minLength={8}
                    className="input-field pl-9"
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                  />
                </div>
              </div>
              <div>
                <label className="label-field">Confirm New Password</label>
                <div className="relative">
                  <Lock className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-steel-400" />
                  <input
                    required
                    type="password"
                    minLength={8}
                    className="input-field pl-9"
                    value={confirmPass}
                    onChange={(e) => setConfirmPass(e.target.value)}
                  />
                </div>
              </div>
              <button type="submit" disabled={submitting} className="btn-primary w-full py-3">
                {submitting ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
                Update Password
              </button>
            </form>
          </>
        )}
      </div>
    </div>
  );
};
