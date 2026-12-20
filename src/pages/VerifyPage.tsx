import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { CheckCircle2, Mail, Smartphone, RefreshCw, Loader2 } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { useToast } from '../contexts/ToastContext';

export const VerifyPage: React.FC = () => {
  const { firebaseUser, profile, resendVerificationEmail, refreshVerificationStatus } = useAuth();
  const toast = useToast();
  const [resending, setResending] = useState(false);
  const [checking, setChecking] = useState(false);

  const phoneVerified = Boolean(firebaseUser?.phoneNumber || profile?.phoneVerified);
  const emailVerified = Boolean(firebaseUser?.emailVerified || profile?.emailVerified);

  const handleResendEmail = async () => {
    setResending(true);
    try {
      await resendVerificationEmail();
      toast.success('Verification email sent', 'Check your inbox and spam folder.');
    } catch (err) {
      toast.error(
        'Could not send email',
        err instanceof Error ? err.message.replace('Firebase: ', '') : 'Try again shortly.'
      );
    } finally {
      setResending(false);
    }
  };

  const handleRefresh = async () => {
    setChecking(true);
    try {
      const res = await refreshVerificationStatus();
      if (res.emailVerified && res.phoneVerified) {
        toast.success('All verified!', 'Both your mobile number and email address are verified.');
      } else {
        toast.info('Status refreshed', 'Complete any remaining verification step below.');
      }
    } catch (err) {
      toast.error(
        'Refresh failed',
        err instanceof Error ? err.message : 'Unable to sync verification status.'
      );
    } finally {
      setChecking(false);
    }
  };

  return (
    <div className="mx-auto max-w-2xl px-4 py-16">
      <div className="card-surface p-8">
        <h1 className="font-display text-2xl font-bold text-navy-900">
          Account Verification Center
        </h1>
        <p className="mt-1 text-sm text-steel-500">
          Verify both your mobile number and email address to ensure trusted account recovery and
          order notifications.
        </p>

        <div className="mt-6 space-y-4">
          {/* Mobile */}
          <div
            className={`flex items-start justify-between gap-4 rounded-xl border p-4 ${
              phoneVerified
                ? 'border-emerald-200 bg-emerald-50'
                : 'border-amber-200 bg-amber-50'
            }`}
          >
            <div className="flex items-start gap-3">
              <Smartphone
                className={`mt-0.5 h-5 w-5 ${phoneVerified ? 'text-emerald-600' : 'text-amber-600'}`}
              />
              <div>
                <p className="text-sm font-bold text-navy-900">Registered Mobile Number</p>
                <p className="text-xs text-steel-600">
                  {firebaseUser?.phoneNumber || profile?.phoneNumber || 'Not added yet'}
                </p>
              </div>
            </div>
            {phoneVerified ? (
              <span className="inline-flex items-center gap-1 rounded-full bg-emerald-600 px-2.5 py-1 text-xs font-semibold text-white">
                <CheckCircle2 className="h-3.5 w-3.5" /> Verified
              </span>
            ) : (
              <span className="inline-flex items-center gap-1 rounded-full bg-slate-600 px-2.5 py-1 text-xs font-semibold text-white">
                Saved
              </span>
            )}
          </div>

          {/* Email */}
          <div
            className={`flex flex-wrap items-center justify-between gap-4 rounded-xl border p-4 ${
              emailVerified
                ? 'border-emerald-200 bg-emerald-50'
                : 'border-amber-200 bg-amber-50'
            }`}
          >
            <div className="flex items-start gap-3">
              <Mail
                className={`mt-0.5 h-5 w-5 ${emailVerified ? 'text-emerald-600' : 'text-amber-600'}`}
              />
              <div>
                <p className="text-sm font-bold text-navy-900">Email Address</p>
                <p className="text-xs text-steel-600">
                  {firebaseUser?.email || profile?.email || '—'}
                </p>
              </div>
            </div>
            {emailVerified ? (
              <span className="inline-flex items-center gap-1 rounded-full bg-emerald-600 px-2.5 py-1 text-xs font-semibold text-white">
                <CheckCircle2 className="h-3.5 w-3.5" /> Verified
              </span>
            ) : (
              <button
                type="button"
                onClick={handleResendEmail}
                disabled={resending}
                className="btn-primary py-1.5 text-xs"
              >
                {resending ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : null}
                Resend Verification Link
              </button>
            )}
          </div>
        </div>

        <div className="mt-6 flex flex-wrap justify-between gap-3">
          <button
            type="button"
            onClick={handleRefresh}
            disabled={checking}
            className="btn-outline"
          >
            <RefreshCw className={`h-4 w-4 ${checking ? 'animate-spin' : ''}`} />
            Refresh Status
          </button>
          <Link to="/dashboard" className="btn-navy">
            Go to Dashboard
          </Link>
        </div>
      </div>
    </div>
  );
};
