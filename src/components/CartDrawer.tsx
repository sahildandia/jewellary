import { useEffect } from 'react';
import { Link } from 'react-router-dom';
import { X, Plus, Minus, Trash2, ShoppingBag, ShieldCheck, ArrowRight } from 'lucide-react';
import { useCart } from '../context/CartContext';
import { useStoreSettings } from '../context/StoreSettingsContext';
import { formatINR, getPrimaryImage } from '../lib/format';

export function CartDrawer() {
  const {
    items,
    itemCount,
    subtotal,
    discountAmount,
    appliedCoupon,
    isCartOpen,
    setIsCartOpen,
    updateQuantity,
    removeFromCart,
  } = useCart();
  const { settings } = useStoreSettings();

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setIsCartOpen(false);
    };
    if (isCartOpen) {
      window.addEventListener('keydown', onKey);
      document.body.style.overflow = 'hidden';
    }
    return () => {
      window.removeEventListener('keydown', onKey);
      document.body.style.overflow = '';
    };
  }, [isCartOpen, setIsCartOpen]);

  if (!isCartOpen) return null;

  const remainingForFree = Math.max(0, settings.free_shipping_threshold - subtotal);
  const progress = Math.min(100, (subtotal / Math.max(1, settings.free_shipping_threshold)) * 100);

  return (
    <div className="fixed inset-0 z-50 flex justify-end">
      <div
        className="absolute inset-0 bg-obsidian/55 backdrop-blur-xs transition-opacity"
        onClick={() => setIsCartOpen(false)}
      />
      <aside className="relative w-full max-w-md bg-ivory h-full shadow-2xl flex flex-col animate-in slide-in-from-right duration-300">
        {/* Header */}
        <div className="px-6 py-5 border-b border-sand flex items-center justify-between bg-ivory">
          <div>
            <h2 className="font-serif text-2xl text-obsidian tracking-wide">
              Shopping Bag <span className="text-gold-dark text-lg">({itemCount})</span>
            </h2>
            <p className="text-[11px] uppercase tracking-[0.16em] text-taupe">
              Complimentary Gift Packaging
            </p>
          </div>
          <button
            type="button"
            onClick={() => setIsCartOpen(false)}
            aria-label="Close shopping bag"
            className="w-9 h-9 rounded-full border border-sand hover:border-obsidian flex items-center justify-center transition-colors"
          >
            <X size={18} />
          </button>
        </div>

        {/* Free shipping progress */}
        {items.length > 0 && (
          <div className="px-6 py-3 bg-beige/70 border-b border-sand">
            <p className="text-xs text-charcoal mb-2 flex items-center gap-1.5">
              <ShieldCheck size={14} className="text-gold-dark shrink-0" />
              {remainingForFree === 0 ? (
                <span>You qualify for <strong>Complimentary Insured Delivery</strong>!</span>
              ) : (
                <span>
                  Add <strong>{formatINR(remainingForFree)}</strong> more for free insured delivery
                </span>
              )}
            </p>
            <div className="h-1 bg-sand rounded-full overflow-hidden">
              <div
                className="h-full bg-gold transition-all duration-500"
                style={{ width: `${progress}%` }}
              />
            </div>
          </div>
        )}

        {/* Body */}
        <div className="flex-1 overflow-y-auto px-6 py-4 space-y-4">
          {items.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-center py-12">
              <div className="w-16 h-16 rounded-full bg-beige flex items-center justify-center mb-4">
                <ShoppingBag size={26} className="text-gold-dark" />
              </div>
              <h3 className="font-serif text-2xl text-obsidian mb-2">Your bag is empty</h3>
              <p className="text-sm text-taupe max-w-xs mb-6">
                Explore our BIS 916 hallmarked gold, diamond, and bridal heirlooms.
              </p>
              <Link
                to="/shop"
                onClick={() => setIsCartOpen(false)}
                className="bg-obsidian text-ivory hover:bg-maroon px-7 py-3 text-xs uppercase tracking-[0.2em] transition-colors"
              >
                Explore Collection
              </Link>
            </div>
          ) : (
            items.map((item) => (
              <div
                key={item.id}
                className="flex gap-4 pb-4 border-b border-sand/70 last:border-b-0"
              >
                <Link
                  to={`/product/${item.product.slug}`}
                  onClick={() => setIsCartOpen(false)}
                  className="w-20 h-20 shrink-0 bg-beige overflow-hidden border border-sand"
                >
                  <img
                    src={getPrimaryImage(item.product)}
                    alt={item.product.name}
                    className="w-full h-full object-cover"
                  />
                </Link>
                <div className="flex-1 min-w-0">
                  <div className="flex justify-between gap-2">
                    <Link
                      to={`/product/${item.product.slug}`}
                      onClick={() => setIsCartOpen(false)}
                      className="font-serif text-base leading-tight text-obsidian hover:text-maroon line-clamp-2"
                    >
                      {item.product.name}
                    </Link>
                    <button
                      type="button"
                      onClick={() => removeFromCart(item.id)}
                      aria-label="Remove item"
                      className="text-taupe hover:text-maroon shrink-0 p-1"
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                  <p className="text-[11px] text-taupe mt-1">
                    {item.selected_purity} • Size: {item.selected_size}
                  </p>
                  <div className="flex items-center justify-between mt-3">
                    <div className="inline-flex items-center border border-sand bg-white">
                      <button
                        type="button"
                        onClick={() => updateQuantity(item.id, item.quantity - 1)}
                        className="w-7 h-7 flex items-center justify-center hover:bg-beige"
                        aria-label="Decrease quantity"
                      >
                        <Minus size={12} />
                      </button>
                      <span className="w-8 text-center text-xs font-medium">{item.quantity}</span>
                      <button
                        type="button"
                        onClick={() => updateQuantity(item.id, item.quantity + 1)}
                        className="w-7 h-7 flex items-center justify-center hover:bg-beige"
                        aria-label="Increase quantity"
                      >
                        <Plus size={12} />
                      </button>
                    </div>
                    <span className="text-sm font-semibold text-obsidian">
                      {formatINR(item.unit_price * item.quantity)}
                    </span>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>

        {/* Footer */}
        {items.length > 0 && (
          <div className="p-6 bg-white border-t border-sand space-y-4">
            <div className="space-y-1.5 text-sm">
              <div className="flex justify-between text-taupe">
                <span>Subtotal</span>
                <span className="text-obsidian font-medium">{formatINR(subtotal)}</span>
              </div>
              {appliedCoupon && discountAmount > 0 && (
                <div className="flex justify-between text-emerald-700 text-xs">
                  <span>Coupon ({appliedCoupon.code})</span>
                  <span>-{formatINR(discountAmount)}</span>
                </div>
              )}
              <div className="flex justify-between text-base font-semibold text-obsidian pt-2 border-t border-sand/60">
                <span>Estimated Total</span>
                <span>{formatINR(Math.max(0, subtotal - discountAmount))}</span>
              </div>
              <p className="text-[11px] text-taupe">
                Inclusive of all taxes. Shipping calculated at checkout.
              </p>
            </div>
            <div className="grid grid-cols-1 gap-2.5">
              <Link
                to="/checkout"
                onClick={() => setIsCartOpen(false)}
                className="w-full bg-obsidian hover:bg-maroon text-ivory py-3.5 text-xs uppercase tracking-[0.2em] flex items-center justify-center gap-2 transition-colors"
              >
                <span>Proceed to Checkout</span>
                <ArrowRight size={14} />
              </Link>
              <Link
                to="/cart"
                onClick={() => setIsCartOpen(false)}
                className="w-full border border-obsidian/30 hover:border-obsidian text-obsidian py-3 text-xs uppercase tracking-[0.2em] text-center transition-colors"
              >
                View Full Bag
              </Link>
            </div>
          </div>
        )}
      </aside>
    </div>
  );
}
