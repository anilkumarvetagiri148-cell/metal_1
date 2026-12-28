import * as admin from 'firebase-admin';
import { setGlobalOptions } from 'firebase-functions/v2';
import { onCall, onRequest, HttpsError } from 'firebase-functions/v2/https';
import { defineSecret } from 'firebase-functions/params';
import { sendTransactionalSms } from './smsGateway';

admin.initializeApp();

const REGION = 'us-central1';
setGlobalOptions({ region: REGION, maxInstances: 10 });

const db = admin.firestore();
const adminBootstrapSecret = defineSecret('ADMIN_BOOTSTRAP_SECRET');

const ALLOWED_ORDER_STATUSES = [
  'pending',
  'confirmed',
  'processing',
  'shipped',
  'delivered',
  'cancelled',
] as const;

const ALLOWED_PAYMENT_METHODS = ['bank_transfer', 'purchase_order', 'cod'] as const;

type OrderStatus = (typeof ALLOWED_ORDER_STATUSES)[number];
type PaymentMethod = (typeof ALLOWED_PAYMENT_METHODS)[number];

function normalizePhone(raw: string): string {
  const trimmed = raw.trim().replace(/[\s\-()]/g, '');
  if (!/^\+[1-9]\d{6,14}$/.test(trimmed)) {
    throw new HttpsError(
      'invalid-argument',
      'Phone number must be in valid E.164 format (e.g. +919876543210).'
    );
  }
  return trimmed;
}

function isValidEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) && email.length <= 200;
}

async function assertAdmin(auth: { uid: string; token: Record<string, unknown> } | undefined) {
  if (!auth) {
    throw new HttpsError('unauthenticated', 'Authentication is required.');
  }
  if (auth.token.admin !== true) {
    throw new HttpsError('permission-denied', 'Administrator privileges required.');
  }
  const adminSnap = await db.collection('admin').doc(auth.uid).get();
  if (!adminSnap.exists) {
    throw new HttpsError('permission-denied', 'Administrator record not found.');
  }
}

async function tryNotifySms(phone: string, text: string): Promise<void> {
  if (!phone) return;
  try {
    await sendTransactionalSms(phone, text);
  } catch (err) {
    // Do not fail order transactions if optional SMS notifications error out
    console.warn('Optional transactional SMS notification failed:', err);
  }
}

/**
 * Lightweight deployment health check endpoint.
 */
export const health = onRequest({ cors: true }, (_req, res) => {
  res.status(200).json({
    status: 'ok',
    service: 'ironpeak-metals-functions',
    region: REGION,
    timestamp: new Date().toISOString(),
  });
});

/**
 * Safely resolves an email address associated with a registered mobile number
 * so users can sign in with Mobile Number + Password via Firebase Auth without
 * exposing the `users` collection to unauthenticated queries.
 */
export const resolveEmailByPhone = onCall(async (request) => {
  const rawPhone = String(request.data?.phoneNumber ?? '');
  const phoneNumber = normalizePhone(rawPhone);

  // Primary lookup: Firestore `users` profile (for Email/Password + Mobile Number accounts)
  const snap = await db
    .collection('users')
    .where('phoneNumber', '==', phoneNumber)
    .limit(1)
    .get();

  if (!snap.empty) {
    const email = String(snap.docs[0].data()?.email ?? '').trim();
    if (email) return { email };
  }

  // Fallback lookup: Firebase Auth phoneNumber attribute (if linked previously)
  try {
    const authUser = await admin.auth().getUserByPhoneNumber(phoneNumber);
    if (authUser.email) return { email: authUser.email };
  } catch {
    // not found in Auth
  }

  throw new HttpsError(
    'not-found',
    'No account found for the provided mobile number.'
  );
});

/**
 * Creates or updates the caller's Firestore `users/{uid}` profile truthfully
 * using attributes from Firebase Authentication plus optional unique mobile number.
 */
export const completeUserProfile = onCall(async (request) => {
  if (!request.auth) {
    throw new HttpsError('unauthenticated', 'Sign in required.');
  }

  const uid = request.auth.uid;
  const fullName = String(request.data?.fullName ?? '').trim().slice(0, 120);
  const rawPhone = String(request.data?.phoneNumber ?? '').trim();
  const authUser = await admin.auth().getUser(uid);

  if (!authUser.email) {
    throw new HttpsError('failed-precondition', 'Account must include an email address.');
  }

  let phoneNumber = authUser.phoneNumber ?? '';
  if (!phoneNumber && rawPhone) {
    phoneNumber = normalizePhone(rawPhone);
    const conflict = await db
      .collection('users')
      .where('phoneNumber', '==', phoneNumber)
      .limit(1)
      .get();
    if (!conflict.empty && conflict.docs[0].id !== uid) {
      throw new HttpsError(
        'already-exists',
        'This mobile number is already registered with another account.'
      );
    }
  }

  const userRef = db.collection('users').doc(uid);
  const existing = await userRef.get();
  const now = admin.firestore.FieldValue.serverTimestamp();
  const isAdmin = authUser.customClaims?.admin === true;

  const payload: Record<string, unknown> = {
    uid,
    email: authUser.email,
    phoneNumber,
    phoneVerified: Boolean(authUser.phoneNumber),
    emailVerified: Boolean(authUser.emailVerified),
    role: isAdmin ? 'admin' : 'customer',
    updatedAt: now,
  };

  if (fullName.length >= 2) {
    payload.fullName = fullName;
    if (authUser.displayName !== fullName) {
      await admin.auth().updateUser(uid, { displayName: fullName });
    }
  } else if (!existing.exists) {
    payload.fullName = authUser.displayName || authUser.email.split('@')[0];
  }

  if (!existing.exists) {
    payload.wishlist = [];
    payload.createdAt = now;
  }

  await userRef.set(payload, { merge: true });

  return {
    uid,
    phoneNumber,
    phoneVerified: payload.phoneVerified,
    emailVerified: payload.emailVerified,
    role: payload.role,
  };
});

/**
 * Re-reads Firebase Auth verification flags and mirrors them truthfully to Firestore.
 */
export const syncVerificationStatus = onCall(async (request) => {
  if (!request.auth) {
    throw new HttpsError('unauthenticated', 'Sign in required.');
  }

  const uid = request.auth.uid;
  const authUser = await admin.auth().getUser(uid);
  const phoneVerified = Boolean(authUser.phoneNumber);
  const emailVerified = Boolean(authUser.emailVerified);

  await db.collection('users').doc(uid).set(
    {
      phoneNumber: authUser.phoneNumber ?? '',
      phoneVerified,
      emailVerified,
      updatedAt: admin.firestore.FieldValue.serverTimestamp(),
    },
    { merge: true }
  );

  return { phoneVerified, emailVerified, phoneNumber: authUser.phoneNumber ?? '' };
});

/**
 * One-time secure admin bootstrap guarded by Firebase Secret `ADMIN_BOOTSTRAP_SECRET`.
 * Set the secret via: firebase functions:secrets:set ADMIN_BOOTSTRAP_SECRET
 */
export const bootstrapFirstAdmin = onCall(
  { secrets: [adminBootstrapSecret] },
  async (request) => {
    if (!request.auth) {
      throw new HttpsError('unauthenticated', 'Sign in required.');
    }

    const providedSecret = String(request.data?.secret ?? '');
    const configuredSecret = adminBootstrapSecret.value();
    if (!configuredSecret || configuredSecret.length < 16 || providedSecret !== configuredSecret) {
      throw new HttpsError('permission-denied', 'Invalid bootstrap secret.');
    }

    const uid = request.auth.uid;
    const authUser = await admin.auth().getUser(uid);

    await admin.auth().setCustomUserClaims(uid, {
      ...(authUser.customClaims ?? {}),
      admin: true,
    });

    await db.collection('admin').doc(uid).set({
      uid,
      email: authUser.email ?? '',
      displayName: authUser.displayName ?? 'Administrator',
      permissions: ['products', 'inventory', 'orders', 'quotations', 'users', 'messages'],
      createdAt: admin.firestore.FieldValue.serverTimestamp(),
    });

    await db.collection('users').doc(uid).set(
      {
        role: 'admin',
        updatedAt: admin.firestore.FieldValue.serverTimestamp(),
      },
      { merge: true }
    );

    return { ok: true, uid };
  }
);

/**
 * Grants or revokes administrator privileges. Caller must already be an admin.
 */
export const setAdminRole = onCall(async (request) => {
  await assertAdmin(request.auth);

  const targetUid = String(request.data?.targetUid ?? '').trim();
  const grant = Boolean(request.data?.grant);
  if (!targetUid) {
    throw new HttpsError('invalid-argument', 'targetUid is required.');
  }

  const targetUser = await admin.auth().getUser(targetUid);
  const claims = { ...(targetUser.customClaims ?? {}) };

  if (grant) {
    claims.admin = true;
    await db.collection('admin').doc(targetUid).set({
      uid: targetUid,
      email: targetUser.email ?? '',
      displayName: targetUser.displayName ?? 'Administrator',
      permissions: ['products', 'inventory', 'orders', 'quotations', 'users', 'messages'],
      createdAt: admin.firestore.FieldValue.serverTimestamp(),
    });
  } else {
    delete claims.admin;
    await db.collection('admin').doc(targetUid).delete();
  }

  await admin.auth().setCustomUserClaims(targetUid, claims);
  await db.collection('users').doc(targetUid).set(
    {
      role: grant ? 'admin' : 'customer',
      updatedAt: admin.firestore.FieldValue.serverTimestamp(),
    },
    { merge: true }
  );

  return { ok: true, targetUid, admin: grant };
});

interface CheckoutItemInput {
  productId: string;
  quantity: number;
  selectedSize?: string;
}

/**
 * Transactional order creation: reads authoritative product prices and stock from Firestore,
 * verifies availability, computes subtotal/tax/shipping server-side, decrements stock,
 * writes the order document, and clears the user's cart.
 */
export const createOrderFromCart = onCall(async (request) => {
  if (!request.auth) {
    throw new HttpsError('unauthenticated', 'Please sign in to place an order.');
  }

  const uid = request.auth.uid;
  const itemsInput = (request.data?.items ?? []) as CheckoutItemInput[];
  const rawAddress = request.data?.deliveryAddress;
  const contactPhone = String(request.data?.contactPhone ?? '').trim();
  const contactEmail = String(request.data?.contactEmail ?? '').trim();
  const rawMethod = String(request.data?.paymentMethod ?? 'bank_transfer') as PaymentMethod;
  const paymentMethod: PaymentMethod = ALLOWED_PAYMENT_METHODS.includes(rawMethod)
    ? rawMethod
    : 'bank_transfer';
  const notes = String(request.data?.notes ?? '').trim().slice(0, 1000);

  if (!Array.isArray(itemsInput) || itemsInput.length === 0 || itemsInput.length > 50) {
    throw new HttpsError('invalid-argument', 'Order must contain between 1 and 50 items.');
  }
  if (
    !rawAddress ||
    !String(rawAddress.street ?? '').trim() ||
    !String(rawAddress.city ?? '').trim() ||
    !String(rawAddress.state ?? '').trim() ||
    !String(rawAddress.postalCode ?? '').trim()
  ) {
    throw new HttpsError('invalid-argument', 'Complete delivery address is required.');
  }
  if (!contactPhone || !isValidEmail(contactEmail)) {
    throw new HttpsError('invalid-argument', 'Valid contact phone and email are required.');
  }

  const deliveryAddress = {
    label: String(rawAddress.label ?? 'Primary').trim().slice(0, 60),
    recipientName: String(rawAddress.recipientName ?? '').trim().slice(0, 120),
    phone: String(rawAddress.phone ?? contactPhone).trim().slice(0, 30),
    street: String(rawAddress.street).trim().slice(0, 240),
    city: String(rawAddress.city).trim().slice(0, 100),
    state: String(rawAddress.state).trim().slice(0, 100),
    postalCode: String(rawAddress.postalCode).trim().slice(0, 20),
    country: String(rawAddress.country ?? 'India').trim().slice(0, 80),
  };

  const taxRate = 0.18;
  const orderRef = db.collection('orders').doc();
  const orderNumber = `IPK-${Date.now().toString().slice(-6)}-${Math.floor(100 + Math.random() * 900)}`;

  const result = await db.runTransaction(async (tx) => {
    const orderItems: Array<Record<string, unknown>> = [];
    let subtotal = 0;

    for (const item of itemsInput) {
      const qty = Number(item.quantity);
      if (!item.productId || !Number.isFinite(qty) || qty <= 0) {
        throw new HttpsError('invalid-argument', 'Invalid item quantity.');
      }

      const productRef = db.collection('products').doc(String(item.productId));
      const productSnap = await tx.get(productRef);
      if (!productSnap.exists) {
        throw new HttpsError('not-found', `Product not found: ${item.productId}`);
      }

      const p = productSnap.data()!;
      if (p.active === false || p.availabilityStatus === 'discontinued') {
        throw new HttpsError(
          'failed-precondition',
          `${p.name} is currently unavailable for purchase.`
        );
      }
      const currentStock = Number(p.stock ?? 0);
      if (p.inStock === false || currentStock < qty) {
        throw new HttpsError(
          'failed-precondition',
          `Insufficient stock for ${p.name}. Available: ${currentStock} ${p.unit}.`
        );
      }

      const unitPrice = Number(p.pricePerUnit);
      const lineTotal = Math.round(unitPrice * qty * 100) / 100;
      subtotal += lineTotal;

      const newStock = Math.round((currentStock - qty) * 100) / 100;
      tx.update(productRef, {
        stock: newStock,
        inStock: newStock > 0,
        updatedAt: admin.firestore.FieldValue.serverTimestamp(),
      });

      orderItems.push({
        productId: String(item.productId),
        name: p.name,
        slug: p.slug,
        category: p.category,
        grade: p.grade,
        unit: p.unit,
        pricePerUnit: unitPrice,
        quantity: qty,
        selectedSize: String(item.selectedSize ?? p.availableSizes?.[0] ?? 'Standard').slice(0, 80),
        image: p.images?.[0] ?? '',
        lineTotal,
      });
    }

    subtotal = Math.round(subtotal * 100) / 100;
    const tax = Math.round(subtotal * taxRate * 100) / 100;
    const shipping = subtotal >= 50000 ? 0 : 1250;
    const total = Math.round((subtotal + tax + shipping) * 100) / 100;
    const nowIso = new Date().toISOString();

    tx.set(orderRef, {
      id: orderRef.id,
      orderNumber,
      userId: uid,
      items: orderItems,
      subtotal,
      tax,
      shipping,
      total,
      deliveryAddress,
      contactPhone,
      contactEmail,
      paymentMethod,
      notes,
      status: 'confirmed',
      statusHistory: [
        {
          status: 'confirmed',
          note: 'Order received and inventory reserved.',
          timestamp: nowIso,
        },
      ],
      createdAt: admin.firestore.FieldValue.serverTimestamp(),
      updatedAt: admin.firestore.FieldValue.serverTimestamp(),
    });

    tx.set(
      db.collection('cart').doc(uid),
      { items: [], updatedAt: admin.firestore.FieldValue.serverTimestamp() },
      { merge: true }
    );

    return { orderId: orderRef.id, orderNumber, total };
  });

  await tryNotifySms(
    contactPhone,
    `IronPeak Metals: Order ${result.orderNumber} confirmed (Total INR ${result.total.toFixed(2)}).`
  );

  return result;
});

/**
 * Allows a customer to cancel their own pending/confirmed order and restocks inventory atomically.
 */
export const cancelMyOrder = onCall(async (request) => {
  if (!request.auth) {
    throw new HttpsError('unauthenticated', 'Sign in required.');
  }

  const orderId = String(request.data?.orderId ?? '').trim();
  const reason = String(request.data?.reason ?? 'Cancelled by customer.').trim().slice(0, 300);
  if (!orderId) {
    throw new HttpsError('invalid-argument', 'orderId is required.');
  }

  const orderRef = db.collection('orders').doc(orderId);
  await db.runTransaction(async (tx) => {
    const snap = await tx.get(orderRef);
    if (!snap.exists) {
      throw new HttpsError('not-found', 'Order not found.');
    }
    const order = snap.data()!;
    if (order.userId !== request.auth!.uid) {
      throw new HttpsError('permission-denied', 'You can only cancel your own orders.');
    }
    if (order.status !== 'pending' && order.status !== 'confirmed') {
      throw new HttpsError(
        'failed-precondition',
        `Orders in "${order.status}" stage cannot be self-cancelled. Please contact support.`
      );
    }

    const items = (order.items ?? []) as Array<{ productId: string; quantity: number }>;
    for (const item of items) {
      const prodRef = db.collection('products').doc(item.productId);
      const prodSnap = await tx.get(prodRef);
      if (prodSnap.exists) {
        const restocked = Number(prodSnap.data()!.stock ?? 0) + Number(item.quantity ?? 0);
        tx.update(prodRef, {
          stock: restocked,
          inStock: restocked > 0,
          updatedAt: admin.firestore.FieldValue.serverTimestamp(),
        });
      }
    }

    const history = Array.isArray(order.statusHistory) ? [...order.statusHistory] : [];
    history.push({
      status: 'cancelled',
      note: reason,
      timestamp: new Date().toISOString(),
      updatedBy: request.auth!.uid,
    });

    tx.update(orderRef, {
      status: 'cancelled',
      statusHistory: history,
      updatedAt: admin.firestore.FieldValue.serverTimestamp(),
    });
  });

  return { ok: true, orderId, status: 'cancelled' };
});

/**
 * Admin-only order status progression with automatic cancellation restock.
 */
export const updateOrderStatus = onCall(async (request) => {
  await assertAdmin(request.auth);

  const orderId = String(request.data?.orderId ?? '').trim();
  const nextStatus = String(request.data?.status ?? '') as OrderStatus;
  const note = String(request.data?.note ?? '').trim().slice(0, 500);

  if (!orderId || !ALLOWED_ORDER_STATUSES.includes(nextStatus)) {
    throw new HttpsError('invalid-argument', 'Valid orderId and status are required.');
  }

  const orderRef = db.collection('orders').doc(orderId);
  let notifyPhone = '';
  let orderNumber = '';

  await db.runTransaction(async (tx) => {
    const snap = await tx.get(orderRef);
    if (!snap.exists) {
      throw new HttpsError('not-found', 'Order not found.');
    }
    const order = snap.data()!;
    const prevStatus = order.status as OrderStatus;
    notifyPhone = String(order.contactPhone ?? '');
    orderNumber = String(order.orderNumber ?? orderId);

    // Restock products once if transitioning into cancelled from a non-cancelled state
    if (nextStatus === 'cancelled' && prevStatus !== 'cancelled') {
      const items = (order.items ?? []) as Array<{ productId: string; quantity: number }>;
      for (const item of items) {
        const prodRef = db.collection('products').doc(item.productId);
        const prodSnap = await tx.get(prodRef);
        if (prodSnap.exists) {
          const restocked = Number(prodSnap.data()!.stock ?? 0) + Number(item.quantity ?? 0);
          tx.update(prodRef, {
            stock: restocked,
            inStock: restocked > 0,
            updatedAt: admin.firestore.FieldValue.serverTimestamp(),
          });
        }
      }
    }

    const history = Array.isArray(order.statusHistory) ? [...order.statusHistory] : [];
    history.push({
      status: nextStatus,
      note: note || `Order status updated to ${nextStatus}.`,
      timestamp: new Date().toISOString(),
      updatedBy: request.auth!.uid,
    });

    tx.update(orderRef, {
      status: nextStatus,
      statusHistory: history,
      updatedAt: admin.firestore.FieldValue.serverTimestamp(),
    });
  });

  await tryNotifySms(
    notifyPhone,
    `IronPeak Metals: Order ${orderNumber} status updated to ${nextStatus.toUpperCase()}.`
  );

  return { ok: true, orderId, status: nextStatus };
});

/**
 * Admin-only quotation approval/rejection with optional quoted price & validity.
 */
export const reviewQuotation = onCall(async (request) => {
  await assertAdmin(request.auth);

  const quoteId = String(request.data?.quoteId ?? '').trim();
  const decision = String(request.data?.status ?? '');
  const quotedPrice =
    request.data?.quotedPrice !== undefined && request.data?.quotedPrice !== null
      ? Number(request.data.quotedPrice)
      : null;
  const adminNotes = String(request.data?.adminNotes ?? '').trim().slice(0, 1000);
  const validUntil = String(request.data?.validUntil ?? '').trim().slice(0, 40);

  if (!quoteId || (decision !== 'approved' && decision !== 'rejected')) {
    throw new HttpsError('invalid-argument', 'Valid quoteId and status (approved/rejected) required.');
  }
  if (quotedPrice !== null && (!Number.isFinite(quotedPrice) || quotedPrice < 0)) {
    throw new HttpsError('invalid-argument', 'Quoted price must be a non-negative number.');
  }

  const quoteRef = db.collection('quotations').doc(quoteId);
  const snap = await quoteRef.get();
  if (!snap.exists) {
    throw new HttpsError('not-found', 'Quotation not found.');
  }

  await quoteRef.update({
    status: decision,
    quotedPrice,
    adminNotes,
    validUntil,
    reviewedBy: request.auth!.uid,
    updatedAt: admin.firestore.FieldValue.serverTimestamp(),
  });

  const q = snap.data()!;
  await tryNotifySms(
    String(q.customerPhone ?? ''),
    `IronPeak Metals: Quotation ${q.quoteNumber ?? quoteId} has been ${decision.toUpperCase()}.`
  );

  return { ok: true, quoteId, status: decision };
});
