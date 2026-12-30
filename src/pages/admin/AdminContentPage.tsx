import { useEffect, useState } from 'react';
import { MailCheck, Plus, Trash2, Upload } from 'lucide-react';
import { toast } from 'sonner';
import { supabase } from '../../lib/supabase';
import {
  fetchBanners,
  fetchContactMessagesAdmin,
  fetchSiteSettings,
  updateSiteSettingsAdmin,
  uploadProductImage,
} from '../../services/api';
import { useStoreSettings } from '../../context/StoreSettingsContext';
import { formatDate } from '../../lib/format';
import type { Banner, ContactMessage, SiteSettings } from '../../types';
import { usePageMeta } from '../../hooks/usePageMeta';

export function AdminContentPage() {
  usePageMeta({ title: 'Content & Banners' });
  const { refreshStoreData } = useStoreSettings();

  const [tab, setTab] = useState<'banners' | 'settings' | 'messages'>('banners');
  const [banners, setBanners] = useState<Banner[]>([]);
  const [settings, setSettings] = useState<SiteSettings | null>(null);
  const [messages, setMessages] = useState<ContactMessage[]>([]);

  // Banner form
  const [placement, setPlacement] = useState<Banner['placement']>('hero');
  const [title, setTitle] = useState('');
  const [subtitle, setSubtitle] = useState('');
  const [badgeText, setBadgeText] = useState('');
  const [couponCode, setCouponCode] = useState('');
  const [ctaText, setCtaText] = useState('Shop Now');
  const [ctaLink, setCtaLink] = useState('/shop');
  const [imageUrl, setImageUrl] = useState('');
  const [uploading, setUploading] = useState(false);

  const load = async () => {
    const [b, s, m] = await Promise.all([
      fetchBanners(true),
      fetchSiteSettings(),
      fetchContactMessagesAdmin(),
    ]);
    setBanners(b);
    setSettings(s);
    setMessages(m);
  };

  useEffect(() => {
    load();
  }, []);

  const handleUploadBanner = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    const { url, error } = await uploadProductImage(file, 'banners');
    setUploading(false);
    if (error || !url) toast.error(error || 'Upload failed');
    else setImageUrl(url);
  };

  const handleAddBanner = async (e: React.FormEvent) => {
    e.preventDefault();
    const { error } = await supabase.from('banners').insert({
      placement,
      title: title.trim(),
      subtitle: subtitle.trim() || null,
      badge_text: badgeText.trim() || null,
      coupon_code: couponCode.trim().toUpperCase() || null,
      cta_text: ctaText.trim() || 'Shop Now',
      cta_link: ctaLink.trim() || '/shop',
      image_url: imageUrl.trim() || '/images/hero-bridal.jpg',
      is_active: true,
      sort_order: banners.length + 1,
    });
    if (error) toast.error(error.message);
    else {
      toast.success('Banner created & live on storefront!');
      setTitle('');
      setSubtitle('');
      setBadgeText('');
      setCouponCode('');
      setImageUrl('');
      await load();
      refreshStoreData();
    }
  };

  const toggleBanner = async (b: Banner) => {
    await supabase.from('banners').update({ is_active: !b.is_active }).eq('id', b.id);
    await load();
    refreshStoreData();
  };

  const deleteBanner = async (id: string) => {
    if (!window.confirm('Delete this banner?')) return;
    await supabase.from('banners').delete().eq('id', id);
    await load();
    refreshStoreData();
  };

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!settings) return;
    const { error } = await updateSiteSettingsAdmin(settings);
    if (error) toast.error(error);
    else {
      toast.success('Storefront settings saved & updated live!');
      refreshStoreData();
    }
  };

  const markRead = async (id: string) => {
    await supabase.from('contact_messages').update({ is_read: true }).eq('id', id);
    load();
  };

  return (
    <div className="space-y-6">
      <div>
        <p className="text-[11px] uppercase tracking-[0.25em] text-gold-dark">CMS</p>
        <h1 className="font-serif text-4xl text-obsidian">Website Content &amp; Banners</h1>
      </div>

      <div className="flex gap-2 border-b border-sand">
        {[
          { id: 'banners' as const, label: `Homepage Banners (${banners.length})` },
          { id: 'settings' as const, label: 'Store Details & Copy' },
          { id: 'messages' as const, label: `Contact Inquiries (${messages.filter((m) => !m.is_read).length} new)` },
        ].map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setTab(t.id)}
            className={`px-5 py-3 text-xs uppercase tracking-[0.16em] border-b-2 ${tab === t.id ? 'border-maroon text-maroon font-semibold' : 'border-transparent text-taupe'}`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {tab === 'banners' && (
        <div className="space-y-6">
          <form onSubmit={handleAddBanner} className="bg-white border border-sand p-6 space-y-4">
            <h2 className="font-serif text-2xl">Add Banner</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              <select value={placement} onChange={(e) => setPlacement(e.target.value as Banner['placement'])} className="border border-sand px-3 py-2 text-sm bg-white">
                <option value="hero">Hero Slider</option>
                <option value="festive">Festive Banner</option>
                <option value="promo">Promotional Card</option>
              </select>
              <input required value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Banner Headline *" className="border border-sand px-3 py-2 text-sm" />
              <input value={badgeText} onChange={(e) => setBadgeText(e.target.value)} placeholder="Badge text" className="border border-sand px-3 py-2 text-sm" />
              <input value={ctaText} onChange={(e) => setCtaText(e.target.value)} placeholder="CTA Button Text" className="border border-sand px-3 py-2 text-sm" />
              <input value={ctaLink} onChange={(e) => setCtaLink(e.target.value)} placeholder="CTA Link (/shop)" className="border border-sand px-3 py-2 text-sm" />
              <input value={couponCode} onChange={(e) => setCouponCode(e.target.value.toUpperCase())} placeholder="Coupon code (optional)" className="border border-sand px-3 py-2 text-sm uppercase" />
            </div>
            <input value={subtitle} onChange={(e) => setSubtitle(e.target.value)} placeholder="Subtitle description" className="w-full border border-sand px-3 py-2 text-sm" />
            <div className="flex flex-wrap gap-3 items-center">
              <label className="cursor-pointer bg-beige border border-sand px-4 py-2 text-xs uppercase tracking-wider inline-flex items-center gap-2">
                <Upload size={14} /> {uploading ? 'Uploading...' : 'Upload Banner Image'}
                <input type="file" accept="image/*" onChange={handleUploadBanner} className="hidden" />
              </label>
              <input value={imageUrl} onChange={(e) => setImageUrl(e.target.value)} placeholder="Or image path (/images/hero-bridal.jpg)" className="flex-1 min-w-[220px] border border-sand px-3 py-2 text-sm" />
              <button type="submit" className="bg-obsidian hover:bg-maroon text-ivory px-6 py-2 text-xs uppercase tracking-wider inline-flex items-center gap-1.5">
                <Plus size={14} /> Add Banner
              </button>
            </div>
          </form>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {banners.map((b) => (
              <div key={b.id} className="bg-white border border-sand overflow-hidden flex flex-col">
                <div className="aspect-[16/7] bg-obsidian relative">
                  <img src={b.image_url || '/images/hero-bridal.jpg'} alt={b.title} className="w-full h-full object-cover opacity-80" />
                  <span className="absolute top-2 left-2 bg-obsidian/80 text-gold-light text-[10px] uppercase tracking-wider px-2.5 py-1">
                    {b.placement}
                  </span>
                </div>
                <div className="p-4 flex-1 flex flex-col">
                  <h3 className="font-serif text-2xl text-obsidian">{b.title}</h3>
                  <p className="text-xs text-taupe mt-1 mb-4 line-clamp-2 flex-1">{b.subtitle}</p>
                  <div className="flex items-center justify-between pt-3 border-t border-sand/60">
                    <button
                      type="button"
                      onClick={() => toggleBanner(b)}
                      className={`text-[10px] uppercase px-2.5 py-1 border ${b.is_active ? 'bg-emerald-50 text-emerald-800 border-emerald-200' : 'bg-rose-50 text-rose-800 border-rose-200'}`}
                    >
                      {b.is_active ? 'Live' : 'Hidden'}
                    </button>
                    <button type="button" onClick={() => deleteBanner(b.id)} className="text-rose-700 p-1">
                      <Trash2 size={14} />
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {tab === 'settings' && settings && (
        <form onSubmit={handleSaveSettings} className="bg-white border border-sand p-7 space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="sm:col-span-2">
              <label className="text-[11px] uppercase tracking-wider block mb-1">Announcement Bar Text</label>
              <input value={settings.announcement_text} onChange={(e) => setSettings({ ...settings, announcement_text: e.target.value })} className="w-full border border-sand px-3 py-2 text-sm" />
            </div>
            <div>
              <label className="text-[11px] uppercase tracking-wider block mb-1">Brand Name</label>
              <input value={settings.brand_name} onChange={(e) => setSettings({ ...settings, brand_name: e.target.value })} className="w-full border border-sand px-3 py-2 text-sm" />
            </div>
            <div>
              <label className="text-[11px] uppercase tracking-wider block mb-1">Phone</label>
              <input value={settings.phone} onChange={(e) => setSettings({ ...settings, phone: e.target.value })} className="w-full border border-sand px-3 py-2 text-sm" />
            </div>
            <div>
              <label className="text-[11px] uppercase tracking-wider block mb-1">WhatsApp Number (digits w/ 91)</label>
              <input value={settings.whatsapp_number} onChange={(e) => setSettings({ ...settings, whatsapp_number: e.target.value })} className="w-full border border-sand px-3 py-2 text-sm" />
            </div>
            <div>
              <label className="text-[11px] uppercase tracking-wider block mb-1">Email</label>
              <input value={settings.email} onChange={(e) => setSettings({ ...settings, email: e.target.value })} className="w-full border border-sand px-3 py-2 text-sm" />
            </div>
            <div className="sm:col-span-2">
              <label className="text-[11px] uppercase tracking-wider block mb-1">Showroom Street Address</label>
              <input value={settings.address} onChange={(e) => setSettings({ ...settings, address: e.target.value })} className="w-full border border-sand px-3 py-2 text-sm" />
            </div>
            <div>
              <label className="text-[11px] uppercase tracking-wider block mb-1">City</label>
              <input value={settings.city} onChange={(e) => setSettings({ ...settings, city: e.target.value })} className="w-full border border-sand px-3 py-2 text-sm" />
            </div>
            <div>
              <label className="text-[11px] uppercase tracking-wider block mb-1">Business Hours</label>
              <input value={settings.business_hours} onChange={(e) => setSettings({ ...settings, business_hours: e.target.value })} className="w-full border border-sand px-3 py-2 text-sm" />
            </div>
            <div>
              <label className="text-[11px] uppercase tracking-wider block mb-1">Free Shipping Threshold (₹)</label>
              <input type="number" value={settings.free_shipping_threshold} onChange={(e) => setSettings({ ...settings, free_shipping_threshold: Number(e.target.value) })} className="w-full border border-sand px-3 py-2 text-sm" />
            </div>
            <div>
              <label className="text-[11px] uppercase tracking-wider block mb-1">Shipping Fee (₹)</label>
              <input type="number" value={settings.shipping_charge} onChange={(e) => setSettings({ ...settings, shipping_charge: Number(e.target.value) })} className="w-full border border-sand px-3 py-2 text-sm" />
            </div>
          </div>
          <button type="submit" className="bg-obsidian hover:bg-maroon text-ivory px-8 py-3 text-xs uppercase tracking-[0.2em]">
            Save Store Settings
          </button>
        </form>
      )}

      {tab === 'messages' && (
        <div className="space-y-4">
          {messages.length === 0 ? (
            <p className="bg-white border border-sand p-10 text-center text-taupe text-sm">No contact inquiries yet.</p>
          ) : (
            messages.map((m) => (
              <div key={m.id} className={`bg-white border p-5 space-y-2 ${m.is_read ? 'border-sand' : 'border-gold'}`}>
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="font-semibold text-obsidian">{m.name} <span className="text-xs font-normal text-taupe">({m.email})</span></p>
                    <p className="text-xs text-gold-dark">{m.subject} • {formatDate(m.created_at)}</p>
                  </div>
                  {!m.is_read && (
                    <button type="button" onClick={() => markRead(m.id)} className="text-xs text-emerald-700 inline-flex items-center gap-1 border border-emerald-200 px-2.5 py-1">
                      <MailCheck size={13} /> Mark Read
                    </button>
                  )}
                </div>
                <p className="text-sm text-charcoal">{m.message}</p>
              </div>
            ))
          )}
        </div>
      )}
    </div>
  );
}
