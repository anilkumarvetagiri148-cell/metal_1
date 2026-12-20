import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { collection, query, where, onSnapshot, addDoc, serverTimestamp } from 'firebase/firestore';
import { httpsCallable } from 'firebase/functions';
import { MapPin, CreditCard, ShieldCheck, Loader2, ArrowLeft } from 'lucide-react';
import { db, functions, isFirebaseConfigured } from '../lib/firebase';
import { getLocalAddresses, saveLocalAddress, saveLocalOrder } from '../lib/localAuth';
import { useAuth } from '../contexts/AuthContext';
import { useCart } from '../contexts/CartContext';
import { useToast } from '../contexts/ToastContext';
import { formatCurrency } from '../config/site';
import type { Address } from '../types';

export const CheckoutPage: React.FC = () => {
  const { firebaseUser, profile } = useAuth();
  const { items, subtotal, tax, shipping, total, clearCart } = useCart();
  const toast = useToast();
  const navigate = useNavigate();

  const [savedAddresses, setSavedAddresses] = useState<Address[]>([]);
  const [selectedAddressId, setSelectedAddressId] = useState<string>('new');
  const [label, setLabel] = useState('Factory / Site');
  const [recipientName, setRecipientName] = useState(profile?.fullName || '');
  const [contactPhone, setContactPhone] = useState(profile?.phoneNumber || '');
  const [contactEmail, setContactEmail] = useState(profile?.email || '');
  const [street, setStreet] = useState('');
  const [city, setCity] = useState('');
  const [state, setState] = useState('');
  const [postalCode, setPostalCode] = useState('');
  const [country, setCountry] = useState('India');
  const [saveAddress, setSaveAddress] = useState(true);
  const [paymentMethod, setPaymentMethod] = useState<'bank_transfer' | 'purchase_order' | 'cod'>(
    'bank_transfer'
  );
  const [notes, setNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!isFirebaseConfigured || !db || !firebaseUser) {
      if (profile) {
        const list = getLocalAddresses(profile.uid);
        setSavedAddresses(list);
        const def = list.find((a) => a.isDefault) || list[0];
        if (def) setSelectedAddressId(def.id);
      }
      return;
    }
    const q = query(collection(db, 'addresses'), where('userId', '==', firebaseUser.uid));
    return onSnapshot(q, (snap) => {
      const list = snap.docs.map((d) => ({ ...(d.data() as Address), id: d.id }));
      setSavedAddresses(list);
      const def = list.find((a) => a.isDefault) || list[0];
      if (def) setSelectedAddressId(def.id);
    });
  }, [firebaseUser, profile]);

  useEffect(() => {
    if (profile) {
      if (!recipientName) setRecipientName(profile.fullName);
      if (!contactPhone) setContactPhone(profile.phoneNumber);
      if (!contactEmail) setContactEmail(profile.email);
    }
  }, [profile]);

  if (items.length === 0) {
    return (
      <div className="mx-auto max-w-xl px-4 py-20 text-center">
        <h1 className="font-display text-2xl font-bold text-navy-900">No items to check out</h1>
        <Link to="/products" className="btn-primary mt-5">
          Shop Materials
        </Link>
      </div>
    );
  }

  const handlePlaceOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!profile) {
      toast.warning('Sign in required', 'Please log in to place an order.');
      return;
    }

    let deliveryAddress;
    if (selectedAddressId !== 'new') {
      const chosen = savedAddresses.find((a) => a.id === selectedAddressId);
      if (!chosen) {
        toast.error('Select a valid delivery address');
        return;
      }
      deliveryAddress = {
        label: chosen.label,
        recipientName: chosen.recipientName,
        phone: chosen.phone,
        street: chosen.street,
        city: chosen.city,
        state: chosen.state,
        postalCode: chosen.postalCode,
        country: chosen.country,
      };
    } else {
      if (!street.trim() || !city.trim() || !state.trim() || !postalCode.trim()) {
        toast.error('Complete all required address fields.');
        return;
      }
      deliveryAddress = {
        label: label.trim() || 'Primary',
        recipientName: recipientName.trim(),
        phone: contactPhone.trim(),
        street: street.trim(),
        city: city.trim(),
        state: state.trim(),
        postalCode: postalCode.trim(),
        country: country.trim() || 'India',
      };
    }

    setSubmitting(true);
    try {
      if (!isFirebaseConfigured || !functions || !db || !firebaseUser) {
        if (selectedAddressId === 'new' && saveAddress) {
          saveLocalAddress({
            id: `local-addr-${Date.now()}`,
            userId: profile.uid,
            ...deliveryAddress,
            isDefault: savedAddresses.length === 0,
            createdAt: new Date().toISOString(),
          });
        }

        const orderId = `local-ord-${Date.now()}`;
        const orderNumber = `IPK-${Date.now().toString().slice(-6)}-${Math.floor(100 + Math.random() * 900)}`;
        const nowIso = new Date().toISOString();
        saveLocalOrder({
          id: orderId,
          orderNumber,
          userId: profile.uid,
          items: items.map((i) => ({
            productId: i.productId,
            name: i.name,
            slug: i.slug,
            category: i.category,
            grade: i.grade,
            unit: i.unit,
            pricePerUnit: i.pricePerUnit,
            quantity: i.quantity,
            selectedSize: i.selectedSize,
            image: i.image,
            lineTotal: Math.round(i.pricePerUnit * i.quantity * 100) / 100,
          })),
          subtotal,
          tax,
          shipping,
          total,
          deliveryAddress,
          contactPhone: contactPhone.trim(),
          contactEmail: contactEmail.trim(),
          paymentMethod,
          notes: notes.trim(),
          status: 'confirmed',
          statusHistory: [
            {
              status: 'confirmed',
              note: 'Order saved in local preview mode.',
              timestamp: nowIso,
            },
          ],
          createdAt: nowIso,
          updatedAt: nowIso,
        });

        clearCart();
        toast.success('Order Confirmed!', `Order #${orderNumber} saved.`);
        navigate(`/orders/${orderId}`, { replace: true });
        return;
      }

      if (selectedAddressId === 'new' && saveAddress) {
        await addDoc(collection(db, 'addresses'), {
          userId: firebaseUser.uid,
          ...deliveryAddress,
          isDefault: savedAddresses.length === 0,
          createdAt: serverTimestamp(),
        });
      }

      const createOrder = httpsCallable<
        Record<string, unknown>,
        { orderId: string; orderNumber: string; total: number }
      >(functions, 'createOrderFromCart');

      const res = await createOrder({
        items: items.map((i) => ({
          productId: i.productId,
          quantity: i.quantity,
          selectedSize: i.selectedSize,
        })),
        deliveryAddress,
        contactPhone: contactPhone.trim(),
        contactEmail: contactEmail.trim(),
        paymentMethod,
        notes: notes.trim(),
      });

      clearCart();
      toast.success('Order Confirmed!', `Order #${res.data.orderNumber} placed successfully.`);
      navigate(`/orders/${res.data.orderId}`, { replace: true });
    } catch (err) {
      toast.error(
        'Order placement failed',
        err instanceof Error ? err.message : 'Unable to complete checkout.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="bg-steel-50 pb-20">
      <div className="bg-navy-950 py-10 text-white">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <Link
            to="/cart"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-steel-300 hover:text-white"
          >
            <ArrowLeft className="h-3.5 w-3.5" /> Back to Cart
          </Link>
          <h1 className="mt-2 font-display text-3xl font-bold">Secure Checkout</h1>
        </div>
      </div>

      <form
        onSubmit={handlePlaceOrder}
        className="mx-auto grid max-w-7xl gap-8 px-4 pt-8 sm:px-6 lg:grid-cols-[1fr_380px] lg:px-8"
      >
        <div className="space-y-6">
          {/* Contact */}
          <section className="card-surface p-6">
            <h2 className="font-display text-lg font-bold text-navy-900">Contact Information</h2>
            <div className="mt-4 grid gap-4 sm:grid-cols-2">
              <div>
                <label className="label-field">Mobile Number *</label>
                <input
                  required
                  className="input-field"
                  value={contactPhone}
                  onChange={(e) => setContactPhone(e.target.value)}
                  placeholder="+91 98765 43210"
                />
              </div>
              <div>
                <label className="label-field">Email Address *</label>
                <input
                  required
                  type="email"
                  className="input-field"
                  value={contactEmail}
                  onChange={(e) => setContactEmail(e.target.value)}
                />
              </div>
            </div>
          </section>

          {/* Delivery Address */}
          <section className="card-surface p-6">
            <div className="flex items-center gap-2">
              <MapPin className="h-5 w-5 text-alloy-orange" />
              <h2 className="font-display text-lg font-bold text-navy-900">Delivery Address</h2>
            </div>

            {savedAddresses.length > 0 && (
              <div className="mt-4 grid gap-3 sm:grid-cols-2">
                {savedAddresses.map((addr) => (
                  <label
                    key={addr.id}
                    className={`cursor-pointer rounded-xl border p-4 text-xs transition ${
                      selectedAddressId === addr.id
                        ? 'border-alloy-orange bg-alloy-soft'
                        : 'border-steel-200 hover:border-navy-700'
                    }`}
                  >
                    <div className="flex items-center gap-2">
                      <input
                        type="radio"
                        name="address"
                        checked={selectedAddressId === addr.id}
                        onChange={() => setSelectedAddressId(addr.id)}
                        className="accent-alloy-orange"
                      />
                      <span className="font-bold text-navy-900">{addr.label}</span>
                    </div>
                    <p className="mt-1.5 text-steel-700">
                      {addr.recipientName} · {addr.phone}
                    </p>
                    <p className="mt-0.5 text-steel-600">
                      {addr.street}, {addr.city}, {addr.state} {addr.postalCode}
                    </p>
                  </label>
                ))}
                <label
                  className={`flex cursor-pointer items-center justify-center rounded-xl border border-dashed p-4 text-xs font-semibold transition ${
                    selectedAddressId === 'new'
                      ? 'border-alloy-orange bg-alloy-soft text-alloy-orange'
                      : 'border-steel-300 text-steel-600 hover:border-navy-800'
                  }`}
                >
                  <input
                    type="radio"
                    name="address"
                    checked={selectedAddressId === 'new'}
                    onChange={() => setSelectedAddressId('new')}
                    className="mr-2 accent-alloy-orange"
                  />
                  + Add New Delivery Address
                </label>
              </div>
            )}

            {selectedAddressId === 'new' && (
              <div className="mt-4 grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="label-field">Address Label</label>
                  <input
                    className="input-field"
                    value={label}
                    onChange={(e) => setLabel(e.target.value)}
                    placeholder="Warehouse / Site"
                  />
                </div>
                <div>
                  <label className="label-field">Recipient Name *</label>
                  <input
                    required
                    className="input-field"
                    value={recipientName}
                    onChange={(e) => setRecipientName(e.target.value)}
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="label-field">Street / Industrial Plot / Yard *</label>
                  <input
                    required
                    className="input-field"
                    value={street}
                    onChange={(e) => setStreet(e.target.value)}
                    placeholder="Plot No., MIDC / Street Address"
                  />
                </div>
                <div>
                  <label className="label-field">City *</label>
                  <input
                    required
                    className="input-field"
                    value={city}
                    onChange={(e) => setCity(e.target.value)}
                  />
                </div>
                <div>
                  <label className="label-field">State *</label>
                  <input
                    required
                    className="input-field"
                    value={state}
                    onChange={(e) => setState(e.target.value)}
                  />
                </div>
                <div>
                  <label className="label-field">Postal Code *</label>
                  <input
                    required
                    className="input-field"
                    value={postalCode}
                    onChange={(e) => setPostalCode(e.target.value)}
                  />
                </div>
                <div>
                  <label className="label-field">Country *</label>
                  <input
                    required
                    className="input-field"
                    value={country}
                    onChange={(e) => setCountry(e.target.value)}
                  />
                </div>
                <label className="flex items-center gap-2 text-xs text-steel-700 sm:col-span-2">
                  <input
                    type="checkbox"
                    checked={saveAddress}
                    onChange={(e) => setSaveAddress(e.target.checked)}
                    className="accent-alloy-orange"
                  />
                  Save this address to my account for future orders
                </label>
              </div>
            )}
          </section>

          {/* Payment Terms */}
          <section className="card-surface p-6">
            <div className="flex items-center gap-2">
              <CreditCard className="h-5 w-5 text-alloy-orange" />
              <h2 className="font-display text-lg font-bold text-navy-900">B2B Payment Terms</h2>
            </div>
            <div className="mt-4 grid gap-3 sm:grid-cols-3">
              {[
                { id: 'bank_transfer', title: 'NEFT / RTGS Transfer', desc: 'Proforma invoice issued' },
                { id: 'purchase_order', title: 'Corporate PO', desc: 'Credit-approved buyers' },
                { id: 'cod', title: 'Pay on Delivery', desc: 'Eligible regional orders' },
              ].map((m) => (
                <label
                  key={m.id}
                  className={`cursor-pointer rounded-xl border p-3.5 text-xs transition ${
                    paymentMethod === m.id
                      ? 'border-alloy-orange bg-alloy-soft'
                      : 'border-steel-200 hover:border-navy-700'
                  }`}
                >
                  <div className="flex items-center gap-2">
                    <input
                      type="radio"
                      name="paymentMethod"
                      checked={paymentMethod === m.id}
                      onChange={() => setPaymentMethod(m.id as typeof paymentMethod)}
                      className="accent-alloy-orange"
                    />
                    <span className="font-bold text-navy-900">{m.title}</span>
                  </div>
                  <p className="mt-1 text-steel-500">{m.desc}</p>
                </label>
              ))}
            </div>

            <div className="mt-4">
              <label className="label-field">Dispatch / Unloading Notes (Optional)</label>
              <textarea
                rows={2}
                className="input-field"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Crane availability, gate timings, PO number..."
              />
            </div>
          </section>
        </div>

        {/* Summary */}
        <aside className="h-fit rounded-2xl border border-steel-200 bg-white p-6 shadow-card">
          <h2 className="font-display text-lg font-bold text-navy-900">Order Review</h2>
          <ul className="mt-4 max-h-64 space-y-3 overflow-y-auto pr-1">
            {items.map((item) => (
              <li
                key={`${item.productId}-${item.selectedSize}`}
                className="flex justify-between gap-2 text-xs"
              >
                <div className="min-w-0">
                  <p className="truncate font-semibold text-navy-900">{item.name}</p>
                  <p className="text-steel-500">
                    {item.quantity} {item.unit} · {item.selectedSize}
                  </p>
                </div>
                <span className="shrink-0 font-semibold text-navy-900">
                  {formatCurrency(item.pricePerUnit * item.quantity)}
                </span>
              </li>
            ))}
          </ul>

          <dl className="mt-4 space-y-2 border-t border-steel-200 pt-4 text-sm">
            <div className="flex justify-between">
              <dt className="text-steel-600">Subtotal</dt>
              <dd className="font-semibold">{formatCurrency(subtotal)}</dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-steel-600">GST</dt>
              <dd className="font-semibold">{formatCurrency(tax)}</dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-steel-600">Freight</dt>
              <dd className="font-semibold">
                {shipping === 0 ? 'Free' : formatCurrency(shipping)}
              </dd>
            </div>
            <div className="flex justify-between border-t border-steel-200 pt-3 text-base font-bold">
              <dt className="text-navy-900">Total Payable</dt>
              <dd className="text-alloy-orange">{formatCurrency(total)}</dd>
            </div>
          </dl>

          <button type="submit" disabled={submitting} className="btn-primary mt-6 w-full py-3">
            {submitting ? <Loader2 className="h-4 w-4 animate-spin" /> : <ShieldCheck className="h-4 w-4" />}
            Place Order Securely
          </button>
        </aside>
      </form>
    </div>
  );
};
