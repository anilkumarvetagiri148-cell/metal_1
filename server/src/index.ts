import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import {
  hashPassword,
  verifyPassword,
  signToken,
  optionalAuth,
  requireAuth,
  requireAdmin,
  type AuthenticatedRequest,
} from './auth';
import { loadDb, saveDb, getUploadsDir, toPublicUser, type OrderRecord, type QuotationRecord } from './db';
import type { AvailabilityStatus, MaterialCategory, PriceUnit, ProductRecord } from './seed';

dotenv.config();

const app = express();
const PORT = Number(process.env.PORT || 4000);
const ALLOWED_CATEGORIES: MaterialCategory[] = ['iron', 'zinc', 'steel'];
const ALLOWED_UNITS: PriceUnit[] = ['kg', 'ton', 'piece', 'meter'];
const ALLOWED_AVAILABILITY: AvailabilityStatus[] = ['in_stock', 'out_of_stock', 'made_to_order', 'discontinued'];
const ALLOWED_ORDER_STATUSES = ['pending', 'confirmed', 'processing', 'shipped', 'delivered', 'cancelled'] as const;
const TAX_RATE = 0.18;

const allowedOrigins = String(process.env.CORS_ORIGIN || 'http://localhost:5173')
  .split(',')
  .map((o) => o.trim())
  .filter(Boolean);

app.use(
  cors({
    origin(origin, callback) {
      if (!origin || allowedOrigins.includes('*') || allowedOrigins.includes(origin)) {
        callback(null, true);
      } else {
        callback(new Error('CORS origin not allowed'));
      }
    },
    credentials: true,
  })
);
app.use(express.json({ limit: '8mb' }));

// Serve uploaded images safely
app.use('/uploads', express.static(getUploadsDir()));

function normalizeEmail(raw: unknown): string {
  return String(raw || '').trim().toLowerCase();
}

function normalizePhone(raw: unknown): string {
  return String(raw || '').trim().replace(/[\s\-()]/g, '');
}

function isValidEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) && email.length <= 200;
}

function slugify(input: string): string {
  return input
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
}

// Sync optional ADMIN_EMAIL + ADMIN_PASSWORD from environment variables strictly on backend
function bootstrapAdminFromEnv(): void {
  const db = loadDb();
  const envEmail = normalizeEmail(process.env.ADMIN_EMAIL);
  const envPassword = String(process.env.ADMIN_PASSWORD || '');

  if (!envEmail || !envPassword) {
    const hasAdmin = db.users.some((u) => u.role === 'admin');
    if (!hasAdmin) {
      console.log(
        '[SKHT API] No admin password configured. Set ADMIN_EMAIL and ADMIN_PASSWORD in server/.env (or Render env vars) or run: npm --prefix server run set-admin -- guruswamysunnapu99@gmail.com <password>'
      );
    }
    return;
  }
  if (envPassword.length < 8) {
    console.warn('[SKHT API] ADMIN_PASSWORD must be at least 8 characters. Skipping admin bootstrap.');
    return;
  }

  const existing = db.users.find((u) => u.email === envEmail);
  const now = new Date().toISOString();
  const { salt, hash } = hashPassword(envPassword);

  if (existing) {
    existing.role = 'admin';
    existing.salt = salt;
    existing.passwordHash = hash;
    existing.updatedAt = now;
  } else {
    db.users.push({
      uid: `admin-${crypto.randomUUID()}`,
      fullName: 'Administrator',
      email: envEmail,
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
  }
  saveDb(db);
  console.log(`[SKHT API] Authorized admin account ready for ${envEmail}.`);
}

bootstrapAdminFromEnv();

if (!process.env.JWT_SECRET || process.env.JWT_SECRET.trim().length < 16) {
  console.warn('[SKHT API] JWT_SECRET not set (using ephemeral dev secret). Set JWT_SECRET in production/Render.');
}

// =========================================================================
// HEALTH CHECK
// =========================================================================
app.get('/api/health', (_req, res) => {
  const db = loadDb();
  res.json({
    status: 'ok',
    service: 'skht-works-api',
    categories: db.categories.length,
    products: db.products.length,
    models: db.models.length,
    timestamp: new Date().toISOString(),
  });
});

// =========================================================================
// AUTH ROUTES
// =========================================================================
app.post('/api/auth/register', (req, res) => {
  const fullName = String(req.body?.fullName || '').trim().slice(0, 120);
  const email = normalizeEmail(req.body?.email);
  const phoneNumber = normalizePhone(req.body?.phoneNumber);
  const password = String(req.body?.password || '');

  if (fullName.length < 2) {
    res.status(400).json({ error: 'Full name must be at least 2 characters.' });
    return;
  }
  if (!isValidEmail(email)) {
    res.status(400).json({ error: 'Enter a valid email address.' });
    return;
  }
  if (password.length < 6) {
    res.status(400).json({ error: 'Password must be at least 6 characters.' });
    return;
  }

  const db = loadDb();
  if (db.users.some((u) => u.email === email)) {
    res.status(409).json({ error: 'An account with this email address already exists.' });
    return;
  }
  if (phoneNumber && db.users.some((u) => u.phoneNumber === phoneNumber)) {
    res.status(409).json({ error: 'An account with this mobile number already exists.' });
    return;
  }

  const now = new Date().toISOString();
  const { salt, hash } = hashPassword(password);

  // SECURITY: Public registration ALWAYS assigns role: 'customer'.
  // Nobody can ever become an admin by registering with an email or phone number.
  const user = {
    uid: `usr-${crypto.randomUUID()}`,
    fullName,
    email,
    phoneNumber,
    role: 'customer' as const,
    phoneVerified: false,
    emailVerified: false,
    wishlist: [],
    salt,
    passwordHash: hash,
    createdAt: now,
    updatedAt: now,
  };

  db.users.push(user);
  saveDb(db);

  const token = signToken({ uid: user.uid, role: user.role, email: user.email });
  res.status(201).json({ token, user: toPublicUser(user) });
});

app.post('/api/auth/login', (req, res) => {
  const rawEmail = req.body?.email ? normalizeEmail(req.body.email) : '';
  const rawPhone = req.body?.phoneNumber ? normalizePhone(req.body.phoneNumber) : '';
  const password = String(req.body?.password || '');

  if (!password || (!rawEmail && !rawPhone)) {
    res.status(400).json({ error: 'Email or mobile number and password are required.' });
    return;
  }

  const db = loadDb();
  let user = rawEmail ? db.users.find((u) => u.email === rawEmail) : undefined;
  if (!user && rawPhone) {
    const digits = rawPhone.replace(/\D/g, '');
    user = db.users.find(
      (u) =>
        u.phoneNumber === rawPhone ||
        (digits.length >= 10 && u.phoneNumber.replace(/\D/g, '').endsWith(digits.slice(-10)))
    );
  }

  if (!user || !verifyPassword(password, user.salt, user.passwordHash)) {
    res.status(401).json({ error: 'Invalid credentials. Please try again.' });
    return;
  }

  const token = signToken({ uid: user.uid, role: user.role, email: user.email });
  res.json({ token, user: toPublicUser(user) });
});

app.post('/api/auth/admin-login', (req, res) => {
  const email = normalizeEmail(req.body?.email);
  const password = String(req.body?.password || '');

  if (!email || !password) {
    res.status(400).json({ error: 'Email and password are required.' });
    return;
  }

  const db = loadDb();
  const user = db.users.find((u) => u.email === email);
  if (!user || !verifyPassword(password, user.salt, user.passwordHash)) {
    res.status(401).json({ error: 'Invalid administrator credentials.' });
    return;
  }
  if (user.role !== 'admin') {
    res.status(403).json({ error: 'Access denied. This account does not have administrator privileges.' });
    return;
  }

  const token = signToken({ uid: user.uid, role: 'admin', email: user.email });
  res.json({ token, user: toPublicUser(user) });
});

app.get('/api/auth/me', requireAuth, (req: AuthenticatedRequest, res) => {
  const db = loadDb();
  const user = db.users.find((u) => u.uid === req.auth!.uid);
  if (!user) {
    res.status(404).json({ error: 'Account not found.' });
    return;
  }
  res.json({ user: toPublicUser(user) });
});

app.patch('/api/auth/profile', requireAuth, (req: AuthenticatedRequest, res) => {
  const fullName = String(req.body?.fullName || '').trim().slice(0, 120);
  if (fullName.length < 2) {
    res.status(400).json({ error: 'Full name must be at least 2 characters.' });
    return;
  }
  const db = loadDb();
  const user = db.users.find((u) => u.uid === req.auth!.uid);
  if (!user) {
    res.status(404).json({ error: 'Account not found.' });
    return;
  }
  user.fullName = fullName;
  user.updatedAt = new Date().toISOString();
  saveDb(db);
  res.json({ user: toPublicUser(user) });
});

app.post('/api/auth/change-password', requireAuth, (req: AuthenticatedRequest, res) => {
  const currentPassword = String(req.body?.currentPassword || '');
  const newPassword = String(req.body?.newPassword || '');
  if (newPassword.length < 6) {
    res.status(400).json({ error: 'New password must be at least 6 characters.' });
    return;
  }
  const db = loadDb();
  const user = db.users.find((u) => u.uid === req.auth!.uid);
  if (!user) {
    res.status(404).json({ error: 'Account not found.' });
    return;
  }
  if (!verifyPassword(currentPassword, user.salt, user.passwordHash)) {
    res.status(400).json({ error: 'Current password is incorrect.' });
    return;
  }
  const { salt, hash } = hashPassword(newPassword);
  user.salt = salt;
  user.passwordHash = hash;
  user.updatedAt = new Date().toISOString();
  saveDb(db);
  res.json({ ok: true });
});

app.post('/api/auth/wishlist', requireAuth, (req: AuthenticatedRequest, res) => {
  const productId = String(req.body?.productId || '').trim();
  if (!productId) {
    res.status(400).json({ error: 'productId is required.' });
    return;
  }
  const db = loadDb();
  const user = db.users.find((u) => u.uid === req.auth!.uid);
  if (!user) {
    res.status(404).json({ error: 'Account not found.' });
    return;
  }
  const exists = user.wishlist.includes(productId);
  user.wishlist = exists
    ? user.wishlist.filter((id) => id !== productId)
    : [...user.wishlist, productId];
  user.updatedAt = new Date().toISOString();
  saveDb(db);
  res.json({ user: toPublicUser(user) });
});

// =========================================================================
// CATEGORIES (STRICTLY IRON, ZINC, STEEL)
// =========================================================================
app.get('/api/categories', (_req, res) => {
  const db = loadDb();
  res.json({ categories: db.categories });
});

app.patch('/api/categories/:id', requireAdmin, (req, res) => {
  const id = req.params.id as MaterialCategory;
  if (!ALLOWED_CATEGORIES.includes(id)) {
    res.status(400).json({ error: 'Only iron, zinc, and steel categories are allowed.' });
    return;
  }
  const db = loadDb();
  const cat = db.categories.find((c) => c.id === id);
  if (!cat) {
    res.status(404).json({ error: 'Category not found.' });
    return;
  }
  if (typeof req.body?.pricePerKg === 'number' && Number.isFinite(req.body.pricePerKg) && req.body.pricePerKg >= 0) {
    cat.pricePerKg = req.body.pricePerKg;
  }
  if (typeof req.body?.addSubType === 'string' && req.body.addSubType.trim()) {
    const clean = req.body.addSubType.trim();
    if (!cat.subTypes.includes(clean)) cat.subTypes.push(clean);
  }
  saveDb(db);
  res.json({ category: cat });
});

// =========================================================================
// PRODUCTS CRUD
// =========================================================================
app.get('/api/products', optionalAuth, (req: AuthenticatedRequest, res) => {
  const db = loadDb();
  const includeInactive = req.query.includeInactive === 'true' && req.auth?.role === 'admin';
  const list = includeInactive
    ? db.products
    : db.products.filter((p) => p.active !== false && p.availabilityStatus !== 'discontinued');
  res.json({ products: list });
});

app.get('/api/products/:slug', optionalAuth, (req: AuthenticatedRequest, res) => {
  const db = loadDb();
  const p = db.products.find((item) => item.slug === req.params.slug || item.id === req.params.slug);
  if (!p) {
    res.status(404).json({ error: 'Product not found.' });
    return;
  }
  if (req.auth?.role !== 'admin' && (p.active === false || p.availabilityStatus === 'discontinued')) {
    res.status(404).json({ error: 'Product not found.' });
    return;
  }
  res.json({ product: p });
});

function validateProductPayload(body: Record<string, unknown>, existingId?: string): ProductRecord | string {
  const name = String(body.name || '').trim();
  const category = String(body.category || '') as MaterialCategory;
  const unit = String(body.unit || 'kg') as PriceUnit;
  const pricePerUnit = Number(body.pricePerUnit);
  const stock = Number(body.stock);
  const availabilityStatus = String(body.availabilityStatus || (stock > 0 ? 'in_stock' : 'out_of_stock')) as AvailabilityStatus;

  if (name.length < 2) return 'Product name must be at least 2 characters.';
  if (!ALLOWED_CATEGORIES.includes(category)) return 'Category must be iron, zinc, or steel.';
  if (!ALLOWED_UNITS.includes(unit)) return 'Unit must be kg, ton, piece, or meter.';
  if (!Number.isFinite(pricePerUnit) || pricePerUnit < 0) return 'Price must be a non-negative number.';
  if (!Number.isFinite(stock) || stock < 0) return 'Stock must be a non-negative number.';
  if (!ALLOWED_AVAILABILITY.includes(availabilityStatus)) return 'Invalid availability status.';

  const slug = slugify(String(body.slug || name)) || `product-${Date.now()}`;
  const id = existingId || `${slug}-${Date.now().toString(36)}`;
  const active = body.active !== undefined ? Boolean(body.active) : true;
  const inStock =
    active &&
    availabilityStatus !== 'discontinued' &&
    availabilityStatus !== 'out_of_stock' &&
    stock > 0;
  const now = new Date().toISOString();

  const images = Array.isArray(body.images)
    ? body.images.map((u) => String(u).trim()).filter(Boolean)
    : [];

  return {
    id,
    slug,
    name,
    category,
    subType: String(body.subType || `${category.toUpperCase()} Material`).trim(),
    description: String(body.description || '').trim(),
    grade: String(body.grade || 'Standard').trim(),
    availableSizes: Array.isArray(body.availableSizes)
      ? body.availableSizes.map((s) => String(s).trim()).filter(Boolean)
      : ['Standard'],
    thickness: String(body.thickness || 'Standard').trim(),
    weight: String(body.weight || 'Standard').trim(),
    pricePerUnit,
    unit,
    stock,
    inStock,
    active,
    availabilityStatus,
    featured: Boolean(body.featured),
    images: images.length > 0 ? images : [`/images/cat-${category}.jpg`],
    specifications:
      body.specifications && typeof body.specifications === 'object'
        ? Object.fromEntries(
            Object.entries(body.specifications as Record<string, unknown>).map(([k, v]) => [
              String(k),
              String(v),
            ])
          )
        : {},
    minOrderQty: Math.max(1, Number(body.minOrderQty) || 1),
    createdAt: now,
    updatedAt: now,
  };
}

app.post('/api/products', requireAdmin, (req, res) => {
  const result = validateProductPayload(req.body || {});
  if (typeof result === 'string') {
    res.status(400).json({ error: result });
    return;
  }
  const db = loadDb();
  db.products.unshift(result);

  const cat = db.categories.find((c) => c.id === result.category);
  if (cat && result.subType && !cat.subTypes.includes(result.subType)) {
    cat.subTypes.push(result.subType);
  }
  saveDb(db);
  res.status(201).json({ product: result });
});

app.put('/api/products/:id', requireAdmin, (req, res) => {
  const db = loadDb();
  const idx = db.products.findIndex((p) => p.id === req.params.id);
  if (idx < 0) {
    res.status(404).json({ error: 'Product not found.' });
    return;
  }
  const result = validateProductPayload(req.body || {}, db.products[idx].id);
  if (typeof result === 'string') {
    res.status(400).json({ error: result });
    return;
  }
  result.createdAt = db.products[idx].createdAt;
  db.products[idx] = result;

  const cat = db.categories.find((c) => c.id === result.category);
  if (cat && result.subType && !cat.subTypes.includes(result.subType)) {
    cat.subTypes.push(result.subType);
  }
  saveDb(db);
  res.json({ product: result });
});

app.patch('/api/products/:id', requireAdmin, (req, res) => {
  const db = loadDb();
  const product = db.products.find((p) => p.id === req.params.id);
  if (!product) {
    res.status(404).json({ error: 'Product not found.' });
    return;
  }
  if (req.body?.pricePerUnit !== undefined) {
    const price = Number(req.body.pricePerUnit);
    if (!Number.isFinite(price) || price < 0) {
      res.status(400).json({ error: 'Invalid price.' });
      return;
    }
    product.pricePerUnit = price;
  }
  if (req.body?.stock !== undefined) {
    const stock = Number(req.body.stock);
    if (!Number.isFinite(stock) || stock < 0) {
      res.status(400).json({ error: 'Invalid stock.' });
      return;
    }
    product.stock = stock;
  }
  if (req.body?.active !== undefined) {
    product.active = Boolean(req.body.active);
  }
  if (req.body?.availabilityStatus !== undefined) {
    const st = String(req.body.availabilityStatus) as AvailabilityStatus;
    if (ALLOWED_AVAILABILITY.includes(st)) product.availabilityStatus = st;
  }
  product.inStock =
    product.active !== false &&
    product.availabilityStatus !== 'discontinued' &&
    product.availabilityStatus !== 'out_of_stock' &&
    product.stock > 0;
  product.updatedAt = new Date().toISOString();
  saveDb(db);
  res.json({ product });
});

app.delete('/api/products/:id', requireAdmin, (req, res) => {
  const db = loadDb();
  const before = db.products.length;
  db.products = db.products.filter((p) => p.id !== req.params.id);
  if (db.products.length === before) {
    res.status(404).json({ error: 'Product not found.' });
    return;
  }
  saveDb(db);
  res.json({ ok: true });
});

// =========================================================================
// DESIGN MODELS GALLERY (S1-S5, Z1-Z5, ST1-ST5 + ADMIN EXTRAS)
// =========================================================================
app.get('/api/models', (_req, res) => {
  const db = loadDb();
  const prices: Record<MaterialCategory, number> = { iron: 68, zinc: 295, steel: 255 };
  db.categories.forEach((c) => {
    if (typeof c.pricePerKg === 'number' && c.pricePerKg >= 0) prices[c.id] = c.pricePerKg;
  });
  res.json({ models: db.models, prices });
});

app.post('/api/models', requireAdmin, (req, res) => {
  const category = String(req.body?.category || '') as MaterialCategory;
  const label = String(req.body?.label || '').trim().slice(0, 60);
  const imageUrl = String(req.body?.imageUrl || '').trim();

  if (!ALLOWED_CATEGORIES.includes(category)) {
    res.status(400).json({ error: 'Category must be iron, zinc, or steel.' });
    return;
  }
  if (!label || !imageUrl) {
    res.status(400).json({ error: 'Label and image URL are required.' });
    return;
  }

  const db = loadDb();
  const model = {
    id: `${category}-${Date.now().toString(36)}`,
    category,
    label,
    imageUrl,
    isDefault: false,
    createdAt: Date.now(),
  };
  db.models.push(model);
  saveDb(db);
  res.status(201).json({ model });
});

app.delete('/api/models/:id', requireAdmin, (req, res) => {
  const db = loadDb();
  const target = db.models.find((m) => m.id === req.params.id);
  if (!target) {
    res.status(404).json({ error: 'Model not found.' });
    return;
  }
  if (target.isDefault) {
    res.status(400).json({ error: 'Default models cannot be deleted.' });
    return;
  }
  db.models = db.models.filter((m) => m.id !== req.params.id);
  saveDb(db);
  res.json({ ok: true });
});

app.patch('/api/models/prices/:category', requireAdmin, (req, res) => {
  const category = req.params.category as MaterialCategory;
  const pricePerKg = Number(req.body?.pricePerKg);
  if (!ALLOWED_CATEGORIES.includes(category)) {
    res.status(400).json({ error: 'Category must be iron, zinc, or steel.' });
    return;
  }
  if (!Number.isFinite(pricePerKg) || pricePerKg < 0) {
    res.status(400).json({ error: 'Price must be a non-negative number.' });
    return;
  }
  const db = loadDb();
  const cat = db.categories.find((c) => c.id === category);
  if (cat) cat.pricePerKg = pricePerKg;
  saveDb(db);
  res.json({ category, pricePerKg });
});

// =========================================================================
// IMAGE UPLOAD (ADMIN-ONLY, STORED IN server/uploads/)
// =========================================================================
const MIME_TO_EXT: Record<string, string> = {
  'image/jpeg': 'jpg',
  'image/jpg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
  'image/avif': 'avif',
};

app.post('/api/upload', requireAdmin, (req, res) => {
  const dataUrl = String(req.body?.dataUrl || '');
  const match = dataUrl.match(/^data:(image\/[a-zA-Z0-9+.-]+);base64,(.+)$/);
  if (!match) {
    res.status(400).json({ error: 'Invalid image payload. Expected a base64 image data URL.' });
    return;
  }
  const mime = match[1].toLowerCase();
  const ext = MIME_TO_EXT[mime];
  if (!ext) {
    res.status(400).json({ error: 'Only JPG, PNG, WebP, and AVIF images are allowed.' });
    return;
  }
  const buffer = Buffer.from(match[2], 'base64');
  if (buffer.byteLength > 5 * 1024 * 1024) {
    res.status(400).json({ error: 'Image must be smaller than 5 MB.' });
    return;
  }

  const uploadsDir = getUploadsDir();
  fs.mkdirSync(uploadsDir, { recursive: true });
  const filename = `${Date.now()}-${crypto.randomBytes(6).toString('hex')}.${ext}`;
  fs.writeFileSync(path.join(uploadsDir, filename), buffer);

  res.status(201).json({ url: `/uploads/${filename}` });
});

// =========================================================================
// CART (PER-USER)
// =========================================================================
app.get('/api/cart', requireAuth, (req: AuthenticatedRequest, res) => {
  const db = loadDb();
  res.json({ items: db.carts[req.auth!.uid] || [] });
});

app.put('/api/cart', requireAuth, (req: AuthenticatedRequest, res) => {
  const items = Array.isArray(req.body?.items) ? req.body.items : [];
  const db = loadDb();
  db.carts[req.auth!.uid] = items;
  saveDb(db);
  res.json({ items });
});

// =========================================================================
// ADDRESSES (PER-USER)
// =========================================================================
app.get('/api/addresses', requireAuth, (req: AuthenticatedRequest, res) => {
  const db = loadDb();
  res.json({ addresses: db.addresses.filter((a) => a.userId === req.auth!.uid) });
});

app.post('/api/addresses', requireAuth, (req: AuthenticatedRequest, res) => {
  const street = String(req.body?.street || '').trim();
  const city = String(req.body?.city || '').trim();
  const state = String(req.body?.state || '').trim();
  const postalCode = String(req.body?.postalCode || '').trim();
  if (!street || !city || !state || !postalCode) {
    res.status(400).json({ error: 'Street, city, state, and postal code are required.' });
    return;
  }

  const db = loadDb();
  const existing = db.addresses.filter((a) => a.userId === req.auth!.uid);
  const address = {
    id: `addr-${crypto.randomUUID()}`,
    userId: req.auth!.uid,
    label: String(req.body?.label || 'Primary').trim().slice(0, 60),
    recipientName: String(req.body?.recipientName || '').trim().slice(0, 120),
    phone: String(req.body?.phone || '').trim().slice(0, 30),
    street: street.slice(0, 240),
    city: city.slice(0, 100),
    state: state.slice(0, 100),
    postalCode: postalCode.slice(0, 20),
    country: String(req.body?.country || 'India').trim().slice(0, 80),
    isDefault: existing.length === 0,
    createdAt: new Date().toISOString(),
  };
  db.addresses.push(address);
  saveDb(db);
  res.status(201).json({ address });
});

app.delete('/api/addresses/:id', requireAuth, (req: AuthenticatedRequest, res) => {
  const db = loadDb();
  const target = db.addresses.find((a) => a.id === req.params.id);
  if (!target) {
    res.status(404).json({ error: 'Address not found.' });
    return;
  }
  if (target.userId !== req.auth!.uid && req.auth!.role !== 'admin') {
    res.status(403).json({ error: 'Forbidden.' });
    return;
  }
  db.addresses = db.addresses.filter((a) => a.id !== req.params.id);
  saveDb(db);
  res.json({ ok: true });
});

// =========================================================================
// ORDERS (AUTHORITATIVE SERVER-SIDE PRICING & STOCK CHECK)
// =========================================================================
app.get('/api/orders', requireAuth, (req: AuthenticatedRequest, res) => {
  const db = loadDb();
  const list =
    req.auth!.role === 'admin'
      ? db.orders
      : db.orders.filter((o) => o.userId === req.auth!.uid);
  res.json({ orders: list });
});

app.get('/api/orders/:id', requireAuth, (req: AuthenticatedRequest, res) => {
  const db = loadDb();
  const order = db.orders.find((o) => o.id === req.params.id);
  if (!order) {
    res.status(404).json({ error: 'Order not found.' });
    return;
  }
  if (order.userId !== req.auth!.uid && req.auth!.role !== 'admin') {
    res.status(403).json({ error: 'Forbidden.' });
    return;
  }
  res.json({ order });
});

app.post('/api/orders', requireAuth, (req: AuthenticatedRequest, res) => {
  const itemsInput = Array.isArray(req.body?.items) ? req.body.items : [];
  const rawAddress = req.body?.deliveryAddress;
  const contactPhone = String(req.body?.contactPhone || '').trim();
  const contactEmail = String(req.body?.contactEmail || '').trim();
  const rawMethod = String(req.body?.paymentMethod || 'bank_transfer');
  const paymentMethod: OrderRecord['paymentMethod'] =
    rawMethod === 'purchase_order' || rawMethod === 'cod' ? rawMethod : 'bank_transfer';
  const notes = String(req.body?.notes || '').trim().slice(0, 1000);

  if (itemsInput.length === 0 || itemsInput.length > 50) {
    res.status(400).json({ error: 'Order must contain between 1 and 50 items.' });
    return;
  }
  if (!rawAddress?.street || !rawAddress?.city || !rawAddress?.state || !rawAddress?.postalCode) {
    res.status(400).json({ error: 'Complete delivery address is required.' });
    return;
  }
  if (!contactPhone || !isValidEmail(contactEmail)) {
    res.status(400).json({ error: 'Valid contact phone and email are required.' });
    return;
  }

  const db = loadDb();
  const orderItems: OrderRecord['items'] = [];
  let subtotal = 0;

  for (const item of itemsInput) {
    const productId = String(item?.productId || '');
    const qty = Number(item?.quantity);
    if (!productId || !Number.isFinite(qty) || qty <= 0) {
      res.status(400).json({ error: 'Invalid item quantity.' });
      return;
    }

    // Handle gallery design models (`model-<id>`) using authoritative category 1 kg price
    if (productId.startsWith('model-')) {
      const modelId = productId.slice(6);
      const model = db.models.find((m) => m.id === modelId);
      if (!model) {
        res.status(404).json({ error: `Design model not found: ${modelId}` });
        return;
      }
      const cat = db.categories.find((c) => c.id === model.category);
      const unitPrice = Number(cat?.pricePerKg ?? 0);
      const lineTotal = Math.round(unitPrice * qty * 100) / 100;
      subtotal += lineTotal;
      orderItems.push({
        productId,
        name: `${cat?.name.replace(' Materials', '') || model.category} Design ${model.label}`,
        slug: productId,
        category: model.category,
        grade: model.label,
        unit: 'kg',
        pricePerUnit: unitPrice,
        quantity: qty,
        selectedSize: model.label,
        image: model.imageUrl,
        lineTotal,
      });
      continue;
    }

    const prod = db.products.find((p) => p.id === productId);
    if (!prod) {
      res.status(404).json({ error: `Product not found: ${productId}` });
      return;
    }
    if (prod.active === false || prod.availabilityStatus === 'discontinued') {
      res.status(400).json({ error: `${prod.name} is currently unavailable for purchase.` });
      return;
    }
    if (!prod.inStock || prod.stock < qty) {
      res.status(400).json({ error: `Insufficient stock for ${prod.name}. Available: ${prod.stock} ${prod.unit}.` });
      return;
    }

    const lineTotal = Math.round(prod.pricePerUnit * qty * 100) / 100;
    subtotal += lineTotal;
    prod.stock = Math.round((prod.stock - qty) * 100) / 100;
    prod.inStock = prod.stock > 0;
    prod.updatedAt = new Date().toISOString();

    orderItems.push({
      productId: prod.id,
      name: prod.name,
      slug: prod.slug,
      category: prod.category,
      grade: prod.grade,
      unit: prod.unit,
      pricePerUnit: prod.pricePerUnit,
      quantity: qty,
      selectedSize: String(item?.selectedSize || prod.availableSizes[0] || 'Standard').slice(0, 80),
      image: prod.images[0] || '',
      lineTotal,
    });
  }

  subtotal = Math.round(subtotal * 100) / 100;
  const tax = Math.round(subtotal * TAX_RATE * 100) / 100;
  const shipping = subtotal >= 50000 ? 0 : 1250;
  const total = Math.round((subtotal + tax + shipping) * 100) / 100;
  const now = new Date().toISOString();

  const order: OrderRecord = {
    id: `ord-${crypto.randomUUID()}`,
    orderNumber: `SKHT-${Date.now().toString().slice(-6)}-${Math.floor(100 + Math.random() * 900)}`,
    userId: req.auth!.uid,
    items: orderItems,
    subtotal,
    tax,
    shipping,
    total,
    deliveryAddress: {
      label: String(rawAddress.label || 'Primary').trim().slice(0, 60),
      recipientName: String(rawAddress.recipientName || '').trim().slice(0, 120),
      phone: String(rawAddress.phone || contactPhone).trim().slice(0, 30),
      street: String(rawAddress.street).trim().slice(0, 240),
      city: String(rawAddress.city).trim().slice(0, 100),
      state: String(rawAddress.state).trim().slice(0, 100),
      postalCode: String(rawAddress.postalCode).trim().slice(0, 20),
      country: String(rawAddress.country || 'India').trim().slice(0, 80),
    },
    contactPhone,
    contactEmail,
    paymentMethod,
    notes,
    status: 'confirmed',
    statusHistory: [
      { status: 'confirmed', note: 'Order received and confirmed.', timestamp: now },
    ],
    createdAt: now,
    updatedAt: now,
  };

  db.orders.unshift(order);
  db.carts[req.auth!.uid] = [];
  saveDb(db);

  res.status(201).json({ order, orderId: order.id, orderNumber: order.orderNumber, total: order.total });
});

function restockOrderItems(db: ReturnType<typeof loadDb>, order: OrderRecord) {
  order.items.forEach((item) => {
    if (item.productId.startsWith('model-')) return;
    const prod = db.products.find((p) => p.id === item.productId);
    if (prod) {
      prod.stock = Math.round((prod.stock + item.quantity) * 100) / 100;
      prod.inStock = prod.active !== false && prod.stock > 0;
      prod.updatedAt = new Date().toISOString();
    }
  });
}

app.post('/api/orders/:id/cancel', requireAuth, (req: AuthenticatedRequest, res) => {
  const db = loadDb();
  const order = db.orders.find((o) => o.id === req.params.id);
  if (!order) {
    res.status(404).json({ error: 'Order not found.' });
    return;
  }
  if (order.userId !== req.auth!.uid && req.auth!.role !== 'admin') {
    res.status(403).json({ error: 'Forbidden.' });
    return;
  }
  if (order.status !== 'pending' && order.status !== 'confirmed') {
    res.status(400).json({ error: `Orders in "${order.status}" stage cannot be cancelled.` });
    return;
  }

  restockOrderItems(db, order);
  const now = new Date().toISOString();
  order.status = 'cancelled';
  order.statusHistory.push({
    status: 'cancelled',
    note: String(req.body?.reason || 'Cancelled by customer.').slice(0, 300),
    timestamp: now,
    updatedBy: req.auth!.uid,
  });
  order.updatedAt = now;
  saveDb(db);
  res.json({ order });
});

app.patch('/api/orders/:id/status', requireAdmin, (req: AuthenticatedRequest, res) => {
  const nextStatus = String(req.body?.status || '') as OrderRecord['status'];
  if (!ALLOWED_ORDER_STATUSES.includes(nextStatus)) {
    res.status(400).json({ error: 'Invalid order status.' });
    return;
  }
  const db = loadDb();
  const order = db.orders.find((o) => o.id === req.params.id);
  if (!order) {
    res.status(404).json({ error: 'Order not found.' });
    return;
  }
  if (nextStatus === 'cancelled' && order.status !== 'cancelled') {
    restockOrderItems(db, order);
  }
  const now = new Date().toISOString();
  order.status = nextStatus;
  order.statusHistory.push({
    status: nextStatus,
    note: String(req.body?.note || `Order status updated to ${nextStatus}.`).slice(0, 500),
    timestamp: now,
    updatedBy: req.auth!.uid,
  });
  order.updatedAt = now;
  saveDb(db);
  res.json({ order });
});

// =========================================================================
// QUOTATIONS
// =========================================================================
app.get('/api/quotations', requireAuth, (req: AuthenticatedRequest, res) => {
  const db = loadDb();
  const list =
    req.auth!.role === 'admin'
      ? db.quotations
      : db.quotations.filter((q) => q.userId === req.auth!.uid);
  res.json({ quotations: list });
});

app.post('/api/quotations', requireAuth, (req: AuthenticatedRequest, res) => {
  const category = String(req.body?.category || '') as MaterialCategory;
  const quantity = Number(req.body?.quantity);
  if (!ALLOWED_CATEGORIES.includes(category) || !Number.isFinite(quantity) || quantity <= 0) {
    res.status(400).json({ error: 'Valid category and quantity are required.' });
    return;
  }
  const now = new Date().toISOString();
  const quote: QuotationRecord = {
    id: `qt-${crypto.randomUUID()}`,
    quoteNumber: `QT-${Date.now().toString().slice(-6)}`,
    userId: req.auth!.uid,
    customerName: String(req.body?.customerName || '').trim().slice(0, 120),
    customerEmail: String(req.body?.customerEmail || '').trim().slice(0, 200),
    customerPhone: String(req.body?.customerPhone || '').trim().slice(0, 30),
    companyName: String(req.body?.companyName || '').trim().slice(0, 120),
    productId: String(req.body?.productId || '').trim(),
    productName: String(req.body?.productName || '').trim().slice(0, 200),
    category,
    quantity,
    unit: (ALLOWED_UNITS.includes(req.body?.unit) ? req.body.unit : 'kg') as PriceUnit,
    targetPrice:
      req.body?.targetPrice !== null && req.body?.targetPrice !== undefined && req.body?.targetPrice !== ''
        ? Number(req.body.targetPrice)
        : null,
    deliveryLocation: String(req.body?.deliveryLocation || '').trim().slice(0, 240),
    notes: String(req.body?.notes || '').trim().slice(0, 1000),
    status: 'pending',
    quotedPrice: null,
    adminNotes: '',
    validUntil: '',
    createdAt: now,
    updatedAt: now,
  };

  const db = loadDb();
  db.quotations.unshift(quote);
  saveDb(db);
  res.status(201).json({ quotation: quote });
});

app.patch('/api/quotations/:id', requireAdmin, (req, res) => {
  const decision = String(req.body?.status || '');
  if (decision !== 'approved' && decision !== 'rejected') {
    res.status(400).json({ error: 'Status must be approved or rejected.' });
    return;
  }
  const db = loadDb();
  const q = db.quotations.find((item) => item.id === req.params.id);
  if (!q) {
    res.status(404).json({ error: 'Quotation not found.' });
    return;
  }
  q.status = decision;
  q.quotedPrice =
    req.body?.quotedPrice !== null && req.body?.quotedPrice !== undefined && req.body?.quotedPrice !== ''
      ? Number(req.body.quotedPrice)
      : null;
  q.validUntil = String(req.body?.validUntil || '').slice(0, 40);
  q.adminNotes = String(req.body?.adminNotes || '').slice(0, 1000);
  q.updatedAt = new Date().toISOString();
  saveDb(db);
  res.json({ quotation: q });
});

// =========================================================================
// CONTACT MESSAGES & ADMIN USERS
// =========================================================================
app.post('/api/messages', (req, res) => {
  const name = String(req.body?.name || '').trim();
  const email = String(req.body?.email || '').trim();
  const message = String(req.body?.message || '').trim();
  if (name.length < 2 || !isValidEmail(email) || message.length < 10) {
    res.status(400).json({ error: 'Provide a valid name, email, and message (at least 10 characters).' });
    return;
  }
  const db = loadDb();
  const record = {
    id: `msg-${crypto.randomUUID()}`,
    name: name.slice(0, 120),
    email: email.slice(0, 200),
    phone: String(req.body?.phone || '').trim().slice(0, 30),
    company: String(req.body?.company || '').trim().slice(0, 120),
    subject: String(req.body?.subject || 'General Inquiry').trim().slice(0, 160),
    message: message.slice(0, 3000),
    status: 'new' as const,
    createdAt: new Date().toISOString(),
  };
  db.messages.unshift(record);
  saveDb(db);
  res.status(201).json({ message: record });
});

app.get('/api/messages', requireAdmin, (_req, res) => {
  const db = loadDb();
  res.json({ messages: db.messages });
});

app.get('/api/admin/users', requireAdmin, (_req, res) => {
  const db = loadDb();
  res.json({ users: db.users.map(toPublicUser) });
});

// Error handler
app.use((err: Error, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
  console.error('[SKHT API ERROR]', err.message);
  res.status(500).json({ error: 'Internal server error.' });
});

app.listen(PORT, () => {
  console.log(`[SKHT API] Server listening on http://localhost:${PORT}`);
});
