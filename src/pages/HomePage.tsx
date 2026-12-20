import React from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  ShieldCheck,
  Truck,
  Headphones,
  BadgePercent,
  CheckCircle2,
  Star,
  Factory,
  Award,
  Layers,
} from 'lucide-react';
import { useCatalog } from '../contexts/CatalogContext';
import { ProductCard } from '../components/ProductCard';

const TESTIMONIALS = [
  {
    name: 'Rajesh Kulkarni',
    company: 'Deccan Structural Infra',
    role: 'Procurement Director',
    quote:
      'Consistent Fe 500D iron rods and ISMC steel channels delivered on schedule with genuine EN 10204 3.1 mill certificates. Our go-to partner for highway and plant builds.',
    rating: 5,
  },
  {
    name: 'Ananya Deshmukh',
    company: 'Apex Galvanizers Pvt. Ltd.',
    role: 'Plant Operations Head',
    quote:
      'IronPeak supplies SHG 99.995% pure zinc ingots with remarkably clean chemistry. Our galvanizing bath consistency improved immediately after switching.',
    rating: 5,
  },
  {
    name: 'Vikramjit Singh',
    company: 'Northern Fabrication Works',
    role: 'Managing Partner',
    quote:
      'Transparent per-kg and per-ton pricing, quick bulk quotations, and responsive support over phone and WhatsApp. Stainless 304 sheets arrive flat and well-protected.',
    rating: 5,
  },
];

const WHY_CHOOSE_US = [
  {
    icon: ShieldCheck,
    title: 'Quality Assurance',
    desc: 'Every batch of Iron, Zinc, and Steel ships with chemical & mechanical Mill Test Certificates (ISO / ASTM / IS compliant).',
  },
  {
    icon: BadgePercent,
    title: 'Competitive Pricing',
    desc: 'Direct mill sourcing and transparent volume slabs per kg, ton, or piece with instant bulk quotation approval.',
  },
  {
    icon: Truck,
    title: 'Reliable Delivery',
    desc: 'Pan-India flatbed, coil-carrier, and express LTL logistics with live order tracking from dispatch to unloading.',
  },
  {
    icon: Headphones,
    title: 'Customer Support',
    desc: 'Dedicated metallurgical engineers and account specialists available via phone, email, and WhatsApp.',
  },
];

export const HomePage: React.FC = () => {
  const { categories, products } = useCatalog();
  const featuredProducts = products.filter((p) => p.featured).slice(0, 6);

  return (
    <div>
      {/* HERO SECTION */}
      <section className="relative overflow-hidden bg-navy-950 text-white">
        <div className="absolute inset-0">
          <img
            src="/images/hero-metals.jpg"
            alt="Industrial structural steel beams, galvanized zinc coils, and forged iron rods"
            className="h-full w-full object-cover object-center opacity-55"
          />
          <div className="absolute inset-0 bg-gradient-to-r from-navy-950 via-navy-950/90 to-navy-950/35" />
          <div className="absolute inset-0 bg-grid-subtle bg-[length:44px_44px] opacity-40" />
        </div>

        <div className="relative mx-auto max-w-7xl px-4 py-20 sm:px-6 sm:py-28 lg:px-8 lg:py-32">
          <div className="max-w-2xl animate-fade-in-up">
            <div className="inline-flex items-center gap-2 rounded-full border border-alloy-orange/40 bg-alloy-orange/15 px-3.5 py-1 text-xs font-semibold uppercase tracking-wider text-alloy-glow">
              <Factory className="h-3.5 w-3.5" />
              ISO 9001:2015 Certified Industrial Metals Supplier
            </div>

            <h1 className="mt-6 font-display text-4xl font-bold leading-[1.1] tracking-tight text-white sm:text-5xl lg:text-[3.5rem]">
              Premium Quality <span className="text-alloy-orange">Iron, Zinc &amp; Steel</span>{' '}
              Materials
            </h1>

            <p className="mt-5 max-w-xl text-base leading-relaxed text-steel-200 sm:text-lg">
              Reliable Industrial Materials for Every Construction and Manufacturing Need.
            </p>

            <div className="mt-8 flex flex-wrap items-center gap-3.5">
              <Link to="/products" className="btn-primary px-6 py-3 text-base">
                Shop Now
                <ArrowRight className="h-4.5 w-4.5" />
              </Link>
              <Link to="/contact" className="btn-outline-light px-6 py-3 text-base">
                Request Bulk Quote
              </Link>
            </div>

            <div className="mt-10 grid grid-cols-3 gap-6 border-t border-white/15 pt-7 sm:max-w-lg">
              <div>
                <p className="font-display text-2xl font-bold text-white sm:text-3xl">3</p>
                <p className="text-xs text-steel-300">Core Metal Categories</p>
              </div>
              <div>
                <p className="font-display text-2xl font-bold text-alloy-orange sm:text-3xl">21+</p>
                <p className="text-xs text-steel-300">Certified Stock SKUs</p>
              </div>
              <div>
                <p className="font-display text-2xl font-bold text-white sm:text-3xl">99.9%</p>
                <p className="text-xs text-steel-300">On-Spec Mill Dispatch</p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* EXPLORE PRODUCTS — 3 MAIN CATEGORIES */}
      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8 lg:py-20">
        <div className="flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.2em] text-alloy-orange">
              Explore Products
            </p>
            <h2 className="mt-1.5 font-display text-3xl font-bold text-navy-900 sm:text-4xl">
              Three Specialized Material Divisions
            </h2>
            <p className="mt-2 max-w-xl text-sm text-steel-600">
              We deal exclusively in certified Iron, Zinc, and Steel stock — ensuring deep
              inventory, mill traceability, and rapid dispatch.
            </p>
          </div>
          <Link
            to="/products"
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-navy-900 transition hover:text-alloy-orange"
          >
            View Complete Catalog <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        <div className="mt-10 grid gap-6 md:grid-cols-3">
          {categories.map((cat) => (
            <Link
              key={cat.id}
              to={`/products?category=${cat.id}`}
              className="group relative flex flex-col overflow-hidden rounded-2xl border border-steel-200 bg-navy-950 shadow-card transition-all duration-300 hover:-translate-y-1.5 hover:shadow-industrial"
            >
              <div className="relative aspect-[4/3] overflow-hidden">
                <img
                  src={cat.image}
                  alt={cat.name}
                  className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-navy-950 via-navy-950/35 to-transparent" />
                <div className="absolute bottom-4 left-5 right-5">
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-alloy-orange/90 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-white">
                    <Layers className="h-3 w-3" />
                    {cat.tagline}
                  </span>
                  <h3 className="mt-2 font-display text-2xl font-bold text-white">{cat.name}</h3>
                </div>
              </div>

              <div className="flex flex-1 flex-col bg-white p-5">
                <p className="text-sm leading-relaxed text-steel-600">{cat.description}</p>
                <div className="mt-4 flex flex-wrap gap-1.5">
                  {cat.subTypes.slice(0, 5).map((sub) => (
                    <span
                      key={sub}
                      className="rounded-md bg-steel-100 px-2 py-0.5 text-[11px] font-medium text-navy-800"
                    >
                      {sub}
                    </span>
                  ))}
                  {cat.subTypes.length > 5 && (
                    <span className="rounded-md bg-steel-100 px-2 py-0.5 text-[11px] font-medium text-steel-500">
                      +{cat.subTypes.length - 5} more
                    </span>
                  )}
                </div>
                <span className="mt-5 inline-flex items-center gap-1.5 text-sm font-bold text-alloy-orange transition group-hover:translate-x-1">
                  Explore {cat.name} <ArrowRight className="h-4 w-4" />
                </span>
              </div>
            </Link>
          ))}
        </div>
      </section>

      {/* FEATURED PRODUCTS */}
      <section className="border-y border-steel-200 bg-white py-16 lg:py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-end">
            <div>
              <p className="text-xs font-bold uppercase tracking-[0.2em] text-alloy-orange">
                Ready for Dispatch
              </p>
              <h2 className="mt-1.5 font-display text-3xl font-bold text-navy-900 sm:text-4xl">
                Featured Industrial Materials
              </h2>
            </div>
            <Link to="/products" className="btn-outline">
              Browse All {products.length} Products
            </Link>
          </div>

          <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {featuredProducts.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        </div>
      </section>

      {/* WHY CHOOSE US */}
      <section className="relative overflow-hidden bg-navy-900 py-16 text-white lg:py-20">
        <div className="absolute inset-0 bg-grid-subtle bg-[length:36px_36px] opacity-30" />
        <div className="relative mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-2xl text-center">
            <p className="text-xs font-bold uppercase tracking-[0.2em] text-alloy-orange">
              Why Choose Us
            </p>
            <h2 className="mt-2 font-display text-3xl font-bold sm:text-4xl">
              Engineered for Industrial Reliability
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-steel-300">
              From single workshop orders to multi-ton infrastructure contracts, IronPeak delivers
              certified metallurgy with transparent pricing and dependable logistics.
            </p>
          </div>

          <div className="mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {WHY_CHOOSE_US.map((item) => {
              const Icon = item.icon;
              return (
                <div
                  key={item.title}
                  className="rounded-2xl border border-white/10 bg-navy-850/90 p-6 transition hover:border-alloy-orange/50"
                >
                  <div className="inline-flex h-12 w-12 items-center justify-center rounded-xl bg-alloy-orange/15 text-alloy-orange">
                    <Icon className="h-6 w-6" />
                  </div>
                  <h3 className="mt-4 font-display text-lg font-bold text-white">{item.title}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-steel-300">{item.desc}</p>
                </div>
              );
            })}
          </div>

          <div className="mt-12 flex flex-wrap items-center justify-center gap-6 rounded-xl border border-white/10 bg-navy-950/60 px-6 py-4 text-xs font-semibold uppercase tracking-wider text-steel-200">
            <span className="inline-flex items-center gap-2">
              <Award className="h-4 w-4 text-alloy-orange" /> ISO 9001:2015
            </span>
            <span className="inline-flex items-center gap-2">
              <CheckCircle2 className="h-4 w-4 text-alloy-orange" /> ASTM A36 / A240 / B6
            </span>
            <span className="inline-flex items-center gap-2">
              <CheckCircle2 className="h-4 w-4 text-alloy-orange" /> IS 1786 / IS 2062 / IS 277
            </span>
            <span className="inline-flex items-center gap-2">
              <CheckCircle2 className="h-4 w-4 text-alloy-orange" /> EN 10204 3.1 MTC
            </span>
          </div>
        </div>
      </section>

      {/* TESTIMONIALS */}
      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8 lg:py-20">
        <div className="text-center">
          <p className="text-xs font-bold uppercase tracking-[0.2em] text-alloy-orange">
            Client Trust
          </p>
          <h2 className="mt-2 font-display text-3xl font-bold text-navy-900 sm:text-4xl">
            Trusted by Fabricators &amp; Builders
          </h2>
        </div>

        <div className="mt-10 grid gap-6 md:grid-cols-3">
          {TESTIMONIALS.map((t) => (
            <blockquote
              key={t.name}
              className="card-surface flex flex-col justify-between p-6"
            >
              <div>
                <div className="flex gap-1 text-alloy-orange">
                  {Array.from({ length: t.rating }).map((_, idx) => (
                    <Star key={idx} className="h-4 w-4 fill-current" />
                  ))}
                </div>
                <p className="mt-4 text-sm leading-relaxed text-steel-700">“{t.quote}”</p>
              </div>
              <footer className="mt-6 border-t border-steel-100 pt-4">
                <p className="font-display text-sm font-bold text-navy-900">{t.name}</p>
                <p className="text-xs text-steel-500">
                  {t.role} · {t.company}
                </p>
              </footer>
            </blockquote>
          ))}
        </div>
      </section>

      {/* CTA STRIP */}
      <section className="bg-gradient-to-r from-navy-950 via-navy-900 to-navy-800 py-14 text-white">
        <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-6 px-4 text-center sm:px-6 lg:flex-row lg:px-8 lg:text-left">
          <div>
            <h2 className="font-display text-2xl font-bold sm:text-3xl">
              Planning a Bulk Iron, Zinc, or Steel Procurement?
            </h2>
            <p className="mt-1.5 text-sm text-steel-300">
              Create your verified account to place orders directly or receive custom project quotes.
            </p>
          </div>
          <div className="flex flex-wrap justify-center gap-3">
            <Link to="/register" className="btn-primary px-6 py-3">
              Create Account
            </Link>
            <Link to="/products" className="btn-outline-light px-6 py-3">
              Explore Materials
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
};
