/**
 * Firestore Catalog Seeding Script (Zero extra dependencies — reuses functions/node_modules/firebase-admin)
 *
 * Prerequisites:
 * 1. Save your Firebase service account key as `serviceAccountKey.json` at project root
 *    (git-ignored!) OR set GOOGLE_APPLICATION_CREDENTIALS.
 * 2. Run: `npm run seed`
 */
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const admin = require(path.resolve(process.cwd(), 'functions/node_modules/firebase-admin'));

const seedDataPath = path.resolve(process.cwd(), 'scripts/seedData.json');
if (!fs.existsSync(seedDataPath)) {
  console.error('Missing scripts/seedData.json. Run `npm run seed:export` first.');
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

const { categories, products } = JSON.parse(fs.readFileSync(seedDataPath, 'utf8'));
const db = admin.firestore();

async function seed() {
  console.log(`Seeding ${categories.length} categories (iron, zinc, steel)...`);
  const catBatch = db.batch();
  for (const cat of categories) {
    catBatch.set(db.collection('categories').doc(cat.id), {
      ...cat,
      updatedAt: admin.firestore.FieldValue.serverTimestamp(),
    });
  }
  await catBatch.commit();

  console.log(`Seeding ${products.length} products...`);
  const prodBatch = db.batch();
  for (const product of products) {
    prodBatch.set(
      db.collection('products').doc(product.id),
      {
        ...product,
        createdAt: admin.firestore.FieldValue.serverTimestamp(),
        updatedAt: admin.firestore.FieldValue.serverTimestamp(),
      },
      { merge: true }
    );
  }
  await prodBatch.commit();

  console.log('Done! Categories and products seeded to Cloud Firestore.');
  process.exit(0);
}

seed().catch((err) => {
  console.error('Seed failed:', err);
  process.exit(1);
});
