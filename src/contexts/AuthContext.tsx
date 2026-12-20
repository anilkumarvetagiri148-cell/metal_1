import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import {
  onAuthStateChanged,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  signOut,
  sendEmailVerification,
  sendPasswordResetEmail,
  reauthenticateWithCredential,
  updatePassword,
  EmailAuthProvider,
  updateProfile,
  type User,
} from 'firebase/auth';
import { doc, onSnapshot, updateDoc, arrayUnion, arrayRemove } from 'firebase/firestore';
import { httpsCallable } from 'firebase/functions';
import {
  auth,
  db,
  isFirebaseConfigured,
  requireFirebaseAuth,
  requireFirestore,
  requireFunctions,
} from '../lib/firebase';
import {
  getLocalSessionProfile,
  localChangePassword,
  localLoginByEmail,
  localLoginByPhone,
  localLogout,
  localRegister,
  localToggleWishlist,
  localUpdateFullName,
} from '../lib/localAuth';
import type { UserProfile } from '../types';

interface AuthContextValue {
  firebaseUser: User | null;
  profile: UserProfile | null;
  isSignedIn: boolean;
  isAdmin: boolean;
  loading: boolean;
  isConfigured: boolean;
  authMode: 'firebase' | 'local';
  wishlist: string[];
  loginWithEmail: (email: string, password: string) => Promise<User | null>;
  loginWithPhone: (phoneE164: string, password: string) => Promise<User | null>;
  registerWithEmailAndPhone: (
    fullName: string,
    phoneE164: string,
    email: string,
    password: string
  ) => Promise<void>;
  updateLocalProfileName: (fullName: string) => void;
  sendPasswordReset: (email: string) => Promise<void>;
  resendVerificationEmail: () => Promise<void>;
  refreshVerificationStatus: () => Promise<{ phoneVerified: boolean; emailVerified: boolean }>;
  changePassword: (currentPassword: string, newPassword: string) => Promise<void>;
  toggleWishlist: (productId: string) => Promise<void>;
  logout: () => Promise<void>;
}

const LOCAL_WISHLIST_KEY = 'ironpeak_guest_wishlist';

const AuthContext = createContext<AuthContextValue | null>(null);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [firebaseUser, setFirebaseUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [isAdmin, setIsAdmin] = useState(false);
  const [loading, setLoading] = useState(true);
  const [guestWishlist, setGuestWishlist] = useState<string[]>(() => {
    try {
      const raw = localStorage.getItem(LOCAL_WISHLIST_KEY);
      return raw ? JSON.parse(raw) : [];
    } catch {
      return [];
    }
  });

  useEffect(() => {
    if (!isFirebaseConfigured || !auth || !db) {
      // Local browser preview mode when Firebase .env keys are not yet configured
      const restored = getLocalSessionProfile();
      setProfile(restored);
      setLoading(false);
      return;
    }

    let unsubscribeProfile: (() => void) | null = null;

    const unsubscribeAuth = onAuthStateChanged(auth, async (user) => {
      if (unsubscribeProfile) {
        unsubscribeProfile();
        unsubscribeProfile = null;
      }

      setFirebaseUser(user);

      if (!user) {
        setProfile(null);
        setIsAdmin(false);
        setLoading(false);
        return;
      }

      try {
        const token = await user.getIdTokenResult();
        setIsAdmin(token.claims.admin === true);
      } catch {
        setIsAdmin(false);
      }

      const userRef = doc(db!, 'users', user.uid);
      unsubscribeProfile = onSnapshot(
        userRef,
        (snap) => {
          if (snap.exists()) {
            setProfile(snap.data() as UserProfile);
          } else {
            setProfile({
              uid: user.uid,
              fullName: user.displayName || user.email?.split('@')[0] || 'Customer',
              email: user.email || '',
              phoneNumber: user.phoneNumber || '',
              role: 'customer',
              phoneVerified: Boolean(user.phoneNumber),
              emailVerified: Boolean(user.emailVerified),
              wishlist: [],
            });
          }
          setLoading(false);
        },
        () => {
          setLoading(false);
        }
      );
    });

    return () => {
      unsubscribeAuth();
      if (unsubscribeProfile) unsubscribeProfile();
    };
  }, []);

  const loginWithEmail = useCallback(async (email: string, password: string) => {
    if (!isFirebaseConfigured) {
      const userProfile = await localLoginByEmail(email, password);
      setProfile(userProfile);
      setIsAdmin(false);
      return null;
    }
    const firebaseAuth = requireFirebaseAuth();
    const cred = await signInWithEmailAndPassword(firebaseAuth, email.trim(), password);
    const token = await cred.user.getIdTokenResult(true);
    setIsAdmin(token.claims.admin === true);
    return cred.user;
  }, []);

  const loginWithPhone = useCallback(async (phoneE164: string, password: string) => {
    if (!isFirebaseConfigured) {
      const userProfile = await localLoginByPhone(phoneE164, password);
      setProfile(userProfile);
      setIsAdmin(false);
      return null;
    }
    const fns = requireFunctions();
    const firebaseAuth = requireFirebaseAuth();
    const resolveEmail = httpsCallable<{ phoneNumber: string }, { email: string }>(
      fns,
      'resolveEmailByPhone'
    );
    const res = await resolveEmail({ phoneNumber: phoneE164 });
    const email = res.data.email;
    const cred = await signInWithEmailAndPassword(firebaseAuth, email, password);
    const token = await cred.user.getIdTokenResult(true);
    setIsAdmin(token.claims.admin === true);
    return cred.user;
  }, []);

  const registerWithEmailAndPhone = useCallback(
    async (fullName: string, phoneE164: string, email: string, password: string) => {
      if (!isFirebaseConfigured) {
        const userProfile = await localRegister(fullName, phoneE164, email, password);
        setProfile(userProfile);
        setIsAdmin(false);
        return;
      }

      const firebaseAuth = requireFirebaseAuth();
      const fns = requireFunctions();
      const cred = await createUserWithEmailAndPassword(firebaseAuth, email.trim(), password);
      await updateProfile(cred.user, { displayName: fullName.trim() });

      try {
        await sendEmailVerification(cred.user, {
          url: `${window.location.origin}/reset-password`,
        });
      } catch (err) {
        console.warn('Email verification send skipped:', err);
      }

      try {
        const completeProfile = httpsCallable(fns, 'completeUserProfile');
        await completeProfile({ fullName: fullName.trim(), phoneNumber: phoneE164 });
      } catch (err) {
        console.warn('completeUserProfile Cloud Function call skipped:', err);
      }
    },
    []
  );

  const updateLocalProfileName = useCallback(
    (fullName: string) => {
      if (!isFirebaseConfigured && profile) {
        const next = localUpdateFullName(profile.uid, fullName);
        if (next) setProfile(next);
      }
    },
    [profile]
  );

  const sendPasswordReset = useCallback(async (email: string) => {
    if (!isFirebaseConfigured) {
      throw new Error(
        'Email password reset links require Firebase Authentication keys in .env.'
      );
    }
    const firebaseAuth = requireFirebaseAuth();
    const actionUrl = `${window.location.origin}/login`;
    await sendPasswordResetEmail(firebaseAuth, email.trim(), { url: actionUrl });
  }, []);

  const resendVerificationEmail = useCallback(async () => {
    if (!isFirebaseConfigured) {
      throw new Error('Verification emails require Firebase Authentication keys in .env.');
    }
    const firebaseAuth = requireFirebaseAuth();
    const current = firebaseAuth.currentUser;
    if (!current) throw new Error('You must be signed in to verify your email.');
    await sendEmailVerification(current, { url: `${window.location.origin}/verify` });
  }, []);

  const refreshVerificationStatus = useCallback(async () => {
    if (!isFirebaseConfigured) {
      return { phoneVerified: false, emailVerified: false };
    }
    const firebaseAuth = requireFirebaseAuth();
    const fns = requireFunctions();
    const current = firebaseAuth.currentUser;
    if (!current) return { phoneVerified: false, emailVerified: false };
    await current.reload();
    const syncFn = httpsCallable<unknown, { phoneVerified: boolean; emailVerified: boolean }>(
      fns,
      'syncVerificationStatus'
    );
    const res = await syncFn({});
    return res.data;
  }, []);

  const changePassword = useCallback(
    async (currentPassword: string, newPassword: string) => {
      if (!isFirebaseConfigured) {
        if (!profile) throw new Error('Not signed in.');
        await localChangePassword(profile.uid, currentPassword, newPassword);
        return;
      }
      const firebaseAuth = requireFirebaseAuth();
      const current = firebaseAuth.currentUser;
      if (!current || !current.email) throw new Error('Not signed in with email credentials.');
      const cred = EmailAuthProvider.credential(current.email, currentPassword);
      await reauthenticateWithCredential(current, cred);
      await updatePassword(current, newPassword);
    },
    [profile]
  );

  const toggleWishlist = useCallback(
    async (productId: string) => {
      if (firebaseUser && isFirebaseConfigured) {
        const firestore = requireFirestore();
        const userRef = doc(firestore, 'users', firebaseUser.uid);
        const exists = profile?.wishlist?.includes(productId);
        await updateDoc(userRef, {
          wishlist: exists ? arrayRemove(productId) : arrayUnion(productId),
        });
      } else if (profile && !isFirebaseConfigured) {
        const updated = localToggleWishlist(profile.uid, productId);
        if (updated) setProfile(updated);
      } else {
        setGuestWishlist((prev) => {
          const next = prev.includes(productId)
            ? prev.filter((id) => id !== productId)
            : [...prev, productId];
          try {
            localStorage.setItem(LOCAL_WISHLIST_KEY, JSON.stringify(next));
          } catch {
            // ignore storage errors
          }
          return next;
        });
      }
    },
    [firebaseUser, profile]
  );

  const logout = useCallback(async () => {
    if (isFirebaseConfigured && auth) {
      await signOut(auth);
    } else {
      localLogout();
    }
    setProfile(null);
    setIsAdmin(false);
  }, []);

  const isSignedIn = Boolean(firebaseUser || profile);
  const wishlist = isSignedIn ? profile?.wishlist ?? [] : guestWishlist;

  return (
    <AuthContext.Provider
      value={{
        firebaseUser,
        profile,
        isSignedIn,
        isAdmin,
        loading,
        isConfigured: isFirebaseConfigured,
        authMode: isFirebaseConfigured ? 'firebase' : 'local',
        wishlist,
        loginWithEmail,
        loginWithPhone,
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
