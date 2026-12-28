import React, { useState } from 'react';
import { Phone, Mail, MapPin, Clock, Send, MessageCircle, Loader2, CheckCircle2 } from 'lucide-react';
import { apiRequest } from '../lib/api';
import { siteConfig, buildWhatsAppUrl } from '../config/site';
import { useToast } from '../contexts/ToastContext';

export const ContactPage: React.FC = () => {
  const toast = useToast();

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [company, setCompany] = useState('');
  const [subject, setSubject] = useState('Bulk Material Inquiry');
  const [message, setMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (name.trim().length < 2) {
      toast.error('Enter your full name');
      return;
    }
    if (message.trim().length < 10) {
      toast.error('Message too short', 'Please provide at least 10 characters.');
      return;
    }
    setSubmitting(true);
    try {
      await apiRequest('/api/messages', {
        method: 'POST',
        body: JSON.stringify({
          name: name.trim(),
          email: email.trim(),
          phone: phone.trim(),
          company: company.trim(),
          subject,
          message: message.trim(),
        }),
      });
      setSubmitted(true);
      setName('');
      setEmail('');
      setPhone('');
      setCompany('');
      setMessage('');
      toast.success('Inquiry sent', 'Our industrial sales desk will reply shortly.');
    } catch (err) {
      toast.error(
        'Could not send message',
        err instanceof Error ? err.message : 'Please try again later.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="bg-steel-50 pb-20">
      {/* Header */}
      <div className="bg-navy-950 py-14 text-white">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <p className="text-xs font-bold uppercase tracking-[0.2em] text-alloy-orange">
            Get in Touch
          </p>
          <h1 className="mt-1 font-display text-3xl font-bold sm:text-4xl">
            Contact Our Industrial Metals Desk
          </h1>
          <p className="mt-2 max-w-2xl text-sm text-steel-300">
            Reach out for daily Iron, Zinc &amp; Steel pricing, technical datasheets, mill test
            certificates, or project logistics coordination.
          </p>
        </div>
      </div>

      <div className="mx-auto max-w-7xl px-4 pt-10 sm:px-6 lg:px-8">
        <div className="grid gap-8 lg:grid-cols-[380px_1fr]">
          {/* Contact Details */}
          <div className="space-y-5">
            <div className="card-surface p-6">
              <h2 className="font-display text-xl font-bold text-navy-900">
                {siteConfig.companyName}
              </h2>
              <p className="mt-1 text-xs text-steel-500">
                Authorized Industrial Iron, Zinc &amp; Steel Stockist
              </p>

              <ul className="mt-6 space-y-4 text-sm">
                <li className="flex items-start gap-3">
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-alloy-soft text-alloy-orange">
                    <MapPin className="h-4.5 w-4.5" />
                  </span>
                  <div>
                    <p className="text-xs font-semibold uppercase text-steel-400">Business Address</p>
                    <p className="text-navy-900">{siteConfig.address}</p>
                  </div>
                </li>
                <li className="flex items-start gap-3">
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-alloy-soft text-alloy-orange">
                    <Phone className="h-4.5 w-4.5" />
                  </span>
                  <div>
                    <p className="text-xs font-semibold uppercase text-steel-400">Mobile / Sales Desk</p>
                    <div className="mt-0.5 flex flex-col gap-0.5">
                      {siteConfig.phones.map((num) => (
                        <a
                          key={num}
                          href={`tel:${num.replace(/\s+/g, '')}`}
                          className="font-medium text-navy-900 hover:text-alloy-orange"
                        >
                          {num}
                        </a>
                      ))}
                    </div>
                  </div>
                </li>
                <li className="flex items-start gap-3">
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-alloy-soft text-alloy-orange">
                    <Mail className="h-4.5 w-4.5" />
                  </span>
                  <div>
                    <p className="text-xs font-semibold uppercase text-steel-400">Email</p>
                    <a href={`mailto:${siteConfig.email}`} className="font-medium text-navy-900 hover:text-alloy-orange">
                      {siteConfig.email}
                    </a>
                  </div>
                </li>
                <li className="flex items-start gap-3">
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-alloy-soft text-alloy-orange">
                    <Clock className="h-4.5 w-4.5" />
                  </span>
                  <div>
                    <p className="text-xs font-semibold uppercase text-steel-400">Dispatch Hours</p>
                    <p className="text-navy-900">Mon – Sat: 8:30 AM – 7:00 PM IST</p>
                  </div>
                </li>
              </ul>

              <div className="mt-6 grid gap-2.5">
                <a
                  href={`mailto:${siteConfig.email}`}
                  className="btn-primary w-full justify-center py-2.5 text-sm"
                >
                  <Mail className="h-4.5 w-4.5" />
                  Email Us
                </a>
                <a
                  href={`tel:${siteConfig.phone.replace(/\s+/g, '')}`}
                  className="btn-navy w-full justify-center py-2.5 text-sm"
                >
                  <Phone className="h-4.5 w-4.5" />
                  Call Sales Desk
                </a>
                <a
                  href={buildWhatsAppUrl('Hello, I would like to enquire about Iron, Zinc & Steel materials.')}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex w-full items-center justify-center gap-2 rounded-lg bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-emerald-500"
                >
                  <MessageCircle className="h-4.5 w-4.5" />
                  WhatsApp Enquiry
                </a>
              </div>
            </div>
          </div>

          {/* Contact Form */}
          <div className="card-surface p-6 sm:p-8">
            <h2 className="font-display text-2xl font-bold text-navy-900">Send Us a Message</h2>
            <p className="mt-1 text-sm text-steel-500">
              Share your required grades, tonnage, or delivery timelines.
            </p>

            {submitted && (
              <div className="mt-5 flex items-start gap-3 rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-900">
                <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-600" />
                <div>
                  <p className="font-semibold">Thank you! Your inquiry has been recorded.</p>
                  <p className="mt-0.5 text-xs text-emerald-800">
                    An account specialist will contact you within one business day.
                  </p>
                </div>
              </div>
            )}

            <form onSubmit={handleSubmit} className="mt-6 space-y-4">
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="label-field">Full Name *</label>
                  <input
                    required
                    className="input-field"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Your full name"
                  />
                </div>
                <div>
                  <label className="label-field">Company Name</label>
                  <input
                    className="input-field"
                    value={company}
                    onChange={(e) => setCompany(e.target.value)}
                    placeholder="Optional"
                  />
                </div>
                <div>
                  <label className="label-field">Email Address *</label>
                  <input
                    required
                    type="email"
                    className="input-field"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@company.com"
                  />
                </div>
                <div>
                  <label className="label-field">Mobile Number *</label>
                  <input
                    required
                    className="input-field"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="+91 98765 43210"
                  />
                </div>
              </div>

              <div>
                <label className="label-field">Inquiry Subject</label>
                <select
                  className="input-field"
                  value={subject}
                  onChange={(e) => setSubject(e.target.value)}
                >
                  <option>Bulk Material Inquiry</option>
                  <option>Iron Materials Pricing</option>
                  <option>Zinc Materials Pricing</option>
                  <option>Steel Materials Pricing</option>
                  <option>Order &amp; Logistics Support</option>
                  <option>Mill Test Certificate Request</option>
                </select>
              </div>

              <div>
                <label className="label-field">Message *</label>
                <textarea
                  required
                  rows={5}
                  className="input-field"
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  placeholder="Describe the material category (Iron, Zinc, or Steel), grade, dimensions, and delivery location..."
                />
              </div>

              <button type="submit" disabled={submitting} className="btn-primary px-6 py-3">
                {submitting ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
                Submit Inquiry
              </button>
            </form>
          </div>
        </div>

        {/* Google Maps Embed */}
        <section className="mt-10 overflow-hidden rounded-2xl border border-steel-200 bg-white shadow-card">
          <div className="flex items-center justify-between border-b border-steel-200 px-6 py-4">
            <div>
              <h2 className="font-display text-lg font-bold text-navy-900">
                Yard &amp; Dispatch Location
              </h2>
              <p className="text-xs text-steel-500">{siteConfig.address}</p>
            </div>
            <a
              href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(siteConfig.address)}`}
              target="_blank"
              rel="noopener noreferrer"
              className="btn-outline py-1.5 text-xs"
            >
              Open in Google Maps
            </a>
          </div>
          <div className="aspect-[16/6] min-h-[280px] w-full bg-steel-100">
            <iframe
              title="IronPeak Metals Location Map"
              src={siteConfig.mapsEmbedUrl}
              className="h-full w-full border-0"
              loading="lazy"
              referrerPolicy="no-referrer-when-downgrade"
            />
          </div>
        </section>
      </div>
    </div>
  );
};
