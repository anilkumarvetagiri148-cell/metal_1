import React, { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard,
  Package,
  ShoppingBag,
  FileText,
  Users,
  MessageSquare,
  Plus,
  Pencil,
  Trash2,
  Upload,
  LogOut,
  X,
  Loader2,
  CheckCircle2,
  XCircle,
  Boxes,
  IndianRupee,
  AlertTriangle,
  Search,
  Eye,
  Power,
  ChevronLeft,
  ChevronRight,
} from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  PieChart,
  Pie,
  Cell,
} from 'recharts';
import { apiRequest, uploadImageFile } from '../lib/api';
import { useAuth } from '../contexts/AuthContext';
import { useCatalog } from '../contexts/CatalogContext';
import { useToast } from '../contexts/ToastContext';
import { formatCurrency, formatTimestamp } from '../config/site';
import { CategoryBadge, OrderStatusBadge, QuoteStatusBadge } from '../components/StatusBadge';
import { Logo } from '../components/Logo';
import type {
  AvailabilityStatus,
  ContactMessage,
  MaterialCategory,
  Order,
  OrderStatus,
  PriceUnit,
  Product,
  Quotation,
  UserProfile,
} from '../types';

type AdminTab = 'overview' | 'products' | 'inventory' | 'orders' | 'quotations' | 'users' | 'messages';

const CATEGORY_COLORS: Record<MaterialCategory, string> = {
  iron: '#334155',
  zinc: '#0284C7',
  steel: '#F97316',
};

const EMPTY_FORM: {
  id: string;
  name: string;
  slug: string;
  category: MaterialCategory;
  subType: string;
  description: string;
  grade: string;
  availableSizes: string;
  thickness: string;
  weight: string;
  pricePerUnit: number;
  unit: PriceUnit;
  stock: number;
  active: boolean;
  availabilityStatus: AvailabilityStatus;
  featured: boolean;
  minOrderQty: number;
  images: string[];
  specificationsText: string;
} = {
  id: '',
  name: '',
  slug: '',
  category: 'steel',
  subType: 'Steel Sheets',
  description: '',
  grade: 'SS 304',
  availableSizes: '1250 x 2500 mm, 1500 x 3000 mm',
  thickness: '1.0 mm – 4.0 mm',
  weight: '20 kg/sheet',
  pricePerUnit: 120,
  unit: 'kg',
  stock: 500,
  active: true,
  availabilityStatus: 'in_stock',
  featured: false,
  minOrderQty: 10,
  images: ['/images/cat-steel.jpg'],
  specificationsText: 'Standard: ASTM A240\nFinish: 2B Matte',
};

const PRODUCTS_PER_PAGE = 8;

type ProductSortOption =
  | 'default'
  | 'price_asc'
  | 'price_desc'
  | 'stock_asc'
  | 'stock_desc'
  | 'name_asc';

export const AdminDashboardPage: React.FC = () => {
  const { logout, profile } = useAuth();
  const { allProducts: products, subcategoriesByCategory, refreshCatalog } = useCatalog();
  const toast = useToast();
  const navigate = useNavigate();

  const [tab, setTab] = useState<AdminTab>('overview');
  const [orders, setOrders] = useState<Order[]>([]);
  const [quotations, setQuotations] = useState<Quotation[]>([]);
  const [users, setUsers] = useState<UserProfile[]>([]);
  const [messages, setMessages] = useState<ContactMessage[]>([]);

  // Manage Products table controls
  const [productSearch, setProductSearch] = useState('');
  const [productCategoryFilter, setProductCategoryFilter] = useState<'all' | MaterialCategory>('all');
  const [productSort, setProductSort] = useState<ProductSortOption>('default');
  const [productPage, setProductPage] = useState(1);

  // Product modal state
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [uploadingImage, setUploadingImage] = useState(false);
  const [savingProduct, setSavingProduct] = useState(false);

  // Quotation review modal
  const [reviewQuote, setReviewQuote] = useState<Quotation | null>(null);
  const [quotedPrice, setQuotedPrice] = useState('');
  const [validUntil, setValidUntil] = useState('');
  const [adminNotes, setAdminNotes] = useState('');
  const [reviewing, setReviewing] = useState(false);

  const refreshAdminData = async () => {
    try {
      const [oRes, qRes, uRes, mRes] = await Promise.all([
        apiRequest<{ orders: Order[] }>('/api/orders'),
        apiRequest<{ quotations: Quotation[] }>('/api/quotations'),
        apiRequest<{ users: UserProfile[] }>('/api/admin/users'),
        apiRequest<{ messages: ContactMessage[] }>('/api/messages'),
      ]);
      setOrders(oRes.orders || []);
      setQuotations(qRes.quotations || []);
      setUsers(uRes.users || []);
      setMessages(mRes.messages || []);
    } catch {
      // handled gracefully
    }
  };

  useEffect(() => {
    refreshAdminData();
    refreshCatalog();
  }, []);

  const totalSales = useMemo(
    () => orders.filter((o) => o.status !== 'cancelled').reduce((sum, o) => sum + (o.total || 0), 0),
    [orders]
  );

  const revenueByCategory = useMemo(() => {
    const totals: Record<MaterialCategory, number> = { iron: 0, zinc: 0, steel: 0 };
    orders
      .filter((o) => o.status !== 'cancelled')
      .forEach((o) => {
        (o.items || []).forEach((it) => {
          if (it.category === 'iron' || it.category === 'zinc' || it.category === 'steel') {
            totals[it.category] += it.lineTotal || 0;
          }
        });
      });
    return [
      { name: 'Iron', revenue: Math.round(totals.iron), color: CATEGORY_COLORS.iron },
      { name: 'Zinc', revenue: Math.round(totals.zinc), color: CATEGORY_COLORS.zinc },
      { name: 'Steel', revenue: Math.round(totals.steel), color: CATEGORY_COLORS.steel },
    ];
  }, [orders]);

  const skuByCategory = useMemo(() => {
    return [
      { name: 'Iron', value: products.filter((p) => p.category === 'iron').length, color: CATEGORY_COLORS.iron },
      { name: 'Zinc', value: products.filter((p) => p.category === 'zinc').length, color: CATEGORY_COLORS.zinc },
      { name: 'Steel', value: products.filter((p) => p.category === 'steel').length, color: CATEGORY_COLORS.steel },
    ];
  }, [products]);

  const productStats = useMemo(() => {
    const ironCount = products.filter((p) => p.category === 'iron').length;
    const zincCount = products.filter((p) => p.category === 'zinc').length;
    const steelCount = products.filter((p) => p.category === 'steel').length;
    const activeCount = products.filter(
      (p) => p.active !== false && p.availabilityStatus !== 'discontinued'
    ).length;
    const outOfStockCount = products.filter(
      (p) => !p.inStock || p.stock <= 0 || p.availabilityStatus === 'out_of_stock'
    ).length;
    return {
      total: products.length,
      ironCount,
      zincCount,
      steelCount,
      activeCount,
      outOfStockCount,
    };
  }, [products]);

  const filteredProducts = useMemo(() => {
    const q = productSearch.trim().toLowerCase();
    const list = products.filter((p) => {
      if (productCategoryFilter !== 'all' && p.category !== productCategoryFilter) return false;
      if (q) {
        const hay = `${p.name} ${p.subType} ${p.category} ${p.grade} ${p.slug}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    switch (productSort) {
      case 'price_asc':
        return [...list].sort((a, b) => a.pricePerUnit - b.pricePerUnit);
      case 'price_desc':
        return [...list].sort((a, b) => b.pricePerUnit - a.pricePerUnit);
      case 'stock_asc':
        return [...list].sort((a, b) => a.stock - b.stock);
      case 'stock_desc':
        return [...list].sort((a, b) => b.stock - a.stock);
      case 'name_asc':
        return [...list].sort((a, b) => a.name.localeCompare(b.name));
      default:
        return list;
    }
  }, [products, productSearch, productCategoryFilter, productSort]);

  const totalProductPages = Math.max(1, Math.ceil(filteredProducts.length / PRODUCTS_PER_PAGE));
  const safeProductPage = Math.min(productPage, totalProductPages);
  const paginatedProducts = useMemo(() => {
    const start = (safeProductPage - 1) * PRODUCTS_PER_PAGE;
    return filteredProducts.slice(start, start + PRODUCTS_PER_PAGE);
  }, [filteredProducts, safeProductPage]);

  useEffect(() => {
    setProductPage(1);
  }, [productSearch, productCategoryFilter, productSort]);

  const openCreateModal = () => {
    setEditingId(null);
    setForm(EMPTY_FORM);
    setModalOpen(true);
  };

  const openEditModal = (p: Product) => {
    setEditingId(p.id);
    const derivedStatus: AvailabilityStatus =
      p.availabilityStatus || (p.inStock && p.stock > 0 ? 'in_stock' : 'out_of_stock');
    setForm({
      id: p.id,
      name: p.name,
      slug: p.slug,
      category: p.category,
      subType: p.subType,
      description: p.description,
      grade: p.grade,
      availableSizes: (p.availableSizes || []).join(', '),
      thickness: p.thickness,
      weight: p.weight,
      pricePerUnit: p.pricePerUnit,
      unit: p.unit,
      stock: p.stock,
      active: p.active !== false,
      availabilityStatus: derivedStatus,
      featured: p.featured,
      minOrderQty: p.minOrderQty || 1,
      images: p.images || [],
      specificationsText: Object.entries(p.specifications || {})
        .map(([k, v]) => `${k}: ${v}`)
        .join('\n'),
    });
    setModalOpen(true);
  };

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 5 * 1024 * 1024) {
      toast.error('File too large', 'Product images must be under 5 MB.');
      return;
    }
    setUploadingImage(true);
    try {
      const url = await uploadImageFile(file);
      setForm((prev) => ({ ...prev, images: [url, ...prev.images] }));
      toast.success('Image uploaded successfully');
    } catch (err) {
      toast.error('Upload failed', err instanceof Error ? err.message : undefined);
    } finally {
      setUploadingImage(false);
    }
  };

  const handleSaveProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    const slug =
      form.slug.trim() ||
      form.name
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-|-$/g, '');

    const specs: Record<string, string> = {};
    form.specificationsText
      .split('\n')
      .map((line) => line.trim())
      .filter(Boolean)
      .forEach((line) => {
        const idx = line.indexOf(':');
        if (idx > 0) {
          specs[line.slice(0, idx).trim()] = line.slice(idx + 1).trim();
        }
      });

    setSavingProduct(true);
    try {
      const cleanSubType = form.subType.trim();
      const stockQty = Math.max(0, Number(form.stock) || 0);
      const isAvailable =
        form.active &&
        form.availabilityStatus !== 'discontinued' &&
        form.availabilityStatus !== 'out_of_stock' &&
        stockQty > 0;

      const payload = {
        slug,
        name: form.name.trim(),
        category: form.category,
        subType: cleanSubType,
        description: form.description.trim(),
        grade: form.grade.trim(),
        availableSizes: form.availableSizes
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean),
        thickness: form.thickness.trim(),
        weight: form.weight.trim(),
        pricePerUnit: Math.max(0, Number(form.pricePerUnit) || 0),
        unit: form.unit,
        stock: stockQty,
        inStock: isAvailable,
        active: form.active,
        availabilityStatus: form.availabilityStatus,
        featured: form.featured,
        minOrderQty: Math.max(1, Number(form.minOrderQty) || 1),
        images: form.images.length > 0 ? form.images : [`/images/cat-${form.category}.jpg`],
        specifications: specs,
      };

      if (editingId) {
        await apiRequest(`/api/products/${editingId}`, {
          method: 'PUT',
          body: JSON.stringify(payload),
        });
      } else {
        await apiRequest('/api/products', {
          method: 'POST',
          body: JSON.stringify(payload),
        });
      }

      await refreshCatalog();
      toast.success(editingId ? 'Product updated' : 'Product created', form.name);
      setModalOpen(false);
    } catch (err) {
      toast.error('Save failed', err instanceof Error ? err.message : undefined);
    } finally {
      setSavingProduct(false);
    }
  };

  const handleToggleProductActive = async (product: Product) => {
    const nextActive = product.active === false;
    try {
      await apiRequest(`/api/products/${product.id}`, {
        method: 'PATCH',
        body: JSON.stringify({ active: nextActive }),
      });
      await refreshCatalog();
      toast.success(
        nextActive ? 'Product activated' : 'Product deactivated',
        `${product.name} is now ${nextActive ? 'visible' : 'hidden'} on the storefront.`
      );
    } catch (err) {
      toast.error('Update failed', err instanceof Error ? err.message : undefined);
    }
  };

  const handleDeleteProduct = async (product: Product) => {
    if (!window.confirm(`Delete "${product.name}" permanently from catalog?`)) return;
    try {
      await apiRequest(`/api/products/${product.id}`, { method: 'DELETE' });
      await refreshCatalog();
      toast.success('Product deleted', product.name);
    } catch (err) {
      toast.error('Delete failed', err instanceof Error ? err.message : undefined);
    }
  };

  const handleQuickStockPrice = async (productId: string, pricePerUnit: number, stock: number) => {
    try {
      await apiRequest(`/api/products/${productId}`, {
        method: 'PATCH',
        body: JSON.stringify({
          pricePerUnit: Math.max(0, Number(pricePerUnit)),
          stock: Math.max(0, Number(stock)),
        }),
      });
      await refreshCatalog();
      toast.success('Inventory updated');
    } catch (err) {
      toast.error('Update failed', err instanceof Error ? err.message : undefined);
    }
  };

  const handleOrderStatus = async (orderId: string, status: OrderStatus) => {
    try {
      await apiRequest(`/api/orders/${orderId}/status`, {
        method: 'PATCH',
        body: JSON.stringify({ status }),
      });
      await refreshAdminData();
      await refreshCatalog();
      toast.success('Order status updated', `Marked as ${status}.`);
    } catch (err) {
      toast.error('Status update failed', err instanceof Error ? err.message : undefined);
    }
  };

  const handleReviewDecision = async (decision: 'approved' | 'rejected') => {
    if (!reviewQuote) return;
    setReviewing(true);
    try {
      await apiRequest(`/api/quotations/${reviewQuote.id}`, {
        method: 'PATCH',
        body: JSON.stringify({
          status: decision,
          quotedPrice: quotedPrice ? Number(quotedPrice) : null,
          validUntil,
          adminNotes,
        }),
      });
      await refreshAdminData();
      toast.success(`Quotation ${decision}`, reviewQuote.quoteNumber);
      setReviewQuote(null);
    } catch (err) {
      toast.error('Review failed', err instanceof Error ? err.message : undefined);
    } finally {
      setReviewing(false);
    }
  };

  const handleLogout = async () => {
    await logout();
    navigate('/admin/login');
  };

  const lowStockCount = products.filter((p) => p.stock < 50).length;
  const pendingQuotes = quotations.filter((q) => q.status === 'pending').length;

  const navItems: Array<{ id: AdminTab; label: string; icon: React.ElementType; badge?: number }> = [
    { id: 'overview', label: 'Overview', icon: LayoutDashboard },
    { id: 'products', label: 'Manage Products', icon: Package, badge: products.length },
    { id: 'inventory', label: 'Inventory & Prices', icon: Boxes, badge: lowStockCount || undefined },
    { id: 'orders', label: 'Orders', icon: ShoppingBag, badge: orders.length || undefined },
    { id: 'quotations', label: 'Quotations', icon: FileText, badge: pendingQuotes || undefined },
    { id: 'users', label: 'Customers', icon: Users, badge: users.length || undefined },
    { id: 'messages', label: 'Messages', icon: MessageSquare, badge: messages.filter((m) => m.status === 'new').length || undefined },
  ];

  return (
    <div className="flex min-h-screen bg-steel-50">
      {/* Sidebar */}
      <aside className="hidden w-64 shrink-0 flex-col bg-navy-950 text-steel-200 lg:flex">
        <div className="border-b border-white/10 p-5">
          <Link to="/">
            <Logo variant="light" />
          </Link>
          <p className="mt-2 rounded bg-alloy-orange/20 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-alloy-glow inline-block">
            Admin Console
          </p>
        </div>

        <nav className="flex-1 space-y-1 p-3">
          {navItems.map((item) => {
            const Icon = item.icon;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setTab(item.id)}
                className={`flex w-full items-center justify-between rounded-xl px-3.5 py-2.5 text-sm font-medium transition ${
                  tab === item.id
                    ? 'bg-alloy-orange text-white'
                    : 'text-steel-300 hover:bg-white/10 hover:text-white'
                }`}
              >
                <span className="flex items-center gap-2.5">
                  <Icon className="h-4 w-4" />
                  {item.label}
                </span>
                {item.badge !== undefined && (
                  <span
                    className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                      tab === item.id ? 'bg-white/25 text-white' : 'bg-navy-800 text-steel-200'
                    }`}
                  >
                    {item.badge}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        <div className="border-t border-white/10 p-4 text-xs">
          <p className="truncate font-semibold text-white">{profile?.fullName || 'Administrator'}</p>
          <p className="truncate text-steel-400">{profile?.email}</p>
          <button
            type="button"
            onClick={handleLogout}
            className="mt-3 flex w-full items-center justify-center gap-2 rounded-lg border border-white/15 py-2 font-semibold text-steel-200 hover:bg-white/10"
          >
            <LogOut className="h-3.5 w-3.5" /> Sign Out
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <div className="min-w-0 flex-1">
        {/* Top bar */}
        <header className="flex flex-wrap items-center justify-between gap-3 border-b border-steel-200 bg-white px-4 py-4 sm:px-8">
          <div>
            <h1 className="font-display text-2xl font-bold capitalize text-navy-900">
              {tab === 'overview'
                ? 'Admin Dashboard Overview'
                : tab === 'products'
                ? 'Manage Products'
                : tab}
            </h1>
            <p className="text-xs text-steel-500">
              Exclusively managing Iron, Zinc &amp; Steel materials catalog, inventory, and orders.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <select
              value={tab}
              onChange={(e) => setTab(e.target.value as AdminTab)}
              className="input-field w-auto py-1.5 text-xs lg:hidden"
            >
              {navItems.map((n) => (
                <option key={n.id} value={n.id}>
                  {n.label}
                </option>
              ))}
            </select>
            <button type="button" onClick={openCreateModal} className="btn-primary py-2 text-xs">
              <Plus className="h-4 w-4" /> Add Product
            </button>
            <Link to="/" className="btn-outline py-2 text-xs">
              View Storefront
            </Link>
          </div>
        </header>

        <main className="p-4 sm:p-8">
          {/* OVERVIEW */}
          {tab === 'overview' && (
            <div className="space-y-6">
              <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
                {[
                  { label: 'Total Sales', val: formatCurrency(totalSales), icon: IndianRupee, accent: 'text-emerald-600 bg-emerald-50' },
                  { label: 'Total Orders', val: orders.length, icon: ShoppingBag, accent: 'text-sky-600 bg-sky-50' },
                  { label: 'Total Products', val: products.length, icon: Package, accent: 'text-alloy-orange bg-alloy-soft' },
                  { label: 'Registered Users', val: users.length, icon: Users, accent: 'text-navy-900 bg-steel-100' },
                ].map((kpi) => {
                  const Icon = kpi.icon;
                  return (
                    <div key={kpi.label} className="card-surface flex items-center justify-between p-5">
                      <div>
                        <p className="text-xs font-semibold uppercase tracking-wider text-steel-400">
                          {kpi.label}
                        </p>
                        <p className="mt-1.5 font-display text-2xl font-bold text-navy-900">
                          {kpi.val}
                        </p>
                      </div>
                      <span className={`flex h-11 w-11 items-center justify-center rounded-xl ${kpi.accent}`}>
                        <Icon className="h-5 w-5" />
                      </span>
                    </div>
                  );
                })}
              </div>

              {(lowStockCount > 0 || pendingQuotes > 0) && (
                <div className="flex flex-wrap gap-3 rounded-xl border border-amber-200 bg-amber-50 p-4 text-xs text-amber-950">
                  <AlertTriangle className="h-4 w-4 shrink-0 text-amber-600" />
                  <span>
                    <strong>Action needed:</strong> {lowStockCount} SKU(s) have low stock (&lt;50
                    units) and {pendingQuotes} quotation request(s) await approval.
                  </span>
                </div>
              )}

              <div className="grid gap-6 lg:grid-cols-2">
                <div className="card-surface p-6">
                  <h2 className="font-display text-base font-bold text-navy-900">
                    Sales Revenue by Material Category
                  </h2>
                  <div className="mt-4 h-64">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={revenueByCategory}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#E8ECF2" />
                        <XAxis dataKey="name" tick={{ fontSize: 12 }} />
                        <YAxis tick={{ fontSize: 12 }} />
                        <Tooltip formatter={(val: number) => formatCurrency(val)} />
                        <Bar dataKey="revenue" radius={[8, 8, 0, 0]}>
                          {revenueByCategory.map((entry) => (
                            <Cell key={entry.name} fill={entry.color} />
                          ))}
                        </Bar>
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </div>

                <div className="card-surface p-6">
                  <h2 className="font-display text-base font-bold text-navy-900">
                    Catalog SKU Distribution
                  </h2>
                  <div className="mt-4 h-64">
                    <ResponsiveContainer width="100%" height="100%">
                      <PieChart>
                        <Pie
                          data={skuByCategory}
                          dataKey="value"
                          nameKey="name"
                          cx="50%"
                          cy="50%"
                          innerRadius={52}
                          outerRadius={88}
                          paddingAngle={3}
                          label
                        >
                          {skuByCategory.map((entry) => (
                            <Cell key={entry.name} fill={entry.color} />
                          ))}
                        </Pie>
                        <Tooltip />
                      </PieChart>
                    </ResponsiveContainer>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* MANAGE PRODUCTS */}
          {tab === 'products' && (
            <div className="space-y-6">
              {/* Product Summary KPI Cards */}
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
                {[
                  { label: 'Total Products', value: productStats.total, cls: 'text-navy-900 bg-steel-100' },
                  { label: 'Iron Products', value: productStats.ironCount, cls: 'text-slate-700 bg-slate-100' },
                  { label: 'Zinc Products', value: productStats.zincCount, cls: 'text-sky-700 bg-sky-100' },
                  { label: 'Steel Products', value: productStats.steelCount, cls: 'text-orange-700 bg-orange-100' },
                  { label: 'Active Products', value: productStats.activeCount, cls: 'text-emerald-700 bg-emerald-100' },
                  { label: 'Out of Stock', value: productStats.outOfStockCount, cls: 'text-red-700 bg-red-100' },
                ].map((stat) => (
                  <div key={stat.label} className="card-surface p-4">
                    <p className="text-[11px] font-semibold uppercase tracking-wider text-steel-500">
                      {stat.label}
                    </p>
                    <div className="mt-2 flex items-center justify-between">
                      <span className="font-display text-2xl font-bold text-navy-900">
                        {stat.value}
                      </span>
                      <span className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${stat.cls}`}>
                        SKU
                      </span>
                    </div>
                  </div>
                ))}
              </div>

              {/* Search, Filter & Sort Toolbar */}
              <div className="card-surface flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between">
                <div className="relative flex-1 sm:max-w-sm">
                  <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-steel-400" />
                  <input
                    type="search"
                    value={productSearch}
                    onChange={(e) => setProductSearch(e.target.value)}
                    placeholder="Search products, grades, subcategories..."
                    className="input-field py-2 pl-9 text-xs"
                  />
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <select
                    value={productCategoryFilter}
                    onChange={(e) =>
                      setProductCategoryFilter(e.target.value as 'all' | MaterialCategory)
                    }
                    className="input-field w-auto py-2 text-xs font-medium"
                    aria-label="Filter by category"
                  >
                    <option value="all">All Categories</option>
                    <option value="iron">Iron</option>
                    <option value="zinc">Zinc</option>
                    <option value="steel">Steel</option>
                  </select>

                  <select
                    value={productSort}
                    onChange={(e) => setProductSort(e.target.value as ProductSortOption)}
                    className="input-field w-auto py-2 text-xs font-medium"
                    aria-label="Sort products"
                  >
                    <option value="default">Sort: Default</option>
                    <option value="price_asc">Price: Low to High</option>
                    <option value="price_desc">Price: High to Low</option>
                    <option value="stock_asc">Stock: Low to High</option>
                    <option value="stock_desc">Stock: High to Low</option>
                    <option value="name_asc">Name: A to Z</option>
                  </select>

                  <button
                    type="button"
                    onClick={openCreateModal}
                    className="btn-primary py-2 text-xs"
                  >
                    <Plus className="h-4 w-4" />
                    Add New Product
                  </button>
                </div>
              </div>

              {/* Product Management Table */}
              <div className="card-surface overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-sm">
                    <thead className="bg-steel-50 text-xs uppercase text-steel-500">
                      <tr>
                        <th className="px-5 py-3">Product Image</th>
                        <th className="px-4 py-3">Product Name</th>
                        <th className="px-4 py-3">Category</th>
                        <th className="px-4 py-3">Price</th>
                        <th className="px-4 py-3">Stock</th>
                        <th className="px-4 py-3">Status</th>
                        <th className="px-5 py-3 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-steel-100">
                      {paginatedProducts.length === 0 ? (
                        <tr>
                          <td colSpan={7} className="px-5 py-10 text-center text-sm text-steel-500">
                            No products match your search or category filter.
                          </td>
                        </tr>
                      ) : (
                        paginatedProducts.map((p) => {
                          const isActive = p.active !== false && p.availabilityStatus !== 'discontinued';
                          return (
                            <tr key={p.id} className={`hover:bg-steel-50/70 ${!isActive ? 'opacity-65' : ''}`}>
                              <td className="px-5 py-3">
                                <img
                                  src={p.images[0] || `/images/cat-${p.category}.jpg`}
                                  alt={p.name}
                                  className="h-12 w-16 rounded-lg border border-steel-200 object-cover"
                                />
                              </td>
                              <td className="px-4 py-3">
                                <p className="font-semibold text-navy-900">{p.name}</p>
                                <p className="text-xs text-steel-500">
                                  {p.subType} · {p.grade}
                                </p>
                              </td>
                              <td className="px-4 py-3">
                                <CategoryBadge category={p.category} />
                              </td>
                              <td className="px-4 py-3 font-semibold whitespace-nowrap">
                                {formatCurrency(p.pricePerUnit)}/{p.unit}
                              </td>
                              <td className="px-4 py-3 text-xs whitespace-nowrap">
                                <span
                                  className={`rounded-full px-2 py-0.5 font-semibold ${
                                    p.stock > 50
                                      ? 'bg-emerald-100 text-emerald-800'
                                      : p.stock > 0
                                      ? 'bg-amber-100 text-amber-800'
                                      : 'bg-red-100 text-red-800'
                                  }`}
                                >
                                  {p.stock} {p.unit}
                                </span>
                              </td>
                              <td className="px-4 py-3 text-xs whitespace-nowrap">
                                <div className="flex flex-col gap-1 items-start">
                                  <span
                                    className={`rounded-full px-2 py-0.5 font-semibold ${
                                      isActive
                                        ? 'bg-emerald-100 text-emerald-800'
                                        : 'bg-steel-200 text-steel-700'
                                    }`}
                                  >
                                    {isActive ? 'Active' : 'Inactive'}
                                  </span>
                                  {p.availabilityStatus && (
                                    <span className="text-[10px] font-medium capitalize text-steel-500">
                                      {p.availabilityStatus.replace(/_/g, ' ')}
                                    </span>
                                  )}
                                </div>
                              </td>
                              <td className="px-5 py-3 text-right whitespace-nowrap">
                                <div className="inline-flex items-center gap-1">
                                  <Link
                                    to={`/products/${p.slug}`}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="rounded-lg p-2 text-sky-700 hover:bg-sky-50"
                                    title="View on storefront"
                                    aria-label={`View ${p.name}`}
                                  >
                                    <Eye className="h-4 w-4" />
                                  </Link>
                                  <button
                                    type="button"
                                    onClick={() => openEditModal(p)}
                                    className="rounded-lg p-2 text-navy-800 hover:bg-steel-100"
                                    title="Edit product"
                                    aria-label={`Edit ${p.name}`}
                                  >
                                    <Pencil className="h-4 w-4" />
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => handleToggleProductActive(p)}
                                    className={`rounded-lg p-2 ${
                                      isActive
                                        ? 'text-amber-600 hover:bg-amber-50'
                                        : 'text-emerald-600 hover:bg-emerald-50'
                                    }`}
                                    title={isActive ? 'Deactivate product' : 'Activate product'}
                                    aria-label={isActive ? `Deactivate ${p.name}` : `Activate ${p.name}`}
                                  >
                                    <Power className="h-4 w-4" />
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => handleDeleteProduct(p)}
                                    className="rounded-lg p-2 text-red-600 hover:bg-red-50"
                                    title="Delete product"
                                    aria-label={`Delete ${p.name}`}
                                  >
                                    <Trash2 className="h-4 w-4" />
                                  </button>
                                </div>
                              </td>
                            </tr>
                          );
                        })
                      )}
                    </tbody>
                  </table>
                </div>

                {/* Pagination */}
                <div className="flex flex-wrap items-center justify-between gap-3 border-t border-steel-200 px-5 py-3 text-xs text-steel-600">
                  <span>
                    Showing{' '}
                    <strong>
                      {filteredProducts.length === 0 ? 0 : (safeProductPage - 1) * PRODUCTS_PER_PAGE + 1}
                    </strong>
                    –
                    <strong>
                      {Math.min(safeProductPage * PRODUCTS_PER_PAGE, filteredProducts.length)}
                    </strong>{' '}
                    of <strong>{filteredProducts.length}</strong> products
                  </span>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      disabled={safeProductPage <= 1}
                      onClick={() => setProductPage((prev) => Math.max(1, prev - 1))}
                      className="inline-flex items-center gap-1 rounded-lg border border-steel-200 px-2.5 py-1.5 font-semibold text-navy-900 transition hover:bg-steel-50 disabled:cursor-not-allowed disabled:opacity-40"
                    >
                      <ChevronLeft className="h-3.5 w-3.5" /> Prev
                    </button>
                    <span className="font-semibold text-navy-900">
                      Page {safeProductPage} / {totalProductPages}
                    </span>
                    <button
                      type="button"
                      disabled={safeProductPage >= totalProductPages}
                      onClick={() =>
                        setProductPage((prev) => Math.min(totalProductPages, prev + 1))
                      }
                      className="inline-flex items-center gap-1 rounded-lg border border-steel-200 px-2.5 py-1.5 font-semibold text-navy-900 transition hover:bg-steel-50 disabled:cursor-not-allowed disabled:opacity-40"
                    >
                      Next <ChevronRight className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* INVENTORY & PRICES */}
          {tab === 'inventory' && (
            <div className="card-surface overflow-hidden">
              <div className="border-b border-steel-200 px-5 py-4 text-xs text-steel-500">
                Inline editor: update unit price or live stock quantity and click Save.
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="bg-steel-50 text-xs uppercase text-steel-500">
                    <tr>
                      <th className="px-5 py-3">SKU</th>
                      <th className="px-4 py-3">Category</th>
                      <th className="px-4 py-3">Price / Unit</th>
                      <th className="px-4 py-3">Stock Quantity</th>
                      <th className="px-5 py-3 text-right">Update</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-steel-100">
                    {products.map((p) => (
                      <InventoryRow
                        key={p.id}
                        product={p}
                        onSave={handleQuickStockPrice}
                      />
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* ORDERS */}
          {tab === 'orders' && (
            <div className="card-surface overflow-hidden">
              {orders.length === 0 ? (
                <div className="p-10 text-center text-sm text-steel-500">No orders placed yet.</div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-sm">
                    <thead className="bg-steel-50 text-xs uppercase text-steel-500">
                      <tr>
                        <th className="px-5 py-3">Order #</th>
                        <th className="px-4 py-3">Customer Contact</th>
                        <th className="px-4 py-3">Items</th>
                        <th className="px-4 py-3">Total</th>
                        <th className="px-4 py-3">Status</th>
                        <th className="px-5 py-3 text-right">Update Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-steel-100">
                      {orders.map((o) => (
                        <tr key={o.id}>
                          <td className="px-5 py-3 font-semibold text-navy-900">
                            {o.orderNumber}
                            <p className="text-[11px] font-normal text-steel-400">
                              {formatTimestamp(o.createdAt)}
                            </p>
                          </td>
                          <td className="px-4 py-3 text-xs">
                            <p className="font-medium text-navy-900">{o.contactEmail}</p>
                            <p className="text-steel-500">{o.contactPhone}</p>
                          </td>
                          <td className="px-4 py-3 text-xs">{o.items.length} SKU(s)</td>
                          <td className="px-4 py-3 font-semibold">{formatCurrency(o.total)}</td>
                          <td className="px-4 py-3">
                            <OrderStatusBadge status={o.status} />
                          </td>
                          <td className="px-5 py-3 text-right">
                            <select
                              value={o.status}
                              onChange={(e) => handleOrderStatus(o.id, e.target.value as OrderStatus)}
                              className="input-field w-auto py-1.5 text-xs"
                            >
                              {['pending', 'confirmed', 'processing', 'shipped', 'delivered', 'cancelled'].map(
                                (st) => (
                                  <option key={st} value={st}>
                                    {st}
                                  </option>
                                )
                              )}
                            </select>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}

          {/* QUOTATIONS */}
          {tab === 'quotations' && (
            <div className="card-surface overflow-hidden">
              {quotations.length === 0 ? (
                <div className="p-10 text-center text-sm text-steel-500">
                  No bulk quotation requests yet.
                </div>
              ) : (
                <div className="divide-y divide-steel-100">
                  {quotations.map((q) => (
                    <div key={q.id} className="flex flex-wrap items-center justify-between gap-4 p-5">
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="font-display text-sm font-bold text-navy-900">
                            {q.quoteNumber}
                          </span>
                          <QuoteStatusBadge status={q.status} />
                          <CategoryBadge category={q.category} />
                        </div>
                        <p className="mt-1 text-sm font-semibold text-navy-900">
                          {q.productName} — {q.quantity} {q.unit}
                        </p>
                        <p className="text-xs text-steel-500">
                          {q.customerName} ({q.companyName || 'Individual'}) · {q.customerPhone} ·{' '}
                          {q.customerEmail}
                        </p>
                        <p className="text-xs text-steel-500">Location: {q.deliveryLocation}</p>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          setReviewQuote(q);
                          setQuotedPrice(q.quotedPrice ? String(q.quotedPrice) : '');
                          setValidUntil(q.validUntil || '');
                          setAdminNotes(q.adminNotes || '');
                        }}
                        className="btn-navy py-2 text-xs"
                      >
                        Review Quote
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* CUSTOMERS */}
          {tab === 'users' && (
            <div className="card-surface overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="bg-steel-50 text-xs uppercase text-steel-500">
                    <tr>
                      <th className="px-5 py-3">Customer</th>
                      <th className="px-4 py-3">Email</th>
                      <th className="px-4 py-3">Mobile</th>
                      <th className="px-4 py-3">Verification</th>
                      <th className="px-5 py-3">Role</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-steel-100">
                    {users.map((u) => (
                      <tr key={u.uid}>
                        <td className="px-5 py-3 font-semibold text-navy-900">{u.fullName}</td>
                        <td className="px-4 py-3 text-xs">{u.email}</td>
                        <td className="px-4 py-3 text-xs">{u.phoneNumber || '—'}</td>
                        <td className="px-4 py-3 text-xs">
                          <span
                            className={`mr-1.5 rounded px-1.5 py-0.5 font-semibold ${
                              u.phoneVerified
                                ? 'bg-emerald-100 text-emerald-800'
                                : 'bg-amber-100 text-amber-800'
                            }`}
                          >
                            Phone {u.phoneVerified ? '✓' : '×'}
                          </span>
                          <span
                            className={`rounded px-1.5 py-0.5 font-semibold ${
                              u.emailVerified
                                ? 'bg-emerald-100 text-emerald-800'
                                : 'bg-amber-100 text-amber-800'
                            }`}
                          >
                            Email {u.emailVerified ? '✓' : '×'}
                          </span>
                        </td>
                        <td className="px-5 py-3 text-xs font-semibold capitalize">{u.role}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* CONTACT MESSAGES */}
          {tab === 'messages' && (
            <div className="card-surface divide-y divide-steel-100">
              {messages.length === 0 ? (
                <div className="p-10 text-center text-sm text-steel-500">
                  No contact messages received yet.
                </div>
              ) : (
                messages.map((m) => (
                  <div key={m.id} className="p-5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <p className="font-display text-sm font-bold text-navy-900">{m.subject}</p>
                        <p className="text-xs text-steel-500">
                          {m.name} · {m.email} · {m.phone} {m.company ? `· ${m.company}` : ''}
                        </p>
                      </div>
                      <span className="text-xs text-steel-400">{formatTimestamp(m.createdAt)}</span>
                    </div>
                    <p className="mt-2 text-sm text-steel-700">{m.message}</p>
                  </div>
                ))
              )}
            </div>
          )}
        </main>
      </div>

      {/* Product Add/Edit Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-[80] flex items-center justify-center bg-navy-950/75 p-4 backdrop-blur-sm">
          <div className="max-h-[92vh] w-full max-w-2xl overflow-y-auto rounded-2xl bg-white shadow-industrial">
            <div className="flex items-center justify-between border-b border-steel-200 bg-navy-900 px-6 py-4 text-white">
              <h2 className="font-display text-lg font-bold">
                {editingId ? 'Edit Product' : 'Add New Material Product'}
              </h2>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="rounded p-1 hover:bg-white/10"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <form onSubmit={handleSaveProduct} className="space-y-4 p-6">
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="label-field">Product Name *</label>
                  <input
                    required
                    className="input-field"
                    value={form.name}
                    onChange={(e) => setForm({ ...form, name: e.target.value })}
                  />
                </div>
                <div>
                  <label className="label-field">Main Category (Strictly Iron / Zinc / Steel) *</label>
                  <select
                    className="input-field"
                    value={form.category}
                    onChange={(e) =>
                      setForm({ ...form, category: e.target.value as MaterialCategory })
                    }
                  >
                    <option value="iron">Iron</option>
                    <option value="zinc">Zinc</option>
                    <option value="steel">Steel</option>
                  </select>
                </div>
                <div>
                  <label className="label-field">Subcategory (select or type new) *</label>
                  <input
                    required
                    list={`subcats-${form.category}`}
                    className="input-field"
                    value={form.subType}
                    onChange={(e) => setForm({ ...form, subType: e.target.value })}
                    placeholder="e.g. Steel Pipes"
                  />
                  <datalist id={`subcats-${form.category}`}>
                    {(subcategoriesByCategory[form.category] || []).map((sub) => (
                      <option key={sub} value={sub} />
                    ))}
                  </datalist>
                </div>
                <div>
                  <label className="label-field">Material Grade *</label>
                  <input
                    required
                    className="input-field"
                    value={form.grade}
                    onChange={(e) => setForm({ ...form, grade: e.target.value })}
                    placeholder="e.g. SS 304 / Fe 500D"
                  />
                </div>
                <div>
                  <label className="label-field">Price Per Unit *</label>
                  <input
                    required
                    type="number"
                    min={0}
                    step="0.01"
                    className="input-field"
                    value={form.pricePerUnit}
                    onChange={(e) => setForm({ ...form, pricePerUnit: Number(e.target.value) })}
                  />
                </div>
                <div>
                  <label className="label-field">Pricing Unit *</label>
                  <select
                    className="input-field"
                    value={form.unit}
                    onChange={(e) => setForm({ ...form, unit: e.target.value as PriceUnit })}
                  >
                    <option value="kg">KG</option>
                    <option value="ton">TON</option>
                    <option value="piece">PIECE</option>
                    <option value="meter">METER</option>
                  </select>
                </div>
                <div>
                  <label className="label-field">Stock Quantity *</label>
                  <input
                    required
                    type="number"
                    min={0}
                    className="input-field"
                    value={form.stock}
                    onChange={(e) => setForm({ ...form, stock: Number(e.target.value) })}
                  />
                </div>
                <div>
                  <label className="label-field">Min Order Qty</label>
                  <input
                    type="number"
                    min={1}
                    className="input-field"
                    value={form.minOrderQty}
                    onChange={(e) => setForm({ ...form, minOrderQty: Number(e.target.value) })}
                  />
                </div>
                <div>
                  <label className="label-field">Thickness</label>
                  <input
                    className="input-field"
                    value={form.thickness}
                    onChange={(e) => setForm({ ...form, thickness: e.target.value })}
                  />
                </div>
                <div>
                  <label className="label-field">Weight Spec</label>
                  <input
                    className="input-field"
                    value={form.weight}
                    onChange={(e) => setForm({ ...form, weight: e.target.value })}
                  />
                </div>
                <div>
                  <label className="label-field">Availability Status *</label>
                  <select
                    className="input-field"
                    value={form.availabilityStatus}
                    onChange={(e) =>
                      setForm({ ...form, availabilityStatus: e.target.value as AvailabilityStatus })
                    }
                  >
                    <option value="in_stock">In Stock</option>
                    <option value="out_of_stock">Out of Stock</option>
                    <option value="made_to_order">Made to Order</option>
                    <option value="discontinued">Discontinued</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="label-field">Product Size (comma separated)</label>
                <input
                  className="input-field"
                  value={form.availableSizes}
                  onChange={(e) => setForm({ ...form, availableSizes: e.target.value })}
                />
              </div>

              <div>
                <label className="label-field">Description *</label>
                <textarea
                  required
                  rows={3}
                  className="input-field"
                  value={form.description}
                  onChange={(e) => setForm({ ...form, description: e.target.value })}
                />
              </div>

              <div>
                <label className="label-field">Specifications (Key: Value per line)</label>
                <textarea
                  rows={3}
                  className="input-field font-mono text-xs"
                  value={form.specificationsText}
                  onChange={(e) => setForm({ ...form, specificationsText: e.target.value })}
                />
              </div>

              <div>
                <label className="label-field">Product Images (Firebase Storage)</label>
                <div className="flex flex-wrap items-center gap-3">
                  <label className="btn-outline cursor-pointer py-2 text-xs">
                    {uploadingImage ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      <Upload className="h-4 w-4" />
                    )}
                    Upload Image
                    <input
                      type="file"
                      accept="image/jpeg,image/png,image/webp,image/avif"
                      className="hidden"
                      onChange={handleImageUpload}
                    />
                  </label>
                  <div className="flex flex-wrap gap-2">
                    {form.images.map((url, idx) => (
                      <div key={url + idx} className="relative">
                        <img
                          src={url}
                          alt=""
                          className="h-12 w-14 rounded border border-steel-200 object-cover"
                        />
                        <button
                          type="button"
                          onClick={() =>
                            setForm((prev) => ({
                              ...prev,
                              images: prev.images.filter((_, i) => i !== idx),
                            }))
                          }
                          className="absolute -right-1.5 -top-1.5 flex h-4 w-4 items-center justify-center rounded-full bg-red-600 text-[10px] text-white hover:bg-red-700"
                          title="Remove image"
                          aria-label="Remove image"
                        >
                          ×
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              <div className="flex flex-wrap gap-5">
                <label className="flex items-center gap-2 text-sm text-navy-900">
                  <input
                    type="checkbox"
                    checked={form.active}
                    onChange={(e) => setForm({ ...form, active: e.target.checked })}
                    className="accent-alloy-orange"
                  />
                  Active (visible for customer shopping)
                </label>

                <label className="flex items-center gap-2 text-sm text-navy-900">
                  <input
                    type="checkbox"
                    checked={form.featured}
                    onChange={(e) => setForm({ ...form, featured: e.target.checked })}
                    className="accent-alloy-orange"
                  />
                  Featured material
                </label>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 border-t border-steel-200 pt-4">
                <div>
                  {editingId && (
                    <button
                      type="button"
                      onClick={async () => {
                        const existing = products.find((p) => p.id === editingId);
                        if (existing) {
                          await handleDeleteProduct(existing);
                          setModalOpen(false);
                        }
                      }}
                      className="inline-flex items-center gap-1.5 rounded-lg bg-red-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-red-700"
                    >
                      <Trash2 className="h-4 w-4" />
                      Delete Product
                    </button>
                  )}
                </div>

                <div className="flex items-center gap-3">
                  <button type="button" onClick={() => setModalOpen(false)} className="btn-outline">
                    Cancel
                  </button>
                  <button type="submit" disabled={savingProduct} className="btn-primary">
                    {savingProduct ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
                    {editingId ? 'Update Product' : 'Save Product'}
                  </button>
                </div>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Quotation Review Modal */}
      {reviewQuote && (
        <div className="fixed inset-0 z-[80] flex items-center justify-center bg-navy-950/75 p-4 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-industrial">
            <h2 className="font-display text-lg font-bold text-navy-900">
              Review Quotation {reviewQuote.quoteNumber}
            </h2>
            <p className="mt-1 text-xs text-steel-600">
              {reviewQuote.productName} · {reviewQuote.quantity} {reviewQuote.unit}
            </p>
            <div className="mt-4 space-y-3">
              <div>
                <label className="label-field">Quoted Unit Price ({reviewQuote.unit})</label>
                <input
                  type="number"
                  min={0}
                  step="0.01"
                  className="input-field"
                  value={quotedPrice}
                  onChange={(e) => setQuotedPrice(e.target.value)}
                />
              </div>
              <div>
                <label className="label-field">Valid Until</label>
                <input
                  type="date"
                  className="input-field"
                  value={validUntil}
                  onChange={(e) => setValidUntil(e.target.value)}
                />
              </div>
              <div>
                <label className="label-field">Admin Notes / Terms</label>
                <textarea
                  rows={3}
                  className="input-field"
                  value={adminNotes}
                  onChange={(e) => setAdminNotes(e.target.value)}
                />
              </div>
            </div>
            <div className="mt-5 flex justify-end gap-2">
              <button type="button" onClick={() => setReviewQuote(null)} className="btn-outline py-2 text-xs">
                Cancel
              </button>
              <button
                type="button"
                disabled={reviewing}
                onClick={() => handleReviewDecision('rejected')}
                className="inline-flex items-center gap-1 rounded-lg bg-red-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-red-700"
              >
                <XCircle className="h-3.5 w-3.5" /> Reject
              </button>
              <button
                type="button"
                disabled={reviewing}
                onClick={() => handleReviewDecision('approved')}
                className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-emerald-700"
              >
                <CheckCircle2 className="h-3.5 w-3.5" /> Approve
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

const InventoryRow: React.FC<{
  product: Product;
  onSave: (id: string, price: number, stock: number) => Promise<void>;
}> = ({ product, onSave }) => {
  const [price, setPrice] = useState(String(product.pricePerUnit));
  const [stock, setStock] = useState(String(product.stock));
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    setPrice(String(product.pricePerUnit));
    setStock(String(product.stock));
  }, [product.pricePerUnit, product.stock]);

  return (
    <tr>
      <td className="px-5 py-3">
        <p className="font-semibold text-navy-900">{product.name}</p>
        <p className="text-xs text-steel-500">{product.grade}</p>
      </td>
      <td className="px-4 py-3">
        <CategoryBadge category={product.category} />
      </td>
      <td className="px-4 py-3">
        <div className="flex items-center gap-1">
          <input
            type="number"
            min={0}
            step="0.01"
            value={price}
            onChange={(e) => setPrice(e.target.value)}
            className="input-field w-28 py-1.5 text-xs"
          />
          <span className="text-xs text-steel-400">/{product.unit}</span>
        </div>
      </td>
      <td className="px-4 py-3">
        <input
          type="number"
          min={0}
          value={stock}
          onChange={(e) => setStock(e.target.value)}
          className="input-field w-28 py-1.5 text-xs"
        />
      </td>
      <td className="px-5 py-3 text-right">
        <button
          type="button"
          disabled={saving}
          onClick={async () => {
            setSaving(true);
            await onSave(product.id, Number(price), Number(stock));
            setSaving(false);
          }}
          className="btn-navy py-1.5 text-xs"
        >
          {saving ? '...' : 'Save'}
        </button>
      </td>
    </tr>
  );
};
