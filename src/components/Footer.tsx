import React from 'react';
import { Link } from 'react-router-dom';
import { Phone, Mail, MapPin, ShieldCheck, MessageCircle } from 'lucide-react';
import { Logo } from './Logo';
import { siteConfig, buildWhatsAppUrl } from '../config/site';

export const Footer: React.FC = () => {
  return (
    <footer className="border-t border-white/10 bg-navy-950 text-steel-300">
      <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
        <div className="grid gap-10 md:grid-cols-2 lg:grid-cols-4">
          {/* Brand */}
          <div className="space-y-4">
            <Logo variant="light" />
            <p className="text-sm leading-relaxed text-steel-400">
              ISO-certified industrial metals trading and supply company exclusively specializing in
              high-grade Iron, Zinc, and Steel materials for construction, fabrication, and
              manufacturing.
            </p>
            <div className="inline-flex items-center gap-2 rounded-lg border border-white/10 bg-navy-900 px-3 py-1.5 text-xs font-medium text-steel-200">
              <ShieldCheck className="h-4 w-4 text-alloy-orange" />
              Mill Test Certificates (EN 10204 3.1)
            </div>
          </div>

          {/* Materials */}
          <div>
            <h3 className="font-display text-sm font-semibold uppercase tracking-wider text-white">
              Material Categories
            </h3>
            <ul className="mt-4 space-y-2.5 text-sm">
              <li>
                <Link to="/products?category=iron" className="transition hover:text-alloy-orange">
                  Iron Materials (Rods, Bars, Cast Iron)
                </Link>
              </li>
              <li>
                <Link to="/products?category=zinc" className="transition hover:text-alloy-orange">
                  Zinc Materials (Ingots, Coils, GI Sheets)
                </Link>
              </li>
              <li>
                <Link to="/products?category=steel" className="transition hover:text-alloy-orange">
                  Steel Materials (SS, MS, Pipes, Channels)
                </Link>
              </li>
              <li>
                <Link to="/products" className="transition hover:text-alloy-orange">
                  Browse Full Catalog
                </Link>
              </li>
            </ul>
          </div>

          {/* Quick Links */}
          <div>
            <h3 className="font-display text-sm font-semibold uppercase tracking-wider text-white">
              Company
            </h3>
            <ul className="mt-4 space-y-2.5 text-sm">
              <li>
                <Link to="/about" className="transition hover:text-alloy-orange">
                  About Us & Standards
                </Link>
              </li>
              <li>
                <Link to="/contact" className="transition hover:text-alloy-orange">
                  Contact & Bulk Inquiries
                </Link>
              </li>
              <li>
                <Link to="/dashboard" className="transition hover:text-alloy-orange">
                  Customer Dashboard
                </Link>
              </li>
              <li>
                <Link to="/cart" className="transition hover:text-alloy-orange">
                  Shopping Cart & Checkout
                </Link>
              </li>
              <li>
                <Link to="/admin/login" className="text-steel-400 transition hover:text-alloy-orange">
                  Administrator Portal
                </Link>
              </li>
            </ul>
          </div>

          {/* Contact */}
          <div>
            <h3 className="font-display text-sm font-semibold uppercase tracking-wider text-white">
              Head Office & Dispatch
            </h3>
            <ul className="mt-4 space-y-3 text-sm">
              <li className="flex items-start gap-2.5">
                <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-alloy-orange" />
                <span>{siteConfig.address}</span>
              </li>
              <li className="flex items-start gap-2.5">
                <Phone className="mt-0.5 h-4 w-4 shrink-0 text-alloy-orange" />
                <div className="flex flex-col gap-0.5">
                  {siteConfig.phones.map((num) => (
                    <a
                      key={num}
                      href={`tel:${num.replace(/\s+/g, '')}`}
                      className="transition hover:text-white"
                    >
                      {num}
                    </a>
                  ))}
                </div>
              </li>
              <li className="flex items-center gap-2.5">
                <Mail className="h-4 w-4 shrink-0 text-alloy-orange" />
                <a href={`mailto:${siteConfig.email}`} className="transition hover:text-white">
                  {siteConfig.email}
                </a>
              </li>
            </ul>
            <div className="mt-4 flex flex-wrap gap-2">
              <a
                href={`mailto:${siteConfig.email}`}
                className="inline-flex items-center gap-1.5 rounded-lg bg-alloy-orange px-3 py-2 text-xs font-semibold text-white transition hover:bg-orange-500"
              >
                <Mail className="h-3.5 w-3.5" />
                Email Us
              </a>
              <a
                href={`tel:${siteConfig.phone.replace(/\s+/g, '')}`}
                className="inline-flex items-center gap-1.5 rounded-lg border border-white/15 bg-navy-900 px-3 py-2 text-xs font-semibold text-white transition hover:border-alloy-orange"
              >
                <Phone className="h-3.5 w-3.5" />
                Call Sales Desk
              </a>
              <a
                href={buildWhatsAppUrl()}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3 py-2 text-xs font-semibold text-white transition hover:bg-emerald-500"
              >
                <MessageCircle className="h-3.5 w-3.5" />
                WhatsApp Enquiry
              </a>
            </div>
          </div>
        </div>

        <div className="mt-12 flex flex-col items-center justify-between gap-4 border-t border-white/10 pt-6 text-xs text-steel-500 sm:flex-row">
          <p>
            © {new Date().getFullYear()} {siteConfig.companyName.replace(/\.+$/, '')}. All rights reserved.
          </p>
          <p>Exclusively supplying Iron, Zinc & Steel Industrial Materials.</p>
        </div>
      </div>
    </footer>
  );
};
