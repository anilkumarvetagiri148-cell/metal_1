import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';
import { collection, onSnapshot, query, orderBy } from 'firebase/firestore';
import { db, isFirebaseConfigured } from '../lib/firebase';
import { SEED_CATEGORIES, SEED_PRODUCTS } from '../data/seedCatalog';
import type { CategoryInfo, Product } from '../types';

interface CatalogContextValue {
  products: Product[];
  categories: CategoryInfo[];
  grades: string[];
  loading: boolean;
  usingPreviewCatalog: boolean;
  getProductBySlug: (slug: string) => Product | undefined;
}

const CatalogContext = createContext<CatalogContextValue | null>(null);

export const CatalogProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [products, setProducts] = useState<Product[]>(SEED_PRODUCTS);
  const [categories, setCategories] = useState<CategoryInfo[]>(SEED_CATEGORIES);
  const [loading, setLoading] = useState(isFirebaseConfigured);
  const [usingPreviewCatalog, setUsingPreviewCatalog] = useState(!isFirebaseConfigured);

  useEffect(() => {
    if (!isFirebaseConfigured || !db) {
      setLoading(false);
      setUsingPreviewCatalog(true);
      return;
    }

    const unsubCategories = onSnapshot(
      collection(db, 'categories'),
      (snap) => {
        if (!snap.empty) {
          const allowed = snap.docs
            .map((d) => ({ ...(d.data() as CategoryInfo), id: d.id as CategoryInfo['id'] }))
            .filter((c) => c.id === 'iron' || c.id === 'zinc' || c.id === 'steel');
          if (allowed.length > 0) {
            const order: Record<string, number> = { iron: 0, zinc: 1, steel: 2 };
            allowed.sort((a, b) => (order[a.id] ?? 9) - (order[b.id] ?? 9));
            setCategories(allowed);
          }
        }
      },
      () => {
        // Keep seeded fallback categories for display
      }
    );

    const q = query(collection(db, 'products'), orderBy('name', 'asc'));
    const unsubProducts = onSnapshot(
      q,
      (snap) => {
        if (!snap.empty) {
          const list = snap.docs
            .map((d) => ({ ...(d.data() as Product), id: d.id }))
            .filter((p) => p.category === 'iron' || p.category === 'zinc' || p.category === 'steel');
          setProducts(list);
          setUsingPreviewCatalog(false);
        } else {
          // Firestore connected, not yet seeded — display reference catalog cleanly
          setProducts(SEED_PRODUCTS);
          setUsingPreviewCatalog(true);
        }
        setLoading(false);
      },
      () => {
        setProducts(SEED_PRODUCTS);
        setUsingPreviewCatalog(true);
        setLoading(false);
      }
    );

    return () => {
      unsubCategories();
      unsubProducts();
    };
  }, []);

  const grades = useMemo(
    () => Array.from(new Set(products.map((p) => p.grade))).sort(),
    [products]
  );

  const getProductBySlug = (slug: string) => products.find((p) => p.slug === slug);

  return (
    <CatalogContext.Provider
      value={{
        products,
        categories,
        grades,
        loading,
        usingPreviewCatalog,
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
