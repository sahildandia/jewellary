# Samruddhi Family Showroom — Luxury Jewellery E-Commerce Platform

A full-stack, responsive luxury jewellery e-commerce storefront and separate executive admin dashboard built for **Samruddhi Family Showroom**.

Designed in Champagne Gold, Ivory White, Soft Beige, Black, and subtle heritage maroon accents to complement the Samruddhi lotus crest.

## Features

### Customer Storefront
- **Homepage**: Announcement bar, sticky header with Samruddhi logo crest, live search with product suggestions, hero carousel (*"Elegance That Lasts Forever"*), 8 curated categories (Rings, Necklaces, Earrings, Bracelets, Bangles, Mangalsutras, Pendants, Bridal Jewellery), Best Sellers, Exclusive Collections, Festive & Promo Banners, Why Choose Us, Recently Viewed, Testimonials, Lookbook gallery, Newsletter & Footer.
- **Shop & Collections**: URL-synced filtering by category, collection, price range, material, metal, gold purity (`14K`, `18K`, `22K`), gemstone, occasion, availability, sorting, and load-more pagination.
- **Product Details**: Multi-image zoom gallery & fullscreen lightbox, SKU, dynamic purity pricing, size selector & Indian size guide, transparent price breakup (Gold/Gem, Making Charges, 3% GST), Quantity, Add to Cart, Buy Now, Wishlist, Delivery PIN code checker, Reviews & Ratings (with submission), and Related Products.
- **Shopping Cart & Checkout**: Persistent cart (`localStorage` + Supabase sync for signed-in users), coupon validation (`ROYAL10`, `BRIDAL15`, `WELCOME2000`), saved addresses, **Cash on Delivery (COD)**, and **Razorpay** online payment with server-side HMAC-SHA256 verification.
- **Order Tracking & Accounts**: Public order tracking by Order ID + registered mobile number with 5-stage progress stepper (vertical timeline on mobile), full auth (Sign Up, Sign In, Forgot/Reset Password), profile management, saved addresses CRUD, order history with self-service cancellation, and wishlist.
- **Brand & Policies**: About Us, Contact Us (with inquiry form, WhatsApp concierge & Google Maps), Privacy Policy, Terms & Conditions, Shipping Policy, and Return & Exchange Policy.

### Separate Admin Dashboard (`/admin`)
- Protected by Supabase Auth + `users.role = 'admin'` verification.
- Executive overview with KPIs & Recharts analytics (`Revenue Analytics`, `Products by Category`).
- Full CRUD for **Products** (with multi-image upload to Supabase Storage), **Categories & Collections**, **Inventory**, **Orders** (live status & courier/AWB tracking updates), **Customers**, **Coupons**, **Reviews** moderation, **Homepage Banners & Store Content**, **Contact Inquiries**, and **Sales Reports** with CSV export.

## Tech Stack
- **Frontend**: React 19, TypeScript, Vite 6, Tailwind CSS v4, React Router 7, Lucide Icons, Recharts, Sonner
- **Backend**: Supabase (PostgreSQL, Auth, Row Level Security, Storage, Edge Functions)
- **Payments**: Razorpay (server-side order creation & HMAC-SHA256 verification via Edge Functions)

## Local Setup

1. **Install dependencies**
   ```bash
   npm install
   ```

2. **Configure environment variables**
   Copy `.env.example` to `.env` and fill in your public Supabase credentials:
   ```env
   VITE_SUPABASE_URL=https://your-project-ref.supabase.co
   VITE_SUPABASE_ANON_KEY=your-publishable-or-anon-key
   VITE_GA_MEASUREMENT_ID=
   ```
   > **Security**: Never place `service_role`, `RAZORPAY_KEY_SECRET`, or `RESEND_API_KEY` inside frontend `.env`.

3. **Run development server**
   ```bash
   npm run dev
   ```

4. **Build for production**
   ```bash
   npm run build
   ```

## Supabase Database & Edge Functions

SQL migrations live in [`supabase/migrations/`](supabase/migrations/):
- `001_initial_schema.sql` — 18 tables, indexes, triggers, private `is_admin()` helper, and strict RLS policies
- `002_rpc_functions.sql` — Server-side atomic `validate_coupon`, `place_order`, `cancel_my_order`, and `track_order_public` RPCs
- `003_storage_and_seed.sql` — `product-images` Storage bucket policies and initial luxury catalogue seed data

Edge Functions live in [`supabase/functions/`](supabase/functions/):
- `create-razorpay-order` — Creates a Razorpay order server-side from the database order total
- `verify-razorpay-payment` — Verifies Razorpay HMAC-SHA256 signature and atomically marks order paid & decrements stock
- `send-order-notification` — Sends branded HTML order confirmation emails via Resend

Add these **server-side only** secrets in **Supabase Dashboard → Edge Functions → Secrets**:
- `RAZORPAY_KEY_ID`
- `RAZORPAY_KEY_SECRET`
- `RESEND_API_KEY` *(optional, for email confirmations)*
- `NOTIFICATION_FROM_EMAIL` *(optional)*
