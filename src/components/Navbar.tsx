import React, { useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import {
  ShoppingCart,
  User,
  Menu,
  X,
  ChevronDown,
  ShieldCheck,
  LogOut,
  Search,
  LayoutDashboard,
} from 'lucide-react';
import { Logo } from './Logo';
import { useAuth } from '../contexts/AuthContext';
import { useCart } from '../contexts/CartContext';
import { useToast } from '../contexts/ToastContext';

export const Navbar: React.FC = () => {
  const { isSignedIn, profile, isAdmin, logout } = useAuth();
  const { itemCount } = useCart();
  const toast = useToast();
  const navigate = useNavigate();

  const [mobileOpen, setMobileOpen] = useState(false);
  const [catMenuOpen, setCatMenuOpen] = useState(false);
  const [profileMenuOpen, setProfileMenuOpen] = useState(false);
  const [quickSearch, setQuickSearch] = useState('');

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const q = quickSearch.trim();
    navigate(q ? `/products?search=${encodeURIComponent(q)}` : '/products');
    setMobileOpen(false);
  };

  const handleLogout = async () => {
    await logout();
    setProfileMenuOpen(false);
    setMobileOpen(false);
    toast.success('Signed out successfully');
    navigate('/');
  };

  const navLinkClass = ({ isActive }: { isActive: boolean }) =>
    `text-sm font-medium transition-colors ${
      isActive ? 'text-alloy-orange' : 'text-steel-200 hover:text-white'
    }`;

  return (
    <header className="sticky top-0 z-50 border-b border-white/10 bg-navy-950/95 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
        <Link to="/" className="shrink-0" onClick={() => setMobileOpen(false)}>
          <Logo variant="light" />
        </Link>

        {/* Desktop Nav */}
        <nav className="hidden items-center gap-7 lg:flex">
          <NavLink to="/" end className={navLinkClass}>
            Home
          </NavLink>

          <div
            className="relative"
            onMouseEnter={() => setCatMenuOpen(true)}
            onMouseLeave={() => setCatMenuOpen(false)}
          >
            <NavLink to="/products" className={navLinkClass}>
              <span className="inline-flex items-center gap-1 py-2">
                Products <ChevronDown className="h-3.5 w-3.5" />
              </span>
            </NavLink>
            {catMenuOpen && (
              <div className="absolute left-0 top-full w-60 rounded-xl border border-steel-200 bg-white p-2 shadow-industrial">
                {[
                  { id: 'iron', name: 'Iron Materials', desc: 'Rods, Sheets, Bars, Pipes, Cast Iron' },
                  { id: 'zinc', name: 'Zinc Materials', desc: 'Ingots, Coils, Plates, GI Sheets' },
                  { id: 'steel', name: 'Steel Materials', desc: 'Stainless, Mild, Pipes, Channels' },
                ].map((item) => (
                  <Link
                    key={item.id}
                    to={`/products?category=${item.id}`}
                    onClick={() => setCatMenuOpen(false)}
                    className="block rounded-lg px-3 py-2.5 transition hover:bg-steel-50"
                  >
                    <p className="text-sm font-semibold text-navy-900">{item.name}</p>
                    <p className="text-xs text-steel-500">{item.desc}</p>
                  </Link>
                ))}
                <div className="mt-1 border-t border-steel-100 pt-1">
                  <Link
                    to="/products"
                    onClick={() => setCatMenuOpen(false)}
                    className="block rounded-lg px-3 py-2 text-xs font-semibold text-alloy-orange hover:bg-alloy-soft"
                  >
                    View All Materials →
                  </Link>
                </div>
              </div>
            )}
          </div>

          <NavLink to="/about" className={navLinkClass}>
            About Us
          </NavLink>
          <NavLink to="/contact" className={navLinkClass}>
            Contact Us
          </NavLink>
        </nav>

        {/* Right Actions */}
        <div className="flex items-center gap-2 sm:gap-3">
          <form onSubmit={handleSearch} className="relative hidden xl:block">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-steel-400" />
            <input
              type="search"
              value={quickSearch}
              onChange={(e) => setQuickSearch(e.target.value)}
              placeholder="Search metals..."
              className="w-48 rounded-lg border border-white/15 bg-navy-900/90 py-1.5 pl-9 pr-3 text-sm text-white placeholder:text-steel-400 transition focus:w-60 focus:border-alloy-orange focus:outline-none"
            />
          </form>

          <Link
            to="/cart"
            className="relative inline-flex h-10 w-10 items-center justify-center rounded-lg border border-white/10 bg-navy-900 text-steel-100 transition hover:border-alloy-orange hover:text-white"
            aria-label={`Shopping cart with ${itemCount} items`}
          >
            <ShoppingCart className="h-4.5 w-4.5" />
            {itemCount > 0 && (
              <span className="absolute -right-1.5 -top-1.5 flex h-5 min-w-[20px] items-center justify-center rounded-full bg-alloy-orange px-1 text-[11px] font-bold text-white shadow">
                {itemCount > 99 ? '99+' : itemCount}
              </span>
            )}
          </Link>

          {isSignedIn ? (
            <div className="relative hidden sm:block">
              <button
                type="button"
                onClick={() => setProfileMenuOpen((v) => !v)}
                className="inline-flex h-10 items-center gap-2 rounded-lg border border-white/15 bg-navy-900 px-3 text-sm font-medium text-white transition hover:border-alloy-orange"
              >
                <User className="h-4 w-4 text-alloy-orange" />
                <span className="max-w-[110px] truncate">
                  {profile?.fullName?.split(' ')[0] || 'Account'}
                </span>
                <ChevronDown className="h-3.5 w-3.5 text-steel-400" />
              </button>

              {profileMenuOpen && (
                <div
                  className="absolute right-0 top-full mt-2 w-56 rounded-xl border border-steel-200 bg-white p-1.5 shadow-industrial"
                  onMouseLeave={() => setProfileMenuOpen(false)}
                >
                  <div className="border-b border-steel-100 px-3 py-2">
                    <p className="truncate text-sm font-semibold text-navy-900">
                      {profile?.fullName || 'Customer'}
                    </p>
                    <p className="truncate text-xs text-steel-500">{profile?.email}</p>
                  </div>
                  <Link
                    to="/dashboard"
                    onClick={() => setProfileMenuOpen(false)}
                    className="mt-1 flex items-center gap-2 rounded-lg px-3 py-2 text-sm text-navy-900 transition hover:bg-steel-50"
                  >
                    <LayoutDashboard className="h-4 w-4 text-steel-500" />
                    User Dashboard
                  </Link>
                  {isAdmin && (
                    <Link
                      to="/admin"
                      onClick={() => setProfileMenuOpen(false)}
                      className="flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-semibold text-alloy-orange transition hover:bg-alloy-soft"
                    >
                      <ShieldCheck className="h-4 w-4" />
                      Admin Dashboard
                    </Link>
                  )}
                  <button
                    type="button"
                    onClick={handleLogout}
                    className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-sm text-red-600 transition hover:bg-red-50"
                  >
                    <LogOut className="h-4 w-4" />
                    Logout
                  </button>
                </div>
              )}
            </div>
          ) : (
            <div className="hidden items-center gap-2 sm:flex">
              <Link
                to="/login"
                className="rounded-lg px-3 py-2 text-sm font-medium text-steel-200 transition hover:bg-white/10 hover:text-white"
              >
                Login
              </Link>
              <Link to="/register" className="btn-primary py-2">
                Register
              </Link>
            </div>
          )}

          <button
            type="button"
            onClick={() => setMobileOpen((v) => !v)}
            className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-white/15 text-steel-100 lg:hidden"
            aria-label="Toggle navigation menu"
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="border-t border-white/10 bg-navy-900 px-4 pb-5 pt-3 lg:hidden">
          <form onSubmit={handleSearch} className="relative mb-3">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-steel-400" />
            <input
              type="search"
              value={quickSearch}
              onChange={(e) => setQuickSearch(e.target.value)}
              placeholder="Search Iron, Zinc, Steel..."
              className="w-full rounded-lg border border-white/15 bg-navy-950 py-2 pl-9 pr-3 text-sm text-white placeholder:text-steel-400 focus:border-alloy-orange focus:outline-none"
            />
          </form>

          <div className="flex flex-col gap-1">
            {[
              { to: '/', label: 'Home' },
              { to: '/products', label: 'All Products' },
              { to: '/products?category=iron', label: '• Iron Materials' },
              { to: '/products?category=zinc', label: '• Zinc Materials' },
              { to: '/products?category=steel', label: '• Steel Materials' },
              { to: '/about', label: 'About Us' },
              { to: '/contact', label: 'Contact Us' },
            ].map((item) => (
              <Link
                key={item.to}
                to={item.to}
                onClick={() => setMobileOpen(false)}
                className="rounded-lg px-3 py-2 text-sm font-medium text-steel-100 hover:bg-white/10"
              >
                {item.label}
              </Link>
            ))}

            <div className="mt-2 border-t border-white/10 pt-3">
              {isSignedIn ? (
                <div className="flex flex-col gap-2">
                  <Link
                    to="/dashboard"
                    onClick={() => setMobileOpen(false)}
                    className="btn-navy w-full border border-white/15"
                  >
                    User Profile & Dashboard
                  </Link>
                  {isAdmin && (
                    <Link
                      to="/admin"
                      onClick={() => setMobileOpen(false)}
                      className="btn-primary w-full"
                    >
                      Admin Dashboard
                    </Link>
                  )}
                  <button
                    type="button"
                    onClick={handleLogout}
                    className="w-full rounded-lg border border-red-500/40 px-4 py-2 text-sm font-semibold text-red-300 hover:bg-red-500/10"
                  >
                    Logout
                  </button>
                </div>
              ) : (
                <div className="grid grid-cols-2 gap-2">
                  <Link
                    to="/login"
                    onClick={() => setMobileOpen(false)}
                    className="btn-outline-light"
                  >
                    Login
                  </Link>
                  <Link
                    to="/register"
                    onClick={() => setMobileOpen(false)}
                    className="btn-primary"
                  >
                    Register
                  </Link>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </header>
  );
};
