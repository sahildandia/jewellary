import { supabase, isSupabaseConfigured } from '../lib/supabase';
import {
  SEED_BANNERS,
  SEED_CATEGORIES,
  SEED_COLLECTIONS,
  SEED_COUPONS,
  SEED_PRODUCTS,
  SEED_REVIEWS,
  SEED_SETTINGS,
} from '../data/seedData';
import type {
  Address,
  Banner,
  Category,
  Collection,
  ContactMessage,
  Coupon,
  Order,
  OrderStatus,
  Product,
  Review,
  SiteSettings,
  UserProfile,
} from '../types';

const PRODUCT_SELECT = `
  *,
  category:categories(*),
  collection:collections(*),
  product_images(*),
  inventory(*)
`;

function normalizeProduct(raw: any): Product {
  const imgs = Array.isArray(raw.product_images)
    ? [...raw.product_images].sort((a, b) => (a.sort_order ?? 0) - (b.sort_order ?? 0))
    : [];
  const inv = Array.isArray(raw.inventory) ? raw.inventory[0] || null : raw.inventory || null;
  return {
    ...raw,
    base_price: Number(raw.base_price ?? 0),
    discount_price: raw.discount_price !== null ? Number(raw.discount_price) : null,
    making_charges: Number(raw.making_charges ?? 0),
    weight_grams: Number(raw.weight_grams ?? 0),
    rating_avg: Number(raw.rating_avg ?? 0),
    rating_count: Number(raw.rating_count ?? 0),
    purity_options: Array.isArray(raw.purity_options) ? raw.purity_options : [raw.default_purity || '22K'],
    sizes: Array.isArray(raw.sizes) ? raw.sizes : ['Standard'],
    product_images: imgs,
    inventory: inv
      ? {
          ...inv,
          stock_quantity: Number(inv.stock_quantity ?? 0),
          low_stock_threshold: Number(inv.low_stock_threshold ?? 3),
        }
      : { product_id: raw.id, stock_quantity: 0, low_stock_threshold: 3 },
  };
}

export async function fetchSiteSettings(): Promise<SiteSettings> {
  if (!isSupabaseConfigured) return SEED_SETTINGS;
  const { data, error } = await supabase.from('site_settings').select('*').limit(1).maybeSingle();
  if (error || !data) return SEED_SETTINGS;
  return {
    ...SEED_SETTINGS,
    ...data,
    free_shipping_threshold: Number(data.free_shipping_threshold ?? 25000),
    shipping_charge: Number(data.shipping_charge ?? 499),
  };
}

export async function fetchCategories(includeInactive = false): Promise<Category[]> {
  if (!isSupabaseConfigured) return SEED_CATEGORIES;
  let query = supabase.from('categories').select('*').order('sort_order', { ascending: true });
  if (!includeInactive) query = query.eq('is_active', true);
  const { data, error } = await query;
  if (error || !data || data.length === 0) return includeInactive ? [] : SEED_CATEGORIES;
  return data;
}

export async function fetchCollections(includeInactive = false): Promise<Collection[]> {
  if (!isSupabaseConfigured) return SEED_COLLECTIONS;
  let query = supabase.from('collections').select('*').order('sort_order', { ascending: true });
  if (!includeInactive) query = query.eq('is_active', true);
  const { data, error } = await query;
  if (error || !data || data.length === 0) return includeInactive ? [] : SEED_COLLECTIONS;
  return data;
}

export async function fetchBanners(includeInactive = false): Promise<Banner[]> {
  if (!isSupabaseConfigured) return SEED_BANNERS;
  let query = supabase.from('banners').select('*').order('sort_order', { ascending: true });
  if (!includeInactive) query = query.eq('is_active', true);
  const { data, error } = await query;
  if (error || !data || data.length === 0) return includeInactive ? [] : SEED_BANNERS;
  return data;
}

export async function fetchProducts(includeInactive = false): Promise<Product[]> {
  if (!isSupabaseConfigured) return SEED_PRODUCTS;
  let query = supabase
    .from('products')
    .select(PRODUCT_SELECT)
    .order('created_at', { ascending: false });
  if (!includeInactive) query = query.eq('is_active', true);
  const { data, error } = await query;
  if (error) {
    console.warn('fetchProducts error:', error.message);
    return includeInactive ? [] : SEED_PRODUCTS;
  }
  if (!data || data.length === 0) return includeInactive ? [] : SEED_PRODUCTS;
  return data.map(normalizeProduct);
}

export async function fetchProductBySlug(slug: string): Promise<Product | null> {
  if (!isSupabaseConfigured) {
    return SEED_PRODUCTS.find((p) => p.slug === slug) || null;
  }
  const { data, error } = await supabase
    .from('products')
    .select(PRODUCT_SELECT)
    .eq('slug', slug)
    .maybeSingle();
  if (error || !data) {
    return SEED_PRODUCTS.find((p) => p.slug === slug) || null;
  }
  return normalizeProduct(data);
}

export async function fetchProductReviews(productId: string): Promise<Review[]> {
  if (!isSupabaseConfigured) {
    return SEED_REVIEWS.filter((r) => r.product_id === productId);
  }
  const { data, error } = await supabase
    .from('reviews')
    .select('*')
    .eq('product_id', productId)
    .eq('is_approved', true)
    .order('created_at', { ascending: false });
  if (error || !data) return SEED_REVIEWS.filter((r) => r.product_id === productId);
  return data;
}

export async function fetchFeaturedReviews(): Promise<Review[]> {
  if (!isSupabaseConfigured) return SEED_REVIEWS;
  const { data, error } = await supabase
    .from('reviews')
    .select('*, products(name, slug)')
    .eq('is_approved', true)
    .eq('is_featured', true)
    .order('created_at', { ascending: false })
    .limit(6);
  if (error || !data || data.length === 0) return SEED_REVIEWS;
  return data as unknown as Review[];
}

export async function submitReview(payload: {
  product_id: string;
  user_id?: string | null;
  reviewer_name: string;
  reviewer_location?: string;
  rating: number;
  title?: string;
  comment: string;
}): Promise<{ error: string | null }> {
  const { error } = await supabase.from('reviews').insert({
    ...payload,
    is_approved: true,
    is_verified: Boolean(payload.user_id),
  });
  return { error: error ? error.message : null };
}

export async function fetchActiveCoupons(): Promise<Coupon[]> {
  if (!isSupabaseConfigured) return SEED_COUPONS;
  const { data, error } = await supabase
    .from('coupons')
    .select('*')
    .eq('is_active', true)
    .order('created_at', { ascending: false });
  if (error || !data) return SEED_COUPONS;
  return data.map((c) => ({
    ...c,
    discount_value: Number(c.discount_value),
    min_order_amount: Number(c.min_order_amount),
    max_discount: c.max_discount !== null ? Number(c.max_discount) : null,
  }));
}

export async function validateCouponRPC(
  code: string,
  subtotal: number
): Promise<{
  valid: boolean;
  code?: string;
  discount_amount?: number;
  description?: string;
  message: string;
}> {
  const cleanCode = code.trim().toUpperCase();
  if (!cleanCode) return { valid: false, message: 'Please enter a coupon code.' };

  if (!isSupabaseConfigured) {
    const found = SEED_COUPONS.find((c) => c.code === cleanCode && c.is_active);
    if (!found) return { valid: false, message: 'Invalid coupon code.' };
    if (subtotal < found.min_order_amount) {
      return { valid: false, message: `Minimum order ₹${found.min_order_amount.toLocaleString('en-IN')} required.` };
    }
    const rawDiscount =
      found.discount_type === 'percentage'
        ? (subtotal * found.discount_value) / 100
        : found.discount_value;
    const discount = found.max_discount ? Math.min(rawDiscount, found.max_discount) : rawDiscount;
    return {
      valid: true,
      code: found.code,
      discount_amount: Math.round(discount),
      description: found.description || '',
      message: `Coupon ${found.code} applied!`,
    };
  }

  const { data, error } = await supabase.rpc('validate_coupon', {
    p_code: cleanCode,
    p_subtotal: subtotal,
  });
  if (error) {
    return { valid: false, message: error.message || 'Unable to validate coupon.' };
  }
  return data as {
    valid: boolean;
    code?: string;
    discount_amount?: number;
    description?: string;
    message: string;
  };
}

export async function placeOrderRPC(payload: {
  customer_name: string;
  customer_email: string;
  customer_phone: string;
  shipping_address: Record<string, string>;
  items: Array<{
    product_id: string;
    quantity: number;
    selected_purity: string;
    selected_size: string;
  }>;
  payment_method: 'cod' | 'razorpay';
  coupon_code?: string | null;
  notes?: string | null;
}): Promise<{
  data: {
    order_id: string;
    order_number: string;
    subtotal: number;
    discount_amount: number;
    shipping_amount: number;
    total_amount: number;
    payment_method: string;
    status: string;
  } | null;
  error: string | null;
}> {
  const { data, error } = await supabase.rpc('place_order', {
    p_customer_name: payload.customer_name,
    p_customer_email: payload.customer_email,
    p_customer_phone: payload.customer_phone,
    p_shipping_address: payload.shipping_address,
    p_items: payload.items,
    p_payment_method: payload.payment_method,
    p_coupon_code: payload.coupon_code || null,
    p_notes: payload.notes || null,
  });

  if (error) return { data: null, error: error.message };
  return { data, error: null };
}

export async function trackOrderPublicRPC(
  orderNumber: string,
  phone: string
): Promise<{ data: Order | null; error: string | null }> {
  const { data, error } = await supabase.rpc('track_order_public', {
    p_order_number: orderNumber.trim().toUpperCase(),
    p_phone: phone.trim(),
  });
  if (error) return { data: null, error: error.message };
  if (!data) return { data: null, error: 'No matching order found. Please check your Order ID and mobile number.' };
  return { data: data as Order, error: null };
}

export async function cancelMyOrderRPC(orderId: string): Promise<{ error: string | null }> {
  const { error } = await supabase.rpc('cancel_my_order', { p_order_id: orderId });
  return { error: error ? error.message : null };
}

export async function fetchMyOrders(userId: string): Promise<Order[]> {
  const { data, error } = await supabase
    .from('orders')
    .select('*, order_items(*), payments(*)')
    .eq('user_id', userId)
    .order('created_at', { ascending: false });
  if (error || !data) return [];
  return data as Order[];
}

export async function fetchMyAddresses(userId: string): Promise<Address[]> {
  const { data, error } = await supabase
    .from('addresses')
    .select('*')
    .eq('user_id', userId)
    .order('is_default', { ascending: false })
    .order('created_at', { ascending: false });
  if (error || !data) return [];
  return data as Address[];
}

export async function saveAddress(address: Partial<Address> & { user_id: string }): Promise<{ error: string | null }> {
  if (address.is_default) {
    await supabase.from('addresses').update({ is_default: false }).eq('user_id', address.user_id);
  }
  if (address.id) {
    const { id, created_at, ...rest } = address;
    const { error } = await supabase.from('addresses').update(rest).eq('id', id);
    return { error: error ? error.message : null };
  }
  const { error } = await supabase.from('addresses').insert(address);
  return { error: error ? error.message : null };
}

export async function deleteAddress(id: string): Promise<{ error: string | null }> {
  const { error } = await supabase.from('addresses').delete().eq('id', id);
  return { error: error ? error.message : null };
}

export async function subscribeNewsletter(email: string): Promise<{ error: string | null; duplicate?: boolean }> {
  const { error } = await supabase.from('newsletter_subscribers').insert({ email: email.trim().toLowerCase() });
  if (error) {
    if (error.code === '23505') return { error: null, duplicate: true };
    return { error: error.message };
  }
  return { error: null };
}

export async function submitContactMessage(payload: {
  name: string;
  email: string;
  phone?: string;
  subject?: string;
  message: string;
}): Promise<{ error: string | null }> {
  const { error } = await supabase.from('contact_messages').insert(payload);
  return { error: error ? error.message : null };
}

export async function createRazorpayOrderFn(orderId: string, orderNumber: string) {
  const { data, error } = await supabase.functions.invoke('create-razorpay-order', {
    body: { orderId, orderNumber },
  });
  return { data, error };
}

export async function verifyRazorpayPaymentFn(payload: {
  orderId: string;
  razorpay_order_id: string;
  razorpay_payment_id: string;
  razorpay_signature: string;
}) {
  const { data, error } = await supabase.functions.invoke('verify-razorpay-payment', {
    body: payload,
  });
  return { data, error };
}

export async function sendOrderNotificationFn(orderNumber: string) {
  try {
    await supabase.functions.invoke('send-order-notification', {
      body: { orderNumber },
    });
  } catch {
    // Non-blocking notification
  }
}

/* ==================== ADMIN API ==================== */

export async function uploadProductImage(file: File, folder = 'products'): Promise<{ url: string | null; error: string | null }> {
  const ext = file.name.split('.').pop()?.toLowerCase() || 'jpg';
  const fileName = `${folder}/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`;
  const { error: uploadError } = await supabase.storage
    .from('product-images')
    .upload(fileName, file, { cacheControl: '3600', upsert: false });
  if (uploadError) return { url: null, error: uploadError.message };
  const { data } = supabase.storage.from('product-images').getPublicUrl(fileName);
  return { url: data.publicUrl, error: null };
}

export async function fetchAllOrdersAdmin(): Promise<Order[]> {
  const { data, error } = await supabase
    .from('orders')
    .select('*, order_items(*), payments(*)')
    .order('created_at', { ascending: false });
  if (error || !data) return [];
  return data as Order[];
}

export async function updateOrderAdmin(
  orderId: string,
  updates: {
    status?: OrderStatus;
    courier_name?: string | null;
    tracking_number?: string | null;
    estimated_delivery?: string | null;
    payment_status?: string;
  }
): Promise<{ error: string | null }> {
  const { error } = await supabase.from('orders').update(updates).eq('id', orderId);
  return { error: error ? error.message : null };
}

export async function fetchAllCustomersAdmin(): Promise<UserProfile[]> {
  const { data, error } = await supabase
    .from('users')
    .select('*')
    .order('created_at', { ascending: false });
  if (error || !data) return [];
  return data as UserProfile[];
}

export async function fetchAllCouponsAdmin(): Promise<Coupon[]> {
  const { data, error } = await supabase
    .from('coupons')
    .select('*')
    .order('created_at', { ascending: false });
  if (error || !data) return [];
  return data as Coupon[];
}

export async function fetchAllReviewsAdmin(): Promise<Review[]> {
  const { data, error } = await supabase
    .from('reviews')
    .select('*, products(name, slug)')
    .order('created_at', { ascending: false });
  if (error || !data) return [];
  return data as unknown as Review[];
}

export async function fetchContactMessagesAdmin(): Promise<ContactMessage[]> {
  const { data, error } = await supabase
    .from('contact_messages')
    .select('*')
    .order('created_at', { ascending: false });
  if (error || !data) return [];
  return data as ContactMessage[];
}

export async function updateSiteSettingsAdmin(settings: Partial<SiteSettings>): Promise<{ error: string | null }> {
  if (settings.id) {
    const { id, updated_at, ...rest } = settings;
    const { error } = await supabase.from('site_settings').update(rest).eq('id', id);
    return { error: error ? error.message : null };
  }
  const { error } = await supabase.from('site_settings').insert(settings);
  return { error: error ? error.message : null };
}
