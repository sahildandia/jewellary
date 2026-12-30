import type { Product } from '../types';

export function formatINR(amount: number | null | undefined): string {
  const num = Number(amount ?? 0);
  if (!Number.isFinite(num)) return '₹0';
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(Math.round(num));
}

export const PURITY_FACTOR: Record<string, number> = {
  '14K': 0.78,
  '18K': 0.88,
  '22K': 1.0,
  '24K': 1.08,
  '925 Silver': 1.0,
  'Platinum 950': 1.15,
};

export function calculateUnitPrice(
  product: Pick<Product, 'base_price' | 'discount_price' | 'default_purity'>,
  selectedPurity?: string
): { price: number; originalPrice: number; discountPercent: number } {
  const base = Number(product.base_price || 0);
  const sale = product.discount_price ? Number(product.discount_price) : base;
  const activePurity = selectedPurity || product.default_purity || '22K';
  const defaultFactor = PURITY_FACTOR[product.default_purity] ?? 1.0;
  const selectedFactor = PURITY_FACTOR[activePurity] ?? defaultFactor;
  const ratio = defaultFactor > 0 ? selectedFactor / defaultFactor : 1.0;

  const price = Math.round(sale * ratio);
  const originalPrice = Math.round(base * ratio);
  const discountPercent =
    originalPrice > price ? Math.round(((originalPrice - price) / originalPrice) * 100) : 0;

  return { price, originalPrice, discountPercent };
}

export function getPrimaryImage(product: Product): string {
  const imgs = product.product_images || [];
  if (imgs.length === 0) return '/images/cat-bridal.jpg';
  const primary = imgs.find((i) => i.is_primary) || imgs[0];
  return primary?.image_url || '/images/cat-bridal.jpg';
}

export function getSecondaryImage(product: Product): string {
  const imgs = product.product_images || [];
  if (imgs.length < 2) return getPrimaryImage(product);
  const sorted = [...imgs].sort((a, b) => a.sort_order - b.sort_order);
  const primary = sorted.find((i) => i.is_primary) || sorted[0];
  const other = sorted.find((i) => i.image_url !== primary.image_url);
  return other?.image_url || primary.image_url;
}

export function getStockQuantity(product: Product): number {
  if (!product.inventory) return 0;
  return Number(product.inventory.stock_quantity ?? 0);
}

export interface PincodeEstimate {
  valid: boolean;
  serviceable: boolean;
  cityHint: string;
  estimatedDate: string;
  days: number;
  codAvailable: boolean;
  message: string;
}

export function estimateDeliveryByPincode(pincode: string): PincodeEstimate {
  const clean = pincode.trim();
  if (!/^[1-9]\d{5}$/.test(clean)) {
    return {
      valid: false,
      serviceable: false,
      cityHint: '',
      estimatedDate: '',
      days: 0,
      codAvailable: false,
      message: 'Please enter a valid 6-digit Indian PIN code.',
    };
  }

  const first = clean[0];
  const metroPrefixes = ['11', '40', '56', '60', '50', '70', '41', '38', '30', '20', '12'];
  const isMetro = metroPrefixes.some((p) => clean.startsWith(p));
  const regionMap: Record<string, string> = {
    '1': 'Delhi NCR / North India',
    '2': 'Uttar Pradesh / Uttarakhand',
    '3': 'Gujarat / Rajasthan',
    '4': 'Maharashtra / Goa / MP',
    '5': 'Karnataka / Telangana / AP',
    '6': 'Tamil Nadu / Kerala',
    '7': 'West Bengal / East India',
    '8': 'Bihar / Jharkhand',
    '9': 'North-East / Defence',
  };

  const days = isMetro ? 3 : first === '9' ? 7 : 5;
  const dt = new Date();
  dt.setDate(dt.getDate() + days);
  const formatted = dt.toLocaleDateString('en-IN', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
  });

  return {
    valid: true,
    serviceable: true,
    cityHint: regionMap[first] || 'India',
    estimatedDate: formatted,
    days,
    codAvailable: first !== '9',
    message: `Insured delivery available by ${formatted} (${regionMap[first] || 'India'})`,
  };
}

export function formatDate(dateStr: string | null | undefined): string {
  if (!dateStr) return '—';
  return new Date(dateStr).toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

export function slugify(text: string): string {
  return text
    .toLowerCase()
    .trim()
    .replace(/[^\w\s-]/g, '')
    .replace(/[\s_-]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

export const INDIAN_STATES = [
  'Andhra Pradesh',
  'Arunachal Pradesh',
  'Assam',
  'Bihar',
  'Chhattisgarh',
  'Delhi',
  'Goa',
  'Gujarat',
  'Haryana',
  'Himachal Pradesh',
  'Jammu and Kashmir',
  'Jharkhand',
  'Karnataka',
  'Kerala',
  'Madhya Pradesh',
  'Maharashtra',
  'Manipur',
  'Meghalaya',
  'Mizoram',
  'Nagaland',
  'Odisha',
  'Puducherry',
  'Punjab',
  'Rajasthan',
  'Sikkim',
  'Tamil Nadu',
  'Telangana',
  'Tripura',
  'Uttar Pradesh',
  'Uttarakhand',
  'West Bengal',
];

export const ORDER_STATUS_LABELS: Record<string, string> = {
  pending: 'Pending',
  confirmed: 'Confirmed',
  processing: 'Processing',
  shipped: 'Shipped',
  delivered: 'Delivered',
  cancelled: 'Cancelled',
};

export const ORDER_STATUS_STYLES: Record<string, string> = {
  pending: 'bg-amber-50 text-amber-800 border-amber-200',
  confirmed: 'bg-blue-50 text-blue-800 border-blue-200',
  processing: 'bg-purple-50 text-purple-800 border-purple-200',
  shipped: 'bg-indigo-50 text-indigo-800 border-indigo-200',
  delivered: 'bg-emerald-50 text-emerald-800 border-emerald-200',
  cancelled: 'bg-rose-50 text-rose-800 border-rose-200',
};
