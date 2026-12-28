export type MaterialCategory = 'iron' | 'zinc' | 'steel';

export type PriceUnit = 'kg' | 'ton' | 'piece' | 'meter';

export type AvailabilityStatus = 'in_stock' | 'out_of_stock' | 'made_to_order' | 'discontinued';

export interface CategoryInfo {
  id: MaterialCategory;
  name: string;
  tagline: string;
  description: string;
  image: string;
  subTypes: string[];
  gradeExamples: string[];
  applications: string[];
}

export interface Product {
  id: string;
  slug: string;
  name: string;
  category: MaterialCategory;
  subType: string;
  description: string;
  grade: string;
  availableSizes: string[];
  thickness: string;
  weight: string;
  pricePerUnit: number;
  unit: PriceUnit;
  stock: number;
  inStock: boolean;
  active?: boolean;
  availabilityStatus?: AvailabilityStatus;
  featured: boolean;
  images: string[];
  specifications: Record<string, string>;
  minOrderQty: number;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface UserProfile {
  uid: string;
  fullName: string;
  email: string;
  phoneNumber: string;
  role: 'customer' | 'admin';
  phoneVerified: boolean;
  emailVerified: boolean;
  wishlist: string[];
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface Address {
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
  createdAt?: unknown;
}

export interface CartItem {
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

export type OrderStatus =
  | 'pending'
  | 'confirmed'
  | 'processing'
  | 'shipped'
  | 'delivered'
  | 'cancelled';

export interface OrderItem {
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
}

export interface OrderStatusEntry {
  status: OrderStatus;
  note: string;
  timestamp: string;
  updatedBy?: string;
}

export interface Order {
  id: string;
  orderNumber: string;
  userId: string;
  items: OrderItem[];
  subtotal: number;
  tax: number;
  shipping: number;
  total: number;
  deliveryAddress: Omit<Address, 'id' | 'userId' | 'isDefault' | 'createdAt'>;
  contactPhone: string;
  contactEmail: string;
  paymentMethod: 'bank_transfer' | 'purchase_order' | 'cod';
  notes: string;
  status: OrderStatus;
  statusHistory: OrderStatusEntry[];
  createdAt?: unknown;
  updatedAt?: unknown;
}

export type QuotationStatus = 'pending' | 'approved' | 'rejected';

export interface Quotation {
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
  status: QuotationStatus;
  quotedPrice: number | null;
  adminNotes: string;
  validUntil: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface ContactMessage {
  id: string;
  name: string;
  email: string;
  phone: string;
  company: string;
  subject: string;
  message: string;
  status: 'new' | 'read' | 'resolved';
  createdAt?: unknown;
}
