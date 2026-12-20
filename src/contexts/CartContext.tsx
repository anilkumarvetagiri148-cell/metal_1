import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { doc, onSnapshot, setDoc, serverTimestamp } from 'firebase/firestore';
import { db, isFirebaseConfigured } from '../lib/firebase';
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
  const { firebaseUser } = useAuth();
  const [items, setItems] = useState<CartItem[]>(loadLocalCart);
  const [loading, setLoading] = useState(false);

  // Sync with Cloud Firestore `cart/{uid}` when authenticated
  useEffect(() => {
    if (!isFirebaseConfigured || !db || !firebaseUser) {
      return;
    }

    setLoading(true);
    const cartRef = doc(db, 'cart', firebaseUser.uid);

    const unsubscribe = onSnapshot(
      cartRef,
      (snap) => {
        if (snap.exists()) {
          const remoteItems = (snap.data().items ?? []) as CartItem[];
          setItems(remoteItems);
          saveLocalCart(remoteItems);
        } else {
          // Migrate any guest cart items into Firestore once
          const local = loadLocalCart();
          if (local.length > 0) {
            setDoc(cartRef, { items: local, updatedAt: serverTimestamp() }).catch(() => {});
          }
        }
        setLoading(false);
      },
      () => {
        setLoading(false);
      }
    );

    return () => unsubscribe();
  }, [firebaseUser]);

  const persist = useCallback(
    (next: CartItem[]) => {
      setItems(next);
      saveLocalCart(next);
      if (isFirebaseConfigured && db && firebaseUser) {
        setDoc(doc(db, 'cart', firebaseUser.uid), {
          items: next,
          updatedAt: serverTimestamp(),
        }).catch(() => {});
      }
    },
    [firebaseUser]
  );

  const addItem = useCallback(
    (product: Product, quantity = 1, selectedSize?: string) => {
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
