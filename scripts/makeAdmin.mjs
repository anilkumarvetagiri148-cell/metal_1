/**
 * Grants or revokes administrator custom claims + Firestore `admin/{uid}` record.
 * Reuses functions/node_modules/firebase-admin (no extra packages needed).
 *
 * Usage:
 *   npm run make-admin -- admin@ironpeakmetals.com
 *   npm run make-admin -- admin@ironpeakmetals.com --revoke
 */
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const admin = require(path.resolve(process.cwd(), 'functions/node_modules/firebase-admin'));

const args = process.argv.slice(2);
const email = args.find((a) => !a.startsWith('--'));
const revoke = args.includes('--revoke');

if (!email) {
  console.error('Usage: npm run make-admin -- <user-email> [--revoke]');
  process.exit(1);
}

const keyPath = path.resolve(process.cwd(), 'serviceAccountKey.json');
if (!process.env.GOOGLE_APPLICATION_CREDENTIALS && fs.existsSync(keyPath)) {
  const serviceAccount = JSON.parse(fs.readFileSync(keyPath, 'utf8'));
  admin.initializeApp({
    credential: admin.credential.cert(serviceAccount),
  });
} else {
  admin.initializeApp();
}

const db = admin.firestore();

async function run() {
  const user = await admin.auth().getUserByEmail(email.trim());
  const claims = { ...(user.customClaims || {}) };

  if (revoke) {
    delete claims.admin;
    await db.collection('admin').doc(user.uid).delete();
  } else {
    claims.admin = true;
    await db.collection('admin').doc(user.uid).set({
      uid: user.uid,
      email: user.email || email.trim(),
      displayName: user.displayName || 'Administrator',
      permissions: ['products', 'inventory', 'orders', 'quotations', 'users', 'messages'],
      createdAt: admin.firestore.FieldValue.serverTimestamp(),
    });
  }

  await admin.auth().setCustomUserClaims(user.uid, claims);
  await db.collection('users').doc(user.uid).set(
    {
      role: revoke ? 'customer' : 'admin',
      updatedAt: admin.firestore.FieldValue.serverTimestamp(),
    },
    { merge: true }
  );

  console.log(
    revoke
      ? `Revoked admin access for ${user.email} (${user.uid}).`
      : `Granted admin access to ${user.email} (${user.uid}). Sign out and back in via /admin/login to refresh claims.`
  );
  process.exit(0);
}

run().catch((err) => {
  console.error('Failed:', err.message || err);
  process.exit(1);
});
