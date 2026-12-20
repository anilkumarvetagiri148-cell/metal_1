import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { Mail, ArrowLeft, Loader2, CheckCircle2 } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { useToast } from '../contexts/ToastContext';

export const ForgotPasswordPage: React.FC = () => {
  const { sendPasswordReset, isConfigured } = useAuth();
  const toast = useToast();

  const [email, setEmail] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [sent, setSent] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    if (!isConfigured) {
      setErrorMsg('Firebase Authentication is not configured in .env yet.');
      return;
    }

    setSubmitting(true);
    try {
      await sendPasswordReset(email);
      setSent(true);
      toast.success('Reset link sent', `Check ${email} for password reset instructions.`);
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message.replace('Firebase: ', '') : 'Failed to send reset link.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="flex min-h-[75vh] items-center justify-center bg-steel-50 px-4 py-12">
      <div className="w-full max-w-md rounded-2xl border border-steel-200 bg-white p-8 shadow-industrial">
        <Link
          to="/login"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-steel-500 hover:text-navy-900"
        >
          <ArrowLeft className="h-3.5 w-3.5" /> Back to Sign In
        </Link>

        <h1 className="mt-4 font-display text-2xl font-bold text-navy-900">Forgot Password</h1>
        <p className="mt-1.5 text-sm text-steel-500">
          Enter your registered email address and we will send a secure password reset link.
        </p>

        {sent ? (
          <div className="mt-6 rounded-xl border border-emerald-200 bg-emerald-50 p-5 text-center">
            <CheckCircle2 className="mx-auto h-9 w-9 text-emerald-600" />
            <p className="mt-3 text-sm font-semibold text-emerald-900">Reset email dispatched!</p>
            <p className="mt-1 text-xs text-emerald-800">
              Follow the link sent to <strong>{email}</strong> to choose a new password.
            </p>
            <Link to="/login" className="btn-primary mt-5 w-full">
              Return to Sign In
            </Link>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="mt-6 space-y-4">
            {errorMsg && (
              <div className="rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs text-red-700">
                {errorMsg}
              </div>
            )}
            <div>
              <label className="label-field">Email Address</label>
              <div className="relative">
                <Mail className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-steel-400" />
                <input
                  required
                  type="email"
                  className="input-field pl-9"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@company.com"
                />
              </div>
            </div>
            <button type="submit" disabled={submitting} className="btn-primary w-full py-3">
              {submitting ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
              Send Reset Link
            </button>
          </form>
        )}
      </div>
    </div>
  );
};
