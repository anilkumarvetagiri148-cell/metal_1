import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ShieldCheck, Lock, Mail, Loader2, AlertTriangle } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { useToast } from '../contexts/ToastContext';
import { Logo } from '../components/Logo';

export const AdminLoginPage: React.FC = () => {
  const { loginWithEmail, logout, isConfigured } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');

    if (!isConfigured) {
      setErrorMsg(
        'Firebase is not configured. Add your project keys to .env and configure an admin user custom claim.'
      );
      return;
    }

    setSubmitting(true);
    try {
      const user = await loginWithEmail(email, password);
      if (!user) {
        setErrorMsg('Administrator login requires Firebase Authentication configured in .env.');
        return;
      }
      const token = await user.getIdTokenResult(true);
      if (token.claims.admin !== true) {
        await logout();
        setErrorMsg(
          'Access denied. This account does not have administrator privileges.'
        );
        return;
      }
      toast.success('Administrator authenticated');
      navigate('/admin', { replace: true });
    } catch (err) {
      setErrorMsg(
        err instanceof Error
          ? err.message.replace('Firebase: ', '')
          : 'Invalid administrator credentials.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <main className="flex min-h-screen items-center justify-center bg-navy-950 px-4 py-12 text-white">
      <div className="w-full max-w-md rounded-2xl border border-white/10 bg-navy-900 p-8 shadow-industrial">
        <div className="flex justify-center">
          <Logo variant="light" />
        </div>

        <div className="mt-6 flex items-center justify-center gap-2 rounded-full border border-alloy-orange/30 bg-alloy-orange/15 px-3 py-1 text-xs font-semibold uppercase tracking-wider text-alloy-glow">
          <ShieldCheck className="h-3.5 w-3.5" />
          Restricted Admin Portal
        </div>

        <h1 className="mt-4 text-center font-display text-2xl font-bold">Administrator Sign In</h1>
        <p className="mt-1 text-center text-xs text-steel-400">
          Authorized personnel only. Verified via Firebase custom role claims.
        </p>

        {!isConfigured && (
          <div className="mt-4 flex items-start gap-2 rounded-lg border border-amber-400/30 bg-amber-500/10 p-3 text-xs text-amber-200">
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-400" />
            <span>Configure Firebase keys in .env to enable live admin authentication.</span>
          </div>
        )}

        {errorMsg && (
          <div className="mt-4 rounded-lg border border-red-400/40 bg-red-500/15 px-3.5 py-2.5 text-xs text-red-200">
            {errorMsg}
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          <div>
            <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-steel-300">
              Admin Email
            </label>
            <div className="relative">
              <Mail className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-steel-400" />
              <input
                required
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="admin@ironpeakmetals.com"
                className="w-full rounded-lg border border-white/15 bg-navy-950 py-2.5 pl-9 pr-3 text-sm text-white placeholder:text-steel-500 focus:border-alloy-orange focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-steel-300">
              Password
            </label>
            <div className="relative">
              <Lock className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-steel-400" />
              <input
                required
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter admin password"
                className="w-full rounded-lg border border-white/15 bg-navy-950 py-2.5 pl-9 pr-3 text-sm text-white placeholder:text-steel-500 focus:border-alloy-orange focus:outline-none"
              />
            </div>
          </div>

          <button type="submit" disabled={submitting} className="btn-primary w-full py-3">
            {submitting ? <Loader2 className="h-4 w-4 animate-spin" /> : <ShieldCheck className="h-4 w-4" />}
            Access Admin Dashboard
          </button>
        </form>

        <div className="mt-6 text-center text-xs text-steel-400">
          <Link to="/" className="hover:text-alloy-orange">
            ← Return to Storefront
          </Link>
        </div>
      </div>
    </main>
  );
};
