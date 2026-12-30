import { useEffect, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import {
  Heart,
  LogOut,
  MapPin,
  Package,
  Plus,
  ShoppingBag,
  Trash2,
  User,
  XCircle,
} from 'lucide-react';
import { toast } from 'sonner';
import { useAuth } from '../context/AuthContext';
import { useWishlist } from '../context/WishlistContext';
import { useCart } from '../context/CartContext';
import {
  cancelMyOrderRPC,
  deleteAddress,
  fetchMyAddresses,
  fetchMyOrders,
  fetchProducts,
  saveAddress,
} from '../services/api';
import {
  calculateUnitPrice,
  formatDate,
  formatINR,
  getPrimaryImage,
  INDIAN_STATES,
  ORDER_STATUS_LABELS,
  ORDER_STATUS_STYLES,
} from '../lib/format';
import type { Address, Order, Product } from '../types';
import { usePageMeta } from '../hooks/usePageMeta';

type Tab = 'profile' | 'orders' | 'addresses' | 'wishlist';

export function AccountPage() {
  usePageMeta({ title: 'My Account' });

  const navigate = useNavigate();
  const [params, setParams] = useSearchParams();
  const initialTab = (params.get('tab') as Tab) || 'profile';
  const [tab, setTab] = useState<Tab>(initialTab);

  const { user, profile, loading, signOut, updateProfile } = useAuth();
  const { wishlistIds, toggleWishlist } = useWishlist();
  const { addToCart } = useCart();

  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [savingProfile, setSavingProfile] = useState(false);

  const [orders, setOrders] = useState<Order[]>([]);
  const [addresses, setAddresses] = useState<Address[]>([]);
  const [allProducts, setAllProducts] = useState<Product[]>([]);
  const [showAddrForm, setShowAddrForm] = useState(false);
  const [addrForm, setAddrForm] = useState<Partial<Address>>({
    label: 'Home',
    full_name: '',
    phone: '',
    address_line1: '',
    address_line2: '',
    city: '',
    state: 'Maharashtra',
    pincode: '',
    is_default: false,
  });

  useEffect(() => {
    const t = params.get('tab') as Tab;
    if (t && ['profile', 'orders', 'addresses', 'wishlist'].includes(t)) setTab(t);
  }, [params]);

  useEffect(() => {
    if (!loading && !user && tab !== 'wishlist') {
      navigate('/login?redirect=/account');
    }
  }, [loading, user, navigate, tab]);

  useEffect(() => {
    if (profile) {
      setFullName(profile.full_name || '');
      setPhone(profile.phone || '');
    }
  }, [profile]);

  useEffect(() => {
    fetchProducts().then(setAllProducts);
    if (user) {
      fetchMyOrders(user.id).then(setOrders);
      fetchMyAddresses(user.id).then(setAddresses);
    }
  }, [user]);

  const changeTab = (next: Tab) => {
    setTab(next);
    setParams({ tab: next });
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingProfile(true);
    const { error } = await updateProfile({ full_name: fullName.trim(), phone: phone.trim() });
    setSavingProfile(false);
    if (error) toast.error(error);
    else toast.success('Profile updated successfully.');
  };

  const handleCancelOrder = async (orderId: string, orderNumber: string) => {
    if (!window.confirm(`Are you sure you want to cancel order ${orderNumber}?`)) return;
    const { error } = await cancelMyOrderRPC(orderId);
    if (error) toast.error(error);
    else {
      toast.success(`Order ${orderNumber} has been cancelled.`);
      if (user) fetchMyOrders(user.id).then(setOrders);
    }
  };

  const handleSaveAddress = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    const { error } = await saveAddress({
      ...addrForm,
      user_id: user.id,
      full_name: addrForm.full_name || profile?.full_name || '',
      phone: addrForm.phone || profile?.phone || '',
      address_line1: addrForm.address_line1 || '',
      address_line2: addrForm.address_line2 || null,
      city: addrForm.city || '',
      state: addrForm.state || 'Maharashtra',
      pincode: addrForm.pincode || '',
      label: addrForm.label || 'Home',
      is_default: Boolean(addrForm.is_default),
    });
    if (error) toast.error(error);
    else {
      toast.success('Address saved!');
      setShowAddrForm(false);
      fetchMyAddresses(user.id).then(setAddresses);
    }
  };

  const handleDeleteAddress = async (id: string) => {
    const { error } = await deleteAddress(id);
    if (error) toast.error(error);
    else {
      toast.info('Address removed.');
      setAddresses((prev) => prev.filter((a) => a.id !== id));
    }
  };

  const wishlistedProducts = allProducts.filter((p) => wishlistIds.includes(p.id));

  if (loading && tab !== 'wishlist') {
    return <div className="max-w-5xl mx-auto px-4 py-24 text-center text-taupe">Loading account...</div>;
  }

  return (
    <div className="bg-ivory min-h-[75vh] py-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-6xl mx-auto">
        <div className="mb-10 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            <p className="text-[11px] uppercase tracking-[0.28em] text-gold-dark mb-1">
              {user ? 'Patron Sanctuary' : 'Saved Selections'}
            </p>
            <h1 className="font-serif text-4xl sm:text-5xl text-obsidian">
              {tab === 'wishlist' && !user ? 'Your Wishlist' : `Welcome, ${profile?.full_name || 'Guest'}`}
            </h1>
          </div>
          {user && (
            <button
              type="button"
              onClick={async () => {
                await signOut();
                navigate('/');
              }}
              className="inline-flex items-center gap-2 text-xs uppercase tracking-[0.18em] text-taupe hover:text-maroon"
            >
              <LogOut size={14} /> Sign Out
            </button>
          )}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          {/* Sidebar / Mobile 2x2 Tab Grid */}
          <aside className="lg:col-span-3">
            <nav className="bg-white border border-sand grid grid-cols-2 sm:grid-cols-4 lg:flex lg:flex-col gap-[1px] bg-sand/70 lg:bg-white lg:gap-0 lg:divide-y lg:divide-sand/60">
              {[
                { id: 'profile' as Tab, label: 'Profile', icon: User },
                { id: 'orders' as Tab, label: `Orders (${orders.length})`, icon: Package },
                { id: 'addresses' as Tab, label: `Addresses (${addresses.length})`, icon: MapPin },
                { id: 'wishlist' as Tab, label: `Wishlist (${wishlistedProducts.length})`, icon: Heart },
              ].map(({ id, label, icon: Icon }) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => changeTab(id)}
                  className={`flex items-center justify-center lg:justify-start gap-2 lg:gap-3 px-3 lg:px-5 py-3.5 lg:py-4 text-[11px] lg:text-xs uppercase tracking-[0.1em] lg:tracking-[0.16em] text-left transition-colors ${
                    tab === id
                      ? 'bg-obsidian text-gold-light font-semibold'
                      : 'bg-white text-charcoal hover:bg-beige/60'
                  }`}
                >
                  <Icon size={14} className="shrink-0" />
                  <span className="truncate">{label}</span>
                </button>
              ))}
            </nav>
          </aside>

          {/* Content */}
          <div className="lg:col-span-9">
            {tab === 'profile' && user && (
              <form onSubmit={handleSaveProfile} className="bg-white border border-sand p-7 sm:p-9 space-y-5">
                <h2 className="font-serif text-3xl text-obsidian pb-3 border-b border-sand">
                  Profile Details
                </h2>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-[11px] uppercase tracking-wider text-charcoal mb-1.5">
                      Full Name
                    </label>
                    <input
                      type="text"
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      className="w-full border border-sand px-4 py-3 text-sm focus:border-gold focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] uppercase tracking-wider text-charcoal mb-1.5">
                      Mobile Number
                    </label>
                    <input
                      type="tel"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      className="w-full border border-sand px-4 py-3 text-sm focus:border-gold focus:outline-none"
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <label className="block text-[11px] uppercase tracking-wider text-charcoal mb-1.5">
                      Email Address
                    </label>
                    <input
                      type="email"
                      disabled
                      value={user.email || ''}
                      className="w-full border border-sand bg-beige/50 px-4 py-3 text-sm text-taupe"
                    />
                  </div>
                </div>
                <button
                  type="submit"
                  disabled={savingProfile}
                  className="bg-obsidian hover:bg-maroon text-ivory px-8 py-3 text-xs uppercase tracking-[0.2em]"
                >
                  {savingProfile ? 'Saving...' : 'Save Changes'}
                </button>
              </form>
            )}

            {tab === 'orders' && (
              <div className="space-y-4">
                {orders.length === 0 ? (
                  <div className="bg-white border border-sand p-12 text-center">
                    <Package size={32} className="mx-auto text-gold-dark mb-3" />
                    <h3 className="font-serif text-2xl mb-2">No orders yet</h3>
                    <p className="text-sm text-taupe mb-6">Your jewellery orders will appear here once placed.</p>
                    <Link
                      to="/shop"
                      className="bg-obsidian text-ivory hover:bg-maroon px-7 py-3 text-xs uppercase tracking-[0.2em]"
                    >
                      Explore Jewellery
                    </Link>
                  </div>
                ) : (
                  orders.map((ord) => (
                    <div key={ord.id} className="bg-white border border-sand p-6 space-y-4">
                      <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-sand/60">
                        <div>
                          <p className="font-semibold text-obsidian">{ord.order_number}</p>
                          <p className="text-xs text-taupe">
                            {formatDate(ord.created_at)} • {ord.payment_method.toUpperCase()}
                          </p>
                        </div>
                        <div className="flex items-center gap-3">
                          <span
                            className={`px-3 py-1 text-[10px] uppercase tracking-wider border font-semibold ${
                              ORDER_STATUS_STYLES[ord.status] || 'bg-beige border-sand'
                            }`}
                          >
                            {ORDER_STATUS_LABELS[ord.status] || ord.status}
                          </span>
                          <span className="font-semibold text-obsidian">
                            {formatINR(ord.total_amount)}
                          </span>
                        </div>
                      </div>

                      <div className="space-y-2">
                        {ord.order_items?.map((item) => (
                          <div key={item.id} className="flex items-center gap-3 text-sm">
                            {item.product_image && (
                              <img
                                src={item.product_image}
                                alt={item.product_name}
                                className="w-12 h-12 object-cover border border-sand"
                              />
                            )}
                            <div className="flex-1 min-w-0">
                              <p className="font-serif text-lg truncate">{item.product_name}</p>
                              <p className="text-xs text-taupe">
                                {item.selected_purity} • {item.selected_size} • Qty {item.quantity}
                              </p>
                            </div>
                            <span className="text-xs font-medium">{formatINR(item.total_price)}</span>
                          </div>
                        ))}
                      </div>

                      <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-sand/60">
                        <Link
                          to={`/track-order/${ord.order_number}`}
                          className="text-xs uppercase tracking-[0.16em] text-maroon hover:underline font-medium"
                        >
                          Track Order →
                        </Link>
                        {['pending', 'confirmed'].includes(ord.status) && (
                          <button
                            type="button"
                            onClick={() => handleCancelOrder(ord.id, ord.order_number)}
                            className="inline-flex items-center gap-1.5 text-xs text-rose-700 hover:underline"
                          >
                            <XCircle size={14} /> Cancel Order
                          </button>
                        )}
                      </div>
                    </div>
                  ))
                )}
              </div>
            )}

            {tab === 'addresses' && (
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <h2 className="font-serif text-3xl text-obsidian">Saved Addresses</h2>
                  <button
                    type="button"
                    onClick={() => setShowAddrForm((v) => !v)}
                    className="bg-obsidian hover:bg-maroon text-ivory px-5 py-2.5 text-xs uppercase tracking-[0.16em] inline-flex items-center gap-1.5"
                  >
                    <Plus size={14} /> Add Address
                  </button>
                </div>

                {showAddrForm && (
                  <form onSubmit={handleSaveAddress} className="bg-white border border-gold/40 p-6 space-y-4">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <input
                        placeholder="Label (Home / Office)"
                        value={addrForm.label || ''}
                        onChange={(e) => setAddrForm({ ...addrForm, label: e.target.value })}
                        className="border border-sand px-3 py-2.5 text-sm"
                      />
                      <input
                        required
                        placeholder="Recipient Full Name"
                        value={addrForm.full_name || ''}
                        onChange={(e) => setAddrForm({ ...addrForm, full_name: e.target.value })}
                        className="border border-sand px-3 py-2.5 text-sm"
                      />
                      <input
                        required
                        placeholder="Mobile Number"
                        value={addrForm.phone || ''}
                        onChange={(e) => setAddrForm({ ...addrForm, phone: e.target.value })}
                        className="border border-sand px-3 py-2.5 text-sm"
                      />
                      <input
                        required
                        maxLength={6}
                        placeholder="PIN Code"
                        value={addrForm.pincode || ''}
                        onChange={(e) => setAddrForm({ ...addrForm, pincode: e.target.value.replace(/\D/g, '') })}
                        className="border border-sand px-3 py-2.5 text-sm"
                      />
                      <input
                        required
                        placeholder="Address Line 1"
                        value={addrForm.address_line1 || ''}
                        onChange={(e) => setAddrForm({ ...addrForm, address_line1: e.target.value })}
                        className="sm:col-span-2 border border-sand px-3 py-2.5 text-sm"
                      />
                      <input
                        required
                        placeholder="City"
                        value={addrForm.city || ''}
                        onChange={(e) => setAddrForm({ ...addrForm, city: e.target.value })}
                        className="border border-sand px-3 py-2.5 text-sm"
                      />
                      <select
                        value={addrForm.state || 'Maharashtra'}
                        onChange={(e) => setAddrForm({ ...addrForm, state: e.target.value })}
                        className="border border-sand px-3 py-2.5 text-sm bg-white"
                      >
                        {INDIAN_STATES.map((s) => (
                          <option key={s} value={s}>{s}</option>
                        ))}
                      </select>
                    </div>
                    <label className="flex items-center gap-2 text-xs">
                      <input
                        type="checkbox"
                        checked={Boolean(addrForm.is_default)}
                        onChange={(e) => setAddrForm({ ...addrForm, is_default: e.target.checked })}
                        className="accent-maroon"
                      />
                      Set as default delivery address
                    </label>
                    <button
                      type="submit"
                      className="bg-obsidian text-ivory px-6 py-2.5 text-xs uppercase tracking-wider"
                    >
                      Save Address
                    </button>
                  </form>
                )}

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {addresses.map((addr) => (
                    <div key={addr.id} className="bg-white border border-sand p-5 space-y-1.5 text-sm">
                      <div className="flex items-center justify-between">
                        <span className="text-[10px] uppercase tracking-[0.2em] font-semibold text-gold-dark">
                          {addr.label} {addr.is_default && '• Default'}
                        </span>
                        <button
                          type="button"
                          onClick={() => handleDeleteAddress(addr.id)}
                          className="text-taupe hover:text-rose-700"
                        >
                          <Trash2 size={14} />
                        </button>
                      </div>
                      <p className="font-semibold text-obsidian">{addr.full_name}</p>
                      <p className="text-taupe">{addr.address_line1}</p>
                      <p className="text-taupe">
                        {addr.city}, {addr.state} – {addr.pincode}
                      </p>
                      <p className="text-taupe text-xs pt-1">Mobile: {addr.phone}</p>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {tab === 'wishlist' && (
              <div>
                <h2 className="font-serif text-3xl text-obsidian mb-5">Saved Wishlist</h2>
                {wishlistedProducts.length === 0 ? (
                  <div className="bg-white border border-sand p-12 text-center">
                    <Heart size={32} className="mx-auto text-gold-dark mb-3" />
                    <h3 className="font-serif text-2xl mb-2">Your wishlist is empty</h3>
                    <p className="text-sm text-taupe mb-6">
                      Tap the heart icon on any piece to curate your personal collection.
                    </p>
                    <Link
                      to="/shop"
                      className="bg-obsidian text-ivory hover:bg-maroon px-7 py-3 text-xs uppercase tracking-[0.2em]"
                    >
                      Discover Pieces
                    </Link>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-5">
                    {wishlistedProducts.map((p) => (
                      <div key={p.id} className="bg-white border border-sand flex flex-col">
                        <Link to={`/product/${p.slug}`} className="aspect-square overflow-hidden bg-beige">
                          <img
                            src={getPrimaryImage(p)}
                            alt={p.name}
                            className="w-full h-full object-cover"
                          />
                        </Link>
                        <div className="p-4 flex-1 flex flex-col">
                          <Link
                            to={`/product/${p.slug}`}
                            className="font-serif text-xl text-obsidian hover:text-maroon line-clamp-1"
                          >
                            {p.name}
                          </Link>
                          <p className="text-sm font-semibold text-gold-dark mt-1 mb-4">
                            {formatINR(calculateUnitPrice(p).price)}
                          </p>
                          <div className="mt-auto flex gap-2">
                            <button
                              type="button"
                              onClick={() => addToCart(p, 1, p.default_purity, p.sizes?.[0])}
                              className="flex-1 bg-obsidian hover:bg-maroon text-ivory py-2 text-[11px] uppercase tracking-wider flex items-center justify-center gap-1.5"
                            >
                              <ShoppingBag size={12} /> Move to Bag
                            </button>
                            <button
                              type="button"
                              onClick={() => toggleWishlist(p.id, p.name)}
                              className="px-3 border border-sand hover:border-rose-400 text-taupe hover:text-rose-700"
                              aria-label="Remove"
                            >
                              <Trash2 size={14} />
                            </button>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
