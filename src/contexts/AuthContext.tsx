import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { apiRequest, getAuthToken, setAuthToken } from '../lib/api';
import type { UserProfile } from '../types';

interface AuthContextValue {
  firebaseUser: UserProfile | null;
  profile: UserProfile | null;
  isSignedIn: boolean;
  isAdmin: boolean;
  loading: boolean;
  isConfigured: boolean;
  authMode: 'api';
  wishlist: string[];
  loginWithEmail: (email: string, password: string) => Promise<UserProfile>;
  loginWithPhone: (phoneE164: string, password: string) => Promise<UserProfile>;
  adminLogin: (email: string, password: string) => Promise<UserProfile>;
  registerWithEmailAndPhone: (
    fullName: string,
    phoneE164: string,
    email: string,
    password: string
  ) => Promise<void>;
  updateLocalProfileName: (fullName: string) => Promise<void>;
  sendPasswordReset: (email: string) => Promise<void>;
  resendVerificationEmail: () => Promise<void>;
  refreshVerificationStatus: () => Promise<{ phoneVerified: boolean; emailVerified: boolean }>;
  changePassword: (currentPassword: string, newPassword: string) => Promise<void>;
  toggleWishlist: (productId: string) => Promise<void>;
  logout: () => Promise<void>;
}

const GUEST_WISHLIST_KEY = 'skht_guest_wishlist';
const AuthContext = createContext<AuthContextValue | null>(null);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [guestWishlist, setGuestWishlist] = useState<string[]>(() => {
    try {
      const raw = localStorage.getItem(GUEST_WISHLIST_KEY);
      return raw ? JSON.parse(raw) : [];
    } catch {
      return [];
    }
  });

  useEffect(() => {
    const token = getAuthToken();
    if (!token) {
      setLoading(false);
      return;
    }

    apiRequest<{ user: UserProfile }>('/api/auth/me')
      .then((res) => {
        setProfile(res.user);
      })
      .catch(() => {
        setAuthToken(null);
        setProfile(null);
      })
      .finally(() => {
        setLoading(false);
      });
  }, []);

  const loginWithEmail = useCallback(async (email: string, password: string) => {
    const res = await apiRequest<{ token: string; user: UserProfile }>('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email: email.trim(), password }),
    });
    setAuthToken(res.token);
    setProfile(res.user);
    return res.user;
  }, []);

  const loginWithPhone = useCallback(async (phoneE164: string, password: string) => {
    const res = await apiRequest<{ token: string; user: UserProfile }>('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify({ phoneNumber: phoneE164.trim(), password }),
    });
    setAuthToken(res.token);
    setProfile(res.user);
    return res.user;
  }, []);

  const adminLogin = useCallback(async (email: string, password: string) => {
    const res = await apiRequest<{ token: string; user: UserProfile }>('/api/auth/admin-login', {
      method: 'POST',
      body: JSON.stringify({ email: email.trim(), password }),
    });
    setAuthToken(res.token);
    setProfile(res.user);
    return res.user;
  }, []);

  const registerWithEmailAndPhone = useCallback(
    async (fullName: string, phoneE164: string, email: string, password: string) => {
      const res = await apiRequest<{ token: string; user: UserProfile }>('/api/auth/register', {
        method: 'POST',
        body: JSON.stringify({
          fullName: fullName.trim(),
          phoneNumber: phoneE164.trim(),
          email: email.trim(),
          password,
        }),
      });
      setAuthToken(res.token);
      setProfile(res.user);
    },
    []
  );

  const updateLocalProfileName = useCallback(async (fullName: string) => {
    const res = await apiRequest<{ user: UserProfile }>('/api/auth/profile', {
      method: 'PATCH',
      body: JSON.stringify({ fullName: fullName.trim() }),
    });
    setProfile(res.user);
  }, []);

  const sendPasswordReset = useCallback(async (_email: string) => {
    throw new Error('Password reset by email is not enabled on this server. Contact the admin desk.');
  }, []);

  const resendVerificationEmail = useCallback(async () => {
    throw new Error('Email verification links are not required on this server.');
  }, []);

  const refreshVerificationStatus = useCallback(async () => {
    return {
      phoneVerified: Boolean(profile?.phoneVerified),
      emailVerified: Boolean(profile?.emailVerified),
    };
  }, [profile]);

  const changePassword = useCallback(async (currentPassword: string, newPassword: string) => {
    await apiRequest('/api/auth/change-password', {
      method: 'POST',
      body: JSON.stringify({ currentPassword, newPassword }),
    });
  }, []);

  const toggleWishlist = useCallback(
    async (productId: string) => {
      if (profile) {
        const res = await apiRequest<{ user: UserProfile }>('/api/auth/wishlist', {
          method: 'POST',
          body: JSON.stringify({ productId }),
        });
        setProfile(res.user);
      } else {
        setGuestWishlist((prev) => {
          const next = prev.includes(productId)
            ? prev.filter((id) => id !== productId)
            : [...prev, productId];
          try {
            localStorage.setItem(GUEST_WISHLIST_KEY, JSON.stringify(next));
          } catch {
            // ignore storage errors
          }
          return next;
        });
      }
    },
    [profile]
  );

  const logout = useCallback(async () => {
    setAuthToken(null);
    setProfile(null);
  }, []);

  const isSignedIn = Boolean(profile);
  const isAdmin = profile?.role === 'admin';
  const wishlist = isSignedIn ? profile?.wishlist ?? [] : guestWishlist;

  return (
    <AuthContext.Provider
      value={{
        firebaseUser: profile,
        profile,
        isSignedIn,
        isAdmin,
        loading,
        isConfigured: true,
        authMode: 'api',
        wishlist,
        loginWithEmail,
        loginWithPhone,
        adminLogin,
        registerWithEmailAndPhone,
        updateLocalProfileName,
        sendPasswordReset,
        resendVerificationEmail,
        refreshVerificationStatus,
        changePassword,
        toggleWishlist,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
