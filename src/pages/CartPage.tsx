import React from 'react';
import { Link } from 'react-router-dom';
import { ShoppingCart, Trash2, Minus, Plus, ArrowRight, ShieldCheck, Truck } from 'lucide-react';
import { useCart } from '../contexts/CartContext';
import { formatCurrency, siteConfig } from '../config/site';
import { CategoryBadge } from '../components/StatusBadge';

export const CartPage: React.FC = () => {
  const { items, subtotal, tax, shipping, total, updateQuantity, removeItem, clearCart } =
    useCart();

  if (items.length === 0) {
    return (
      <div className="mx-auto flex min-h-[70vh] max-w-3xl flex-col items-center justify-center px-4 py-16 text-center">
        <div className="flex h-20 w-20 items-center justify-center rounded-2xl bg-navy-900/5 text-navy-900">
          <ShoppingCart className="h-10 w-10 text-steel-400" />
        </div>
        <h1 className="mt-6 font-display text-3xl font-bold text-navy-900">
          Your Shopping Cart is Empty
        </h1>
        <p className="mt-2 max-w-md text-sm text-steel-600">
          Explore our certified Iron, Zinc, and Steel materials catalog to add rods, sheets,
          ingots, coils, pipes, or structural channels to your order.
        </p>
        <div className="mt-7 flex flex-wrap justify-center gap-3">
          <Link to="/products" className="btn-primary px-6 py-3">
            Browse Materials <ArrowRight className="h-4 w-4" />
          </Link>
          <Link to="/products?category=steel" className="btn-outline px-6 py-3">
            Shop Steel Stock
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-steel-50 pb-20">
      <div className="bg-navy-950 py-10 text-white">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <h1 className="font-display text-3xl font-bold">Shopping Cart</h1>
          <p className="mt-1 text-sm text-steel-300">
            Review material quantities, grades, and sizes before checkout.
          </p>
        </div>
      </div>

      <div className="mx-auto grid max-w-7xl gap-8 px-4 pt-8 sm:px-6 lg:grid-cols-[1fr_360px] lg:px-8">
        {/* Items */}
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <p className="text-sm font-semibold text-navy-900">
              {items.length} line item{items.length !== 1 ? 's' : ''}
            </p>
            <button
              type="button"
              onClick={clearCart}
              className="text-xs font-semibold text-red-600 hover:underline"
            >
              Clear Cart
            </button>
          </div>

          {items.map((item) => (
            <div
              key={`${item.productId}-${item.selectedSize}`}
              className="card-surface flex flex-col gap-4 p-4 sm:flex-row sm:items-center"
            >
              <Link
                to={`/products/${item.slug}`}
                className="h-24 w-full shrink-0 overflow-hidden rounded-xl bg-navy-900 sm:w-28"
              >
                <img
                  src={item.image || `/images/cat-${item.category}.jpg`}
                  alt={item.name}
                  className="h-full w-full object-cover"
                />
              </Link>

              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <CategoryBadge category={item.category} />
                  <span className="text-xs font-medium text-steel-500">{item.grade}</span>
                </div>
                <Link to={`/products/${item.slug}`}>
                  <h3 className="mt-1 font-display text-base font-bold text-navy-900 hover:text-alloy-orange">
                    {item.name}
                  </h3>
                </Link>
                <p className="text-xs text-steel-500">Size: {item.selectedSize}</p>
                <p className="mt-1 text-xs font-semibold text-navy-800">
                  {formatCurrency(item.pricePerUnit)} / {item.unit}
                </p>
              </div>

              <div className="flex items-center justify-between gap-4 sm:flex-col sm:items-end">
                <p className="font-display text-lg font-bold text-navy-900">
                  {formatCurrency(item.pricePerUnit * item.quantity)}
                </p>
                <div className="flex items-center gap-2">
                  <div className="inline-flex items-center rounded-lg border border-steel-200 bg-steel-50">
                    <button
                      type="button"
                      onClick={() =>
                        updateQuantity(item.productId, item.selectedSize, item.quantity - 1)
                      }
                      className="px-2.5 py-1.5 text-navy-900 hover:bg-steel-200/70"
                      aria-label="Decrease quantity"
                    >
                      <Minus className="h-3.5 w-3.5" />
                    </button>
                    <input
                      type="number"
                      min={1}
                      max={item.maxStock || 999999}
                      value={item.quantity}
                      onChange={(e) =>
                        updateQuantity(
                          item.productId,
                          item.selectedSize,
                          Math.max(1, Number(e.target.value) || 1)
                        )
                      }
                      className="w-16 bg-white py-1 text-center text-xs font-semibold focus:outline-none"
                    />
                    <button
                      type="button"
                      onClick={() =>
                        updateQuantity(item.productId, item.selectedSize, item.quantity + 1)
                      }
                      className="px-2.5 py-1.5 text-navy-900 hover:bg-steel-200/70"
                      aria-label="Increase quantity"
                    >
                      <Plus className="h-3.5 w-3.5" />
                    </button>
                  </div>
                  <button
                    type="button"
                    onClick={() => removeItem(item.productId, item.selectedSize)}
                    className="rounded-lg p-2 text-steel-400 transition hover:bg-red-50 hover:text-red-600"
                    aria-label="Remove item"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>

        {/* Summary */}
        <aside className="h-fit rounded-2xl border border-steel-200 bg-white p-6 shadow-card">
          <h2 className="font-display text-lg font-bold text-navy-900">Order Summary</h2>
          <dl className="mt-5 space-y-3 text-sm">
            <div className="flex justify-between">
              <dt className="text-steel-600">Subtotal</dt>
              <dd className="font-semibold text-navy-900">{formatCurrency(subtotal)}</dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-steel-600">GST ({Math.round(siteConfig.taxRate * 100)}%)</dt>
              <dd className="font-semibold text-navy-900">{formatCurrency(tax)}</dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-steel-600">Logistics / Freight</dt>
              <dd className="font-semibold text-navy-900">
                {shipping === 0 ? (
                  <span className="text-emerald-600">Free</span>
                ) : (
                  formatCurrency(shipping)
                )}
              </dd>
            </div>
            {shipping > 0 && (
              <p className="rounded-lg bg-steel-50 px-3 py-2 text-[11px] text-steel-600">
                Free freight on orders above {formatCurrency(siteConfig.freeShippingThreshold)}.
              </p>
            )}
            <div className="flex justify-between border-t border-steel-200 pt-3 text-base">
              <dt className="font-display font-bold text-navy-900">Final Amount</dt>
              <dd className="font-display font-bold text-alloy-orange">{formatCurrency(total)}</dd>
            </div>
          </dl>

          <Link to="/checkout" className="btn-primary mt-6 w-full py-3">
            Proceed to Checkout <ArrowRight className="h-4 w-4" />
          </Link>
          <Link to="/products" className="btn-outline mt-2.5 w-full py-2.5 text-xs">
            Continue Shopping
          </Link>

          <div className="mt-5 space-y-2 border-t border-steel-100 pt-4 text-xs text-steel-500">
            <p className="flex items-center gap-2">
              <ShieldCheck className="h-4 w-4 text-alloy-orange" /> Verified server-side pricing
            </p>
            <p className="flex items-center gap-2">
              <Truck className="h-4 w-4 text-alloy-orange" /> Mill test certificate included
            </p>
          </div>
        </aside>
      </div>
    </div>
  );
};
