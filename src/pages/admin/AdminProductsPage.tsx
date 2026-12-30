import { useEffect, useState } from 'react';
import { Pencil, Plus, Search, Trash2, Upload, X, Star } from 'lucide-react';
import { toast } from 'sonner';
import { supabase } from '../../lib/supabase';
import {
  fetchCategories,
  fetchCollections,
  fetchProducts,
  uploadProductImage,
} from '../../services/api';
import { formatINR, getPrimaryImage, getStockQuantity, slugify } from '../../lib/format';
import type { Category, Collection, Product } from '../../types';
import { usePageMeta } from '../../hooks/usePageMeta';

const PURITY_ALL = ['14K', '18K', '22K', '24K'];

interface ProductFormState {
  id?: string;
  name: string;
  slug: string;
  sku: string;
  category_id: string;
  collection_id: string;
  short_description: string;
  description: string;
  base_price: string;
  discount_price: string;
  making_charges: string;
  material: string;
  metal: string;
  default_purity: string;
  purity_options: string[];
  weight_grams: string;
  gemstone: string;
  occasion: string;
  sizes: string;
  stock_quantity: string;
  low_stock_threshold: string;
  is_featured: boolean;
  is_best_seller: boolean;
  is_new_arrival: boolean;
  is_active: boolean;
  images: Array<{ id?: string; image_url: string; is_primary: boolean }>;
}

const EMPTY_FORM: ProductFormState = {
  name: '',
  slug: '',
  sku: '',
  category_id: '',
  collection_id: '',
  short_description: '',
  description: '',
  base_price: '',
  discount_price: '',
  making_charges: '0',
  material: 'Gold & Diamond',
  metal: 'Yellow Gold',
  default_purity: '22K',
  purity_options: ['18K', '22K'],
  weight_grams: '5',
  gemstone: 'Diamond',
  occasion: 'Festive',
  sizes: 'Standard',
  stock_quantity: '10',
  low_stock_threshold: '3',
  is_featured: false,
  is_best_seller: false,
  is_new_arrival: true,
  is_active: true,
  images: [],
};

export function AdminProductsPage() {
  usePageMeta({ title: 'Manage Products' });

  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [collections, setCollections] = useState<Collection[]>([]);
  const [search, setSearch] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState<ProductFormState>(EMPTY_FORM);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);

  const loadAll = async () => {
    const [p, c, col] = await Promise.all([
      fetchProducts(true),
      fetchCategories(true),
      fetchCollections(true),
    ]);
    setProducts(p);
    setCategories(c);
    setCollections(col);
  };

  useEffect(() => {
    loadAll();
  }, []);

  const openNew = () => {
    setForm({
      ...EMPTY_FORM,
      category_id: categories[0]?.id || '',
      collection_id: collections[0]?.id || '',
    });
    setModalOpen(true);
  };

  const openEdit = (p: Product) => {
    setForm({
      id: p.id,
      name: p.name,
      slug: p.slug,
      sku: p.sku,
      category_id: p.category_id || '',
      collection_id: p.collection_id || '',
      short_description: p.short_description || '',
      description: p.description || '',
      base_price: String(p.base_price),
      discount_price: p.discount_price ? String(p.discount_price) : '',
      making_charges: String(p.making_charges || 0),
      material: p.material,
      metal: p.metal,
      default_purity: p.default_purity,
      purity_options: p.purity_options || ['22K'],
      weight_grams: String(p.weight_grams || 0),
      gemstone: p.gemstone,
      occasion: p.occasion,
      sizes: (p.sizes || ['Standard']).join(', '),
      stock_quantity: String(getStockQuantity(p)),
      low_stock_threshold: String(p.inventory?.low_stock_threshold ?? 3),
      is_featured: p.is_featured,
      is_best_seller: p.is_best_seller,
      is_new_arrival: p.is_new_arrival,
      is_active: p.is_active,
      images: (p.product_images || []).map((i) => ({
        id: i.id,
        image_url: i.image_url,
        is_primary: i.is_primary,
      })),
    });
    setModalOpen(true);
  };

  const handleUploadFiles = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    if (files.length === 0) return;
    setUploading(true);
    for (const file of files) {
      const { url, error } = await uploadProductImage(file, 'products');
      if (error || !url) {
        toast.error(`Upload failed for ${file.name}: ${error}`);
      } else {
        setForm((prev) => ({
          ...prev,
          images: [
            ...prev.images,
            { image_url: url, is_primary: prev.images.length === 0 },
          ],
        }));
      }
    }
    setUploading(false);
    e.target.value = '';
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const payload = {
        name: form.name.trim(),
        slug: (form.slug.trim() || slugify(form.name)),
        sku: form.sku.trim().toUpperCase(),
        category_id: form.category_id || null,
        collection_id: form.collection_id || null,
        short_description: form.short_description.trim() || null,
        description: form.description.trim() || null,
        base_price: Number(form.base_price) || 0,
        discount_price: form.discount_price ? Number(form.discount_price) : null,
        making_charges: Number(form.making_charges) || 0,
        material: form.material,
        metal: form.metal,
        default_purity: form.default_purity,
        purity_options: form.purity_options.length > 0 ? form.purity_options : [form.default_purity],
        weight_grams: Number(form.weight_grams) || 0,
        gemstone: form.gemstone,
        occasion: form.occasion,
        sizes: form.sizes
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean),
        is_featured: form.is_featured,
        is_best_seller: form.is_best_seller,
        is_new_arrival: form.is_new_arrival,
        is_active: form.is_active,
      };

      let productId = form.id;
      if (productId) {
        const { error } = await supabase.from('products').update(payload).eq('id', productId);
        if (error) throw error;
      } else {
        const { data, error } = await supabase
          .from('products')
          .insert(payload)
          .select('id')
          .single();
        if (error || !data) throw error || new Error('Failed to create product');
        productId = data.id;
      }

      // Upsert inventory
      await supabase.from('inventory').upsert(
        {
          product_id: productId,
          stock_quantity: Math.max(0, Number(form.stock_quantity) || 0),
          low_stock_threshold: Math.max(0, Number(form.low_stock_threshold) || 3),
        },
        { onConflict: 'product_id' }
      );

      // Sync images
      await supabase.from('product_images').delete().eq('product_id', productId);
      if (form.images.length > 0) {
        const imgRows = form.images.map((img, idx) => ({
          product_id: productId,
          image_url: img.image_url,
          alt_text: form.name,
          is_primary: img.is_primary || idx === 0 && !form.images.some((x) => x.is_primary),
          sort_order: idx + 1,
        }));
        await supabase.from('product_images').insert(imgRows);
      }

      toast.success(form.id ? 'Product updated!' : 'Product created!');
      setModalOpen(false);
      await loadAll();
    } catch (err: any) {
      toast.error(err?.message || 'Failed to save product.');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (p: Product) => {
    if (!window.confirm(`Delete "${p.name}" permanently?`)) return;
    const { error } = await supabase.from('products').delete().eq('id', p.id);
    if (error) toast.error(error.message);
    else {
      toast.success('Product deleted');
      loadAll();
    }
  };

  const filtered = products.filter(
    (p) =>
      p.name.toLowerCase().includes(search.toLowerCase()) ||
      p.sku.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <p className="text-[11px] uppercase tracking-[0.25em] text-gold-dark">Catalogue</p>
          <h1 className="font-serif text-4xl text-obsidian">Products ({products.length})</h1>
        </div>
        <button
          type="button"
          onClick={openNew}
          className="bg-obsidian hover:bg-maroon text-ivory px-6 py-3 text-xs uppercase tracking-[0.18em] inline-flex items-center gap-2 self-start"
        >
          <Plus size={15} /> Add Product
        </button>
      </div>

      <div className="bg-white border border-sand p-4">
        <div className="relative max-w-sm">
          <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-taupe" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by title or SKU..."
            className="w-full pl-9 pr-4 py-2 text-sm border border-sand focus:border-gold focus:outline-none"
          />
        </div>
      </div>

      {/* Mobile Card List */}
      <div className="md:hidden space-y-3">
        {filtered.map((p) => (
          <div key={p.id} className="bg-white border border-sand p-3.5 flex gap-3">
            <img
              src={getPrimaryImage(p)}
              alt={p.name}
              className="w-16 h-16 object-cover border border-sand shrink-0"
            />
            <div className="flex-1 min-w-0 space-y-1.5">
              <div className="flex items-start justify-between gap-2">
                <p className="font-medium text-sm text-obsidian line-clamp-1">{p.name}</p>
                <span className={`shrink-0 text-[9px] uppercase px-1.5 py-0.5 border ${p.is_active ? 'bg-emerald-50 text-emerald-800 border-emerald-200' : 'bg-rose-50 text-rose-800 border-rose-200'}`}>
                  {p.is_active ? 'Active' : 'Hidden'}
                </span>
              </div>
              <p className="text-[11px] text-taupe">{p.sku} • Stock: <strong className="text-charcoal">{getStockQuantity(p)}</strong></p>
              <div className="flex items-center justify-between pt-1">
                <span className="font-semibold text-sm text-obsidian">
                  {formatINR(p.discount_price || p.base_price)}
                </span>
                <div className="flex gap-1.5">
                  <button
                    type="button"
                    onClick={() => openEdit(p)}
                    className="p-2 border border-sand hover:border-gold text-obsidian"
                    aria-label="Edit"
                  >
                    <Pencil size={13} />
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDelete(p)}
                    className="p-2 border border-sand hover:border-rose-400 text-rose-700"
                    aria-label="Delete"
                  >
                    <Trash2 size={13} />
                  </button>
                </div>
              </div>
            </div>
          </div>
        ))}
      </div>

      <div className="hidden md:block bg-white border border-sand overflow-x-auto">
        <table className="w-full text-sm min-w-[780px]">
          <thead className="bg-beige/70 text-left text-[11px] uppercase tracking-wider text-charcoal border-b border-sand">
            <tr>
              <th className="px-4 py-3">Product</th>
              <th className="px-4 py-3">SKU</th>
              <th className="px-4 py-3">Category</th>
              <th className="px-4 py-3">Price</th>
              <th className="px-4 py-3">Stock</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-sand/60">
            {filtered.map((p) => (
              <tr key={p.id} className="hover:bg-ivory/60">
                <td className="px-4 py-3 flex items-center gap-3">
                  <img
                    src={getPrimaryImage(p)}
                    alt={p.name}
                    className="w-12 h-12 object-cover border border-sand shrink-0"
                  />
                  <div className="min-w-0">
                    <p className="font-medium text-obsidian truncate max-w-[230px]">{p.name}</p>
                    <p className="text-[11px] text-taupe">{p.default_purity} {p.metal} • {p.weight_grams}g</p>
                  </div>
                </td>
                <td className="px-4 py-3 text-xs text-taupe">{p.sku}</td>
                <td className="px-4 py-3 text-xs">{p.category?.name || '—'}</td>
                <td className="px-4 py-3">
                  <span className="font-semibold">{formatINR(p.discount_price || p.base_price)}</span>
                  {p.discount_price && (
                    <span className="block text-[11px] text-taupe line-through">
                      {formatINR(p.base_price)}
                    </span>
                  )}
                </td>
                <td className="px-4 py-3 font-medium">{getStockQuantity(p)}</td>
                <td className="px-4 py-3">
                  <span className={`text-[10px] uppercase px-2 py-0.5 border ${p.is_active ? 'bg-emerald-50 text-emerald-800 border-emerald-200' : 'bg-rose-50 text-rose-800 border-rose-200'}`}>
                    {p.is_active ? 'Active' : 'Hidden'}
                  </span>
                </td>
                <td className="px-4 py-3 text-right space-x-2">
                  <button
                    type="button"
                    onClick={() => openEdit(p)}
                    className="p-2 border border-sand hover:border-gold text-obsidian inline-flex"
                    aria-label="Edit"
                  >
                    <Pencil size={14} />
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDelete(p)}
                    className="p-2 border border-sand hover:border-rose-400 text-rose-700 inline-flex"
                    aria-label="Delete"
                  >
                    <Trash2 size={14} />
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Add/Edit Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 bg-obsidian/65 flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-ivory w-full max-w-4xl border border-gold/40 shadow-2xl max-h-[92vh] overflow-y-auto">
            <div className="sticky top-0 bg-ivory px-6 py-4 border-b border-sand flex items-center justify-between z-10">
              <h2 className="font-serif text-3xl text-obsidian">
                {form.id ? 'Edit Jewellery Product' : 'Add New Product'}
              </h2>
              <button type="button" onClick={() => setModalOpen(false)}>
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleSave} className="p-6 space-y-5">
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                <div className="sm:col-span-2">
                  <label className="text-[11px] uppercase tracking-wider block mb-1">Product Name *</label>
                  <input
                    required
                    value={form.name}
                    onChange={(e) =>
                      setForm({
                        ...form,
                        name: e.target.value,
                        slug: form.id ? form.slug : slugify(e.target.value),
                      })
                    }
                    className="w-full bg-white border border-sand px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="text-[11px] uppercase tracking-wider block mb-1">SKU *</label>
                  <input
                    required
                    value={form.sku}
                    onChange={(e) => setForm({ ...form, sku: e.target.value })}
                    placeholder="SAM-RNG-010"
                    className="w-full bg-white border border-sand px-3 py-2 text-sm uppercase"
                  />
                </div>
                <div>
                  <label className="text-[11px] uppercase tracking-wider block mb-1">URL Slug</label>
                  <input
                    value={form.slug}
                    onChange={(e) => setForm({ ...form, slug: e.target.value })}
                    className="w-full bg-white border border-sand px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="text-[11px] uppercase tracking-wider block mb-1">Category</label>
                  <select
                    value={form.category_id}
                    onChange={(e) => setForm({ ...form, category_id: e.target.value })}
                    className="w-full bg-white border border-sand px-3 py-2 text-sm"
                  >
                    <option value="">None</option>
                    {categories.map((c) => (
                      <option key={c.id} value={c.id}>{c.name}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="text-[11px] uppercase tracking-wider block mb-1">Collection</label>
                  <select
                    value={form.collection_id}
                    onChange={(e) => setForm({ ...form, collection_id: e.target.value })}
                    className="w-full bg-white border border-sand px-3 py-2 text-sm"
                  >
                    <option value="">None</option>
                    {collections.map((c) => (
                      <option key={c.id} value={c.id}>{c.name}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="text-[11px] uppercase tracking-wider block mb-1">MRP / Base Price (₹) *</label>
                  <input
                    type="number"
                    required
                    value={form.base_price}
                    onChange={(e) => setForm({ ...form, base_price: e.target.value })}
                    className="w-full bg-white border border-sand px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="text-[11px] uppercase tracking-wider block mb-1">Discounted Price (₹)</label>
                  <input
                    type="number"
                    value={form.discount_price}
                    onChange={(e) => setForm({ ...form, discount_price: e.target.value })}
                    className="w-full bg-white border border-sand px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="text-[11px] uppercase tracking-wider block mb-1">Making Charges (₹)</label>
                  <input
                    type="number"
                    value={form.making_charges}
                    onChange={(e) => setForm({ ...form, making_charges: e.target.value })}
                    className="w-full bg-white border border-sand px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="text-[11px] uppercase tracking-wider block mb-1">Metal</label>
                  <select
                    value={form.metal}
                    onChange={(e) => setForm({ ...form, metal: e.target.value })}
                    className="w-full bg-white border border-sand px-3 py-2 text-sm"
                  >
                    <option>Yellow Gold</option>
                    <option>Rose Gold</option>
                    <option>White Gold</option>
                    <option>Antique Gold</option>
                  </select>
                </div>
                <div>
                  <label className="text-[11px] uppercase tracking-wider block mb-1">Material</label>
                  <input
                    value={form.material}
                    onChange={(e) => setForm({ ...form, material: e.target.value })}
                    className="w-full bg-white border border-sand px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="text-[11px] uppercase tracking-wider block mb-1">Default Purity</label>
                  <select
                    value={form.default_purity}
                    onChange={(e) => setForm({ ...form, default_purity: e.target.value })}
                    className="w-full bg-white border border-sand px-3 py-2 text-sm"
                  >
                    {PURITY_ALL.map((pu) => <option key={pu}>{pu}</option>)}
                  </select>
                </div>
                <div>
                  <label className="text-[11px] uppercase tracking-wider block mb-1">Weight (grams)</label>
                  <input
                    type="number"
                    step="0.01"
                    value={form.weight_grams}
                    onChange={(e) => setForm({ ...form, weight_grams: e.target.value })}
                    className="w-full bg-white border border-sand px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="text-[11px] uppercase tracking-wider block mb-1">Gemstone</label>
                  <input
                    value={form.gemstone}
                    onChange={(e) => setForm({ ...form, gemstone: e.target.value })}
                    className="w-full bg-white border border-sand px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="text-[11px] uppercase tracking-wider block mb-1">Occasion</label>
                  <select
                    value={form.occasion}
                    onChange={(e) => setForm({ ...form, occasion: e.target.value })}
                    className="w-full bg-white border border-sand px-3 py-2 text-sm"
                  >
                    <option>Bridal</option>
                    <option>Festive</option>
                    <option>Engagement</option>
                    <option>Party</option>
                    <option>Daily Wear</option>
                  </select>
                </div>
                <div>
                  <label className="text-[11px] uppercase tracking-wider block mb-1">Sizes (comma separated)</label>
                  <input
                    value={form.sizes}
                    onChange={(e) => setForm({ ...form, sizes: e.target.value })}
                    placeholder="10, 12, 14, 16"
                    className="w-full bg-white border border-sand px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="text-[11px] uppercase tracking-wider block mb-1">Stock Quantity</label>
                  <input
                    type="number"
                    value={form.stock_quantity}
                    onChange={(e) => setForm({ ...form, stock_quantity: e.target.value })}
                    className="w-full bg-white border border-sand px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="text-[11px] uppercase tracking-wider block mb-1">Low Stock Threshold</label>
                  <input
                    type="number"
                    value={form.low_stock_threshold}
                    onChange={(e) => setForm({ ...form, low_stock_threshold: e.target.value })}
                    className="w-full bg-white border border-sand px-3 py-2 text-sm"
                  />
                </div>
              </div>

              {/* Purity Options */}
              <div>
                <span className="text-[11px] uppercase tracking-wider block mb-2">Available Purity Options</span>
                <div className="flex gap-3">
                  {PURITY_ALL.map((pu) => (
                    <label key={pu} className="inline-flex items-center gap-1.5 text-sm">
                      <input
                        type="checkbox"
                        checked={form.purity_options.includes(pu)}
                        onChange={(e) =>
                          setForm((prev) => ({
                            ...prev,
                            purity_options: e.target.checked
                              ? [...prev.purity_options, pu]
                              : prev.purity_options.filter((x) => x !== pu),
                          }))
                        }
                        className="accent-maroon"
                      />
                      {pu}
                    </label>
                  ))}
                </div>
              </div>

              <div>
                <label className="text-[11px] uppercase tracking-wider block mb-1">Short Description</label>
                <input
                  value={form.short_description}
                  onChange={(e) => setForm({ ...form, short_description: e.target.value })}
                  className="w-full bg-white border border-sand px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="text-[11px] uppercase tracking-wider block mb-1">Full Description</label>
                <textarea
                  rows={3}
                  value={form.description}
                  onChange={(e) => setForm({ ...form, description: e.target.value })}
                  className="w-full bg-white border border-sand px-3 py-2 text-sm"
                />
              </div>

              {/* Multi-image Upload */}
              <div className="bg-white border border-sand p-4 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] uppercase tracking-wider font-semibold">
                    Product Images ({form.images.length})
                  </span>
                  <label className="cursor-pointer bg-beige hover:bg-sand px-4 py-2 text-xs uppercase tracking-wider inline-flex items-center gap-1.5">
                    <Upload size={13} /> {uploading ? 'Uploading...' : 'Upload Images'}
                    <input
                      type="file"
                      multiple
                      accept="image/*"
                      onChange={handleUploadFiles}
                      className="hidden"
                      disabled={uploading}
                    />
                  </label>
                </div>
                <div className="grid grid-cols-3 sm:grid-cols-6 gap-3">
                  {form.images.map((img, i) => (
                    <div key={i} className="relative aspect-square border border-sand group">
                      <img src={img.image_url} alt="" className="w-full h-full object-cover" />
                      <button
                        type="button"
                        onClick={() =>
                          setForm((prev) => ({
                            ...prev,
                            images: prev.images.map((x, idx) => ({ ...x, is_primary: idx === i })),
                          }))
                        }
                        title="Set Primary"
                        className={`absolute bottom-1 left-1 p-1 rounded-full ${img.is_primary ? 'bg-gold text-obsidian' : 'bg-obsidian/60 text-white'}`}
                      >
                        <Star size={11} className={img.is_primary ? 'fill-obsidian' : ''} />
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          setForm((prev) => ({
                            ...prev,
                            images: prev.images.filter((_, idx) => idx !== i),
                          }))
                        }
                        className="absolute top-1 right-1 p-1 bg-rose-700 text-white rounded-full"
                      >
                        <X size={11} />
                      </button>
                    </div>
                  ))}
                </div>
              </div>

              {/* Flags */}
              <div className="flex flex-wrap gap-6 text-sm">
                {[
                  { key: 'is_active', label: 'Visible on Store' },
                  { key: 'is_featured', label: 'Featured' },
                  { key: 'is_best_seller', label: 'Best Seller' },
                  { key: 'is_new_arrival', label: 'New Arrival' },
                ].map(({ key, label }) => (
                  <label key={key} className="inline-flex items-center gap-2">
                    <input
                      type="checkbox"
                      checked={Boolean(form[key as keyof ProductFormState])}
                      onChange={(e) => setForm({ ...form, [key]: e.target.checked })}
                      className="accent-maroon"
                    />
                    {label}
                  </label>
                ))}
              </div>

              <div className="flex justify-end gap-3 pt-4 border-t border-sand">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="px-6 py-2.5 border border-sand text-xs uppercase tracking-wider"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-8 py-2.5 bg-obsidian hover:bg-maroon text-ivory text-xs uppercase tracking-[0.2em] font-semibold disabled:opacity-60"
                >
                  {saving ? 'Saving...' : 'Save Product'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
