import type { MaterialCategory } from '../types';

export interface GalleryModel {
  id: string;
  category: MaterialCategory;
  label: string;
  imageUrl: string;
  isDefault?: boolean;
  createdAt?: number;
}

export interface GalleryCategoryMeta {
  id: MaterialCategory;
  title: string;
  prefix: 'S' | 'Z' | 'ST';
  defaultPricePerKg: number;
}

export const GALLERY_CATEGORIES: GalleryCategoryMeta[] = [
  {
    id: 'iron',
    title: 'Iron',
    prefix: 'S',
    defaultPricePerKg: 68,
  },
  {
    id: 'zinc',
    title: 'Zinc',
    prefix: 'Z',
    defaultPricePerKg: 295,
  },
  {
    id: 'steel',
    title: 'Steel',
    prefix: 'ST',
    defaultPricePerKg: 255,
  },
];

export const DEFAULT_GALLERY_MODELS: GalleryModel[] = [
  // Iron (s1 - s5)
  { id: 's1', category: 'iron', label: 'S1', imageUrl: '/images/models/s1.avif', isDefault: true },
  { id: 's2', category: 'iron', label: 'S2', imageUrl: '/images/models/s2.jpg', isDefault: true },
  { id: 's3', category: 'iron', label: 'S3', imageUrl: '/images/models/s3.jpg', isDefault: true },
  { id: 's4', category: 'iron', label: 'S4', imageUrl: '/images/models/s4.jpg', isDefault: true },
  { id: 's5', category: 'iron', label: 'S5', imageUrl: '/images/models/s5.jpg', isDefault: true },

  // Zinc (z1 - z5)
  { id: 'z1', category: 'zinc', label: 'Z1', imageUrl: '/images/models/z1.jpg', isDefault: true },
  { id: 'z2', category: 'zinc', label: 'Z2', imageUrl: '/images/models/z2.jpg', isDefault: true },
  { id: 'z3', category: 'zinc', label: 'Z3', imageUrl: '/images/models/z3.jpg', isDefault: true },
  { id: 'z4', category: 'zinc', label: 'Z4', imageUrl: '/images/models/z4.jpg', isDefault: true },
  { id: 'z5', category: 'zinc', label: 'Z5', imageUrl: '/images/models/z5.jpg', isDefault: true },

  // Steel (st1 - st5)
  { id: 'st1', category: 'steel', label: 'ST1', imageUrl: '/images/models/st1.jpg', isDefault: true },
  { id: 'st2', category: 'steel', label: 'ST2', imageUrl: '/images/models/st2.jpg', isDefault: true },
  { id: 'st3', category: 'steel', label: 'ST3', imageUrl: '/images/models/st3.jpg', isDefault: true },
  { id: 'st4', category: 'steel', label: 'ST4', imageUrl: '/images/models/st4.jpg', isDefault: true },
  { id: 'st5', category: 'steel', label: 'ST5', imageUrl: '/images/models/st5.jpg', isDefault: true },
];

export const DEFAULT_PRICE_PER_KG: Record<MaterialCategory, number> = {
  iron: 68,
  zinc: 295,
  steel: 255,
};

const CUSTOM_MODELS_KEY = 'skht_custom_models';
const CATEGORY_PRICES_KEY = 'skht_category_prices';

export function loadLocalCustomModels(): GalleryModel[] {
  try {
    const raw = localStorage.getItem(CUSTOM_MODELS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (m): m is GalleryModel =>
        m &&
        typeof m.id === 'string' &&
        (m.category === 'iron' || m.category === 'zinc' || m.category === 'steel') &&
        typeof m.label === 'string' &&
        typeof m.imageUrl === 'string'
    );
  } catch {
    return [];
  }
}

export function saveLocalCustomModels(models: GalleryModel[]): void {
  try {
    localStorage.setItem(CUSTOM_MODELS_KEY, JSON.stringify(models));
  } catch {
    // ignore storage quota errors
  }
}

export function loadLocalCategoryPrices(): Record<MaterialCategory, number> {
  try {
    const raw = localStorage.getItem(CATEGORY_PRICES_KEY);
    if (!raw) return { ...DEFAULT_PRICE_PER_KG };
    const parsed = JSON.parse(raw) as Partial<Record<MaterialCategory, number>>;
    return {
      iron: Number.isFinite(parsed.iron) && Number(parsed.iron) >= 0 ? Number(parsed.iron) : DEFAULT_PRICE_PER_KG.iron,
      zinc: Number.isFinite(parsed.zinc) && Number(parsed.zinc) >= 0 ? Number(parsed.zinc) : DEFAULT_PRICE_PER_KG.zinc,
      steel: Number.isFinite(parsed.steel) && Number(parsed.steel) >= 0 ? Number(parsed.steel) : DEFAULT_PRICE_PER_KG.steel,
    };
  } catch {
    return { ...DEFAULT_PRICE_PER_KG };
  }
}

export function saveLocalCategoryPrices(prices: Record<MaterialCategory, number>): void {
  try {
    localStorage.setItem(CATEGORY_PRICES_KEY, JSON.stringify(prices));
  } catch {
    // ignore storage errors
  }
}
