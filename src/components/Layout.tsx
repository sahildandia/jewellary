import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, Outlet, useLocation, useNavigate } from 'react-router-dom';
import {
  Search,
  Heart,
  User,
  ShoppingBag,
  Menu,
  X,
  Phone,
  Mail,
  MapPin,
  Instagram,
  Facebook,
  Youtube,
  ShieldCheck,
  Award,
  Sparkles,
  LogOut,
  Package,
  LayoutDashboard,
} from 'lucide-react';
import { useStoreSettings } from '../context/StoreSettingsContext';
import { useCart } from '../context/CartContext';
import { useWishlist } from '../context/WishlistContext';
import { useAuth } from '../context/AuthContext';
import { fetchProducts, subscribeNewsletter } from '../services/api';
import { formatINR, getPrimaryImage, calculateUnitPrice } from '../lib/format';
import { trackPageView } from '../lib/analytics';
import type { Product } from '../types';
import { CartDrawer } from './CartDrawer';
import { WhatsAppButton } from './WhatsAppButton';
import { toast } from 'sonner';

const NAV_LINKS = [
  { label: 'Home', to: '/' },
  { label: 'Shop', to: '/shop' },
  { label: 'Collections', to: '/collections' },
  { label: 'New Arrivals', to: '/shop?filter=new&sort=latest' },
  { label: 'Best Sellers', to: '/shop?filter=bestseller&sort=popular' },
  { label: 'About Us', to: '/about' },
  { label: 'Contact', to: '/contact' },
];

export function Layout() {
  const location = useLocation();
  const navigate = useNavigate();
  const { settings, categories } = useStoreSettings();
  const { itemCount, setIsCartOpen } = useCart();
  const { wishlistCount } = useWishlist();
  const { user, profile, isAdmin, signOut } = useAuth();

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [allProducts, setAllProducts] = useState<Product[]>([]);
  const [accountOpen, setAccountOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [newsletterEmail, setNewsletterEmail] = useState('');
  const [submittingNews, setSubmittingNews] = useState(false);
  const searchRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
    setMobileMenuOpen(false);
    setAccountOpen(false);
    setSearchOpen(false);
    trackPageView(location.pathname + location.search);
  }, [location.pathname, location.search]);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 30);
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    fetchProducts().then(setAllProducts);
  }, []);

  useEffect(() => {
    const onClickOutside = (e: MouseEvent) => {
      if (searchRef.current && !searchRef.current.contains(e.target as Node)) {
        setSearchOpen(false);
      }
    };
    document.addEventListener('mousedown', onClickOutside);
    return () => document.removeEventListener('mousedown', onClickOutside);
  }, []);

  const suggestions = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return [];
    return allProducts
      .filter(
        (p) =>
          p.name.toLowerCase().includes(q) ||
          p.sku.toLowerCase().includes(q) ||
          p.gemstone.toLowerCase().includes(q) ||
          p.metal.toLowerCase().includes(q) ||
          p.category?.name.toLowerCase().includes(q)
      )
      .slice(0, 6);
  }, [allProducts, searchQuery]);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (searchQuery.trim()) {
      navigate(`/shop?q=${encodeURIComponent(searchQuery.trim())}`);
      setSearchOpen(false);
    }
  };

  const handleNewsletterSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newsletterEmail.trim()) return;
    setSubmittingNews(true);
    const { error, duplicate } = await subscribeNewsletter(newsletterEmail);
    setSubmittingNews(false);
    if (error) {
      toast.error(error);
    } else if (duplicate) {
      toast.info('You are already subscribed to the Samruddhi Journal.');
    } else {
      toast.success('Welcome to the Samruddhi Privilege Circle!');
      setNewsletterEmail('');
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-ivory text-obsidian">
      {/* Announcement Bar */}
      <div className="no-print bg-maroon-dark text-gold-light text-[9.5px] sm:text-[11px] tracking-[0.08em] sm:tracking-[0.16em] uppercase py-2 sm:py-2.5 px-3 sm:px-4 text-center border-b border-gold/25">
        <div className="max-w-7xl mx-auto flex items-center justify-center gap-2">
          <Sparkles size={12} className="text-gold shrink-0 hidden sm:inline" />
          <span className="hidden sm:inline truncate">{settings.announcement_text}</span>
          <span className="sm:hidden leading-tight whitespace-nowrap text-[9.5px]">
            BIS 916 Gold • Free Delivery ₹{(settings.free_shipping_threshold / 1000).toFixed(0)}k+ • ROYAL10
          </span>
          <Sparkles size={12} className="text-gold shrink-0 hidden sm:inline" />
        </div>
      </div>

      {/* Header */}
      <header
        className={`no-print sticky top-0 z-40 transition-all duration-300 ${
          scrolled
            ? 'bg-ivory/95 backdrop-blur-md shadow-[0_8px_30px_-18px_rgba(20,18,16,0.22)] border-b border-gold/30'
            : 'bg-ivory border-b border-sand'
        }`}
      >
        <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16 sm:h-20 gap-1.5 sm:gap-4">
            {/* Mobile menu toggle */}
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              className="lg:hidden p-1.5 -ml-1 text-obsidian hover:text-maroon shrink-0"
              aria-label="Open menu"
            >
              <Menu size={21} />
            </button>

            {/* Brand Logo */}
            <Link to="/" className="flex items-center gap-2 sm:gap-3 shrink-0 min-w-0 group">
              <div className="w-9 h-9 sm:w-12 sm:h-12 rounded-full overflow-hidden ring-2 ring-gold/60 shadow-sm shrink-0 bg-maroon-dark transition-transform duration-300 group-hover:scale-105">
                <img
                  src="/images/samruddhi-logo.jpg"
                  alt="Samruddhi Family Showroom Logo"
                  className="w-full h-full object-cover"
                />
              </div>
              <div className="flex flex-col leading-none min-w-0">
                <span className="font-serif text-[15px] sm:text-2xl font-semibold tracking-[0.08em] sm:tracking-[0.12em] text-obsidian truncate">
                  SAMRUDDHI
                </span>
                <span className="text-[7px] sm:text-[9px] tracking-[0.18em] sm:tracking-[0.28em] uppercase text-gold-dark mt-0.5 sm:mt-1 truncate">
                  Family Showroom
                </span>
              </div>
            </Link>

            {/* Desktop Nav */}
            <nav className="hidden lg:flex items-center gap-5 xl:gap-7">
              {NAV_LINKS.map((link) => {
                const isActive =
                  link.to === '/'
                    ? location.pathname === '/'
                    : location.pathname + location.search === link.to ||
                      (link.to === '/shop' && location.pathname === '/shop' && !location.search);
                return (
                  <Link
                    key={link.label}
                    to={link.to}
                    className={`relative text-[11px] xl:text-[12px] uppercase tracking-[0.14em] whitespace-nowrap transition-colors py-1 ${
                      isActive ? 'text-maroon font-semibold' : 'text-charcoal hover:text-maroon'
                    }`}
                  >
                    {link.label}
                    {isActive && (
                      <span className="absolute bottom-0 left-0 right-0 h-[1.5px] bg-gold" />
                    )}
                  </Link>
                );
              })}
            </nav>

            {/* Utility icons */}
            <div className="flex items-center gap-0.5 sm:gap-2 shrink-0">
              {/* Search trigger */}
              <div className="relative" ref={searchRef}>
                <button
                  type="button"
                  onClick={() => setSearchOpen((v) => !v)}
                  aria-label="Search jewellery"
                  className="w-8 h-8 sm:w-9 sm:h-9 rounded-full flex items-center justify-center text-obsidian hover:bg-beige hover:text-maroon transition-colors"
                >
                  <Search size={17} className="sm:w-[19px] sm:h-[19px]" />
                </button>

                {searchOpen && (
                  <div className="fixed inset-x-3 top-[102px] sm:absolute sm:inset-x-auto sm:right-0 sm:top-auto sm:mt-3 sm:w-[380px] bg-white border border-gold/40 shadow-2xl p-3.5 sm:p-4 z-50">
                    <form onSubmit={handleSearchSubmit} className="relative flex items-center gap-2">
                      <div className="relative flex-1 min-w-0">
                        <Search
                          size={15}
                          className="absolute left-3 top-1/2 -translate-y-1/2 text-taupe"
                        />
                        <input
                          type="text"
                          autoFocus
                          value={searchQuery}
                          onChange={(e) => setSearchQuery(e.target.value)}
                          placeholder="Search rings, polki, ruby, SKU..."
                          className="w-full min-w-0 pl-9 pr-3 py-2.5 text-sm bg-ivory border border-sand focus:border-gold focus:outline-none"
                        />
                      </div>
                      <button
                        type="button"
                        onClick={() => setSearchOpen(false)}
                        aria-label="Close search"
                        className="sm:hidden p-2 border border-sand text-taupe shrink-0"
                      >
                        <X size={16} />
                      </button>
                    </form>

                    {suggestions.length > 0 && (
                      <div className="mt-3 divide-y divide-sand/60 max-h-80 overflow-y-auto">
                        {suggestions.map((p) => (
                          <Link
                            key={p.id}
                            to={`/product/${p.slug}`}
                            onClick={() => setSearchOpen(false)}
                            className="flex items-center gap-3 py-2.5 hover:bg-ivory px-1 transition-colors"
                          >
                            <img
                              src={getPrimaryImage(p)}
                              alt={p.name}
                              className="w-12 h-12 object-cover border border-sand shrink-0"
                            />
                            <div className="min-w-0 flex-1">
                              <p className="font-serif text-base text-obsidian truncate">
                                {p.name}
                              </p>
                              <p className="text-xs text-gold-dark font-medium">
                                {formatINR(calculateUnitPrice(p).price)}
                              </p>
                            </div>
                          </Link>
                        ))}
                        <button
                          type="button"
                          onClick={handleSearchSubmit}
                          className="w-full py-2.5 text-xs uppercase tracking-[0.16em] text-maroon hover:text-obsidian font-medium"
                        >
                          View all results for &ldquo;{searchQuery}&rdquo;
                        </button>
                      </div>
                    )}
                    {searchQuery.trim() && suggestions.length === 0 && (
                      <p className="text-xs text-taupe text-center py-4">
                        No pieces found matching &ldquo;{searchQuery}&rdquo;.
                      </p>
                    )}
                  </div>
                )}
              </div>

              {/* Wishlist */}
              <Link
                to="/account?tab=wishlist"
                aria-label="Wishlist"
                className="relative w-8 h-8 sm:w-9 sm:h-9 rounded-full flex items-center justify-center text-obsidian hover:bg-beige hover:text-maroon transition-colors"
              >
                <Heart size={17} className="sm:w-[19px] sm:h-[19px]" />
                {wishlistCount > 0 && (
                  <span className="absolute -top-0.5 -right-0.5 min-w-[15px] h-[15px] sm:min-w-[17px] sm:h-[17px] px-0.5 sm:px-1 rounded-full bg-maroon text-ivory text-[9px] sm:text-[10px] font-semibold flex items-center justify-center">
                    {wishlistCount}
                  </span>
                )}
              </Link>

              {/* Account */}
              <div className="relative">
                <button
                  type="button"
                  onClick={() => (user ? setAccountOpen((v) => !v) : navigate('/login'))}
                  aria-label="Account"
                  className="w-8 h-8 sm:w-9 sm:h-9 rounded-full flex items-center justify-center text-obsidian hover:bg-beige hover:text-maroon transition-colors"
                >
                  <User size={17} className="sm:w-[19px] sm:h-[19px]" />
                </button>
                {user && accountOpen && (
                  <div className="absolute right-0 mt-3 w-56 bg-white border border-gold/40 shadow-xl py-2 z-50">
                    <div className="px-4 py-2.5 border-b border-sand">
                      <p className="text-sm font-medium text-obsidian truncate">
                        {profile?.full_name || 'Valued Guest'}
                      </p>
                      <p className="text-xs text-taupe truncate">{user.email}</p>
                    </div>
                    <Link
                      to="/account"
                      className="flex items-center gap-2.5 px-4 py-2.5 text-xs uppercase tracking-wider hover:bg-ivory"
                    >
                      <User size={14} className="text-gold-dark" /> My Account
                    </Link>
                    <Link
                      to="/account?tab=orders"
                      className="flex items-center gap-2.5 px-4 py-2.5 text-xs uppercase tracking-wider hover:bg-ivory"
                    >
                      <Package size={14} className="text-gold-dark" /> Order History
                    </Link>
                    {isAdmin && (
                      <Link
                        to="/admin"
                        className="flex items-center gap-2.5 px-4 py-2.5 text-xs uppercase tracking-wider text-maroon font-medium hover:bg-ivory border-t border-sand/60"
                      >
                        <LayoutDashboard size={14} /> Admin Dashboard
                      </Link>
                    )}
                    <button
                      type="button"
                      onClick={async () => {
                        await signOut();
                        setAccountOpen(false);
                        toast.info('Signed out successfully');
                        navigate('/');
                      }}
                      className="w-full flex items-center gap-2.5 px-4 py-2.5 text-xs uppercase tracking-wider text-taupe hover:text-maroon hover:bg-ivory border-t border-sand/60"
                    >
                      <LogOut size={14} /> Sign Out
                    </button>
                  </div>
                )}
              </div>

              {/* Cart */}
              <button
                type="button"
                onClick={() => setIsCartOpen(true)}
                aria-label="Open shopping bag"
                className="relative w-8 h-8 sm:w-9 sm:h-9 rounded-full flex items-center justify-center text-obsidian hover:bg-beige hover:text-maroon transition-colors"
              >
                <ShoppingBag size={17} className="sm:w-[19px] sm:h-[19px]" />
                {itemCount > 0 && (
                  <span className="absolute -top-0.5 -right-0.5 min-w-[15px] h-[15px] sm:min-w-[17px] sm:h-[17px] px-0.5 sm:px-1 rounded-full bg-gold text-obsidian text-[9px] sm:text-[10px] font-bold flex items-center justify-center">
                    {itemCount}
                  </span>
                )}
              </button>
            </div>
          </div>
        </div>
      </header>

      {/* Mobile Navigation Drawer */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="absolute inset-0 bg-obsidian/60"
            onClick={() => setMobileMenuOpen(false)}
          />
          <aside className="relative w-80 max-w-[85vw] bg-ivory h-full shadow-2xl flex flex-col overflow-y-auto">
            <div className="p-5 border-b border-sand flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <img
                  src="/images/samruddhi-logo.jpg"
                  alt="Samruddhi"
                  className="w-10 h-10 rounded-full ring-1 ring-gold"
                />
                <div>
                  <p className="font-serif text-lg tracking-widest">SAMRUDDHI</p>
                  <p className="text-[9px] uppercase tracking-[0.2em] text-gold-dark">
                    Family Showroom
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                className="p-2"
                aria-label="Close menu"
              >
                <X size={20} />
              </button>
            </div>

            <form
              onSubmit={(e) => {
                handleSearchSubmit(e);
                setMobileMenuOpen(false);
              }}
              className="px-5 pt-4 pb-2"
            >
              <div className="relative">
                <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-taupe" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search jewellery..."
                  className="w-full pl-9 pr-3 py-2.5 text-sm bg-white border border-sand focus:border-gold focus:outline-none"
                />
              </div>
            </form>

            <nav className="p-5 pt-2 space-y-1 flex-1">
              {NAV_LINKS.map((link) => (
                <Link
                  key={link.label}
                  to={link.to}
                  className="block py-3 px-2 text-sm uppercase tracking-[0.16em] text-charcoal hover:text-maroon border-b border-sand/60"
                >
                  {link.label}
                </Link>
              ))}
              <Link
                to="/account?tab=wishlist"
                className="flex items-center justify-between py-3 px-2 text-sm uppercase tracking-[0.16em] text-charcoal hover:text-maroon border-b border-sand/60"
              >
                <span>Wishlist</span>
                {wishlistCount > 0 && (
                  <span className="bg-maroon text-ivory text-[10px] px-2 py-0.5 rounded-full">
                    {wishlistCount}
                  </span>
                )}
              </Link>
              <Link
                to="/cart"
                className="flex items-center justify-between py-3 px-2 text-sm uppercase tracking-[0.16em] text-charcoal hover:text-maroon border-b border-sand/60"
              >
                <span>Shopping Bag</span>
                {itemCount > 0 && (
                  <span className="bg-gold text-obsidian text-[10px] font-bold px-2 py-0.5 rounded-full">
                    {itemCount}
                  </span>
                )}
              </Link>
              <Link
                to="/track-order"
                className="block py-3 px-2 text-sm uppercase tracking-[0.16em] text-charcoal hover:text-maroon border-b border-sand/60"
              >
                Track Order
              </Link>
              <Link
                to={user ? '/account' : '/login'}
                className="block py-3 px-2 text-sm uppercase tracking-[0.16em] text-gold-dark font-medium"
              >
                {user ? 'My Account' : 'Sign In / Register'}
              </Link>
              {isAdmin && (
                <Link
                  to="/admin"
                  className="block py-3 px-2 text-sm uppercase tracking-[0.16em] text-maroon font-semibold"
                >
                  Admin Panel
                </Link>
              )}
            </nav>

            <div className="p-5 bg-beige/70 border-t border-sand text-xs text-taupe space-y-2">
              <p className="flex items-center gap-2">
                <Phone size={13} className="text-gold-dark" /> {settings.phone}
              </p>
              <p className="flex items-center gap-2">
                <Mail size={13} className="text-gold-dark" /> {settings.email}
              </p>
            </div>
          </aside>
        </div>
      )}

      {/* Main Content */}
      <main className="flex-1">
        <Outlet />
      </main>

      {/* Premium Footer */}
      <footer className="no-print bg-obsidian text-ivory/85 border-t border-gold/30">
        {/* Trust bar */}
        <div className="border-b border-ivory/10">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 grid grid-cols-1 md:grid-cols-3 gap-6 text-left">
            <div className="flex items-center gap-3.5">
              <Award size={26} className="text-gold shrink-0" />
              <div>
                <p className="font-serif text-lg text-ivory">100% BIS 916 Hallmarked</p>
                <p className="text-xs text-ivory/60">Certified purity on every gold creation</p>
              </div>
            </div>
            <div className="flex items-center gap-3.5">
              <ShieldCheck size={26} className="text-gold shrink-0" />
              <div>
                <p className="font-serif text-lg text-ivory">Fully Insured Express Delivery</p>
                <p className="text-xs text-ivory/60">Tamper-proof vault transit across India</p>
              </div>
            </div>
            <div className="flex items-center gap-3.5">
              <Sparkles size={26} className="text-gold shrink-0" />
              <div>
                <p className="font-serif text-lg text-ivory">Lifetime Exchange Promise</p>
                <p className="text-xs text-ivory/60">15-day easy returns &amp; transparent buyback</p>
              </div>
            </div>
          </div>
        </div>

        {/* Main columns */}
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-10">
          <div className="lg:col-span-2 space-y-5">
            <Link to="/" className="inline-flex items-center gap-3">
              <img
                src="/images/samruddhi-logo.jpg"
                alt="Samruddhi Family Showroom"
                className="w-14 h-14 rounded-full ring-2 ring-gold/70 object-cover"
              />
              <div>
                <p className="font-serif text-2xl tracking-[0.14em] text-ivory">SAMRUDDHI</p>
                <p className="text-[10px] uppercase tracking-[0.28em] text-gold">
                  Family Showroom
                </p>
              </div>
            </Link>
            <p className="text-sm text-ivory/65 leading-relaxed max-w-sm">
              Where timeless Indian heritage meets refined contemporary artistry. Crafting BIS 916 hallmarked gold, certified solitaire diamonds, and heirloom bridal trousseaus since generations.
            </p>
            <form onSubmit={handleNewsletterSubmit} className="flex flex-col sm:flex-row max-w-sm gap-2 sm:gap-0">
              <input
                type="email"
                required
                value={newsletterEmail}
                onChange={(e) => setNewsletterEmail(e.target.value)}
                placeholder="Your email for private previews"
                className="flex-1 min-w-0 bg-white/5 border border-ivory/20 focus:border-gold px-4 py-2.5 text-sm text-ivory placeholder:text-ivory/40 focus:outline-none"
              />
              <button
                type="submit"
                disabled={submittingNews}
                className="bg-gold hover:bg-gold-light text-obsidian px-5 py-2.5 text-xs font-semibold uppercase tracking-[0.14em] transition-colors shrink-0 disabled:opacity-60"
              >
                {submittingNews ? '...' : 'Join'}
              </button>
            </form>
            <div className="flex items-center gap-3 pt-1">
              {[
                { icon: Instagram, href: settings.instagram_url, label: 'Instagram' },
                { icon: Facebook, href: settings.facebook_url, label: 'Facebook' },
                { icon: Youtube, href: settings.youtube_url, label: 'YouTube' },
              ].map(({ icon: Icon, href, label }) => (
                <a
                  key={label}
                  href={href}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={label}
                  className="w-9 h-9 rounded-full border border-ivory/20 hover:border-gold hover:text-gold flex items-center justify-center transition-colors"
                >
                  <Icon size={15} />
                </a>
              ))}
            </div>
          </div>

          <div>
            <h4 className="font-serif text-lg text-gold-light tracking-wide mb-4">Categories</h4>
            <ul className="space-y-2.5 text-sm text-ivory/65">
              {categories.slice(0, 8).map((c) => (
                <li key={c.id}>
                  <Link
                    to={`/shop?category=${c.slug}`}
                    className="hover:text-gold transition-colors"
                  >
                    {c.name}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <h4 className="font-serif text-lg text-gold-light tracking-wide mb-4">Customer Care</h4>
            <ul className="space-y-2.5 text-sm text-ivory/65">
              <li><Link to="/track-order" className="hover:text-gold transition-colors">Track Your Order</Link></li>
              <li><Link to="/about" className="hover:text-gold transition-colors">Our Heritage</Link></li>
              <li><Link to="/contact" className="hover:text-gold transition-colors">Showroom &amp; Contact</Link></li>
              <li><Link to="/shipping-policy" className="hover:text-gold transition-colors">Shipping Policy</Link></li>
              <li><Link to="/return-policy" className="hover:text-gold transition-colors">Return &amp; Exchange</Link></li>
              <li><Link to="/privacy-policy" className="hover:text-gold transition-colors">Privacy Policy</Link></li>
              <li><Link to="/terms-and-conditions" className="hover:text-gold transition-colors">Terms &amp; Conditions</Link></li>
            </ul>
          </div>

          <div>
            <h4 className="font-serif text-lg text-gold-light tracking-wide mb-4">Visit Showroom</h4>
            <div className="space-y-3 text-sm text-ivory/65">
              <p className="flex items-start gap-2.5">
                <MapPin size={15} className="text-gold shrink-0 mt-1" />
                <span>
                  {settings.address}, {settings.city}, {settings.state} – {settings.pincode}
                </span>
              </p>
              <p className="flex items-center gap-2.5">
                <Phone size={15} className="text-gold shrink-0" />
                <a href={`tel:${settings.phone}`} className="hover:text-gold">{settings.phone}</a>
              </p>
              <p className="flex items-center gap-2.5">
                <Mail size={15} className="text-gold shrink-0" />
                <a href={`mailto:${settings.email}`} className="hover:text-gold break-all">
                  {settings.email}
                </a>
              </p>
              <p className="text-xs text-ivory/50 pt-1">{settings.business_hours}</p>
            </div>
          </div>
        </div>

        {/* Bottom bar */}
        <div className="border-t border-ivory/10 py-5 pb-20 sm:pb-5 px-4 sm:px-6 lg:px-8">
          <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-ivory/50 sm:pr-36">
            <p className="text-center sm:text-left">© {new Date().getFullYear()} {settings.brand_name}. All rights reserved.</p>
            <div className="flex flex-wrap items-center justify-center gap-x-4 gap-y-1">
              <span>BIS 916 • IGI Certified • Razorpay Secured</span>
              <Link to="/admin/login" className="hover:text-gold transition-colors">
                Admin Portal
              </Link>
            </div>
          </div>
        </div>
      </footer>

      <CartDrawer />
      <WhatsAppButton />
    </div>
  );
}
