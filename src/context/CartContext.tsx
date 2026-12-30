import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { toast } from 'sonner';
import { supabase, isSupabaseConfigured } from '../lib/supabase';
import { calculateUnitPrice } from '../lib/format';
import { trackEvent } from '../lib/analytics';
import { validateCouponRPC } from '../services/api';
import type { CartItem, Product } from '../types';
import { useAuth } from './AuthContext';
import { useStoreSettings } from './StoreSettingsContext';

const STORAGE_KEY = 'samruddhi_cart_v1';
const COUPON_KEY = 'samruddhi_coupon_v1';

interface AppliedCoupon {
  code: string;
  discount_amount: number;
  description: string;
}

interface CartContextValue {
  items: CartItem[];
  itemCount: number;
  subtotal: number;
  discountAmount: number;
  shippingAmount: number;
  totalAmount: number;
  appliedCoupon: AppliedCoupon | null;
  isCartOpen: boolean;
  setIsCartOpen: (open: boolean) => void;
  addToCart: (product: Product, quantity?: number, purity?: string, size?: string, openDrawer?: boolean) => void;
  updateQuantity: (itemId: string, quantity: number) => void;
  removeFromCart: (itemId: string) => void;
  clearCart: () => void;
  applyCoupon: (code: string) => Promise<{ valid: boolean; message: string }>;
  removeCoupon: () => void;
}

const CartContext = createContext<CartContextValue | undefined>(undefined);

function loadLocalCart(): CartItem[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

export function CartProvider({ children }: { children: ReactNode }) {
  const { user } = useAuth();
  const { settings } = useStoreSettings();
  const [items, setItems] = useState<CartItem[]>(loadLocalCart);
  const [isCartOpen, setIsCartOpen] = useState(false);
  const [appliedCoupon, setAppliedCoupon] = useState<AppliedCoupon | null>(() => {
    try {
      const raw = localStorage.getItem(COUPON_KEY);
      return raw ? JSON.parse(raw) : null;
    } catch {
      return null;
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
    } catch {
      // ignore storage errors
    }
  }, [items]);

  useEffect(() => {
    try {
      if (appliedCoupon) localStorage.setItem(COUPON_KEY, JSON.stringify(appliedCoupon));
      else localStorage.removeItem(COUPON_KEY);
    } catch {
      // ignore
    }
  }, [appliedCoupon]);

  const syncCartItemToDB = useCallback(
    async (item: CartItem) => {
      if (!user || !isSupabaseConfigured) return;
      await supabase.from('cart').upsert(
        {
          user_id: user.id,
          product_id: item.product_id,
          quantity: item.quantity,
          selected_purity: item.selected_purity,
          selected_size: item.selected_size,
        },
        { onConflict: 'user_id,product_id,selected_purity,selected_size' }
      );
    },
    [user]
  );

  // Merge local cart into Supabase cart when user logs in
  useEffect(() => {
    if (!user || !isSupabaseConfigured) return;
    let cancelled = false;
    (async () => {
      const { data, error } = await supabase
        .from('cart')
        .select('*, products(*, product_images(*), inventory(*))')
        .eq('user_id', user.id);
      if (cancelled || error) return;

      const remoteItems: CartItem[] = (data || [])
        .filter((row: any) => row.products)
        .map((row: any) => {
          const prod = row.products as Product;
          const purity = row.selected_purity || prod.default_purity || '22K';
          const { price } = calculateUnitPrice(prod, purity);
          return {
            id: `${prod.id}__${purity}__${row.selected_size || 'Standard'}`,
            product_id: prod.id,
            product: prod,
            quantity: Number(row.quantity),
            selected_purity: purity,
            selected_size: row.selected_size || 'Standard',
            unit_price: price,
          };
        });

      const localItems = loadLocalCart();
      if (localItems.length === 0 && remoteItems.length > 0) {
        setItems(remoteItems);
      } else if (localItems.length > 0) {
        const mergedMap = new Map<string, CartItem>();
        remoteItems.forEach((ri) => mergedMap.set(ri.id, ri));
        localItems.forEach((li) => {
          const existing = mergedMap.get(li.id);
          if (existing) {
            mergedMap.set(li.id, { ...li, quantity: Math.max(li.quantity, existing.quantity) });
          } else {
            mergedMap.set(li.id, li);
          }
        });
        const merged = Array.from(mergedMap.values());
        setItems(merged);
        for (const item of merged) {
          await syncCartItemToDB(item);
        }
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [user, syncCartItemToDB]);

  const itemCount = useMemo(() => items.reduce((acc, i) => acc + i.quantity, 0), [items]);
  const subtotal = useMemo(() => items.reduce((acc, i) => acc + i.unit_price * i.quantity, 0), [items]);

  // Revalidate coupon whenever subtotal changes
  useEffect(() => {
    if (!appliedCoupon || subtotal === 0) {
      if (subtotal === 0 && appliedCoupon) setAppliedCoupon(null);
      return;
    }
    let active = true;
    validateCouponRPC(appliedCoupon.code, subtotal).then((res) => {
      if (!active) return;
      if (res.valid && res.discount_amount !== undefined) {
        if (res.discount_amount !== appliedCoupon.discount_amount) {
          setAppliedCoupon({
            code: res.code || appliedCoupon.code,
            discount_amount: res.discount_amount,
            description: res.description || appliedCoupon.description,
          });
        }
      } else {
        setAppliedCoupon(null);
      }
    });
    return () => {
      active = false;
    };
  }, [subtotal]); // eslint-disable-line react-hooks/exhaustive-deps

  const discountAmount = appliedCoupon ? Math.min(appliedCoupon.discount_amount, subtotal) : 0;
  const shippingAmount =
    subtotal === 0
      ? 0
      : subtotal >= settings.free_shipping_threshold
        ? 0
        : settings.shipping_charge;
  const totalAmount = Math.max(0, subtotal - discountAmount + shippingAmount);

  const addToCart = (
    product: Product,
    quantity = 1,
    purity?: string,
    size?: string,
    openDrawer = true
  ) => {
    const selectedPurity = purity || product.default_purity || '22K';
    const selectedSize = size || product.sizes?.[0] || 'Standard';
    const maxStock = product.inventory?.stock_quantity ?? 99;
    if (maxStock <= 0) {
      toast.error('This piece is currently out of stock.');
      return;
    }
    const { price } = calculateUnitPrice(product, selectedPurity);
    const id = `${product.id}__${selectedPurity}__${selectedSize}`;

    setItems((prev) => {
      const existing = prev.find((i) => i.id === id);
      let updatedItem: CartItem;
      let next: CartItem[];
      if (existing) {
        const nextQty = Math.min(existing.quantity + quantity, maxStock);
        updatedItem = { ...existing, quantity: nextQty, unit_price: price };
        next = prev.map((i) => (i.id === id ? updatedItem : i));
      } else {
        updatedItem = {
          id,
          product_id: product.id,
          product,
          quantity: Math.min(quantity, maxStock),
          selected_purity: selectedPurity,
          selected_size: selectedSize,
          unit_price: price,
        };
        next = [...prev, updatedItem];
      }
      syncCartItemToDB(updatedItem);
      return next;
    });

    trackEvent('add_to_cart', {
      currency: 'INR',
      value: price * quantity,
      items: [{ item_id: product.sku, item_name: product.name, price, quantity }],
    });
    toast.success(`${product.name} added to your bag`);
    if (openDrawer) setIsCartOpen(true);
  };

  const updateQuantity = (itemId: string, quantity: number) => {
    if (quantity <= 0) {
      removeFromCart(itemId);
      return;
    }
    setItems((prev) =>
      prev.map((item) => {
        if (item.id !== itemId) return item;
        const maxStock = item.product.inventory?.stock_quantity ?? 99;
        const updated = { ...item, quantity: Math.min(quantity, maxStock) };
        syncCartItemToDB(updated);
        return updated;
      })
    );
  };

  const removeFromCart = (itemId: string) => {
    const target = items.find((i) => i.id === itemId);
    setItems((prev) => prev.filter((i) => i.id !== itemId));
    if (target && user && isSupabaseConfigured) {
      supabase
        .from('cart')
        .delete()
        .eq('user_id', user.id)
        .eq('product_id', target.product_id)
        .eq('selected_purity', target.selected_purity)
        .eq('selected_size', target.selected_size)
        .then();
    }
  };

  const clearCart = () => {
    setItems([]);
    setAppliedCoupon(null);
    if (user && isSupabaseConfigured) {
      supabase.from('cart').delete().eq('user_id', user.id).then();
    }
  };

  const applyCoupon = async (code: string) => {
    const res = await validateCouponRPC(code, subtotal);
    if (res.valid && res.discount_amount !== undefined) {
      setAppliedCoupon({
        code: res.code || code.toUpperCase(),
        discount_amount: res.discount_amount,
        description: res.description || '',
      });
      toast.success(res.message);
      return { valid: true, message: res.message };
    }
    toast.error(res.message);
    return { valid: false, message: res.message };
  };

  const removeCoupon = () => {
    setAppliedCoupon(null);
    toast.info('Coupon removed');
  };

  return (
    <CartContext.Provider
      value={{
        items,
        itemCount,
        subtotal,
        discountAmount,
        shippingAmount,
        totalAmount,
        appliedCoupon,
        isCartOpen,
        setIsCartOpen,
        addToCart,
        updateQuantity,
        removeFromCart,
        clearCart,
        applyCoupon,
        removeCoupon,
      }}
    >
      {children}
    </CartContext.Provider>
  );
}

export function useCart() {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error('useCart must be used inside CartProvider');
  return ctx;
}
