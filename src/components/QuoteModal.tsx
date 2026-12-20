import React, { useState } from 'react';
import { X, FileText, Send, Loader2 } from 'lucide-react';
import { collection, addDoc, serverTimestamp } from 'firebase/firestore';
import { db, isFirebaseConfigured } from '../lib/firebase';
import { saveLocalQuote } from '../lib/localAuth';
import { useAuth } from '../contexts/AuthContext';
import { useToast } from '../contexts/ToastContext';
import type { Product } from '../types';
import { Link } from 'react-router-dom';

interface QuoteModalProps {
  product: Product;
  open: boolean;
  onClose: () => void;
}

export const QuoteModal: React.FC<QuoteModalProps> = ({ product, open, onClose }) => {
  const { firebaseUser, profile, isSignedIn } = useAuth();
  const toast = useToast();

  const [companyName, setCompanyName] = useState('');
  const [customerName, setCustomerName] = useState(profile?.fullName || '');
  const [customerEmail, setCustomerEmail] = useState(profile?.email || '');
  const [customerPhone, setCustomerPhone] = useState(profile?.phoneNumber || '');
  const [quantity, setQuantity] = useState(Math.max(product.minOrderQty * 5, 100));
  const [targetPrice, setTargetPrice] = useState('');
  const [deliveryLocation, setDeliveryLocation] = useState('');
  const [notes, setNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);

  if (!open) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isSignedIn || !profile) {
      toast.warning('Sign in required', 'Please log in to submit and track quotation requests.');
      return;
    }
    if (quantity <= 0) {
      toast.error('Invalid quantity', 'Enter a quantity greater than zero.');
      return;
    }

    setSubmitting(true);
    try {
      const quoteNumber = `QT-${Date.now().toString().slice(-6)}`;
      const payload = {
        quoteNumber,
        userId: firebaseUser?.uid || profile.uid,
        customerName: customerName.trim(),
        customerEmail: customerEmail.trim(),
        customerPhone: customerPhone.trim(),
        companyName: companyName.trim(),
        productId: product.id,
        productName: product.name,
        category: product.category,
        quantity: Number(quantity),
        unit: product.unit,
        targetPrice: targetPrice ? Number(targetPrice) : null,
        deliveryLocation: deliveryLocation.trim(),
        notes: notes.trim(),
        status: 'pending' as const,
        quotedPrice: null,
        adminNotes: '',
        validUntil: '',
      };

      if (!isFirebaseConfigured || !db || !firebaseUser) {
        saveLocalQuote({
          id: `local-qt-${Date.now()}`,
          ...payload,
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
        });
      } else {
        await addDoc(collection(db, 'quotations'), {
          ...payload,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }

      toast.success('Quotation requested', `Reference ${quoteNumber} saved to your dashboard.`);
      onClose();
    } catch (err) {
      toast.error(
        'Submission failed',
        err instanceof Error ? err.message : 'Unable to send quotation request.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[80] flex items-center justify-center bg-navy-950/75 p-4 backdrop-blur-sm">
      <div className="max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-2xl border border-steel-200 bg-white shadow-industrial">
        <div className="flex items-center justify-between border-b border-steel-200 bg-navy-900 px-6 py-4 text-white">
          <div className="flex items-center gap-2.5">
            <FileText className="h-5 w-5 text-alloy-orange" />
            <div>
              <h2 className="font-display text-lg font-bold">Request Bulk Quotation</h2>
              <p className="text-xs text-steel-300">
                {product.name} · {product.grade}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-steel-300 transition hover:bg-white/10 hover:text-white"
            aria-label="Close modal"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {!isSignedIn ? (
          <div className="p-8 text-center">
            <p className="text-sm text-steel-600">
              Please sign in or register to submit bulk quotation requests and receive official
              pricing directly in your dashboard.
            </p>
            <div className="mt-5 flex justify-center gap-3">
              <Link to="/login" onClick={onClose} className="btn-primary">
                Login
              </Link>
              <Link to="/register" onClick={onClose} className="btn-outline">
                Create Account
              </Link>
            </div>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4 p-6">
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="label-field">Full Name *</label>
                <input
                  required
                  className="input-field"
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                />
              </div>
              <div>
                <label className="label-field">Company Name</label>
                <input
                  className="input-field"
                  value={companyName}
                  onChange={(e) => setCompanyName(e.target.value)}
                  placeholder="Optional"
                />
              </div>
              <div>
                <label className="label-field">Email Address *</label>
                <input
                  required
                  type="email"
                  className="input-field"
                  value={customerEmail}
                  onChange={(e) => setCustomerEmail(e.target.value)}
                />
              </div>
              <div>
                <label className="label-field">Mobile Number *</label>
                <input
                  required
                  className="input-field"
                  value={customerPhone}
                  onChange={(e) => setCustomerPhone(e.target.value)}
                  placeholder="+91 98765 43210"
                />
              </div>
              <div>
                <label className="label-field">Required Quantity ({product.unit}) *</label>
                <input
                  required
                  type="number"
                  min={1}
                  className="input-field"
                  value={quantity}
                  onChange={(e) => setQuantity(Number(e.target.value))}
                />
              </div>
              <div>
                <label className="label-field">Target Price / {product.unit}</label>
                <input
                  type="number"
                  min={0}
                  step="0.01"
                  className="input-field"
                  value={targetPrice}
                  onChange={(e) => setTargetPrice(e.target.value)}
                  placeholder="Optional"
                />
              </div>
            </div>

            <div>
              <label className="label-field">Delivery City / Site Location *</label>
              <input
                required
                className="input-field"
                value={deliveryLocation}
                onChange={(e) => setDeliveryLocation(e.target.value)}
                placeholder="e.g. Pune MIDC Industrial Area, Maharashtra"
              />
            </div>

            <div>
              <label className="label-field">Specifications / Notes</label>
              <textarea
                rows={3}
                className="input-field"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Custom lengths, Mill Test Certificate requirements, delivery schedule..."
              />
            </div>

            <div className="flex justify-end gap-3 pt-2">
              <button type="button" onClick={onClose} className="btn-outline">
                Cancel
              </button>
              <button type="submit" disabled={submitting} className="btn-primary">
                {submitting ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
                Submit Quote Request
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
};
