import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react';
import { toast } from 'sonner';
import { supabase, isSupabaseConfigured } from '../lib/supabase';
import { useAuth } from './AuthContext';

const STORAGE_KEY = 'samruddhi_wishlist_v1';

interface WishlistContextValue {
  wishlistIds: string[];
  isWishlisted: (productId: string) => boolean;
  toggleWishlist: (productId: string, productName?: string) => void;
  wishlistCount: number;
}

const WishlistContext = createContext<WishlistContextValue | undefined>(undefined);

function loadLocal(): string[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

export function WishlistProvider({ children }: { children: ReactNode }) {
  const { user } = useAuth();
  const [wishlistIds, setWishlistIds] = useState<string[]>(loadLocal);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(wishlistIds));
    } catch {
      // ignore
    }
  }, [wishlistIds]);

  useEffect(() => {
    if (!user || !isSupabaseConfigured) return;
    let cancelled = false;
    (async () => {
      const { data, error } = await supabase
        .from('wishlist')
        .select('product_id')
        .eq('user_id', user.id);
      if (cancelled || error) return;
      const remoteIds = (data || []).map((r) => r.product_id as string);
      const localIds = loadLocal();
      const merged = Array.from(new Set([...remoteIds, ...localIds]));
      setWishlistIds(merged);
      const toInsert = localIds.filter((id) => !remoteIds.includes(id));
      if (toInsert.length > 0) {
        await supabase
          .from('wishlist')
          .upsert(toInsert.map((product_id) => ({ user_id: user.id, product_id })), {
            onConflict: 'user_id,product_id',
          });
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [user]);

  const isWishlisted = useCallback((productId: string) => wishlistIds.includes(productId), [wishlistIds]);

  const toggleWishlist = useCallback(
    (productId: string, productName?: string) => {
      const exists = wishlistIds.includes(productId);
      setWishlistIds((prev) =>
        exists ? prev.filter((id) => id !== productId) : [...prev, productId]
      );
      if (user && isSupabaseConfigured) {
        if (exists) {
          supabase
            .from('wishlist')
            .delete()
            .eq('user_id', user.id)
            .eq('product_id', productId)
            .then();
        } else {
          supabase
            .from('wishlist')
            .upsert({ user_id: user.id, product_id: productId }, { onConflict: 'user_id,product_id' })
            .then();
        }
      }
      if (exists) {
        toast.info(productName ? `${productName} removed from wishlist` : 'Removed from wishlist');
      } else {
        toast.success(productName ? `${productName} saved to wishlist` : 'Saved to wishlist');
      }
    },
    [wishlistIds, user]
  );

  return (
    <WishlistContext.Provider
      value={{
        wishlistIds,
        isWishlisted,
        toggleWishlist,
        wishlistCount: wishlistIds.length,
      }}
    >
      {children}
    </WishlistContext.Provider>
  );
}

export function useWishlist() {
  const ctx = useContext(WishlistContext);
  if (!ctx) throw new Error('useWishlist must be used inside WishlistProvider');
  return ctx;
}
