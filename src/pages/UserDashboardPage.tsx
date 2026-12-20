import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  collection,
  query,
  where,
  orderBy,
  onSnapshot,
  addDoc,
  deleteDoc,
  doc,
  updateDoc,
  serverTimestamp,
} from 'firebase/firestore';
import {
  User,
  Package,
  MapPin,
  Heart,
  FileText,
  Lock,
  ShoppingCart,
  LogOut,
  CheckCircle2,
  AlertTriangle,
  Trash2,
  Plus,
  Loader2,
  ShieldCheck,
} from 'lucide-react';
import { db, isFirebaseConfigured } from '../lib/firebase';
import {
  deleteLocalAddress,
  getLocalAddresses,
  getLocalOrders,
  getLocalQuotes,
  saveLocalAddress,
} from '../lib/localAuth';
import { useAuth } from '../contexts/AuthContext';
import { useCart } from '../contexts/CartContext';
import { useCatalog } from '../contexts/CatalogContext';
import { useToast } from '../contexts/ToastContext';
import { formatCurrency, formatTimestamp } from '../config/site';
import { OrderStatusBadge, QuoteStatusBadge } from '../components/StatusBadge';
import { ProductCard } from '../components/ProductCard';
import type { Address, Order, Quotation } from '../types';

type Tab = 'overview' | 'orders' | 'quotes' | 'addresses' | 'wishlist' | 'security';

export const UserDashboardPage: React.FC = () => {
  const {
    firebaseUser,
    profile,
    isAdmin,
    wishlist,
    updateLocalProfileName,
    changePassword,
    resendVerificationEmail,
    refreshVerificationStatus,
    logout,
  } = useAuth();
  const { itemCount, total: cartTotal } = useCart();
  const { products } = useCatalog();
  const toast = useToast();
  const navigate = useNavigate();

  const [tab, setTab] = useState<Tab>('overview');
  const [orders, setOrders] = useState<Order[]>([]);
  const [quotes, setQuotes] = useState<Quotation[]>([]);
  const [addresses, setAddresses] = useState<Address[]>([]);

  // Address form
  const [showAddrForm, setShowAddrForm] = useState(false);
  const [addrLabel, setAddrLabel] = useState('Warehouse');
  const [addrRecipient, setAddrRecipient] = useState(profile?.fullName || '');
  const [addrPhone, setAddrPhone] = useState(profile?.phoneNumber || '');
  const [addrStreet, setAddrStreet] = useState('');
  const [addrCity, setAddrCity] = useState('');
  const [addrState, setAddrState] = useState('');
  const [addrZip, setAddrZip] = useState('');

  // Profile edit
  const [editName, setEditName] = useState(profile?.fullName || '');
  const [savingName, setSavingName] = useState(false);

  // Password change
  const [currPass, setCurrPass] = useState('');
  const [newPass, setNewPass] = useState('');
  const [confirmPass, setConfirmPass] = useState('');
  const [changingPass, setChangingPass] = useState(false);

  useEffect(() => {
    if (profile?.fullName) {
      setEditName(profile.fullName);
      if (!addrRecipient) setAddrRecipient(profile.fullName);
    }
    if (profile?.phoneNumber && !addrPhone) setAddrPhone(profile.phoneNumber);
  }, [profile]);

  useEffect(() => {
    if (!isFirebaseConfigured || !db || !firebaseUser) {
      if (profile) {
        setOrders(getLocalOrders(profile.uid));
        setQuotes(getLocalQuotes(profile.uid));
        setAddresses(getLocalAddresses(profile.uid));
      }
      return;
    }

    const uOrders = onSnapshot(
      query(
        collection(db, 'orders'),
        where('userId', '==', firebaseUser.uid),
        orderBy('createdAt', 'desc')
      ),
      (snap) => setOrders(snap.docs.map((d) => ({ ...(d.data() as Order), id: d.id }))),
      () => {}
    );

    const uQuotes = onSnapshot(
      query(
        collection(db, 'quotations'),
        where('userId', '==', firebaseUser.uid),
        orderBy('createdAt', 'desc')
      ),
      (snap) => setQuotes(snap.docs.map((d) => ({ ...(d.data() as Quotation), id: d.id }))),
      () => {}
    );

    const uAddrs = onSnapshot(
      query(collection(db, 'addresses'), where('userId', '==', firebaseUser.uid)),
      (snap) => setAddresses(snap.docs.map((d) => ({ ...(d.data() as Address), id: d.id }))),
      () => {}
    );

    return () => {
      uOrders();
      uQuotes();
      uAddrs();
    };
  }, [firebaseUser, profile?.uid]);

  const phoneVerified = Boolean(firebaseUser?.phoneNumber || profile?.phoneVerified);
  const emailVerified = Boolean(firebaseUser?.emailVerified || profile?.emailVerified);
  const wishlistProducts = products.filter((p) => wishlist.includes(p.id));

  const handleSaveName = async (e: React.FormEvent) => {
    e.preventDefault();
    if (editName.trim().length < 2) return;
    if (!isFirebaseConfigured || !db || !firebaseUser) {
      updateLocalProfileName(editName.trim());
      toast.success('Profile updated');
      return;
    }
    setSavingName(true);
    try {
      await updateDoc(doc(db, 'users', firebaseUser.uid), {
        fullName: editName.trim(),
        updatedAt: serverTimestamp(),
      });
      toast.success('Profile updated');
    } catch (err) {
      toast.error('Update failed', err instanceof Error ? err.message : undefined);
    } finally {
      setSavingName(false);
    }
  };

  const handleAddAddress = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!profile) return;
    try {
      const payload = {
        userId: firebaseUser?.uid || profile.uid,
        label: addrLabel.trim() || 'Primary',
        recipientName: addrRecipient.trim(),
        phone: addrPhone.trim(),
        street: addrStreet.trim(),
        city: addrCity.trim(),
        state: addrState.trim(),
        postalCode: addrZip.trim(),
        country: 'India',
        isDefault: addresses.length === 0,
      };
      if (!isFirebaseConfigured || !db || !firebaseUser) {
        const saved = saveLocalAddress({
          id: `local-addr-${Date.now()}`,
          ...payload,
          createdAt: new Date().toISOString(),
        });
        setAddresses((prev) => [...prev, saved]);
      } else {
        await addDoc(collection(db, 'addresses'), {
          ...payload,
          createdAt: serverTimestamp(),
        });
      }
      setShowAddrForm(false);
      setAddrStreet('');
      setAddrCity('');
      setAddrState('');
      setAddrZip('');
      toast.success('Address saved');
    } catch (err) {
      toast.error('Could not save address', err instanceof Error ? err.message : undefined);
    }
  };

  const handleDeleteAddress = async (id: string) => {
    if (!isFirebaseConfigured || !db) {
      deleteLocalAddress(id);
      setAddresses((prev) => prev.filter((a) => a.id !== id));
      toast.info('Address deleted');
      return;
    }
    await deleteDoc(doc(db, 'addresses', id));
    toast.info('Address deleted');
  };

  const handlePasswordChange = async (e: React.FormEvent) => {
    e.preventDefault();
    if (newPass.length < 8) {
      toast.error('Password must be at least 8 characters');
      return;
    }
    if (newPass !== confirmPass) {
      toast.error('New passwords do not match');
      return;
    }
    setChangingPass(true);
    try {
      await changePassword(currPass, newPass);
      setCurrPass('');
      setNewPass('');
      setConfirmPass('');
      toast.success('Password updated successfully');
    } catch (err) {
      toast.error(
        'Password change failed',
        err instanceof Error ? err.message.replace('Firebase: ', '') : undefined
      );
    } finally {
      setChangingPass(false);
    }
  };

  const handleLogout = async () => {
    await logout();
    toast.success('Signed out');
    navigate('/');
  };

  const navItems: Array<{ id: Tab; label: string; icon: React.ElementType; badge?: number }> = [
    { id: 'overview', label: 'Overview', icon: User },
    { id: 'orders', label: 'My Orders', icon: Package, badge: orders.length },
    { id: 'quotes', label: 'Quotations', icon: FileText, badge: quotes.length },
    { id: 'addresses', label: 'Saved Addresses', icon: MapPin },
    { id: 'wishlist', label: 'Wishlist', icon: Heart, badge: wishlistProducts.length },
    { id: 'security', label: 'Change Password', icon: Lock },
  ];

  return (
    <div className="bg-steel-50 pb-20">
      {/* Header */}
      <div className="bg-navy-950 py-10 text-white">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.2em] text-alloy-orange">
              Customer Portal
            </p>
            <h1 className="mt-1 font-display text-3xl font-bold">
              Welcome, {profile?.fullName || 'Customer'}
            </h1>
            <p className="mt-1 text-xs text-steel-300">{profile?.email}</p>
          </div>
          <div className="flex flex-wrap gap-2">
            {isAdmin && (
              <Link to="/admin" className="btn-primary py-2 text-xs">
                <ShieldCheck className="h-4 w-4" /> Open Admin Dashboard
              </Link>
            )}
            <Link to="/cart" className="btn-outline-light py-2 text-xs">
              <ShoppingCart className="h-4 w-4" /> Cart ({itemCount})
            </Link>
            <button
              type="button"
              onClick={handleLogout}
              className="inline-flex items-center gap-1.5 rounded-lg border border-red-400/40 px-3.5 py-2 text-xs font-semibold text-red-200 hover:bg-red-500/20"
            >
              <LogOut className="h-4 w-4" /> Logout
            </button>
          </div>
        </div>
      </div>

      <div className="mx-auto grid max-w-7xl gap-6 px-4 pt-8 sm:px-6 lg:grid-cols-[240px_1fr] lg:px-8">
        {/* Sidebar */}
        <aside className="h-fit rounded-2xl border border-steel-200 bg-white p-3 shadow-sm">
          <nav className="flex flex-row gap-1 overflow-x-auto lg:flex-col">
            {navItems.map((item) => {
              const Icon = item.icon;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setTab(item.id)}
                  className={`flex shrink-0 items-center justify-between gap-2 rounded-xl px-3.5 py-2.5 text-sm font-medium transition ${
                    tab === item.id
                      ? 'bg-navy-900 text-white'
                      : 'text-steel-700 hover:bg-steel-100'
                  }`}
                >
                  <span className="flex items-center gap-2.5">
                    <Icon className="h-4 w-4" />
                    {item.label}
                  </span>
                  {item.badge !== undefined && item.badge > 0 && (
                    <span
                      className={`rounded-full px-2 py-0.5 text-[11px] font-bold ${
                        tab === item.id
                          ? 'bg-alloy-orange text-white'
                          : 'bg-steel-200 text-navy-900'
                      }`}
                    >
                      {item.badge}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>
        </aside>

        {/* Main Content */}
        <div className="space-y-6">
          {tab === 'overview' && (
            <>
              {/* Verification Badges */}
              <div className="grid gap-4 sm:grid-cols-2">
                <div
                  className={`rounded-2xl border p-5 ${
                    phoneVerified
                      ? 'border-emerald-200 bg-emerald-50'
                      : 'border-amber-200 bg-amber-50'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold uppercase tracking-wider text-steel-600">
                      Mobile Verification
                    </span>
                    {phoneVerified ? (
                      <CheckCircle2 className="h-5 w-5 text-emerald-600" />
                    ) : (
                      <AlertTriangle className="h-5 w-5 text-amber-600" />
                    )}
                  </div>
                  <p className="mt-2 font-display text-lg font-bold text-navy-900">
                    {phoneVerified ? 'Verified' : profile?.phoneNumber ? 'Saved on Account' : 'Not Added'}
                  </p>
                  <p className="text-xs text-steel-600">
                    {firebaseUser?.phoneNumber || profile?.phoneNumber || 'No mobile number saved'}
                  </p>
                </div>

                <div
                  className={`rounded-2xl border p-5 ${
                    emailVerified
                      ? 'border-emerald-200 bg-emerald-50'
                      : 'border-amber-200 bg-amber-50'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold uppercase tracking-wider text-steel-600">
                      Email Verification
                    </span>
                    {emailVerified ? (
                      <CheckCircle2 className="h-5 w-5 text-emerald-600" />
                    ) : (
                      <AlertTriangle className="h-5 w-5 text-amber-600" />
                    )}
                  </div>
                  <p className="mt-2 font-display text-lg font-bold text-navy-900">
                    {emailVerified ? 'Verified' : isFirebaseConfigured ? 'Action Required' : 'Local Preview'}
                  </p>
                  {!emailVerified && isFirebaseConfigured && (
                    <div className="mt-2 flex flex-wrap gap-2">
                      <button
                        type="button"
                        onClick={async () => {
                          await resendVerificationEmail();
                          toast.success('Verification link sent');
                        }}
                        className="text-xs font-bold text-alloy-orange hover:underline"
                      >
                        Resend Email Link
                      </button>
                      <button
                        type="button"
                        onClick={async () => {
                          await refreshVerificationStatus();
                          toast.info('Verification status refreshed');
                        }}
                        className="text-xs font-semibold text-navy-900 hover:underline"
                      >
                        Refresh
                      </button>
                    </div>
                  )}
                </div>
              </div>

              {/* KPI Strip */}
              <div className="grid gap-4 sm:grid-cols-4">
                {[
                  { label: 'Total Orders', val: orders.length },
                  { label: 'Open Quotations', val: quotes.filter((q) => q.status === 'pending').length },
                  { label: 'Wishlist Items', val: wishlistProducts.length },
                  { label: 'Cart Value', val: formatCurrency(cartTotal) },
                ].map((k) => (
                  <div key={k.label} className="card-surface p-5">
                    <p className="text-xs font-semibold uppercase tracking-wider text-steel-400">
                      {k.label}
                    </p>
                    <p className="mt-2 font-display text-2xl font-bold text-navy-900">{k.val}</p>
                  </div>
                ))}
              </div>

              {/* Personal Info */}
              <div className="card-surface p-6">
                <h2 className="font-display text-lg font-bold text-navy-900">
                  Personal Information
                </h2>
                <form onSubmit={handleSaveName} className="mt-4 grid gap-4 sm:grid-cols-2">
                  <div>
                    <label className="label-field">Full Name</label>
                    <input
                      className="input-field"
                      value={editName}
                      onChange={(e) => setEditName(e.target.value)}
                    />
                  </div>
                  <div>
                    <label className="label-field">Email Address</label>
                    <input className="input-field" value={profile?.email || ''} disabled />
                  </div>
                  <div>
                    <label className="label-field">Registered Mobile</label>
                    <input className="input-field" value={profile?.phoneNumber || ''} disabled />
                  </div>
                  <div className="flex items-end">
                    <button type="submit" disabled={savingName} className="btn-navy">
                      {savingName ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
                      Save Profile
                    </button>
                  </div>
                </form>
              </div>
            </>
          )}

          {tab === 'orders' && (
            <div className="card-surface overflow-hidden">
              <div className="border-b border-steel-200 px-6 py-4">
                <h2 className="font-display text-lg font-bold text-navy-900">
                  My Orders &amp; Order History
                </h2>
              </div>
              {orders.length === 0 ? (
                <div className="p-10 text-center">
                  <p className="text-sm text-steel-500">You have not placed any orders yet.</p>
                  <Link to="/products" className="btn-primary mt-4">
                    Shop Materials
                  </Link>
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-sm">
                    <thead className="bg-steel-50 text-xs uppercase text-steel-500">
                      <tr>
                        <th className="px-6 py-3">Order #</th>
                        <th className="px-4 py-3">Date</th>
                        <th className="px-4 py-3">Items</th>
                        <th className="px-4 py-3">Total</th>
                        <th className="px-4 py-3">Status</th>
                        <th className="px-6 py-3 text-right">Action</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-steel-100">
                      {orders.map((order) => (
                        <tr key={order.id} className="hover:bg-steel-50/60">
                          <td className="px-6 py-3 font-semibold text-navy-900">
                            {order.orderNumber}
                          </td>
                          <td className="px-4 py-3 text-xs text-steel-600">
                            {formatTimestamp(order.createdAt)}
                          </td>
                          <td className="px-4 py-3 text-xs">{order.items.length} SKU(s)</td>
                          <td className="px-4 py-3 font-semibold">
                            {formatCurrency(order.total)}
                          </td>
                          <td className="px-4 py-3">
                            <OrderStatusBadge status={order.status} />
                          </td>
                          <td className="px-6 py-3 text-right">
                            <Link
                              to={`/orders/${order.id}`}
                              className="text-xs font-semibold text-alloy-orange hover:underline"
                            >
                              Track →
                            </Link>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}

          {tab === 'quotes' && (
            <div className="card-surface overflow-hidden">
              <div className="border-b border-steel-200 px-6 py-4">
                <h2 className="font-display text-lg font-bold text-navy-900">
                  Bulk Quotation Requests
                </h2>
              </div>
              {quotes.length === 0 ? (
                <div className="p-10 text-center text-sm text-steel-500">
                  No quotation requests submitted yet. Use “Request a Bulk Quotation” on any product
                  page.
                </div>
              ) : (
                <div className="divide-y divide-steel-100">
                  {quotes.map((q) => (
                    <div key={q.id} className="flex flex-wrap items-start justify-between gap-4 p-5">
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="font-display text-sm font-bold text-navy-900">
                            {q.quoteNumber}
                          </span>
                          <QuoteStatusBadge status={q.status} />
                        </div>
                        <p className="mt-1 text-sm font-semibold text-navy-800">{q.productName}</p>
                        <p className="text-xs text-steel-500">
                          Quantity: {q.quantity} {q.unit} · Delivery: {q.deliveryLocation}
                        </p>
                        {q.adminNotes && (
                          <p className="mt-2 rounded-lg bg-steel-50 px-3 py-1.5 text-xs text-steel-700">
                            <strong>Desk Note:</strong> {q.adminNotes}
                          </p>
                        )}
                      </div>
                      <div className="text-right text-xs">
                        {q.quotedPrice ? (
                          <>
                            <span className="text-steel-400">Approved Quote</span>
                            <p className="font-display text-lg font-bold text-emerald-700">
                              {formatCurrency(q.quotedPrice)} / {q.unit}
                            </p>
                            {q.validUntil && (
                              <p className="text-steel-500">Valid until: {q.validUntil}</p>
                            )}
                          </>
                        ) : (
                          <span className="text-steel-400">{formatTimestamp(q.createdAt)}</span>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {tab === 'addresses' && (
            <div className="card-surface p-6">
              <div className="flex items-center justify-between">
                <h2 className="font-display text-lg font-bold text-navy-900">Saved Addresses</h2>
                <button
                  type="button"
                  onClick={() => setShowAddrForm((v) => !v)}
                  className="btn-primary py-2 text-xs"
                >
                  <Plus className="h-4 w-4" /> Add Address
                </button>
              </div>

              {showAddrForm && (
                <form
                  onSubmit={handleAddAddress}
                  className="mt-4 grid gap-3 rounded-xl border border-steel-200 bg-steel-50 p-4 sm:grid-cols-2"
                >
                  <input
                    required
                    className="input-field"
                    placeholder="Label (Home / Yard / Plant)"
                    value={addrLabel}
                    onChange={(e) => setAddrLabel(e.target.value)}
                  />
                  <input
                    required
                    className="input-field"
                    placeholder="Recipient Name"
                    value={addrRecipient}
                    onChange={(e) => setAddrRecipient(e.target.value)}
                  />
                  <input
                    required
                    className="input-field"
                    placeholder="Phone Number"
                    value={addrPhone}
                    onChange={(e) => setAddrPhone(e.target.value)}
                  />
                  <input
                    required
                    className="input-field"
                    placeholder="Street / Plot No."
                    value={addrStreet}
                    onChange={(e) => setAddrStreet(e.target.value)}
                  />
                  <input
                    required
                    className="input-field"
                    placeholder="City"
                    value={addrCity}
                    onChange={(e) => setAddrCity(e.target.value)}
                  />
                  <input
                    required
                    className="input-field"
                    placeholder="State"
                    value={addrState}
                    onChange={(e) => setAddrState(e.target.value)}
                  />
                  <input
                    required
                    className="input-field"
                    placeholder="Postal Code"
                    value={addrZip}
                    onChange={(e) => setAddrZip(e.target.value)}
                  />
                  <button type="submit" className="btn-navy">
                    Save Address
                  </button>
                </form>
              )}

              <div className="mt-5 grid gap-4 sm:grid-cols-2">
                {addresses.map((addr) => (
                  <div
                    key={addr.id}
                    className="flex flex-col justify-between rounded-xl border border-steel-200 p-4 text-xs"
                  >
                    <div>
                      <p className="font-bold text-navy-900">{addr.label}</p>
                      <p className="mt-1 font-medium text-navy-800">{addr.recipientName}</p>
                      <p className="text-steel-600">
                        {addr.street}, {addr.city}, {addr.state} {addr.postalCode}
                      </p>
                      <p className="mt-1 text-steel-500">Phone: {addr.phone}</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleDeleteAddress(addr.id)}
                      className="mt-3 inline-flex items-center gap-1 self-end text-red-600 hover:underline"
                    >
                      <Trash2 className="h-3.5 w-3.5" /> Remove
                    </button>
                  </div>
                ))}
                {addresses.length === 0 && !showAddrForm && (
                  <p className="text-sm text-steel-500">No saved delivery addresses yet.</p>
                )}
              </div>
            </div>
          )}

          {tab === 'wishlist' && (
            <div>
              {wishlistProducts.length === 0 ? (
                <div className="card-surface p-10 text-center">
                  <p className="text-sm text-steel-500">Your wishlist is empty.</p>
                  <Link to="/products" className="btn-primary mt-4">
                    Explore Materials
                  </Link>
                </div>
              ) : (
                <div className="grid gap-6 sm:grid-cols-2 xl:grid-cols-3">
                  {wishlistProducts.map((p) => (
                    <ProductCard key={p.id} product={p} />
                  ))}
                </div>
              )}
            </div>
          )}

          {tab === 'security' && (
            <div className="card-surface max-w-lg p-6">
              <h2 className="font-display text-lg font-bold text-navy-900">Change Password</h2>
              <form onSubmit={handlePasswordChange} className="mt-4 space-y-4">
                <div>
                  <label className="label-field">Current Password</label>
                  <input
                    required
                    type="password"
                    className="input-field"
                    value={currPass}
                    onChange={(e) => setCurrPass(e.target.value)}
                  />
                </div>
                <div>
                  <label className="label-field">New Password</label>
                  <input
                    required
                    type="password"
                    minLength={8}
                    className="input-field"
                    value={newPass}
                    onChange={(e) => setNewPass(e.target.value)}
                  />
                </div>
                <div>
                  <label className="label-field">Confirm New Password</label>
                  <input
                    required
                    type="password"
                    minLength={8}
                    className="input-field"
                    value={confirmPass}
                    onChange={(e) => setConfirmPass(e.target.value)}
                  />
                </div>
                <button type="submit" disabled={changingPass} className="btn-primary">
                  {changingPass ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
                  Update Password
                </button>
              </form>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
