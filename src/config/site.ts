const defaultPhones: string[] = ['+91 86882 00133', '+91 74161 88182'];
const envPhones: string[] = String(import.meta.env.VITE_COMPANY_PHONE || '')
  .split(',')
  .map((p) => p.trim())
  .filter(Boolean);
const phones: string[] = envPhones.length > 0 ? envPhones : defaultPhones;

const defaultAddress =
  'Rentachintala, Guntur Main Road, Beside Viveka High School, Palnadu Dist, Andhra Pradesh 522421, India';

export const siteConfig = {
  companyName: import.meta.env.VITE_COMPANY_NAME || 'IronPeak Metals Pvt. Ltd.',
  shortName: 'IronPeak Metals',
  phone: phones[0],
  secondaryPhone: phones[1] || '',
  phones,
  email: import.meta.env.VITE_COMPANY_EMAIL || 'guruswamysunnapu99@gmail.com',
  address: import.meta.env.VITE_COMPANY_ADDRESS || defaultAddress,
  whatsappNumber: (import.meta.env.VITE_WHATSAPP_NUMBER || '918688200133').replace(/[^\d]/g, ''),
  currencySymbol: import.meta.env.VITE_CURRENCY_SYMBOL || '₹',
  taxRate: Number(import.meta.env.VITE_TAX_RATE || 0.18),
  freeShippingThreshold: 50000,
  flatShippingFee: 1250,
  mapsEmbedUrl:
    import.meta.env.VITE_GOOGLE_MAPS_EMBED_URL ||
    'https://www.google.com/maps?q=Rentachintala,+Guntur+Main+Road,+Beside+Viveka+High+School,+Palnadu+522421,+Andhra+Pradesh,+India&output=embed',
};

export function formatCurrency(amount: number): string {
  const safe = Number.isFinite(amount) ? amount : 0;
  return `${siteConfig.currencySymbol}${safe.toLocaleString('en-IN', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

export function buildWhatsAppUrl(message?: string): string {
  const text = encodeURIComponent(
    message || `Hello ${siteConfig.shortName}, I would like to inquire about Iron, Zinc & Steel materials.`
  );
  return `https://wa.me/${siteConfig.whatsappNumber}?text=${text}`;
}

export function formatTimestamp(value: unknown): string {
  if (!value) return '—';
  if (typeof value === 'string') {
    const d = new Date(value);
    return Number.isNaN(d.getTime()) ? value : d.toLocaleDateString('en-IN', { dateStyle: 'medium' });
  }
  if (typeof value === 'object' && value !== null && 'toDate' in value) {
    const fn = (value as { toDate: () => Date }).toDate;
    return fn().toLocaleDateString('en-IN', { dateStyle: 'medium' });
  }
  return '—';
}
