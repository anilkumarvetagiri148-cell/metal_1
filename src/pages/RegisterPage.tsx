import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  User,
  Mail,
  Lock,
  Smartphone,
  Loader2,
  Eye,
  EyeOff,
  CheckCircle2,
  Info,
  ArrowRight,
} from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { useToast } from '../contexts/ToastContext';
import { Logo } from '../components/Logo';

export const RegisterPage: React.FC = () => {
  const { registerWithEmailAndPhone, isConfigured } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();

  const [fullName, setFullName] = useState('');
  const [countryCode, setCountryCode] = useState('+91');
  const [mobile, setMobile] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [done, setDone] = useState(false);

  const phoneE164 = `${countryCode}${mobile.replace(/[^\d]/g, '')}`;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');

    if (fullName.trim().length < 2) {
      setErrorMsg('Please enter your full name.');
      return;
    }
    if (!/^\+[1-9]\d{6,14}$/.test(phoneE164)) {
      setErrorMsg('Enter a valid mobile number (e.g. 8688200133).');
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setErrorMsg('Enter a valid email address.');
      return;
    }
    if (password.length < 8) {
      setErrorMsg('Password must be at least 8 characters long.');
      return;
    }
    if (password !== confirmPassword) {
      setErrorMsg('Password and Confirm Password do not match.');
      return;
    }

    setSubmitting(true);
    try {
      await registerWithEmailAndPhone(fullName, phoneE164, email, password);
      setDone(true);
      toast.success(
        'Account created!',
        'You can now sign in with your email address or mobile number.'
      );
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unable to create account.';
      setErrorMsg(msg.replace('Firebase: ', ''));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="flex min-h-[85vh] items-center justify-center bg-steel-50 px-4 py-12">
      <div className="grid w-full max-w-5xl overflow-hidden rounded-2xl border border-steel-200 bg-white shadow-industrial md:grid-cols-[0.9fr_1.2fr]">
        {/* Left brand panel */}
        <div className="relative hidden flex-col justify-between bg-navy-950 p-8 text-white md:flex">
          <img
            src="/images/cat-zinc.jpg"
            alt=""
            className="absolute inset-0 h-full w-full object-cover opacity-20"
          />
          <div className="relative">
            <Logo variant="light" />
            <h2 className="mt-8 font-display text-3xl font-bold leading-tight">
              Create Your Industrial Procurement Account
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-steel-300">
              Sign up quickly with your email address and mobile number to order Iron, Zinc, and
              Steel materials, track dispatches, and request bulk quotations.
            </p>

            <ul className="mt-8 space-y-3 text-sm text-steel-200">
              <li className="flex items-center gap-2.5">
                <CheckCircle2 className="h-4.5 w-4.5 shrink-0 text-alloy-orange" />
                Sign in with Email or Mobile Number + Password
              </li>
              <li className="flex items-center gap-2.5">
                <CheckCircle2 className="h-4.5 w-4.5 shrink-0 text-alloy-orange" />
                Track orders, saved addresses &amp; bulk quotations
              </li>
              <li className="flex items-center gap-2.5">
                <CheckCircle2 className="h-4.5 w-4.5 shrink-0 text-alloy-orange" />
                Quick email verification &amp; password recovery
              </li>
            </ul>
          </div>
          <p className="relative text-[11px] text-steel-400">
            Protected by Firebase Email/Password Authentication.
          </p>
        </div>

        {/* Right Form Panel */}
        <div className="p-6 sm:p-10">
          {!done ? (
            <>
              <h1 className="font-display text-2xl font-bold text-navy-900">Create Account</h1>
              <p className="mt-1 text-sm text-steel-500">
                Register using your email address and mobile number.
              </p>

              {!isConfigured && (
                <div className="mt-4 flex items-start gap-2.5 rounded-lg border border-sky-200 bg-sky-50 p-3 text-xs text-sky-900">
                  <Info className="mt-0.5 h-4 w-4 shrink-0 text-sky-600" />
                  <span>
                    <strong>Local preview mode:</strong> Your account is saved securely in this
                    browser so you can sign in right away with email or mobile number. Add Firebase
                    keys to <code>.env</code> anytime for cloud sync.
                  </span>
                </div>
              )}

              {errorMsg && (
                <div className="mt-4 rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-700">
                  {errorMsg}
                </div>
              )}

              <form onSubmit={handleSubmit} className="mt-5 space-y-4">
                <div>
                  <label className="label-field">Full Name *</label>
                  <div className="relative">
                    <User className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-steel-400" />
                    <input
                      required
                      className="input-field pl-9"
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      placeholder="Enter your full name"
                    />
                  </div>
                </div>

                <div>
                  <label className="label-field">Mobile Number *</label>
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
                    <div className="relative flex-1">
                      <Smartphone className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-steel-400" />
                      <input
                        required
                        type="tel"
                        className="input-field pl-9"
                        value={mobile}
                        onChange={(e) => setMobile(e.target.value)}
                        placeholder="8688200133"
                      />
                    </div>
                  </div>
                </div>

                <div>
                  <label className="label-field">Email Address *</label>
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

                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label className="label-field">Password *</label>
                    <div className="relative">
                      <Lock className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-steel-400" />
                      <input
                        required
                        type={showPassword ? 'text' : 'password'}
                        minLength={8}
                        className="input-field pl-9 pr-10"
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        placeholder="Min 8 characters"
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
                  <div>
                    <label className="label-field">Confirm Password *</label>
                    <div className="relative">
                      <Lock className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-steel-400" />
                      <input
                        required
                        type={showPassword ? 'text' : 'password'}
                        minLength={8}
                        className="input-field pl-9"
                        value={confirmPassword}
                        onChange={(e) => setConfirmPassword(e.target.value)}
                        placeholder="Repeat password"
                      />
                    </div>
                  </div>
                </div>

                <button type="submit" disabled={submitting} className="btn-primary w-full py-3">
                  {submitting ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
                  Create Account <ArrowRight className="h-4 w-4" />
                </button>
              </form>

              <p className="mt-5 text-center text-sm text-steel-600">
                Already registered?{' '}
                <Link to="/login" className="font-semibold text-alloy-orange hover:underline">
                  Sign In
                </Link>
              </p>
            </>
          ) : (
            <div className="py-6 text-center">
              <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-emerald-100 text-emerald-600">
                <CheckCircle2 className="h-9 w-9" />
              </div>
              <h1 className="mt-5 font-display text-2xl font-bold text-navy-900">
                Account Created Successfully!
              </h1>
              <p className="mx-auto mt-3 max-w-md text-sm leading-relaxed text-steel-600">
                You are now registered with <strong className="text-navy-900">{email}</strong> and{' '}
                <strong className="text-navy-900">{phoneE164}</strong>. A verification link has been
                emailed to confirm your email address.
              </p>
              <div className="mt-7 flex flex-wrap justify-center gap-3">
                <button
                  type="button"
                  onClick={() => navigate('/verify')}
                  className="btn-outline"
                >
                  Verification Status
                </button>
                <button
                  type="button"
                  onClick={() => navigate('/dashboard')}
                  className="btn-primary"
                >
                  Go to Dashboard
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
