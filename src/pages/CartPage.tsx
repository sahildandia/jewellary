import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowLeft,
  ArrowRight,
  Minus,
  Plus,
  ShieldCheck,
  ShoppingBag,
  Tag,
  Trash2,
  X,
} from 'lucide-react';
import { useCart } from '../context/CartContext';
import { fetchActiveCoupons } from '../services/api';
import { formatINR, getPrimaryImage } from '../lib/format';
import type { Coupon } from '../types';
import { usePageMeta } from '../hooks/usePageMeta';

export function CartPage() {
  usePageMeta({ title: 'Shopping Bag' });

  const {
    items,
    subtotal,
    discountAmount,
    shippingAmount,
    totalAmount,
    appliedCoupon,
    updateQuantity,
    removeFromCart,
    applyCoupon,
    removeCoupon,
  } = useCart();

  const [couponInput, setCouponInput] = useState('');
  const [applying, setApplying] = useState(false);
  const [coupons, setCoupons] = useState<Coupon[]>([]);

  useEffect(() => {
    fetchActiveCoupons().then(setCoupons);
  }, []);

  const handleApplyCoupon = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!couponInput.trim()) return;
    setApplying(true);
    const res = await applyCoupon(couponInput);
    setApplying(false);
    if (res.valid) setCouponInput('');
  };

  if (items.length === 0) {
    return (
      <div className="bg-ivory min-h-[70vh] flex flex-col items-center justify-center px-4 py-24 text-center">
        <div className="w-20 h-20 rounded-full bg-beige border border-sand flex items-center justify-center mb-6">
          <ShoppingBag size={30} className="text-gold-dark" />
        </div>
        <h1 className="font-serif text-4xl text-obsidian mb-3">Your Shopping Bag is Empty</h1>
        <p className="text-sm text-taupe max-w-md mb-8">
          Explore our curated showcase of hallmarked gold, solitaire diamonds, and heirloom bridal jewellery.
        </p>
        <Link
          to="/shop"
          className="bg-obsidian hover:bg-maroon text-ivory px-9 py-4 text-xs uppercase tracking-[0.22em] transition-colors"
        >
          Continue Shopping
        </Link>
      </div>
    );
  }

  return (
    <div className="bg-ivory min-h-screen py-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-7xl mx-auto">
        <div className="mb-10">
          <p className="text-[11px] uppercase tracking-[0.28em] text-gold-dark mb-2">
            Your Selection
          </p>
          <h1 className="font-serif text-4xl sm:text-5xl text-obsidian">Shopping Bag</h1>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10">
          {/* Items */}
          <div className="lg:col-span-8 space-y-4">
            {items.map((item) => (
              <div
                key={item.id}
                className="bg-white border border-sand p-4 sm:p-6 flex flex-col sm:flex-row gap-5"
              >
                <Link
                  to={`/product/${item.product.slug}`}
                  className="w-full sm:w-28 h-48 sm:h-28 bg-beige overflow-hidden border border-sand shrink-0"
                >
                  <img
                    src={getPrimaryImage(item.product)}
                    alt={item.product.name}
                    className="w-full h-full object-cover"
                  />
                </Link>

                <div className="flex-1 flex flex-col justify-between">
                  <div className="flex justify-between gap-4">
                    <div>
                      <p className="text-[10px] uppercase tracking-[0.2em] text-gold-dark">
                        SKU: {item.product.sku}
                      </p>
                      <Link
                        to={`/product/${item.product.slug}`}
                        className="font-serif text-2xl text-obsidian hover:text-maroon transition-colors"
                      >
                        {item.product.name}
                      </Link>
                      <p className="text-xs text-taupe mt-1">
                        Purity: <strong className="text-charcoal">{item.selected_purity}</strong> • Size:{' '}
                        <strong className="text-charcoal">{item.selected_size}</strong>
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => removeFromCart(item.id)}
                      className="text-taupe hover:text-maroon self-start p-1"
                      aria-label="Remove item"
                    >
                      <Trash2 size={17} />
                    </button>
                  </div>

                  <div className="flex items-center justify-between mt-4 pt-4 border-t border-sand/60">
                    <div className="inline-flex items-center border border-sand">
                      <button
                        type="button"
                        onClick={() => updateQuantity(item.id, item.quantity - 1)}
                        className="w-9 h-9 flex items-center justify-center hover:bg-beige"
                      >
                        <Minus size={13} />
                      </button>
                      <span className="w-10 text-center text-sm font-medium">{item.quantity}</span>
                      <button
                        type="button"
                        onClick={() => updateQuantity(item.id, item.quantity + 1)}
                        className="w-9 h-9 flex items-center justify-center hover:bg-beige"
                      >
                        <Plus size={13} />
                      </button>
                    </div>
                    <div className="text-right">
                      <p className="text-lg font-semibold text-obsidian">
                        {formatINR(item.unit_price * item.quantity)}
                      </p>
                      {item.quantity > 1 && (
                        <p className="text-[11px] text-taupe">
                          {formatINR(item.unit_price)} each
                        </p>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            ))}

            <Link
              to="/shop"
              className="inline-flex items-center gap-2 text-xs uppercase tracking-[0.2em] text-charcoal hover:text-maroon pt-2"
            >
              <ArrowLeft size={14} /> Continue Shopping
            </Link>
          </div>

          {/* Summary */}
          <aside className="lg:col-span-4 space-y-6">
            <div className="bg-white border border-sand p-6 space-y-5">
              <h2 className="font-serif text-2xl text-obsidian pb-3 border-b border-sand">
                Order Summary
              </h2>

              {/* Coupon Form */}
              <div>
                <p className="text-xs uppercase tracking-[0.16em] text-charcoal mb-2 flex items-center gap-1.5">
                  <Tag size={13} className="text-gold-dark" /> Have a Privilege Code?
                </p>
                {appliedCoupon ? (
                  <div className="flex items-center justify-between bg-emerald-50 border border-emerald-200 px-3.5 py-2.5 text-xs">
                    <div>
                      <p className="font-semibold text-emerald-800">{appliedCoupon.code} Applied</p>
                      <p className="text-emerald-700">Saving {formatINR(discountAmount)}</p>
                    </div>
                    <button
                      type="button"
                      onClick={removeCoupon}
                      className="text-emerald-800 hover:text-rose-700"
                      aria-label="Remove coupon"
                    >
                      <X size={15} />
                    </button>
                  </div>
                ) : (
                  <form onSubmit={handleApplyCoupon} className="flex gap-2">
                    <input
                      type="text"
                      value={couponInput}
                      onChange={(e) => setCouponInput(e.target.value.toUpperCase())}
                      placeholder="ROYAL10"
                      className="flex-1 min-w-0 border border-sand px-3 py-2 text-sm uppercase focus:border-gold focus:outline-none"
                    />
                    <button
                      type="submit"
                      disabled={applying}
                      className="shrink-0 bg-obsidian hover:bg-maroon text-ivory px-4 py-2 text-xs uppercase tracking-wider"
                    >
                      {applying ? '...' : 'Apply'}
                    </button>
                  </form>
                )}

                {coupons.length > 0 && !appliedCoupon && (
                  <div className="mt-3 space-y-2">
                    {coupons.slice(0, 3).map((c) => (
                      <button
                        key={c.id}
                        type="button"
                        onClick={() => applyCoupon(c.code)}
                        className="w-full text-left border border-dashed border-gold/60 bg-beige/40 hover:bg-beige px-3 py-2 text-[11px] transition-colors"
                      >
                        <span className="font-semibold text-maroon">{c.code}</span>
                        <span className="text-taupe block">{c.description}</span>
                      </button>
                    ))}
                  </div>
                )}
              </div>

              <div className="space-y-2.5 text-sm pt-2 border-t border-sand">
                <div className="flex justify-between text-taupe">
                  <span>Subtotal</span>
                  <span className="text-obsidian">{formatINR(subtotal)}</span>
                </div>
                {discountAmount > 0 && (
                  <div className="flex justify-between text-emerald-700">
                    <span>Coupon Discount</span>
                    <span>-{formatINR(discountAmount)}</span>
                  </div>
                )}
                <div className="flex justify-between text-taupe">
                  <span>Insured Delivery</span>
                  <span className="text-obsidian">
                    {shippingAmount === 0 ? 'Complimentary' : formatINR(shippingAmount)}
                  </span>
                </div>
                <div className="flex justify-between text-lg font-semibold text-obsidian pt-3 border-t border-sand">
                  <span>Total Payable</span>
                  <span>{formatINR(totalAmount)}</span>
                </div>
                <p className="text-[11px] text-taupe">Inclusive of 3% GST &amp; hallmark certificate.</p>
              </div>

              <Link
                to="/checkout"
                className="w-full bg-obsidian hover:bg-maroon text-ivory py-4 text-xs uppercase tracking-[0.22em] font-semibold flex items-center justify-center gap-2 transition-colors"
              >
                <span>Proceed to Checkout</span>
                <ArrowRight size={14} />
              </Link>

              <p className="text-[11px] text-taupe flex items-center justify-center gap-1.5 pt-1">
                <ShieldCheck size={14} className="text-gold-dark" />
                100% Secure Checkout • Fully Insured Transit
              </p>
            </div>
          </aside>
        </div>
      </div>
    </div>
  );
}
