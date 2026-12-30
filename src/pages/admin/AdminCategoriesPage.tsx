import { useEffect, useState } from 'react';
import { Plus, Trash2, Upload } from 'lucide-react';
import { toast } from 'sonner';
import { supabase } from '../../lib/supabase';
import { fetchCategories, fetchCollections, uploadProductImage } from '../../services/api';
import { useStoreSettings } from '../../context/StoreSettingsContext';
import { slugify } from '../../lib/format';
import type { Category, Collection } from '../../types';
import { usePageMeta } from '../../hooks/usePageMeta';

export function AdminCategoriesPage() {
  usePageMeta({ title: 'Categories & Collections' });
  const { refreshStoreData } = useStoreSettings();

  const [tab, setTab] = useState<'categories' | 'collections'>('categories');
  const [categories, setCategories] = useState<Category[]>([]);
  const [collections, setCollections] = useState<Collection[]>([]);

  const [name, setName] = useState('');
  const [tagline, setTagline] = useState('');
  const [description, setDescription] = useState('');
  const [imageUrl, setImageUrl] = useState('');
  const [uploading, setUploading] = useState(false);

  const load = async () => {
    const [c, col] = await Promise.all([fetchCategories(true), fetchCollections(true)]);
    setCategories(c);
    setCollections(col);
  };

  useEffect(() => {
    load();
  }, []);

  const handleUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    const { url, error } = await uploadProductImage(file, tab);
    setUploading(false);
    if (error || !url) toast.error(error || 'Upload failed');
    else setImageUrl(url);
  };

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    const table = tab;
    const payload: Record<string, unknown> = {
      name: name.trim(),
      slug: slugify(name),
      description: description.trim() || null,
      image_url: imageUrl.trim() || '/images/cat-bridal.jpg',
      is_active: true,
      sort_order: (tab === 'categories' ? categories.length : collections.length) + 1,
    };
    if (tab === 'collections') payload.tagline = tagline.trim() || null;

    const { error } = await supabase.from(table).insert(payload);
    if (error) toast.error(error.message);
    else {
      toast.success(`${tab === 'categories' ? 'Category' : 'Collection'} created!`);
      setName('');
      setTagline('');
      setDescription('');
      setImageUrl('');
      await load();
      refreshStoreData();
    }
  };

  const handleDelete = async (id: string, table: 'categories' | 'collections') => {
    if (!window.confirm('Delete this entry?')) return;
    const { error } = await supabase.from(table).delete().eq('id', id);
    if (error) toast.error(error.message);
    else {
      toast.success('Deleted');
      await load();
      refreshStoreData();
    }
  };

  const toggleActive = async (id: string, current: boolean, table: 'categories' | 'collections') => {
    await supabase.from(table).update({ is_active: !current }).eq('id', id);
    await load();
    refreshStoreData();
  };

  const list = tab === 'categories' ? categories : collections;

  return (
    <div className="space-y-6">
      <div>
        <p className="text-[11px] uppercase tracking-[0.25em] text-gold-dark">Structure</p>
        <h1 className="font-serif text-4xl text-obsidian">Categories &amp; Collections</h1>
      </div>

      <div className="flex gap-2 border-b border-sand">
        {(['categories', 'collections'] as const).map((t) => (
          <button
            key={t}
            type="button"
            onClick={() => setTab(t)}
            className={`px-6 py-3 text-xs uppercase tracking-[0.18em] border-b-2 transition-colors ${
              tab === t ? 'border-maroon text-maroon font-semibold' : 'border-transparent text-taupe'
            }`}
          >
            {t} ({t === 'categories' ? categories.length : collections.length})
          </button>
        ))}
      </div>

      <form onSubmit={handleAdd} className="bg-white border border-sand p-6 grid grid-cols-1 md:grid-cols-12 gap-4 items-end">
        <div className="md:col-span-3">
          <label className="text-[11px] uppercase tracking-wider block mb-1">Name *</label>
          <input required value={name} onChange={(e) => setName(e.target.value)} className="w-full border border-sand px-3 py-2 text-sm" />
        </div>
        {tab === 'collections' && (
          <div className="md:col-span-3">
            <label className="text-[11px] uppercase tracking-wider block mb-1">Tagline</label>
            <input value={tagline} onChange={(e) => setTagline(e.target.value)} className="w-full border border-sand px-3 py-2 text-sm" />
          </div>
        )}
        <div className={tab === 'collections' ? 'md:col-span-4' : 'md:col-span-5'}>
          <label className="text-[11px] uppercase tracking-wider block mb-1">Description</label>
          <input value={description} onChange={(e) => setDescription(e.target.value)} className="w-full border border-sand px-3 py-2 text-sm" />
        </div>
        <div className="md:col-span-2 flex gap-2">
          <label className="cursor-pointer bg-beige border border-sand px-3 py-2 text-xs flex items-center gap-1" title="Upload image">
            <Upload size={14} /> {uploading ? '...' : 'Img'}
            <input type="file" accept="image/*" onChange={handleUpload} className="hidden" />
          </label>
          <button type="submit" className="flex-1 bg-obsidian hover:bg-maroon text-ivory px-4 py-2 text-xs uppercase tracking-wider inline-flex items-center justify-center gap-1">
            <Plus size={14} /> Add
          </button>
        </div>
      </form>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
        {list.map((item: any) => (
          <div key={item.id} className="bg-white border border-sand overflow-hidden flex flex-col">
            <img src={item.image_url || '/images/cat-bridal.jpg'} alt={item.name} className="aspect-square object-cover bg-beige" />
            <div className="p-4 flex-1 flex flex-col">
              <h3 className="font-serif text-2xl text-obsidian">{item.name}</h3>
              {item.tagline && <p className="text-[11px] uppercase tracking-wider text-gold-dark">{item.tagline}</p>}
              <p className="text-xs text-taupe mt-1 mb-4 line-clamp-2 flex-1">{item.description}</p>
              <div className="flex items-center justify-between pt-3 border-t border-sand/60">
                <button
                  type="button"
                  onClick={() => toggleActive(item.id, item.is_active, tab)}
                  className={`text-[10px] uppercase px-2.5 py-1 border ${item.is_active ? 'bg-emerald-50 text-emerald-800 border-emerald-200' : 'bg-rose-50 text-rose-800 border-rose-200'}`}
                >
                  {item.is_active ? 'Active' : 'Hidden'}
                </button>
                <button type="button" onClick={() => handleDelete(item.id, tab)} className="text-rose-700 p-1">
                  <Trash2 size={14} />
                </button>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
