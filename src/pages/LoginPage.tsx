import React, { useState } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { Mail, Smartphone, Lock, Loader2, Eye, EyeOff, ArrowRight, Info } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { useToast } from '../contexts/ToastContext';
import { Logo } from '../components/Logo';

type LoginMode = 'email' | 'phone';

export const LoginPage: React.FC = () => {
  const { loginWithEmail, loginWithPhone, isConfigured } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const location = useLocation();
  const redirectTo = (location.state as { from?: string } | null)?.from || '/dashboard';

  const [mode, setMode] = useState<LoginMode>('email');
  const [email, setEmail] = useState('');
  const [countryCode, setCountryCode] = useState('+91');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');

    setSubmitting(true);
    try {
      if (mode === 'email') {
        await loginWithEmail(email, password);
      } else {
        const cleaned = `${countryCode}${phone.replace(/[^\d]/g, '')}`;
        await loginWithPhone(cleaned, password);
      }
      toast.success('Welcome back!', 'Signed in to your account.');
      navigate(redirectTo, { replace: true });
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Invalid login credentials.';
      setErrorMsg(msg.replace('Firebase: ', ''));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="flex min-h-[82vh] items-center justify-center bg-steel-50 px-4 py-12">
      <div className="grid w-full max-w-4xl overflow-hidden rounded-2xl border border-steel-200 bg-white shadow-industrial md:grid-cols-[1fr_1.15fr]">
        {/* Side Brand Panel */}
        <div className="relative hidden flex-col justify-between bg-navy-950 p-8 text-white md:flex">
          <img
            src="/images/cat-steel.jpg"
            alt=""
            className="absolute inset-0 h-full w-full object-cover opacity-25"
          />
          <div className="relative">
            <Logo variant="light" />
            <h2 className="mt-8 font-display text-3xl font-bold leading-tight">
              Secure Access to Your Metals Account
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-steel-300">
              Sign in with your verified email address or registered mobile number to manage
              orders, track dispatches, and request custom bulk quotations.
            </p>
          </div>
          <div className="relative rounded-xl border border-white/10 bg-navy-900/80 p-4 text-xs text-steel-200">
            <p className="font-semibold text-alloy-orange">Need Administrator Access?</p>
            <p className="mt-1">
              Use the dedicated{' '}
              <Link to="/admin/login" className="underline hover:text-white">
                Admin Login Portal
              </Link>
              .
            </p>
          </div>
        </div>

        {/* Form Panel */}
        <div className="p-6 sm:p-10">
          <h1 className="font-display text-2xl font-bold text-navy-900">Sign In</h1>
          <p className="mt-1 text-sm text-steel-500">
            Choose your preferred login method below.
          </p>

          {/* Tabs */}
          <div className="mt-6 grid grid-cols-2 rounded-xl bg-steel-100 p-1">
            <button
              type="button"
              onClick={() => {
                setMode('email');
                setErrorMsg('');
              }}
              className={`inline-flex items-center justify-center gap-2 rounded-lg py-2 text-xs font-semibold transition ${
                mode === 'email'
                  ? 'bg-white text-navy-900 shadow-sm'
                  : 'text-steel-600 hover:text-navy-900'
              }`}
            >
              <Mail className="h-3.5 w-3.5" /> Email + Password
            </button>
            <button
              type="button"
              onClick={() => {
                setMode('phone');
                setErrorMsg('');
              }}
              className={`inline-flex items-center justify-center gap-2 rounded-lg py-2 text-xs font-semibold transition ${
                mode === 'phone'
                  ? 'bg-white text-navy-900 shadow-sm'
                  : 'text-steel-600 hover:text-navy-900'
              }`}
            >
              <Smartphone className="h-3.5 w-3.5" /> Mobile + Password
            </button>
          </div>

          {!isConfigured && (
            <div className="mt-4 flex items-start gap-2.5 rounded-lg border border-sky-200 bg-sky-50 p-3 text-xs text-sky-900">
              <Info className="mt-0.5 h-4 w-4 shrink-0 text-sky-600" />
              <span>
                <strong>Local preview mode:</strong> Sign in works immediately with accounts
                created on this browser. Add Firebase keys to <code>.env</code> anytime for cloud
                sync.
              </span>
            </div>
          )}

          {errorMsg && (
            <div className="mt-4 rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-700">
              {errorMsg}
            </div>
          )}

          <form onSubmit={handleSubmit} className="mt-6 space-y-4">
            {mode === 'email' ? (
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
            ) : (
              <div>
                <label className="label-field">Registered Mobile Number</label>
                <div className="flex gap-2">
                  <select
                    value={countryCode}
                    onChange={(e) => setCountryCode(e.target.value)}
                    className="input-field w-24 shrink-0"
                    aria-label="Country code"
                  >
                    <option value="+91">+91</option>
                    <option value="+1">+1</option>
                    <option value="+44">+44</option>
                    <option value="+971">+971</option>
                    <option value="+61">+61</option>
                  </select>
                  <input
                    required
                    type="tel"
                    className="input-field"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="9876543210"
                  />
                </div>
              </div>
            )}

            <div>
              <div className="flex items-center justify-between">
                <label className="label-field mb-0">Password</label>
                <Link
                  to="/forgot-password"
                  className="text-xs font-semibold text-alloy-orange hover:underline"
                >
                  Forgot Password?
                </Link>
              </div>
              <div className="relative mt-1.5">
                <Lock className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-steel-400" />
                <input
                  required
                  type={showPassword ? 'text' : 'password'}
                  className="input-field pl-9 pr-10"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter your password"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-steel-400 hover:text-navy-900"
                  aria-label="Toggle password visibility"
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>

            <button type="submit" disabled={submitting} className="btn-primary w-full py-3">
              {submitting ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
              Sign In <ArrowRight className="h-4 w-4" />
            </button>
          </form>

          <p className="mt-6 text-center text-sm text-steel-600">
            New customer?{' '}
            <Link to="/register" className="font-semibold text-alloy-orange hover:underline">
              Create verified account
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
};
