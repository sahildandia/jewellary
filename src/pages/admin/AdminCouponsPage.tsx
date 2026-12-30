import { useEffect, useState } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import { supabase } from '../../lib/supabase';
import { fetchAllCouponsAdmin } from '../../services/api';
import { formatINR } from '../../lib/format';
import type { Coupon, DiscountType } from '../../types';
import { usePageMeta } from '../../hooks/usePageMeta';

export function AdminCouponsPage() {
  usePageMeta({ title: 'Coupons & Offers' });

  const [coupons, setCoupons] = useState<Coupon[]>([]);
  const [code, setCode] = useState('');
  const [description, setDescription] = useState('');
  const [discountType, setDiscountType] = useState<DiscountType>('percentage');
  const [discountValue, setDiscountValue] = useState('10');
  const [minOrder, setMinOrder] = useState('10000');
  const [maxDiscount, setMaxDiscount] = useState('');

  const load = async () => {
    setCoupons(await fetchAllCouponsAdmin());
  };

  useEffect(() => {
    load();
  }, []);

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    const { error } = await supabase.from('coupons').insert({
      code: code.trim().toUpperCase(),
      description: description.trim() || null,
      discount_type: discountType,
      discount_value: Number(discountValue) || 0,
      min_order_amount: Number(minOrder) || 0,
      max_discount: maxDiscount ? Number(maxDiscount) : null,
      is_active: true,
    });
    if (error) toast.error(error.message);
    else {
      toast.success('Coupon created!');
      setCode('');
      setDescription('');
      setMaxDiscount('');
      load();
    }
  };

  const toggleActive = async (c: Coupon) => {
    await supabase.from('coupons').update({ is_active: !c.is_active }).eq('id', c.id);
    load();
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm('Delete this coupon?')) return;
    await supabase.from('coupons').delete().eq('id', id);
    toast.success('Coupon removed');
    load();
  };

  return (
    <div className="space-y-6">
      <div>
        <p className="text-[11px] uppercase tracking-[0.25em] text-gold-dark">Promotions</p>
        <h1 className="font-serif text-4xl text-obsidian">Coupons &amp; Offers</h1>
      </div>

      <form onSubmit={handleAdd} className="bg-white border border-sand p-6 space-y-4">
        <h2 className="font-serif text-2xl">Create New Coupon</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3">
          <input required value={code} onChange={(e) => setCode(e.target.value.toUpperCase())} placeholder="CODE (e.g. DIWALI20)" className="border border-sand px-3 py-2 text-sm uppercase" />
          <select value={discountType} onChange={(e) => setDiscountType(e.target.value as DiscountType)} className="border border-sand px-3 py-2 text-sm bg-white">
            <option value="percentage">Percentage (%)</option>
            <option value="fixed">Fixed Amount (₹)</option>
          </select>
          <input required type="number" value={discountValue} onChange={(e) => setDiscountValue(e.target.value)} placeholder="Value" className="border border-sand px-3 py-2 text-sm" />
          <input type="number" value={minOrder} onChange={(e) => setMinOrder(e.target.value)} placeholder="Min Order ₹" className="border border-sand px-3 py-2 text-sm" />
          <input type="number" value={maxDiscount} onChange={(e) => setMaxDiscount(e.target.value)} placeholder="Max Cap ₹" className="border border-sand px-3 py-2 text-sm" />
          <button type="submit" className="bg-obsidian hover:bg-maroon text-ivory px-4 py-2 text-xs uppercase tracking-wider inline-flex items-center justify-center gap-1">
            <Plus size={14} /> Add
          </button>
        </div>
        <input value={description} onChange={(e) => setDescription(e.target.value)} placeholder="Description shown to shoppers..." className="w-full border border-sand px-3 py-2 text-sm" />
      </form>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
        {coupons.map((c) => (
          <div key={c.id} className="bg-white border border-sand p-6 space-y-3">
            <div className="flex items-start justify-between">
              <span className="font-semibold tracking-[0.18em] text-maroon bg-beige border border-dashed border-gold px-3 py-1 text-sm">
                {c.code}
              </span>
              <button type="button" onClick={() => handleDelete(c.id)} className="text-taupe hover:text-rose-700">
                <Trash2 size={15} />
              </button>
            </div>
            <p className="text-lg font-serif text-obsidian">
              {c.discount_type === 'percentage' ? `${c.discount_value}% Off` : `${formatINR(c.discount_value)} Flat Off`}
            </p>
            <p className="text-xs text-taupe">{c.description}</p>
            <p className="text-[11px] text-charcoal">
              Min Order: {formatINR(c.min_order_amount)} • Used: {c.used_count}
            </p>
            <button
              type="button"
              onClick={() => toggleActive(c)}
              className={`text-[10px] uppercase tracking-wider px-3 py-1 border ${c.is_active ? 'bg-emerald-50 text-emerald-800 border-emerald-200' : 'bg-rose-50 text-rose-800 border-rose-200'}`}
            >
              {c.is_active ? 'Active' : 'Disabled'}
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}
