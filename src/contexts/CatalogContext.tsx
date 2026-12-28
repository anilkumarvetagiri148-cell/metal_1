import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { apiRequest, resolveMediaUrl } from '../lib/api';
import { useAuth } from './AuthContext';
import { SEED_CATEGORIES, SEED_PRODUCTS } from '../data/seedCatalog';
import type { CategoryInfo, MaterialCategory, Product } from '../types';

interface CatalogContextValue {
  products: Product[];
  allProducts: Product[];
  categories: CategoryInfo[];
  subcategoriesByCategory: Record<MaterialCategory, string[]>;
  grades: string[];
  loading: boolean;
  usingPreviewCatalog: boolean;
  refreshCatalog: () => Promise<void>;
  getProductBySlug: (slug: string) => Product | undefined;
}

const CatalogContext = createContext<CatalogContextValue | null>(null);

export function isProductActive(p: Product): boolean {
  return p.active !== false && p.availabilityStatus !== 'discontinued';
}

export const CatalogProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { isAdmin } = useAuth();
  const [allProducts, setAllProducts] = useState<Product[]>(SEED_PRODUCTS);
  const [categories, setCategories] = useState<CategoryInfo[]>(SEED_CATEGORIES);
  const [loading, setLoading] = useState(true);
  const [usingPreviewCatalog, setUsingPreviewCatalog] = useState(false);

  const refreshCatalog = useCallback(async () => {
    try {
      const [catRes, prodRes] = await Promise.all([
        apiRequest<{ categories: CategoryInfo[] }>('/api/categories'),
        apiRequest<{ products: Product[] }>(
          isAdmin ? '/api/products?includeInactive=true' : '/api/products'
        ),
      ]);

      if (Array.isArray(catRes.categories) && catRes.categories.length > 0) {
        setCategories(
          catRes.categories.filter((c) => c.id === 'iron' || c.id === 'zinc' || c.id === 'steel')
        );
      }

      if (Array.isArray(prodRes.products)) {
        setAllProducts(
          prodRes.products
            .filter((p) => p.category === 'iron' || p.category === 'zinc' || p.category === 'steel')
            .map((p) => ({
              ...p,
              images: (p.images || []).map(resolveMediaUrl),
            }))
        );
      }
      setUsingPreviewCatalog(false);
    } catch {
      // Fallback cleanly if API temporarily unreachable
      setUsingPreviewCatalog(true);
    } finally {
      setLoading(false);
    }
  }, [isAdmin]);

  useEffect(() => {
    refreshCatalog();
  }, [refreshCatalog]);

  const products = useMemo(() => allProducts.filter(isProductActive), [allProducts]);

  const subcategoriesByCategory = useMemo(() => {
    const map: Record<MaterialCategory, Set<string>> = {
      iron: new Set<string>(),
      zinc: new Set<string>(),
      steel: new Set<string>(),
    };
    categories.forEach((cat) => {
      (cat.subTypes || []).forEach((s) => {
        if (s && s.trim()) map[cat.id].add(s.trim());
      });
    });
    allProducts.forEach((p) => {
      if (p.subType && p.subType.trim() && map[p.category]) {
        map[p.category].add(p.subType.trim());
      }
    });
    return {
      iron: Array.from(map.iron).sort(),
      zinc: Array.from(map.zinc).sort(),
      steel: Array.from(map.steel).sort(),
    };
  }, [categories, allProducts]);

  const grades = useMemo(
    () => Array.from(new Set(products.map((p) => p.grade))).sort(),
    [products]
  );

  const getProductBySlug = (slug: string) => products.find((p) => p.slug === slug);

  return (
    <CatalogContext.Provider
      value={{
        products,
        allProducts,
        categories,
        subcategoriesByCategory,
        grades,
        loading,
        usingPreviewCatalog,
        refreshCatalog,
        getProductBySlug,
      }}
    >
      {children}
    </CatalogContext.Provider>
  );
};

export function useCatalog() {
  const ctx = useContext(CatalogContext);
  if (!ctx) throw new Error('useCatalog must be used within CatalogProvider');
  return ctx;
}
