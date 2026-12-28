import React from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Star,
  Factory,
  Mail,
  Phone,
  MapPin,
} from 'lucide-react';
import { siteConfig } from '../config/site';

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

export const HomePage: React.FC = () => {
  return (
    <div>
      {/* HERO SECTION */}
      <section className="relative flex min-h-[calc(100vh-4rem)] w-full items-center overflow-hidden bg-navy-950 text-white">
        <div className="absolute inset-0">
          <img
            src="/images/home-welding.jpg"
            alt="Welding industrial metal"
            className="h-full w-full object-cover object-center"
          />
          <div className="absolute inset-0 bg-navy-950/45" />
        </div>

        <div className="relative mx-auto w-full max-w-7xl px-4 py-20 text-center sm:px-6 sm:py-28 lg:px-8 lg:py-32">
          <div className="mx-auto max-w-4xl animate-fade-in-up">
            <div className="inline-flex items-center gap-2 rounded-full border border-alloy-orange/40 bg-alloy-orange/15 px-3.5 py-1 text-xs font-semibold uppercase tracking-wider text-alloy-glow">
              <Factory className="h-3.5 w-3.5" />
              ISO 9001:2015 Certified Industrial Metals Supplier
            </div>

            <h1 className="mt-6 font-display text-4xl font-bold leading-[1.1] tracking-tight text-white drop-shadow-md sm:text-5xl lg:text-[3.75rem]">
              SRI KALAHASTHISWARA <span className="text-alloy-orange">WELDING WORKS</span>
            </h1>

            <p className="mx-auto mt-5 max-w-xl text-base leading-relaxed text-steel-200 sm:text-lg">
              Reliable Industrial Materials for Every Construction and Manufacturing Need.
            </p>

            <div className="mt-8 flex flex-wrap items-center justify-center gap-3.5">
              <Link to="/products" className="btn-primary px-6 py-3 text-base">
                Shop Now
                <ArrowRight className="h-4.5 w-4.5" />
              </Link>
              <Link to="/contact" className="btn-outline-light px-6 py-3 text-base">
                Request Bulk Quote
              </Link>
            </div>

            <div className="mx-auto mt-10 grid max-w-lg grid-cols-3 gap-6 border-t border-white/15 pt-7">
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

      {/* SHOP CONTACT DETAILS */}
      <section className="border-t border-steel-200 bg-white py-14">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="text-center">
            <p className="text-xs font-bold uppercase tracking-[0.2em] text-alloy-orange">
              Shop Details
            </p>
            <h2 className="mt-1.5 font-display text-2xl font-bold text-navy-900 sm:text-3xl">
              SRI KALAHASTHISWARA WELDING WORKS
            </h2>
          </div>

          <div className="mt-8 grid gap-6 md:grid-cols-3">
            <div className="card-surface flex flex-col items-center p-6 text-center">
              <div className="inline-flex h-12 w-12 items-center justify-center rounded-xl bg-alloy-orange/15 text-alloy-orange">
                <Mail className="h-6 w-6" />
              </div>
              <h3 className="mt-4 font-display text-base font-bold text-navy-900">Email</h3>
              <a
                href={`mailto:${siteConfig.email}`}
                className="mt-1.5 break-all text-sm text-steel-600 transition hover:text-alloy-orange"
              >
                {siteConfig.email}
              </a>
            </div>

            <div className="card-surface flex flex-col items-center p-6 text-center">
              <div className="inline-flex h-12 w-12 items-center justify-center rounded-xl bg-alloy-orange/15 text-alloy-orange">
                <Phone className="h-6 w-6" />
              </div>
              <h3 className="mt-4 font-display text-base font-bold text-navy-900">Mobile Number</h3>
              <div className="mt-1.5 flex flex-col gap-1 text-sm text-steel-600">
                {siteConfig.phones.map((num) => (
                  <a
                    key={num}
                    href={`tel:${num.replace(/\s+/g, '')}`}
                    className="transition hover:text-alloy-orange"
                  >
                    {num}
                  </a>
                ))}
              </div>
            </div>

            <div className="card-surface flex flex-col items-center p-6 text-center">
              <div className="inline-flex h-12 w-12 items-center justify-center rounded-xl bg-alloy-orange/15 text-alloy-orange">
                <MapPin className="h-6 w-6" />
              </div>
              <h3 className="mt-4 font-display text-base font-bold text-navy-900">Address</h3>
              <p className="mt-1.5 text-sm leading-relaxed text-steel-600">{siteConfig.address}</p>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
};
