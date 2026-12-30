import { useEffect, useState } from 'react';
import { AlertTriangle, Check, Minus, Plus, Search } from 'lucide-react';
import { toast } from 'sonner';
import { supabase } from '../../lib/supabase';
import { fetchProducts } from '../../services/api';
import { getPrimaryImage, getStockQuantity } from '../../lib/format';
import type { Product } from '../../types';
import { usePageMeta } from '../../hooks/usePageMeta';

export function AdminInventoryPage() {
  usePageMeta({ title: 'Inventory Management' });

  const [products, setProducts] = useState<Product[]>([]);
  const [search, setSearch] = useState('');
  const [lowOnly, setLowOnly] = useState(false);

  const load = async () => {
    const data = await fetchProducts(true);
    setProducts(data);
  };

  useEffect(() => {
    load();
  }, []);

  const updateStock = async (productId: string, nextQty: number) => {
    const qty = Math.max(0, nextQty);
    const { error } = await supabase
      .from('inventory')
      .upsert({ product_id: productId, stock_quantity: qty }, { onConflict: 'product_id' });
    if (error) toast.error(error.message);
    else {
      setProducts((prev) =>
        prev.map((p) =>
          p.id === productId
            ? { ...p, inventory: { ...(p.inventory || { product_id: p.id, low_stock_threshold: 3 }), stock_quantity: qty } }
            : p
        )
      );
      toast.success('Stock updated');
    }
  };

  const filtered = products.filter((p) => {
    const matchesSearch =
      p.name.toLowerCase().includes(search.toLowerCase()) ||
      p.sku.toLowerCase().includes(search.toLowerCase());
    const isLow = getStockQuantity(p) <= (p.inventory?.low_stock_threshold ?? 3);
    return matchesSearch && (!lowOnly || isLow);
  });

  return (
    <div className="space-y-6">
      <div>
        <p className="text-[11px] uppercase tracking-[0.25em] text-gold-dark">Vault Control</p>
        <h1 className="font-serif text-4xl text-obsidian">Inventory &amp; Stock</h1>
      </div>

      <div className="bg-white border border-sand p-4 flex flex-wrap items-center justify-between gap-4">
        <div className="relative w-full max-w-sm">
          <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-taupe" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search SKU or product..."
            className="w-full pl-9 pr-4 py-2 text-sm border border-sand focus:border-gold focus:outline-none"
          />
        </div>
        <label className="inline-flex items-center gap-2 text-xs uppercase tracking-wider cursor-pointer">
          <input
            type="checkbox"
            checked={lowOnly}
            onChange={(e) => setLowOnly(e.target.checked)}
            className="accent-maroon"
          />
          Low Stock Only
        </label>
      </div>

      {/* Mobile Card List */}
      <div className="md:hidden space-y-3">
        {filtered.map((p) => {
          const qty = getStockQuantity(p);
          const threshold = p.inventory?.low_stock_threshold ?? 3;
          const isOut = qty === 0;
          const isLow = qty > 0 && qty <= threshold;
          return (
            <div key={p.id} className="bg-white border border-sand p-3.5 flex items-center gap-3">
              <img src={getPrimaryImage(p)} alt="" className="w-14 h-14 object-cover border border-sand shrink-0" />
              <div className="flex-1 min-w-0 space-y-1.5">
                <p className="font-medium text-sm text-obsidian truncate">{p.name}</p>
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <p className="text-[11px] text-taupe">{p.sku}</p>
                    {isOut ? (
                      <span className="text-[10px] text-rose-700 font-semibold">Out of Stock</span>
                    ) : isLow ? (
                      <span className="text-[10px] text-amber-800 font-semibold inline-flex items-center gap-1">
                        <AlertTriangle size={11} /> Low Stock
                      </span>
                    ) : (
                      <span className="text-[10px] text-emerald-700 font-semibold inline-flex items-center gap-1">
                        <Check size={11} /> Healthy
                      </span>
                    )}
                  </div>
                  <div className="inline-flex items-center border border-sand shrink-0">
                    <button
                      type="button"
                      onClick={() => updateStock(p.id, qty - 1)}
                      className="w-9 h-9 flex items-center justify-center hover:bg-beige"
                    >
                      <Minus size={13} />
                    </button>
                    <span className="w-10 text-center text-sm font-semibold">{qty}</span>
                    <button
                      type="button"
                      onClick={() => updateStock(p.id, qty + 1)}
                      className="w-9 h-9 flex items-center justify-center hover:bg-beige"
                    >
                      <Plus size={13} />
                    </button>
                  </div>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      <div className="hidden md:block bg-white border border-sand overflow-x-auto">
        <table className="w-full text-sm min-w-[700px]">
          <thead className="bg-beige/70 text-left text-[11px] uppercase tracking-wider border-b border-sand">
            <tr>
              <th className="px-4 py-3">Product</th>
              <th className="px-4 py-3">SKU</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3">Threshold</th>
              <th className="px-4 py-3">Adjust Stock</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-sand/60">
            {filtered.map((p) => {
              const qty = getStockQuantity(p);
              const threshold = p.inventory?.low_stock_threshold ?? 3;
              const isOut = qty === 0;
              const isLow = qty > 0 && qty <= threshold;
              return (
                <tr key={p.id}>
                  <td className="px-4 py-3 flex items-center gap-3">
                    <img src={getPrimaryImage(p)} alt="" className="w-10 h-10 object-cover border border-sand" />
                    <span className="font-medium text-obsidian">{p.name}</span>
                  </td>
                  <td className="px-4 py-3 text-xs text-taupe">{p.sku}</td>
                  <td className="px-4 py-3">
                    {isOut ? (
                      <span className="inline-flex items-center gap-1 text-[11px] text-rose-700 font-semibold">
                        Out of Stock
                      </span>
                    ) : isLow ? (
                      <span className="inline-flex items-center gap-1 text-[11px] text-amber-800 font-semibold">
                        <AlertTriangle size={13} /> Low Stock
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 text-[11px] text-emerald-700 font-semibold">
                        <Check size={13} /> Healthy
                      </span>
                    )}
                  </td>
                  <td className="px-4 py-3 text-taupe">{threshold}</td>
                  <td className="px-4 py-3">
                    <div className="inline-flex items-center border border-sand">
                      <button
                        type="button"
                        onClick={() => updateStock(p.id, qty - 1)}
                        className="w-8 h-8 flex items-center justify-center hover:bg-beige"
                      >
                        <Minus size={13} />
                      </button>
                      <span className="w-12 text-center font-semibold">{qty}</span>
                      <button
                        type="button"
                        onClick={() => updateStock(p.id, qty + 1)}
                        className="w-8 h-8 flex items-center justify-center hover:bg-beige"
                      >
                        <Plus size={13} />
                      </button>
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
