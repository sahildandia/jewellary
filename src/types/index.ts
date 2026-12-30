export type UserRole = 'customer' | 'admin';

export interface UserProfile {
  id: string;
  email: string;
  full_name: string;
  phone: string | null;
  role: UserRole;
  avatar_url: string | null;
  created_at: string;
  updated_at?: string;
}

export interface Category {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  image_url: string | null;
  sort_order: number;
  is_active: boolean;
  created_at?: string;
}

export interface Collection {
  id: string;
  name: string;
  slug: string;
  tagline: string | null;
  description: string | null;
  image_url: string | null;
  sort_order: number;
  is_active: boolean;
  created_at?: string;
}

export interface ProductImage {
  id: string;
  product_id: string;
  image_url: string;
  alt_text: string | null;
  is_primary: boolean;
  sort_order: number;
}

export interface Inventory {
  id?: string;
  product_id: string;
  stock_quantity: number;
  low_stock_threshold: number;
  updated_at?: string;
}

export interface Product {
  id: string;
  name: string;
  slug: string;
  sku: string;
  category_id: string | null;
  collection_id: string | null;
  short_description: string | null;
  description: string | null;
  base_price: number;
  discount_price: number | null;
  making_charges: number;
  material: string;
  metal: string;
  default_purity: string;
  purity_options: string[];
  weight_grams: number;
  gemstone: string;
  occasion: string;
  sizes: string[];
  is_featured: boolean;
  is_best_seller: boolean;
  is_new_arrival: boolean;
  is_active: boolean;
  rating_avg: number;
  rating_count: number;
  created_at: string;
  updated_at?: string;
  category?: Category | null;
  collection?: Collection | null;
  product_images?: ProductImage[];
  inventory?: Inventory | null;
}

export interface CartItem {
  id: string;
  product_id: string;
  product: Product;
  quantity: number;
  selected_purity: string;
  selected_size: string;
  unit_price: number;
}

export interface Address {
  id: string;
  user_id?: string;
  label: string;
  full_name: string;
  phone: string;
  address_line1: string;
  address_line2: string | null;
  city: string;
  state: string;
  pincode: string;
  is_default: boolean;
  created_at?: string;
}

export type DiscountType = 'percentage' | 'fixed';

export interface Coupon {
  id: string;
  code: string;
  description: string | null;
  discount_type: DiscountType;
  discount_value: number;
  min_order_amount: number;
  max_discount: number | null;
  usage_limit: number | null;
  used_count: number;
  expires_at: string | null;
  is_active: boolean;
  created_at?: string;
}

export type OrderStatus =
  | 'pending'
  | 'confirmed'
  | 'processing'
  | 'shipped'
  | 'delivered'
  | 'cancelled';

export type PaymentMethod = 'cod' | 'razorpay';
export type PaymentStatus = 'pending' | 'paid' | 'failed' | 'refunded';

export interface OrderItem {
  id: string;
  order_id: string;
  product_id: string | null;
  product_name: string;
  product_sku: string | null;
  product_image: string | null;
  selected_purity: string | null;
  selected_size: string | null;
  unit_price: number;
  quantity: number;
  total_price: number;
}

export interface Payment {
  id: string;
  order_id: string;
  provider: string;
  razorpay_order_id: string | null;
  razorpay_payment_id: string | null;
  amount: number;
  currency: string;
  status: string;
  created_at: string;
}

export interface ShippingAddressSnapshot {
  full_name: string;
  email?: string;
  phone: string;
  address_line1: string;
  address_line2?: string;
  city: string;
  state: string;
  pincode: string;
}

export interface Order {
  id: string;
  order_number: string;
  user_id: string | null;
  customer_name: string;
  customer_email: string;
  customer_phone: string;
  shipping_address: ShippingAddressSnapshot;
  subtotal: number;
  discount_amount: number;
  shipping_amount: number;
  tax_amount: number;
  total_amount: number;
  coupon_code: string | null;
  payment_method: PaymentMethod;
  payment_status: PaymentStatus;
  status: OrderStatus;
  courier_name: string | null;
  tracking_number: string | null;
  estimated_delivery: string | null;
  notes: string | null;
  created_at: string;
  updated_at?: string;
  order_items?: OrderItem[];
  payments?: Payment[];
}

export interface Review {
  id: string;
  product_id: string;
  user_id: string | null;
  reviewer_name: string;
  reviewer_location: string | null;
  rating: number;
  title: string | null;
  comment: string;
  is_verified: boolean;
  is_approved: boolean;
  is_featured: boolean;
  created_at: string;
  products?: { name: string; slug: string } | null;
}

export interface Banner {
  id: string;
  placement: 'hero' | 'promo' | 'festive' | 'announcement';
  title: string;
  subtitle: string | null;
  badge_text: string | null;
  coupon_code: string | null;
  image_url: string | null;
  cta_text: string | null;
  cta_link: string | null;
  secondary_cta_text: string | null;
  secondary_cta_link: string | null;
  sort_order: number;
  is_active: boolean;
  created_at?: string;
}

export interface SiteSettings {
  id?: string;
  brand_name: string;
  tagline: string;
  announcement_text: string;
  phone: string;
  whatsapp_number: string;
  email: string;
  address: string;
  city: string;
  state: string;
  pincode: string;
  business_hours: string;
  maps_embed_url: string;
  instagram_url: string;
  facebook_url: string;
  youtube_url: string;
  pinterest_url: string;
  free_shipping_threshold: number;
  shipping_charge: number;
  updated_at?: string;
}

export interface ContactMessage {
  id: string;
  name: string;
  email: string;
  phone: string | null;
  subject: string | null;
  message: string;
  is_read: boolean;
  created_at: string;
}
