import React from 'react';
import { Link } from 'react-router-dom';
import { ShieldCheck, Target, Eye, Factory, Truck, Award, CheckCircle2, ArrowRight } from 'lucide-react';
import { siteConfig } from '../config/site';

export const AboutPage: React.FC = () => {
  return (
    <div className="bg-steel-50 pb-20">
      {/* Hero */}
      <section className="relative overflow-hidden bg-navy-950 py-16 text-white lg:py-24">
        <img
          src="/images/hero-metals.jpg"
          alt="Industrial metals warehouse"
          className="absolute inset-0 h-full w-full object-cover opacity-25"
        />
        <div className="relative mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <p className="text-xs font-bold uppercase tracking-[0.2em] text-alloy-orange">
            About {siteConfig.shortName}
          </p>
          <h1 className="mt-2 max-w-3xl font-display text-4xl font-bold sm:text-5xl">
            Industrial Metals Specialists Focused Exclusively on Iron, Zinc &amp; Steel
          </h1>
          <p className="mt-4 max-w-2xl text-base leading-relaxed text-steel-200">
            Built for procurement managers, civil contractors, and precision manufacturers who
            cannot afford off-spec alloys, delayed dispatches, or opaque trading terms.
          </p>
        </div>
      </section>

      <div className="mx-auto max-w-7xl space-y-16 px-4 pt-14 sm:px-6 lg:px-8">
        {/* Intro + Image */}
        <section className="grid items-center gap-10 lg:grid-cols-2">
          <div>
            <h2 className="font-display text-3xl font-bold text-navy-900">
              Precision Supply Chain Backed by Certified Metallurgy
            </h2>
            <p className="mt-4 text-sm leading-relaxed text-steel-600">
              {siteConfig.companyName} partners directly with integrated mills and rolling plants
              to maintain ready inventory across our three focused divisions: structural Iron
              materials, high-purity and galvanized Zinc stock, and commercial Stainless, Mild, and
              Structural Steel.
            </p>
            <p className="mt-3 text-sm leading-relaxed text-steel-600">
              Every consignment undergoes dimensional verification, surface inspection, and
              chemical composition cross-checking before leaving our yard — ensuring complete
              traceability from furnace heat number to job site delivery.
            </p>

            <div className="mt-6 grid grid-cols-2 gap-4 sm:grid-cols-3">
              {[
                { val: '15+', label: 'Years in Metals Trade' },
                { val: '1,200+', label: 'Industrial Clients' },
                { val: '40,000 MT', label: 'Annual Dispatch Capacity' },
              ].map((stat) => (
                <div key={stat.label} className="rounded-xl border border-steel-200 bg-white p-4">
                  <p className="font-display text-2xl font-bold text-alloy-orange">{stat.val}</p>
                  <p className="mt-1 text-xs font-medium text-steel-600">{stat.label}</p>
                </div>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <img
              src="/images/cat-steel.jpg"
              alt="Steel materials"
              className="aspect-[4/3] w-full rounded-xl object-cover shadow-card"
            />
            <img
              src="/images/cat-zinc.jpg"
              alt="Zinc ingots and coils"
              className="aspect-[4/3] w-full rounded-xl object-cover shadow-card"
            />
            <img
              src="/images/cat-iron.jpg"
              alt="Iron rods and billets"
              className="col-span-2 aspect-[16/9] w-full rounded-xl object-cover shadow-card"
            />
          </div>
        </section>

        {/* Mission & Vision */}
        <section className="grid gap-6 md:grid-cols-2">
          <div className="card-surface p-8">
            <div className="inline-flex h-12 w-12 items-center justify-center rounded-xl bg-navy-900 text-alloy-orange">
              <Target className="h-6 w-6" />
            </div>
            <h3 className="mt-5 font-display text-2xl font-bold text-navy-900">Our Mission</h3>
            <p className="mt-3 text-sm leading-relaxed text-steel-600">
              To simplify industrial metal procurement by combining verified mill-direct Iron, Zinc,
              and Steel inventory with transparent digital ordering, real-time quotation workflows,
              and dependable nationwide delivery.
            </p>
          </div>
          <div className="card-surface p-8">
            <div className="inline-flex h-12 w-12 items-center justify-center rounded-xl bg-alloy-orange text-white">
              <Eye className="h-6 w-6" />
            </div>
            <h3 className="mt-5 font-display text-2xl font-bold text-navy-900">Our Vision</h3>
            <p className="mt-3 text-sm leading-relaxed text-steel-600">
              To be the most trusted digital trading partner for construction firms, galvanizing
              plants, and engineering workshops — setting the benchmark for alloy integrity, speed,
              and accountability.
            </p>
          </div>
        </section>

        {/* Quality Standards */}
        <section className="rounded-2xl bg-navy-900 p-8 text-white sm:p-10">
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
            <div>
              <p className="text-xs font-bold uppercase tracking-[0.2em] text-alloy-orange">
                Quality Standards
              </p>
              <h2 className="mt-1 font-display text-3xl font-bold">
                Certified Testing &amp; Compliance
              </h2>
            </div>
            <span className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-4 py-1.5 text-xs font-semibold">
              <Award className="h-4 w-4 text-alloy-orange" /> ISO 9001:2015 Accredited
            </span>
          </div>

          <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {[
              {
                title: 'Iron Standards',
                items: ['IS 1786 (Fe 500D / 550)', 'IS 2062 E250 / E350', 'IS 210 FG 260 Cast Iron'],
              },
              {
                title: 'Zinc Purity',
                items: ['ASTM B6 SHG 99.995%', 'IS 277 Z275 Galvanized', 'EN 988 Rolled Zinc'],
              },
              {
                title: 'Steel Grades',
                items: ['ASTM A240 SS 304/316L', 'ASTM A106 Gr.B Pipes', 'ASTM A516 Boiler Plates'],
              },
              {
                title: 'Documentation',
                items: ['EN 10204 3.1 Mill TC', 'Heat Number Traceability', 'Third-Party Lab Testing'],
              },
            ].map((block) => (
              <div key={block.title} className="rounded-xl border border-white/10 bg-navy-950/60 p-5">
                <h3 className="font-display text-base font-bold text-alloy-orange">{block.title}</h3>
                <ul className="mt-3 space-y-2 text-xs text-steel-200">
                  {block.items.map((it) => (
                    <li key={it} className="flex items-start gap-2">
                      <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-400" />
                      <span>{it}</span>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </section>

        {/* Services */}
        <section>
          <h2 className="font-display text-3xl font-bold text-navy-900">Business Services</h2>
          <div className="mt-6 grid gap-6 md:grid-cols-3">
            {[
              {
                icon: Factory,
                title: 'Custom Cut-to-Length',
                desc: 'Precision shearing, plasma cutting, and slitting for iron plates, zinc coils, and steel channels tailored to your CAD schedules.',
              },
              {
                icon: ShieldCheck,
                title: 'Bulk Contract Supply',
                desc: 'Locked-in pricing, staggered project call-offs, and dedicated inventory reserves for EPC contractors and OEM factories.',
              },
              {
                icon: Truck,
                title: 'Nationwide Logistics',
                desc: 'GPS-tracked flatbed trailers, heavy coil cradles, and moisture-proof packaging for safe long-haul transport.',
              },
            ].map((svc) => {
              const Icon = svc.icon;
              return (
                <div key={svc.title} className="card-surface p-6">
                  <div className="inline-flex h-11 w-11 items-center justify-center rounded-xl bg-alloy-soft text-alloy-orange">
                    <Icon className="h-5 w-5" />
                  </div>
                  <h3 className="mt-4 font-display text-lg font-bold text-navy-900">{svc.title}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-steel-600">{svc.desc}</p>
                </div>
              );
            })}
          </div>
        </section>

        <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-steel-200 bg-white p-8">
          <div>
            <h3 className="font-display text-2xl font-bold text-navy-900">
              Ready to source certified metals?
            </h3>
            <p className="mt-1 text-sm text-steel-600">
              Browse live catalog pricing or talk directly with our sales desk.
            </p>
          </div>
          <div className="flex gap-3">
            <Link to="/products" className="btn-primary">
              Browse Catalog <ArrowRight className="h-4 w-4" />
            </Link>
            <Link to="/contact" className="btn-outline">
              Contact Us
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
};
