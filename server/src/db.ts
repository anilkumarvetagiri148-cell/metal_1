import fs from 'node:fs';
import path from 'node:path';
import {
  SEED_CATEGORIES,
  DEFAULT_GALLERY_MODELS,
  buildSeedProducts,
  type CategoryRecord,
  type ProductRecord,
  type GalleryModelRecord,
  type MaterialCategory,
  type PriceUnit,
} from './seed';

export interface UserRecord {
  uid: string;
  fullName: string;
  email: string;
  phoneNumber: string;
  role: 'customer' | 'admin';
  phoneVerified: boolean;
  emailVerified: boolean;
  wishlist: string[];
  salt: string;
  passwordHash: string;
  createdAt: string;
  updatedAt: string;
}

export interface AddressRecord {
  id: string;
  userId: string;
  label: string;
  recipientName: string;
  phone: string;
  street: string;
  city: string;
  state: string;
  postalCode: string;
  country: string;
  isDefault: boolean;
  createdAt: string;
}

export interface CartItemRecord {
  productId: string;
  slug: string;
  name: string;
  category: MaterialCategory;
  grade: string;
  pricePerUnit: number;
  unit: PriceUnit;
  quantity: number;
  selectedSize: string;
  image: string;
  maxStock: number;
}

export interface OrderRecord {
  id: string;
  orderNumber: string;
  userId: string;
  items: Array<{
    productId: string;
    name: string;
    slug: string;
    category: MaterialCategory;
    grade: string;
    unit: PriceUnit;
    pricePerUnit: number;
    quantity: number;
    selectedSize: string;
    image: string;
    lineTotal: number;
  }>;
  subtotal: number;
  tax: number;
  shipping: number;
  total: number;
  deliveryAddress: Omit<AddressRecord, 'id' | 'userId' | 'isDefault' | 'createdAt'>;
  contactPhone: string;
  contactEmail: string;
  paymentMethod: 'bank_transfer' | 'purchase_order' | 'cod';
  notes: string;
  status: 'pending' | 'confirmed' | 'processing' | 'shipped' | 'delivered' | 'cancelled';
  statusHistory: Array<{ status: string; note: string; timestamp: string; updatedBy?: string }>;
  createdAt: string;
  updatedAt: string;
}

export interface QuotationRecord {
  id: string;
  quoteNumber: string;
  userId: string;
  customerName: string;
  customerEmail: string;
  customerPhone: string;
  companyName: string;
  productId: string;
  productName: string;
  category: MaterialCategory;
  quantity: number;
  unit: PriceUnit;
  targetPrice: number | null;
  deliveryLocation: string;
  notes: string;
  status: 'pending' | 'approved' | 'rejected';
  quotedPrice: number | null;
  adminNotes: string;
  validUntil: string;
  createdAt: string;
  updatedAt: string;
}

export interface MessageRecord {
  id: string;
  name: string;
  email: string;
  phone: string;
  company: string;
  subject: string;
  message: string;
  status: 'new' | 'read' | 'resolved';
  createdAt: string;
}

export interface Database {
  users: UserRecord[];
  categories: CategoryRecord[];
  products: ProductRecord[];
  models: GalleryModelRecord[];
  carts: Record<string, CartItemRecord[]>;
  addresses: AddressRecord[];
  orders: OrderRecord[];
  quotations: QuotationRecord[];
  messages: MessageRecord[];
}

export function getDataFilePath(): string {
  const custom = process.env.DATA_FILE?.trim();
  if (custom) return path.resolve(custom);
  return path.resolve(__dirname, '../data/db.json');
}

export function getUploadsDir(): string {
  const custom = process.env.UPLOADS_DIR?.trim();
  if (custom) return path.resolve(custom);
  return path.resolve(__dirname, '../uploads');
}

function createInitialDb(): Database {
  return {
    users: [],
    categories: SEED_CATEGORIES.map((c) => ({ ...c, subTypes: [...c.subTypes] })),
    products: buildSeedProducts(),
    models: DEFAULT_GALLERY_MODELS.map((m) => ({ ...m })),
    carts: {},
    addresses: [],
    orders: [],
    quotations: [],
    messages: [],
  };
}

let cachedDb: Database | null = null;

export function loadDb(): Database {
  if (cachedDb) return cachedDb;
  const filePath = getDataFilePath();
  fs.mkdirSync(path.dirname(filePath), { recursive: true });
  fs.mkdirSync(getUploadsDir(), { recursive: true });

  if (!fs.existsSync(filePath)) {
    const initial = createInitialDb();
    cachedDb = initial;
    saveDb(initial);
    return initial;
  }

  try {
    const parsed = JSON.parse(fs.readFileSync(filePath, 'utf8')) as Partial<Database>;
    cachedDb = {
      users: Array.isArray(parsed.users) ? parsed.users : [],
      categories: Array.isArray(parsed.categories) && parsed.categories.length > 0
        ? parsed.categories.filter((c) => c.id === 'iron' || c.id === 'zinc' || c.id === 'steel')
        : SEED_CATEGORIES.map((c) => ({ ...c, subTypes: [...c.subTypes] })),
      products: Array.isArray(parsed.products) ? parsed.products : buildSeedProducts(),
      models: Array.isArray(parsed.models) && parsed.models.length > 0
        ? parsed.models
        : DEFAULT_GALLERY_MODELS.map((m) => ({ ...m })),
      carts: parsed.carts && typeof parsed.carts === 'object' ? parsed.carts : {},
      addresses: Array.isArray(parsed.addresses) ? parsed.addresses : [],
      orders: Array.isArray(parsed.orders) ? parsed.orders : [],
      quotations: Array.isArray(parsed.quotations) ? parsed.quotations : [],
      messages: Array.isArray(parsed.messages) ? parsed.messages : [],
    };
    return cachedDb;
  } catch {
    const initial = createInitialDb();
    cachedDb = initial;
    saveDb(initial);
    return initial;
  }
}

export function saveDb(db: Database): void {
  const filePath = getDataFilePath();
  fs.mkdirSync(path.dirname(filePath), { recursive: true });
  const tmpPath = `${filePath}.tmp`;
  fs.writeFileSync(tmpPath, JSON.stringify(db, null, 2), 'utf8');
  fs.renameSync(tmpPath, filePath);
  cachedDb = db;
}

export function toPublicUser(user: UserRecord) {
  return {
    uid: user.uid,
    fullName: user.fullName,
    email: user.email,
    phoneNumber: user.phoneNumber,
    role: user.role,
    phoneVerified: user.phoneVerified,
    emailVerified: user.emailVerified,
    wishlist: user.wishlist || [],
    createdAt: user.createdAt,
    updatedAt: user.updatedAt,
  };
}
