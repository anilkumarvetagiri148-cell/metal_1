import React from 'react';
import { MessageCircle } from 'lucide-react';
import { buildWhatsAppUrl } from '../config/site';

export const WhatsAppButton: React.FC = () => {
  return (
    <a
      href={buildWhatsAppUrl()}
      target="_blank"
      rel="noopener noreferrer"
      aria-label="Contact us on WhatsApp"
      className="fixed bottom-5 right-5 z-40 inline-flex items-center gap-2 rounded-full bg-emerald-600 px-3.5 py-3 text-sm font-semibold text-white shadow-industrial transition hover:-translate-y-0.5 hover:bg-emerald-500"
    >
      <MessageCircle className="h-5 w-5" />
      <span className="hidden md:inline">WhatsApp</span>
    </a>
  );
};
