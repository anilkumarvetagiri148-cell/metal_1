/**
 * Pre-Deploy Readiness Checker
 * Run: `npm run check:deploy`
 */
import fs from 'node:fs';
import path from 'node:path';
import { execSync } from 'node:child_process';

const root = process.cwd();
let failures = 0;
let warnings = 0;

function pass(label, detail = '') {
  console.log(`  [PASS] ${label}${detail ? ` — ${detail}` : ''}`);
}
function warn(label, detail = '') {
  warnings++;
  console.log(`  [WARN] ${label}${detail ? ` — ${detail}` : ''}`);
}
function fail(label, detail = '') {
  failures++;
  console.log(`  [FAIL] ${label}${detail ? ` — ${detail}` : ''}`);
}

console.log('\nIronPeak Metals — Deployment Readiness Check\n');

// 1. Core backend files
const requiredFiles = [
  'firebase.json',
  'firestore.rules',
  'firestore.indexes.json',
  'storage.rules',
  'functions/src/index.ts',
  'functions/src/smsGateway.ts',
  'functions/lib/index.js',
  'scripts/seedData.json',
  'scripts/seedFirestore.mjs',
  'scripts/makeAdmin.mjs',
  'dist/index.html',
];

for (const rel of requiredFiles) {
  if (fs.existsSync(path.join(root, rel))) pass(rel);
  else fail(rel, 'missing');
}

// 2. Validate JSON configs
for (const rel of ['firebase.json', 'firestore.indexes.json', 'scripts/seedData.json']) {
  try {
    const parsed = JSON.parse(fs.readFileSync(path.join(root, rel), 'utf8'));
    if (rel === 'scripts/seedData.json') {
      const catIds = (parsed.categories || []).map((c) => c.id).sort().join(',');
      if (catIds === 'iron,steel,zinc') {
        pass('seedData categories strictly iron/zinc/steel', `${parsed.products.length} products`);
      } else {
        fail('seedData categories invalid', `found: ${catIds}`);
      }
    } else {
      pass(`${rel} valid JSON`);
    }
  } catch (err) {
    fail(`${rel} invalid JSON`, err.message);
  }
}

// 3. Validate images
const imgDir = path.join(root, 'public/images');
const images = fs.existsSync(imgDir) ? fs.readdirSync(imgDir).filter((f) => /\.(jpg|jpeg|png|webp)$/i.test(f)) : [];
if (images.length >= 12) pass('public/images assets', `${images.length} images ready`);
else warn('public/images assets', `only ${images.length} images found`);

// 4. Environment & Firebase project binding (external secrets required for live deploy)
const envPath = path.join(root, '.env');
if (fs.existsSync(envPath)) {
  const envText = fs.readFileSync(envPath, 'utf8');
  const requiredKeys = [
    'VITE_FIREBASE_API_KEY',
    'VITE_FIREBASE_AUTH_DOMAIN',
    'VITE_FIREBASE_PROJECT_ID',
    'VITE_FIREBASE_STORAGE_BUCKET',
    'VITE_FIREBASE_MESSAGING_SENDER_ID',
    'VITE_FIREBASE_APP_ID',
  ];
  const missing = requiredKeys.filter((k) => {
    const m = envText.match(new RegExp(`^${k}=(.*)$`, 'm'));
    return !m || !m[1].trim();
  });
  if (missing.length === 0) pass('.env Firebase Web keys populated');
  else warn('.env missing keys', missing.join(', '));
} else {
  warn('.env not created yet', 'copy .env.example to .env and fill your Firebase Web App keys');
}

const firebaserc = path.join(root, '.firebaserc');
if (fs.existsSync(firebaserc)) pass('.firebaserc project binding found');
else warn('.firebaserc missing', 'copy .firebaserc.example to .firebaserc or run `firebase use <project-id>`');

if (fs.existsSync(path.join(root, 'serviceAccountKey.json')) || process.env.GOOGLE_APPLICATION_CREDENTIALS) {
  pass('Admin SDK credentials detected for seeding/make-admin');
} else {
  warn('serviceAccountKey.json not found', 'needed locally only when running `npm run seed` or `npm run make-admin`');
}

try {
  const version = execSync('firebase --version', { stdio: ['ignore', 'pipe', 'ignore'] }).toString().trim();
  pass('Firebase CLI installed', `v${version}`);
} catch {
  warn('Firebase CLI not installed globally', 'run `npm install -g firebase-tools` then `firebase login`');
}

console.log(`\nSummary: ${failures} failure(s), ${warnings} warning(s)\n`);
process.exit(failures > 0 ? 1 : 0);
