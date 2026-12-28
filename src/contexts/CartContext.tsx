import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { apiRequest } from '../lib/api';
import { siteConfig } from '../config/site';
import { useAuth } from './AuthContext';
import type { CartItem, Product } from '../types';

const CART_STORAGE_KEY = 'ironpeak_cart_items';

interface CartContextValue {
  items: CartItem[];
  itemCount: number;
  subtotal: number;
  tax: number;
  shipping: number;
  total: number;
  loading: boolean;
  addItem: (product: Product, quantity?: number, selectedSize?: string) => void;
  addItems: (entries: Array<{ product: Product; quantity?: number; selectedSize?: string }>) => void;
  updateQuantity: (productId: string, selectedSize: string, quantity: number) => void;
  removeItem: (productId: string, selectedSize: string) => void;
  clearCart: () => void;
}

const CartContext = createContext<CartContextValue | null>(null);

function loadLocalCart(): CartItem[] {
  try {
    const raw = localStorage.getItem(CART_STORAGE_KEY);
    return raw ? (JSON.parse(raw) as CartItem[]) : [];
  } catch {
    return [];
  }
}

function saveLocalCart(items: CartItem[]) {
  try {
    localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(items));
  } catch {
    // ignore storage quota errors
  }
}

export const CartProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { isSignedIn } = useAuth();
  const [items, setItems] = useState<CartItem[]>(loadLocalCart);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!isSignedIn) return;
    setLoading(true);
    apiRequest<{ items: CartItem[] }>('/api/cart')
      .then((res) => {
        if (Array.isArray(res.items) && res.items.length > 0) {
          setItems(res.items);
          saveLocalCart(res.items);
        } else {
          const local = loadLocalCart();
          if (local.length > 0) {
            apiRequest('/api/cart', {
              method: 'PUT',
              body: JSON.stringify({ items: local }),
            }).catch(() => {});
          }
        }
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [isSignedIn]);

  const persist = useCallback(
    (next: CartItem[]) => {
      setItems(next);
      saveLocalCart(next);
      if (isSignedIn) {
        apiRequest('/api/cart', {
          method: 'PUT',
          body: JSON.stringify({ items: next }),
        }).catch(() => {});
      }
    },
    [isSignedIn]
  );

  const addItem = useCallback(
    (product: Product, quantity = 1, selectedSize?: string) => {
      if (
        product.active === false ||
        product.availabilityStatus === 'discontinued' ||
        !product.inStock ||
        product.stock <= 0
      ) {
        return;
      }
      const size = selectedSize || product.availableSizes[0] || 'Standard';
      const qtyToAdd = Math.max(1, quantity);
      const next = [...items];
      const idx = next.findIndex((i) => i.productId === product.id && i.selectedSize === size);
      if (idx >= 0) {
        next[idx] = {
          ...next[idx],
          quantity: Math.min(product.stock || 999999, next[idx].quantity + qtyToAdd),
          pricePerUnit: product.pricePerUnit,
          maxStock: product.stock,
        };
      } else {
        next.push({
          productId: product.id,
          slug: product.slug,
          name: product.name,
          category: product.category,
          grade: product.grade,
          pricePerUnit: product.pricePerUnit,
          unit: product.unit,
          quantity: Math.min(product.stock || 999999, qtyToAdd),
          selectedSize: size,
          image: product.images[0] || '',
          maxStock: product.stock,
        });
      }
      persist(next);
    },
    [items, persist]
  );

  const addItems = useCallback(
    (entries: Array<{ product: Product; quantity?: number; selectedSize?: string }>) => {
      if (entries.length === 0) return;
      const next = [...items];
      entries.forEach(({ product, quantity = 1, selectedSize }) => {
        if (
          product.active === false ||
          product.availabilityStatus === 'discontinued' ||
          !product.inStock ||
          product.stock <= 0
        ) {
          return;
        }
        const size = selectedSize || product.availableSizes[0] || 'Standard';
        const qtyToAdd = Math.max(1, quantity);
        const idx = next.findIndex((i) => i.productId === product.id && i.selectedSize === size);
        if (idx >= 0) {
          next[idx] = {
            ...next[idx],
            quantity: Math.min(product.stock || 999999, next[idx].quantity + qtyToAdd),
            pricePerUnit: product.pricePerUnit,
            maxStock: product.stock,
          };
        } else {
          next.push({
            productId: product.id,
            slug: product.slug,
            name: product.name,
            category: product.category,
            grade: product.grade,
            pricePerUnit: product.pricePerUnit,
            unit: product.unit,
            quantity: Math.min(product.stock || 999999, qtyToAdd),
            selectedSize: size,
            image: product.images[0] || '',
            maxStock: product.stock,
          });
        }
      });
      persist(next);
    },
    [items, persist]
  );

  const updateQuantity = useCallback(
    (productId: string, selectedSize: string, quantity: number) => {
      if (quantity <= 0) {
        persist(items.filter((i) => !(i.productId === productId && i.selectedSize === selectedSize)));
        return;
      }
      persist(
        items.map((i) =>
          i.productId === productId && i.selectedSize === selectedSize
            ? { ...i, quantity: Math.min(i.maxStock || 999999, quantity) }
            : i
        )
      );
    },
    [items, persist]
  );

  const removeItem = useCallback(
    (productId: string, selectedSize: string) => {
      persist(items.filter((i) => !(i.productId === productId && i.selectedSize === selectedSize)));
    },
    [items, persist]
  );

  const clearCart = useCallback(() => {
    persist([]);
  }, [persist]);

  const totals = useMemo(() => {
    const subtotal = Math.round(items.reduce((sum, i) => sum + i.pricePerUnit * i.quantity, 0) * 100) / 100;
    const tax = Math.round(subtotal * siteConfig.taxRate * 100) / 100;
    const shipping = subtotal === 0 ? 0 : subtotal >= siteConfig.freeShippingThreshold ? 0 : siteConfig.flatShippingFee;
    const total = Math.round((subtotal + tax + shipping) * 100) / 100;
    const itemCount = items.reduce((sum, i) => sum + i.quantity, 0);
    return { subtotal, tax, shipping, total, itemCount };
  }, [items]);

  return (
    <CartContext.Provider
      value={{
        items,
        ...totals,
        loading,
        addItem,
        addItems,
        updateQuantity,
        removeItem,
        clearCart,
      }}
    >
      {children}
    </CartContext.Provider>
  );
};

export function useCart() {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error('useCart must be used within CartProvider');
  return ctx;
}
