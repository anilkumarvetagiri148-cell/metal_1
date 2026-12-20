import React, { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { doc, onSnapshot } from 'firebase/firestore';
import { httpsCallable } from 'firebase/functions';
import { CheckCircle2, Package, Truck, MapPin, Loader2, ArrowLeft, XCircle } from 'lucide-react';
import { db, functions, isFirebaseConfigured } from '../lib/firebase';
import { cancelLocalOrder, getLocalOrderById } from '../lib/localAuth';
import { useAuth } from '../contexts/AuthContext';
import { useToast } from '../contexts/ToastContext';
import { formatCurrency, formatTimestamp } from '../config/site';
import { OrderStatusBadge } from '../components/StatusBadge';
import type { Order, OrderStatus } from '../types';

const FLOW_STEPS: OrderStatus[] = ['confirmed', 'processing', 'shipped', 'delivered'];

export const OrderConfirmationPage: React.FC = () => {
  const { orderId } = useParams<{ orderId: string }>();
  const { profile } = useAuth();
  const toast = useToast();
  const [order, setOrder] = useState<Order | null>(null);
  const [loading, setLoading] = useState(true);
  const [cancelling, setCancelling] = useState(false);

  const handleCancelOrder = async () => {
    if (!order) return;
    if (!window.confirm(`Cancel order #${order.orderNumber}? Reserved stock will be restored.`)) {
      return;
    }
    setCancelling(true);
    try {
      if (!isFirebaseConfigured || !functions) {
        if (profile) {
          const updated = cancelLocalOrder(order.id, profile.uid);
          if (updated) setOrder(updated);
        }
        toast.success('Order cancelled');
        return;
      }
      const fn = httpsCallable(functions, 'cancelMyOrder');
      await fn({ orderId: order.id, reason: 'Cancelled by customer from order tracking page.' });
      toast.success('Order cancelled', 'Inventory has been released.');
    } catch (err) {
      toast.error('Cancellation failed', err instanceof Error ? err.message : undefined);
    } finally {
      setCancelling(false);
    }
  };

  useEffect(() => {
    if (!orderId) {
      setLoading(false);
      return;
    }
    if (!isFirebaseConfigured || !db) {
      setOrder(getLocalOrderById(orderId));
      setLoading(false);
      return;
    }
    return onSnapshot(
      doc(db, 'orders', orderId),
      (snap) => {
        if (snap.exists()) setOrder({ ...(snap.data() as Order), id: snap.id });
        setLoading(false);
      },
      () => setLoading(false)
    );
  }, [orderId]);

  if (loading) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-alloy-orange" />
      </div>
    );
  }

  if (!order) {
    return (
      <div className="mx-auto max-w-xl px-4 py-20 text-center">
        <h1 className="font-display text-2xl font-bold text-navy-900">Order Not Found</h1>
        <p className="mt-2 text-sm text-steel-600">
          This order could not be loaded or you do not have permission to view it.
        </p>
        <Link to="/dashboard" className="btn-primary mt-5">
          Go to My Orders
        </Link>
      </div>
    );
  }

  const currentIdx = FLOW_STEPS.indexOf(order.status);

  return (
    <div className="bg-steel-50 pb-20">
      <div className="bg-navy-950 py-10 text-white">
        <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8">
          <Link
            to="/dashboard"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-steel-300 hover:text-white"
          >
            <ArrowLeft className="h-3.5 w-3.5" /> Back to My Orders
          </Link>
          <div className="mt-4 flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <CheckCircle2 className="h-10 w-10 text-emerald-400" />
              <div>
                <h1 className="font-display text-2xl font-bold sm:text-3xl">
                  Order #{order.orderNumber}
                </h1>
                <p className="text-xs text-steel-300">
                  Placed on {formatTimestamp(order.createdAt)}
                </p>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <OrderStatusBadge status={order.status} />
              {(order.status === 'pending' || order.status === 'confirmed') && (
                <button
                  type="button"
                  disabled={cancelling}
                  onClick={handleCancelOrder}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-red-400/50 bg-red-500/15 px-3 py-1.5 text-xs font-semibold text-red-100 transition hover:bg-red-500/30 disabled:opacity-50"
                >
                  {cancelling ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <XCircle className="h-3.5 w-3.5" />
                  )}
                  Cancel Order
                </button>
              )}
            </div>
          </div>
        </div>
      </div>

      <div className="mx-auto max-w-5xl space-y-6 px-4 pt-8 sm:px-6 lg:px-8">
        {/* Progress Bar */}
        {order.status !== 'cancelled' && (
          <div className="card-surface p-6">
            <h2 className="font-display text-base font-bold text-navy-900">Dispatch Progress</h2>
            <div className="mt-6 grid grid-cols-4 gap-2">
              {FLOW_STEPS.map((st, idx) => {
                const done = idx <= currentIdx;
                return (
                  <div key={st} className="text-center">
                    <div
                      className={`mx-auto flex h-9 w-9 items-center justify-center rounded-full text-xs font-bold ${
                        done ? 'bg-alloy-orange text-white' : 'bg-steel-200 text-steel-500'
                      }`}
                    >
                      {idx < currentIdx ? '✓' : idx + 1}
                    </div>
                    <p
                      className={`mt-2 text-xs font-semibold capitalize ${
                        done ? 'text-navy-900' : 'text-steel-400'
                      }`}
                    >
                      {st}
                    </p>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        <div className="grid gap-6 md:grid-cols-2">
          <div className="card-surface p-6">
            <div className="flex items-center gap-2 text-navy-900">
              <MapPin className="h-4.5 w-4.5 text-alloy-orange" />
              <h2 className="font-display text-base font-bold">Delivery Details</h2>
            </div>
            <p className="mt-3 text-sm font-semibold text-navy-900">
              {order.deliveryAddress.recipientName} ({order.deliveryAddress.label})
            </p>
            <p className="mt-1 text-sm text-steel-600">
              {order.deliveryAddress.street}, {order.deliveryAddress.city},{' '}
              {order.deliveryAddress.state} {order.deliveryAddress.postalCode},{' '}
              {order.deliveryAddress.country}
            </p>
            <p className="mt-2 text-xs text-steel-500">
              Phone: {order.contactPhone} · Email: {order.contactEmail}
            </p>
          </div>

          <div className="card-surface p-6">
            <div className="flex items-center gap-2 text-navy-900">
              <Truck className="h-4.5 w-4.5 text-alloy-orange" />
              <h2 className="font-display text-base font-bold">Status Timeline</h2>
            </div>
            <ul className="mt-3 space-y-3 text-xs">
              {(order.statusHistory || []).map((entry, idx) => (
                <li key={idx} className="border-l-2 border-alloy-orange pl-3">
                  <p className="font-bold capitalize text-navy-900">{entry.status}</p>
                  <p className="text-steel-600">{entry.note}</p>
                  <p className="text-[11px] text-steel-400">{formatTimestamp(entry.timestamp)}</p>
                </li>
              ))}
            </ul>
          </div>
        </div>

        {/* Line Items */}
        <div className="card-surface overflow-hidden">
          <div className="flex items-center gap-2 border-b border-steel-200 px-6 py-4">
            <Package className="h-4.5 w-4.5 text-alloy-orange" />
            <h2 className="font-display text-base font-bold text-navy-900">Ordered Materials</h2>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-steel-50 text-xs uppercase text-steel-500">
                <tr>
                  <th className="px-6 py-3">Product</th>
                  <th className="px-4 py-3">Size</th>
                  <th className="px-4 py-3">Qty</th>
                  <th className="px-4 py-3">Unit Price</th>
                  <th className="px-6 py-3 text-right">Total</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-steel-100">
                {order.items.map((item, idx) => (
                  <tr key={idx}>
                    <td className="px-6 py-3">
                      <p className="font-semibold text-navy-900">{item.name}</p>
                      <p className="text-xs capitalize text-steel-500">
                        {item.category} · {item.grade}
                      </p>
                    </td>
                    <td className="px-4 py-3 text-xs text-steel-600">{item.selectedSize}</td>
                    <td className="px-4 py-3 text-xs font-semibold">
                      {item.quantity} {item.unit}
                    </td>
                    <td className="px-4 py-3 text-xs">{formatCurrency(item.pricePerUnit)}</td>
                    <td className="px-6 py-3 text-right font-semibold text-navy-900">
                      {formatCurrency(item.lineTotal)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="flex flex-col items-end gap-1 border-t border-steel-200 bg-steel-50 px-6 py-4 text-sm">
            <p className="text-steel-600">Subtotal: {formatCurrency(order.subtotal)}</p>
            <p className="text-steel-600">GST: {formatCurrency(order.tax)}</p>
            <p className="text-steel-600">Freight: {formatCurrency(order.shipping)}</p>
            <p className="mt-1 font-display text-lg font-bold text-alloy-orange">
              Final Total: {formatCurrency(order.total)}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};
