import { useEffect, useState } from 'react';
import { Trash2, Star, Check } from 'lucide-react';
import { toast } from 'sonner';
import { supabase } from '../../lib/supabase';
import { fetchAllReviewsAdmin } from '../../services/api';
import { formatDate } from '../../lib/format';
import type { Review } from '../../types';
import { StarRating } from '../../components/StarRating';
import { usePageMeta } from '../../hooks/usePageMeta';

export function AdminReviewsPage() {
  usePageMeta({ title: 'Customer Reviews' });
  const [reviews, setReviews] = useState<Review[]>([]);

  const load = async () => setReviews(await fetchAllReviewsAdmin());
  useEffect(() => {
    load();
  }, []);

  const toggleField = async (id: string, field: 'is_approved' | 'is_featured', val: boolean) => {
    await supabase.from('reviews').update({ [field]: !val }).eq('id', id);
    toast.success('Review updated');
    load();
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm('Delete this review?')) return;
    await supabase.from('reviews').delete().eq('id', id);
    toast.success('Review deleted');
    load();
  };

  return (
    <div className="space-y-6">
      <div>
        <p className="text-[11px] uppercase tracking-[0.25em] text-gold-dark">Moderation</p>
        <h1 className="font-serif text-4xl text-obsidian">Customer Reviews ({reviews.length})</h1>
      </div>

      <div className="space-y-4">
        {reviews.map((r) => (
          <div key={r.id} className="bg-white border border-sand p-6 flex flex-col sm:flex-row justify-between gap-4">
            <div className="space-y-2 flex-1">
              <div className="flex flex-wrap items-center gap-3">
                <StarRating rating={r.rating} size={13} />
                <span className="font-semibold text-obsidian text-sm">{r.reviewer_name}</span>
                <span className="text-xs text-taupe">{r.reviewer_location} • {formatDate(r.created_at)}</span>
                {r.products?.name && (
                  <span className="text-[11px] bg-beige px-2 py-0.5 text-gold-dark">{r.products.name}</span>
                )}
              </div>
              {r.title && <h3 className="font-serif text-xl text-obsidian">{r.title}</h3>}
              <p className="text-sm text-charcoal">{r.comment}</p>
            </div>
            <div className="flex sm:flex-col items-center sm:items-end justify-start gap-2 shrink-0">
              <button
                type="button"
                onClick={() => toggleField(r.id, 'is_approved', r.is_approved)}
                className={`text-[10px] uppercase px-3 py-1 border inline-flex items-center gap-1 ${r.is_approved ? 'bg-emerald-50 text-emerald-800 border-emerald-200' : 'bg-amber-50 text-amber-800 border-amber-200'}`}
              >
                <Check size={11} /> {r.is_approved ? 'Approved' : 'Pending'}
              </button>
              <button
                type="button"
                onClick={() => toggleField(r.id, 'is_featured', r.is_featured)}
                className={`text-[10px] uppercase px-3 py-1 border inline-flex items-center gap-1 ${r.is_featured ? 'bg-gold/20 text-obsidian border-gold' : 'bg-white text-taupe border-sand'}`}
              >
                <Star size={11} className={r.is_featured ? 'fill-gold text-gold' : ''} /> Homepage
              </button>
              <button type="button" onClick={() => handleDelete(r.id)} className="text-rose-700 p-1">
                <Trash2 size={14} />
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
