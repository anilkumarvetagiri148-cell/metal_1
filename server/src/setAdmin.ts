import dotenv from 'dotenv';
import crypto from 'node:crypto';
import { loadDb, saveDb } from './db';
import { hashPassword } from './auth';

dotenv.config();

const args = process.argv.slice(2);
const email = (args[0] || '').trim().toLowerCase();
const password = args[1] || '';

if (!email || password.length < 8) {
  console.error('Usage: npm --prefix server run set-admin -- <email> <password-min-8-chars>');
  process.exit(1);
}

const db = loadDb();
const { salt, hash } = hashPassword(password);
const now = new Date().toISOString();

const existing = db.users.find((u) => u.email === email);
if (existing) {
  existing.role = 'admin';
  existing.salt = salt;
  existing.passwordHash = hash;
  existing.emailVerified = true;
  existing.updatedAt = now;
  console.log(`Updated existing user ${email} as admin.`);
} else {
  db.users.push({
    uid: `admin-${crypto.randomUUID()}`,
    fullName: 'Administrator',
    email,
    phoneNumber: '',
    role: 'admin',
    phoneVerified: false,
    emailVerified: true,
    wishlist: [],
    salt,
    passwordHash: hash,
    createdAt: now,
    updatedAt: now,
  });
  console.log(`Created admin user ${email}.`);
}

saveDb(db);
