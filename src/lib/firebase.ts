import { initializeApp, getApps, getApp, type FirebaseApp } from 'firebase/app';
import { getAuth, connectAuthEmulator, type Auth } from 'firebase/auth';
import { getFirestore, connectFirestoreEmulator, type Firestore } from 'firebase/firestore';
import { getStorage, connectStorageEmulator, type FirebaseStorage } from 'firebase/storage';
import { getFunctions, connectFunctionsEmulator, type Functions } from 'firebase/functions';

const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY || '',
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN || '',
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID || '',
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET || '',
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID || '',
  appId: import.meta.env.VITE_FIREBASE_APP_ID || '',
};

export const isFirebaseConfigured = Boolean(
  firebaseConfig.apiKey &&
    firebaseConfig.authDomain &&
    firebaseConfig.projectId &&
    firebaseConfig.appId
);

let app: FirebaseApp | null = null;
let auth: Auth | null = null;
let db: Firestore | null = null;
let storage: FirebaseStorage | null = null;
let functions: Functions | null = null;

if (isFirebaseConfigured) {
  app = getApps().length > 0 ? getApp() : initializeApp(firebaseConfig);
  auth = getAuth(app);
  db = getFirestore(app);
  storage = getStorage(app);
  functions = getFunctions(app, import.meta.env.VITE_FIREBASE_FUNCTIONS_REGION || 'us-central1');

  const useEmulators = import.meta.env.VITE_USE_FIREBASE_EMULATORS === 'true';
  if (useEmulators && typeof window !== 'undefined') {
    const marker = '__ironpeak_emulators_connected__';
    if (!(window as unknown as Record<string, boolean>)[marker]) {
      connectAuthEmulator(auth, 'http://127.0.0.1:9099', { disableWarnings: true });
      connectFirestoreEmulator(db, '127.0.0.1', 8080);
      connectStorageEmulator(storage, '127.0.0.1', 9199);
      connectFunctionsEmulator(functions, '127.0.0.1', 5001);
      (window as unknown as Record<string, boolean>)[marker] = true;
    }
  }
}

export { app, auth, db, storage, functions };

export function requireFirebaseAuth(): Auth {
  if (!auth) {
    throw new Error(
      'Firebase Authentication is not configured. Add your Firebase project keys to .env and restart the dev server.'
    );
  }
  return auth;
}

export function requireFirestore(): Firestore {
  if (!db) {
    throw new Error(
      'Cloud Firestore is not configured. Add your Firebase project keys to .env and restart the dev server.'
    );
  }
  return db;
}

export function requireStorage(): FirebaseStorage {
  if (!storage) {
    throw new Error(
      'Firebase Storage is not configured. Add your Firebase project keys to .env and restart the dev server.'
    );
  }
  return storage;
}

export function requireFunctions(): Functions {
  if (!functions) {
    throw new Error(
      'Firebase Cloud Functions are not configured. Add your Firebase project keys to .env and restart the dev server.'
    );
  }
  return functions;
}
