import type { Address, Order, Quotation, UserProfile } from '../types';

const ACCOUNTS_KEY = 'ironpeak_local_accounts';
const SESSION_KEY = 'ironpeak_local_session_uid';
const ORDERS_KEY = 'ironpeak_local_orders';
const QUOTES_KEY = 'ironpeak_local_quotes';
const ADDRESSES_KEY = 'ironpeak_local_addresses';

interface StoredLocalAccount {
  uid: string;
  fullName: string;
  email: string;
  phoneNumber: string;
  salt: string;
  passwordHash: string;
  wishlist: string[];
  createdAt: string;
}

function readJson<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

function writeJson<T>(key: string, value: T): void {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // ignore storage quota errors
  }
}

function generateSalt(): string {
  const bytes = new Uint8Array(16);
  crypto.getRandomValues(bytes);
  return Array.from(bytes)
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

async function hashPassword(password: string, salt: string): Promise<string> {
  const data = new TextEncoder().encode(`${salt}:${password}`);
  const digest = await crypto.subtle.digest('SHA-256', data);
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

function normalizeEmail(email: string): string {
  return email.trim().toLowerCase();
}

function normalizePhone(phone: string): string {
  return phone.trim().replace(/[\s\-()]/g, '');
}

function toProfile(acc: StoredLocalAccount): UserProfile {
  return {
    uid: acc.uid,
    fullName: acc.fullName,
    email: acc.email,
    phoneNumber: acc.phoneNumber,
    role: 'customer',
    phoneVerified: false,
    emailVerified: false,
    wishlist: acc.wishlist || [],
    createdAt: acc.createdAt,
  };
}

export function getLocalSessionProfile(): UserProfile | null {
  const uid = localStorage.getItem(SESSION_KEY);
  if (!uid) return null;
  const accounts = readJson<StoredLocalAccount[]>(ACCOUNTS_KEY, []);
  const found = accounts.find((a) => a.uid === uid);
  return found ? toProfile(found) : null;
}

export async function localRegister(
  fullName: string,
  phoneE164: string,
  email: string,
  password: string
): Promise<UserProfile> {
  const cleanEmail = normalizeEmail(email);
  const cleanPhone = normalizePhone(phoneE164);
  const accounts = readJson<StoredLocalAccount[]>(ACCOUNTS_KEY, []);

  if (accounts.some((a) => a.email === cleanEmail)) {
    throw new Error('An account with this email address already exists.');
  }
  if (accounts.some((a) => a.phoneNumber === cleanPhone)) {
    throw new Error('An account with this mobile number already exists.');
  }

  const salt = generateSalt();
  const passwordHash = await hashPassword(password, salt);
  const account: StoredLocalAccount = {
    uid: `local-${Date.now()}-${Math.floor(Math.random() * 10000)}`,
    fullName: fullName.trim(),
    email: cleanEmail,
    phoneNumber: cleanPhone,
    salt,
    passwordHash,
    wishlist: [],
    createdAt: new Date().toISOString(),
  };

  accounts.push(account);
  writeJson(ACCOUNTS_KEY, accounts);
  localStorage.setItem(SESSION_KEY, account.uid);
  return toProfile(account);
}

export async function localLoginByEmail(email: string, password: string): Promise<UserProfile> {
  const cleanEmail = normalizeEmail(email);
  const accounts = readJson<StoredLocalAccount[]>(ACCOUNTS_KEY, []);
  const found = accounts.find((a) => a.email === cleanEmail);
  if (!found) {
    throw new Error('No account found with this email address.');
  }
  const hash = await hashPassword(password, found.salt);
  if (hash !== found.passwordHash) {
    throw new Error('Incorrect password. Please try again.');
  }
  localStorage.setItem(SESSION_KEY, found.uid);
  return toProfile(found);
}

export async function localLoginByPhone(phoneE164: string, password: string): Promise<UserProfile> {
  const cleanPhone = normalizePhone(phoneE164);
  const accounts = readJson<StoredLocalAccount[]>(ACCOUNTS_KEY, []);
  const digitsOnly = cleanPhone.replace(/\D/g, '');
  const found = accounts.find(
    (a) =>
      a.phoneNumber === cleanPhone ||
      a.phoneNumber.replace(/\D/g, '') === digitsOnly ||
      (digitsOnly.length >= 10 && a.phoneNumber.replace(/\D/g, '').endsWith(digitsOnly.slice(-10)))
  );
  if (!found) {
    throw new Error('No account found with this mobile number.');
  }
  const hash = await hashPassword(password, found.salt);
  if (hash !== found.passwordHash) {
    throw new Error('Incorrect password. Please try again.');
  }
  localStorage.setItem(SESSION_KEY, found.uid);
  return toProfile(found);
}

export function localLogout(): void {
  localStorage.removeItem(SESSION_KEY);
}

export function localUpdateFullName(uid: string, fullName: string): UserProfile | null {
  const accounts = readJson<StoredLocalAccount[]>(ACCOUNTS_KEY, []);
  const idx = accounts.findIndex((a) => a.uid === uid);
  if (idx < 0) return null;
  accounts[idx] = { ...accounts[idx], fullName: fullName.trim() };
  writeJson(ACCOUNTS_KEY, accounts);
  return toProfile(accounts[idx]);
}

export function localToggleWishlist(uid: string, productId: string): UserProfile | null {
  const accounts = readJson<StoredLocalAccount[]>(ACCOUNTS_KEY, []);
  const idx = accounts.findIndex((a) => a.uid === uid);
  if (idx < 0) return null;
  const current = accounts[idx].wishlist || [];
  accounts[idx] = {
    ...accounts[idx],
    wishlist: current.includes(productId)
      ? current.filter((id) => id !== productId)
      : [...current, productId],
  };
  writeJson(ACCOUNTS_KEY, accounts);
  return toProfile(accounts[idx]);
}

export async function localChangePassword(
  uid: string,
  currentPassword: string,
  newPassword: string
): Promise<void> {
  const accounts = readJson<StoredLocalAccount[]>(ACCOUNTS_KEY, []);
  const idx = accounts.findIndex((a) => a.uid === uid);
  if (idx < 0) throw new Error('Account not found.');
  const checkHash = await hashPassword(currentPassword, accounts[idx].salt);
  if (checkHash !== accounts[idx].passwordHash) {
    throw new Error('Current password is incorrect.');
  }
  const nextSalt = generateSalt();
  const nextHash = await hashPassword(newPassword, nextSalt);
  accounts[idx] = { ...accounts[idx], salt: nextSalt, passwordHash: nextHash };
  writeJson(ACCOUNTS_KEY, accounts);
}

// Local Orders / Quotes / Addresses (for preview mode when Firebase is not yet configured)
export function getLocalOrders(userId: string): Order[] {
  return readJson<Order[]>(ORDERS_KEY, []).filter((o) => o.userId === userId);
}

export function getLocalOrderById(orderId: string): Order | null {
  return readJson<Order[]>(ORDERS_KEY, []).find((o) => o.id === orderId) || null;
}

export function saveLocalOrder(order: Order): Order {
  const all = readJson<Order[]>(ORDERS_KEY, []);
  all.unshift(order);
  writeJson(ORDERS_KEY, all);
  return order;
}

export function cancelLocalOrder(orderId: string, userId: string): Order | null {
  const all = readJson<Order[]>(ORDERS_KEY, []);
  const idx = all.findIndex((o) => o.id === orderId && o.userId === userId);
  if (idx < 0) return null;
  const order = all[idx];
  if (order.status !== 'pending' && order.status !== 'confirmed') return null;
  const updated: Order = {
    ...order,
    status: 'cancelled',
    statusHistory: [
      ...(order.statusHistory || []),
      {
        status: 'cancelled',
        note: 'Cancelled by customer.',
        timestamp: new Date().toISOString(),
      },
    ],
  };
  all[idx] = updated;
  writeJson(ORDERS_KEY, all);
  return updated;
}

export function getLocalQuotes(userId: string): Quotation[] {
  return readJson<Quotation[]>(QUOTES_KEY, []).filter((q) => q.userId === userId);
}

export function saveLocalQuote(quote: Quotation): Quotation {
  const all = readJson<Quotation[]>(QUOTES_KEY, []);
  all.unshift(quote);
  writeJson(QUOTES_KEY, all);
  return quote;
}

export function getLocalAddresses(userId: string): Address[] {
  return readJson<Address[]>(ADDRESSES_KEY, []).filter((a) => a.userId === userId);
}

export function saveLocalAddress(address: Address): Address {
  const all = readJson<Address[]>(ADDRESSES_KEY, []);
  all.push(address);
  writeJson(ADDRESSES_KEY, all);
  return address;
}

export function deleteLocalAddress(id: string): void {
  const all = readJson<Address[]>(ADDRESSES_KEY, []).filter((a) => a.id !== id);
  writeJson(ADDRESSES_KEY, all);
}
