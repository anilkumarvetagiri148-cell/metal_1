import React from 'react';
import type { MaterialCategory, OrderStatus, QuotationStatus } from '../types';

export const CategoryBadge: React.FC<{ category: MaterialCategory }> = ({ category }) => {
  const map: Record<MaterialCategory, { label: string; cls: string }> = {
    iron: { label: 'Iron', cls: 'badge-iron' },
    zinc: { label: 'Zinc', cls: 'badge-zinc' },
    steel: { label: 'Steel', cls: 'badge-steel' },
  };
  const info = map[category] || map.steel;
  return <span className={info.cls}>{info.label}</span>;
};

export const OrderStatusBadge: React.FC<{ status: OrderStatus }> = ({ status }) => {
  const styles: Record<OrderStatus, string> = {
    pending: 'bg-amber-100 text-amber-900 border-amber-200',
    confirmed: 'bg-sky-100 text-sky-900 border-sky-200',
    processing: 'bg-indigo-100 text-indigo-900 border-indigo-200',
    shipped: 'bg-orange-100 text-orange-900 border-orange-200',
    delivered: 'bg-emerald-100 text-emerald-900 border-emerald-200',
    cancelled: 'bg-red-100 text-red-900 border-red-200',
  };
  return (
    <span
      className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold capitalize ${styles[status] || styles.pending}`}
    >
      {status}
    </span>
  );
};

export const QuoteStatusBadge: React.FC<{ status: QuotationStatus }> = ({ status }) => {
  const styles: Record<QuotationStatus, string> = {
    pending: 'bg-amber-100 text-amber-900 border-amber-200',
    approved: 'bg-emerald-100 text-emerald-900 border-emerald-200',
    rejected: 'bg-red-100 text-red-900 border-red-200',
  };
  return (
    <span
      className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold capitalize ${styles[status] || styles.pending}`}
    >
      {status}
    </span>
  );
};
