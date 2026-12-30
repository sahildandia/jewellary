import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Award,
  Check,
  ChevronLeft,
  ChevronRight,
  Copy,
  Gem,
  Instagram,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  Users,
} from 'lucide-react';
import { toast } from 'sonner';
import { useStoreSettings } from '../context/StoreSettingsContext';
import { useRecentlyViewed } from '../context/RecentlyViewedContext';
import { fetchFeaturedReviews, fetchProducts, subscribeNewsletter } from '../services/api';
import { INSTAGRAM_GALLERY } from '../data/seedData';
import type { Product, Review } from '../types';
import { ProductCard } from '../components/ProductCard';
import { StarRating } from '../components/StarRating';
import { usePageMeta } from '../hooks/usePageMeta';

const WHY_CHOOSE_US = [
  {
    icon: Award,
    title: 'BIS 916 Hallmarked',
    desc: 'Every gold ornament carries laser-engraved HUID purity certification guaranteed for life.',
  },
  {
    icon: Gem,
    title: 'IGI Certified Diamonds',
    desc: 'Ethically sourced, conflict-free natural diamonds graded independently for fire and clarity.',
  },
  {
    icon: Sparkles,
    title: 'Transparent Pricing',
    desc: 'Complete gold weight, stone carat, making charge and GST breakup on every single piece.',
  },
  {
    icon: ShieldCheck,
    title: '100% Insured Delivery',
    desc: 'Tamper-proof vault packaging delivered with end-to-end transit insurance across India.',
  },
  {
    icon: RefreshCw,
    title: 'Lifetime Exchange',
    desc: '15-day effortless returns and 100% gold weight exchange value at prevailing market rates.',
  },
  {
    icon: Users,
    title: 'Family Showroom Legacy',
    desc: 'Dedicated bridal stylists and personal guidance rooted in decades of trusted relationships.',
  },
];

export function HomePage() {
  usePageMeta({
    title: 'Samruddhi Family Showroom — Elegance That Lasts Forever',
    description:
      'Shop BIS 916 hallmarked gold, IGI certified diamonds, bridal trousseaus, mangalsutras, necklaces and bangles at Samruddhi Family Showroom.',
  });

  const { categories, collections, banners, settings } = useStoreSettings();
  const { recentIds } = useRecentlyViewed();

  const [products, setProducts] = useState<Product[]>([]);
  const [reviews, setReviews] = useState<Review[]>([]);
  const [heroIdx, setHeroIdx] = useState(0);
  const [loading, setLoading] = useState(true);
  const [newsEmail, setNewsEmail] = useState('');
  const [newsLoading, setNewsLoading] = useState(false);
  const [copiedCode, setCopiedCode] = useState<string | null>(null);

  useEffect(() => {
    Promise.all([fetchProducts(), fetchFeaturedReviews()]).then(([p, r]) => {
      setProducts(p);
      setReviews(r);
      setLoading(false);
    });
  }, []);

  const heroBanners = useMemo(() => banners.filter((b) => b.placement === 'hero'), [banners]);
  const festiveBanner = useMemo(() => banners.find((b) => b.placement === 'festive'), [banners]);
  const promoBanner = useMemo(() => banners.find((b) => b.placement === 'promo'), [banners]);

  useEffect(() => {
    if (heroBanners.length <= 1) return;
    const t = setInterval(() => setHeroIdx((i) => (i + 1) % heroBanners.length), 6500);
    return () => clearInterval(t);
  }, [heroBanners.length]);

  const bestSellers = useMemo(
    () => products.filter((p) => p.is_best_seller).slice(0, 8),
    [products]
  );
  const newArrivals = useMemo(
    () => products.filter((p) => p.is_new_arrival).slice(0, 4),
    [products]
  );
  const recentlyViewed = useMemo(() => {
    if (recentIds.length === 0) return [];
    return recentIds
      .map((id) => products.find((p) => p.id === id))
      .filter((p): p is Product => Boolean(p))
      .slice(0, 4);
  }, [recentIds, products]);

  const currentHero = heroBanners[heroIdx] || heroBanners[0];

  const handleCopyCoupon = (code: string) => {
    navigator.clipboard?.writeText(code);
    setCopiedCode(code);
    toast.success(`Coupon code ${code} copied!`);
    setTimeout(() => setCopiedCode(null), 2500);
  };

  const handleNewsletter = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newsEmail.trim()) return;
    setNewsLoading(true);
    const { error, duplicate } = await subscribeNewsletter(newsEmail);
    setNewsLoading(false);
    if (error) toast.error(error);
    else if (duplicate) toast.info('Already subscribed — thank you for being part of Samruddhi.');
    else {
      toast.success('Subscribed! Watch your inbox for private launches.');
      setNewsEmail('');
    }
  };

  return (
    <div className="bg-ivory">
      {/* HERO BANNER */}
      <section className="relative min-h-[70vh] sm:min-h-[78vh] lg:min-h-[86vh] flex items-center overflow-hidden bg-obsidian">
        {currentHero && (
          <>
            <img
              key={currentHero.id}
              src={currentHero.image_url || '/images/hero-bridal.jpg'}
              alt={currentHero.title}
              className="absolute inset-0 w-full h-full object-cover object-center transition-opacity duration-1000 opacity-90"
            />
            <div className="absolute inset-0 bg-gradient-to-r from-obsidian/92 via-obsidian/65 to-obsidian/25" />
            <div className="absolute inset-0 bg-gradient-to-t from-obsidian/70 via-transparent to-transparent" />
          </>
        )}

        <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-16 py-12 sm:py-20 w-full">
          <div className="max-w-2xl animate-fade-up">
            <div className="inline-flex items-center gap-2 px-3 py-1.5 bg-maroon-dark/80 border border-gold/40 backdrop-blur-xs mb-5 sm:mb-6 max-w-full">
              <Sparkles size={11} className="text-gold shrink-0" />
              <span className="text-[9.5px] sm:text-[11px] uppercase tracking-[0.18em] sm:tracking-[0.26em] text-gold-light truncate">
                {currentHero?.badge_text || 'HERITAGE OF FINE CRAFTSMANSHIP'}
              </span>
            </div>

            <h1 className="font-serif text-[34px] sm:text-6xl lg:text-7xl font-normal text-ivory leading-[1.08] tracking-wide mb-4 sm:mb-6">
              {currentHero?.title || 'Elegance That Lasts Forever'}
            </h1>

            <p className="text-[13px] sm:text-base text-ivory/80 leading-relaxed max-w-xl mb-7 sm:mb-9 font-light">
              {currentHero?.subtitle}
            </p>

            <div className="flex flex-col sm:flex-row sm:flex-wrap items-stretch sm:items-center gap-3 sm:gap-4">
              <Link
                to={currentHero?.cta_link || '/shop'}
                className="h-12 bg-gold hover:bg-gold-light text-obsidian px-6 sm:px-8 text-xs font-semibold uppercase tracking-[0.2em] inline-flex items-center justify-center gap-2.5 transition-all duration-300 shadow-lg"
              >
                <span>{currentHero?.cta_text || 'Shop Now'}</span>
                <ArrowRight size={14} />
              </Link>
              <Link
                to={currentHero?.secondary_cta_link || '/collections'}
                className="h-12 border border-ivory/60 hover:border-gold hover:text-gold-light text-ivory px-6 sm:px-8 text-xs font-medium uppercase tracking-[0.2em] inline-flex items-center justify-center backdrop-blur-xs transition-all duration-300"
              >
                {currentHero?.secondary_cta_text || 'Explore Collection'}
              </Link>
            </div>

            {/* Subtle hallmark strip */}
            <div className="flex flex-wrap items-center gap-x-5 gap-y-2 mt-9 sm:mt-12 pt-5 sm:pt-6 border-t border-ivory/20 text-[10px] sm:text-[11px] uppercase tracking-[0.14em] sm:tracking-[0.18em] text-ivory/75">
              <span className="flex items-center gap-1.5">
                <Award size={13} className="text-gold" /> BIS 916 Hallmarked
              </span>
              <span className="flex items-center gap-1.5">
                <Gem size={13} className="text-gold" /> IGI Certified Diamonds
              </span>
              <span className="flex items-center gap-1.5">
                <ShieldCheck size={13} className="text-gold" /> Insured Pan-India Delivery
              </span>
            </div>
          </div>
        </div>

        {/* Hero Controls */}
        {heroBanners.length > 1 && (
          <>
            <button
              type="button"
              onClick={() => setHeroIdx((i) => (i - 1 + heroBanners.length) % heroBanners.length)}
              aria-label="Previous slide"
              className="hidden lg:flex absolute left-4 top-1/2 -translate-y-1/2 z-10 w-10 h-10 rounded-full border border-ivory/30 text-ivory hover:border-gold hover:text-gold items-center justify-center backdrop-blur-xs transition-colors"
            >
              <ChevronLeft size={19} />
            </button>
            <button
              type="button"
              onClick={() => setHeroIdx((i) => (i + 1) % heroBanners.length)}
              aria-label="Next slide"
              className="hidden lg:flex absolute right-4 top-1/2 -translate-y-1/2 z-10 w-10 h-10 rounded-full border border-ivory/30 text-ivory hover:border-gold hover:text-gold items-center justify-center backdrop-blur-xs transition-colors"
            >
              <ChevronRight size={19} />
            </button>
            <div className="absolute bottom-7 left-1/2 -translate-x-1/2 z-10 flex items-center gap-2.5">
              {heroBanners.map((b, i) => (
                <button
                  key={b.id}
                  type="button"
                  onClick={() => setHeroIdx(i)}
                  aria-label={`Slide ${i + 1}`}
                  className={`h-1.5 rounded-full transition-all duration-300 ${
                    i === heroIdx ? 'w-10 bg-gold' : 'w-2.5 bg-ivory/40 hover:bg-ivory/80'
                  }`}
                />
              ))}
            </div>
          </>
        )}
      </section>

      {/* FEATURED CATEGORIES */}
      <section className="max-w-7xl mx-auto px-3.5 sm:px-6 lg:px-8 py-12 sm:py-20 lg:py-24">
        <div className="text-center max-w-2xl mx-auto mb-8 sm:mb-14">
          <p className="text-[10px] sm:text-[11px] uppercase tracking-[0.26em] text-gold-dark mb-2">
            Curated Departments
          </p>
          <h2 className="font-serif text-3xl sm:text-5xl text-obsidian mb-3 sm:mb-4">
            Shop by Category
          </h2>
          <div className="gold-divider w-24 mx-auto" />
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 sm:gap-6">
          {categories.map((cat) => (
            <Link
              key={cat.id}
              to={`/shop?category=${cat.slug}`}
              className="group relative flex flex-col items-center text-center"
            >
              <div className="w-full aspect-square overflow-hidden bg-beige border border-sand/80 group-hover:border-gold transition-all duration-500 p-1.5 sm:p-2 bg-white">
                <div className="w-full h-full overflow-hidden">
                  <img
                    src={cat.image_url || '/images/cat-rings.jpg'}
                    alt={cat.name}
                    loading="lazy"
                    className="w-full h-full object-cover transition-transform duration-700 ease-out group-hover:scale-108"
                  />
                </div>
              </div>
              <h3 className="font-serif text-lg sm:text-xl md:text-2xl text-obsidian group-hover:text-maroon mt-2.5 sm:mt-4 transition-colors">
                {cat.name}
              </h3>
              <span className="text-[10px] uppercase tracking-[0.22em] text-gold-dark mt-1 inline-flex items-center gap-1 opacity-80 group-hover:opacity-100">
                Explore <ArrowRight size={10} />
              </span>
            </Link>
          ))}
        </div>
      </section>

      {/* BEST SELLING PRODUCTS */}
      <section className="bg-beige/55 border-y border-sand/70 py-12 sm:py-20 lg:py-24">
        <div className="max-w-7xl mx-auto px-3.5 sm:px-6 lg:px-8">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8 sm:mb-12">
            <div>
              <p className="text-[10px] sm:text-[11px] uppercase tracking-[0.26em] text-gold-dark mb-2">
                Most Cherished
              </p>
              <h2 className="font-serif text-3xl sm:text-5xl text-obsidian">
                Best Selling Pieces
              </h2>
            </div>
            <Link
              to="/shop?filter=bestseller&sort=popular"
              className="inline-flex items-center gap-2 text-xs uppercase tracking-[0.2em] text-maroon hover:text-obsidian border-b border-gold pb-1 self-start sm:self-auto"
            >
              View All Best Sellers <ArrowRight size={13} />
            </Link>
          </div>

          {loading ? (
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-5">
              {[1, 2, 3, 4].map((n) => (
                <div key={n} className="aspect-[3/4] skeleton-shimmer rounded-sm" />
              ))}
            </div>
          ) : (
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-6">
              {bestSellers.map((product) => (
                <ProductCard key={product.id} product={product} />
              ))}
            </div>
          )}
        </div>
      </section>

      {/* EXCLUSIVE COLLECTIONS */}
      <section className="max-w-7xl mx-auto px-3.5 sm:px-6 lg:px-8 py-12 sm:py-20 lg:py-24">
        <div className="text-center max-w-2xl mx-auto mb-8 sm:mb-14">
          <p className="text-[10px] sm:text-[11px] uppercase tracking-[0.26em] text-gold-dark mb-2">
            Signature Houses
          </p>
          <h2 className="font-serif text-3xl sm:text-5xl text-obsidian mb-3 sm:mb-4">
            Exclusive Collections
          </h2>
          <p className="text-xs sm:text-sm text-taupe">
            Four distinct expressions of heritage, diamond artistry, and modern luxury.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-6">
          {collections.map((col) => (
            <Link
              key={col.id}
              to={`/shop?collection=${col.slug}`}
              className="group relative aspect-[4/3] sm:aspect-[16/10] overflow-hidden bg-obsidian border border-sand"
            >
              <img
                src={col.image_url || '/images/cat-bridal.jpg'}
                alt={col.name}
                loading="lazy"
                className="w-full h-full object-cover opacity-85 transition-transform duration-1000 group-hover:scale-105"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-obsidian/95 via-obsidian/65 to-obsidian/15" />
              <div className="absolute inset-x-0 bottom-0 p-5 sm:p-9">
                <p className="text-[9.5px] sm:text-[10px] uppercase tracking-[0.22em] text-gold-light mb-1.5">
                  {col.tagline}
                </p>
                <h3 className="font-serif text-2xl sm:text-4xl text-ivory mb-1.5 sm:mb-2">
                  {col.name}
                </h3>
                <p className="text-xs sm:text-sm text-ivory/80 max-w-md line-clamp-2 mb-3 sm:mb-4">
                  {col.description}
                </p>
                <span className="inline-flex items-center gap-2 text-[11px] uppercase tracking-[0.22em] text-gold-light group-hover:translate-x-1 transition-transform">
                  Discover Collection <ArrowRight size={13} />
                </span>
              </div>
            </Link>
          ))}
        </div>
      </section>

      {/* FESTIVE PROMOTIONAL BANNER */}
      {festiveBanner && (
        <section className="relative overflow-hidden bg-maroon-dark border-y border-gold/40">
          <img
            src={festiveBanner.image_url || '/images/cat-bridal.jpg'}
            alt={festiveBanner.title}
            className="absolute inset-0 w-full h-full object-cover opacity-35"
          />
          <div className="absolute inset-0 bg-gradient-to-r from-maroon-dark/95 via-maroon-dark/80 to-obsidian/60" />
          <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-20 lg:py-24 flex flex-col lg:flex-row items-start lg:items-center justify-between gap-8">
            <div className="max-w-2xl">
              <p className="text-[11px] uppercase tracking-[0.3em] text-gold mb-3">
                {festiveBanner.badge_text}
              </p>
              <h2 className="font-serif text-3xl sm:text-5xl text-ivory leading-tight mb-4">
                {festiveBanner.title}
              </h2>
              <p className="text-sm sm:text-base text-ivory/80 leading-relaxed mb-7">
                {festiveBanner.subtitle}
              </p>
              <div className="flex flex-wrap items-center gap-3 sm:gap-4">
                <Link
                  to={festiveBanner.cta_link || '/shop?category=bridal-jewellery'}
                  className="h-12 bg-gold hover:bg-gold-light text-obsidian px-7 sm:px-8 text-xs font-semibold uppercase tracking-[0.2em] inline-flex items-center justify-center transition-colors"
                >
                  {festiveBanner.cta_text || 'Shop Bridal Edit'}
                </Link>
                {festiveBanner.coupon_code && (
                  <button
                    type="button"
                    onClick={() => handleCopyCoupon(festiveBanner.coupon_code!)}
                    className="h-12 border border-gold/70 hover:bg-gold/15 text-gold-light px-6 text-xs uppercase tracking-[0.2em] inline-flex items-center justify-center gap-2 transition-colors"
                  >
                    <span>Code: {festiveBanner.coupon_code}</span>
                    {copiedCode === festiveBanner.coupon_code ? <Check size={14} /> : <Copy size={14} />}
                  </button>
                )}
              </div>
            </div>

            <div className="w-full sm:w-auto sm:min-w-[260px] bg-obsidian/55 border border-gold/40 p-6 sm:p-7 backdrop-blur-xs text-center">
              <p className="text-[10px] uppercase tracking-[0.25em] text-gold mb-2">
                Privilege Offer
              </p>
              <p className="font-serif text-5xl text-ivory mb-1">15% OFF</p>
              <p className="text-xs text-ivory/70 mb-4">On orders above ₹1,00,000</p>
              <div className="border border-dashed border-gold/60 py-2 px-4 text-sm tracking-[0.25em] text-gold-light font-semibold">
                {festiveBanner.coupon_code || 'BRIDAL15'}
              </div>
            </div>
          </div>
        </section>
      )}

      {/* NEW ARRIVALS */}
      <section className="max-w-7xl mx-auto px-3.5 sm:px-6 lg:px-8 py-12 sm:py-20 lg:py-24">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8 sm:mb-12">
          <div>
            <p className="text-[10px] sm:text-[11px] uppercase tracking-[0.26em] text-gold-dark mb-2">
              Fresh from the Atelier
            </p>
            <h2 className="font-serif text-3xl sm:text-5xl text-obsidian">
              New Arrivals
            </h2>
          </div>
          <Link
            to="/shop?filter=new&sort=latest"
            className="inline-flex items-center gap-2 text-xs uppercase tracking-[0.2em] text-maroon hover:text-obsidian border-b border-gold pb-1 self-start sm:self-auto"
          >
            Explore All New <ArrowRight size={13} />
          </Link>
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-6">
          {newArrivals.map((product) => (
            <ProductCard key={product.id} product={product} />
          ))}
        </div>
      </section>

      {/* SECONDARY CRAFTSMANSHIP PROMO */}
      {promoBanner && (
        <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-20">
          <div className="grid grid-cols-1 lg:grid-cols-2 bg-obsidian overflow-hidden border border-gold/30">
            <div className="aspect-[16/10] lg:aspect-auto relative overflow-hidden">
              <img
                src={promoBanner.image_url || '/images/craftsmanship.jpg'}
                alt="Master Karigar Craftsmanship"
                loading="lazy"
                className="w-full h-full object-cover"
              />
            </div>
            <div className="p-9 sm:p-14 flex flex-col justify-center">
              <p className="text-[11px] uppercase tracking-[0.28em] text-gold mb-3">
                {promoBanner.badge_text}
              </p>
              <h2 className="font-serif text-3xl sm:text-4xl text-ivory mb-4 leading-snug">
                {promoBanner.title}
              </h2>
              <p className="text-sm text-ivory/75 leading-relaxed mb-7">
                {promoBanner.subtitle}
              </p>
              <div className="flex flex-wrap gap-3">
                <Link
                  to={promoBanner.cta_link || '/shop'}
                  className="bg-gold hover:bg-gold-light text-obsidian px-7 py-3.5 text-xs font-semibold uppercase tracking-[0.18em] transition-colors"
                >
                  {promoBanner.cta_text || 'Shop Now'}
                </Link>
                <Link
                  to={promoBanner.secondary_cta_link || '/about'}
                  className="border border-ivory/40 hover:border-gold text-ivory px-7 py-3.5 text-xs uppercase tracking-[0.18em] transition-colors"
                >
                  {promoBanner.secondary_cta_text || 'Our Heritage'}
                </Link>
              </div>
            </div>
          </div>
        </section>
      )}

      {/* WHY CHOOSE US */}
      <section className="bg-beige/65 border-y border-sand py-20 lg:py-24">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-2xl mx-auto mb-14">
            <p className="text-[11px] uppercase tracking-[0.3em] text-gold-dark mb-3">
              The Samruddhi Promise
            </p>
            <h2 className="font-serif text-4xl sm:text-5xl text-obsidian mb-4">
              Why Choose Us
            </h2>
            <div className="gold-divider w-24 mx-auto" />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {WHY_CHOOSE_US.map(({ icon: Icon, title, desc }) => (
              <div
                key={title}
                className="bg-ivory border border-sand p-8 hover:border-gold/70 transition-all duration-300 luxury-card-shadow group"
              >
                <div className="w-12 h-12 rounded-full bg-maroon/8 border border-gold/40 flex items-center justify-center mb-5 group-hover:bg-maroon group-hover:border-maroon transition-colors">
                  <Icon size={20} className="text-maroon group-hover:text-gold-light transition-colors" />
                </div>
                <h3 className="font-serif text-2xl text-obsidian mb-2">{title}</h3>
                <p className="text-sm text-taupe leading-relaxed">{desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* RECENTLY VIEWED */}
      {recentlyViewed.length > 0 && (
        <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-20">
          <div className="flex items-end justify-between mb-10">
            <div>
              <p className="text-[11px] uppercase tracking-[0.3em] text-gold-dark mb-2">
                Continue Exploring
              </p>
              <h2 className="font-serif text-3xl sm:text-4xl text-obsidian">Recently Viewed</h2>
            </div>
          </div>
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6">
            {recentlyViewed.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        </section>
      )}

      {/* CUSTOMER TESTIMONIALS */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-20 lg:py-24">
        <div className="text-center max-w-2xl mx-auto mb-14">
          <p className="text-[11px] uppercase tracking-[0.3em] text-gold-dark mb-3">
            Stories of Trust
          </p>
          <h2 className="font-serif text-4xl sm:text-5xl text-obsidian mb-4">
            Voices of Our Patrons
          </h2>
          <div className="gold-divider w-24 mx-auto" />
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          {reviews.slice(0, 4).map((rev) => (
            <div
              key={rev.id}
              className="bg-white border border-sand p-7 flex flex-col luxury-card-shadow"
            >
              <StarRating rating={rev.rating} size={13} className="mb-4" />
              {rev.title && (
                <h3 className="font-serif text-xl text-obsidian mb-2 leading-snug">
                  &ldquo;{rev.title}&rdquo;
                </h3>
              )}
              <p className="text-sm text-taupe leading-relaxed flex-1 mb-5">
                {rev.comment}
              </p>
              <div className="pt-4 border-t border-sand/60">
                <p className="text-sm font-semibold text-obsidian">{rev.reviewer_name}</p>
                <p className="text-[11px] text-gold-dark uppercase tracking-[0.15em]">
                  {rev.reviewer_location || 'Verified Buyer'}
                </p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* INSTAGRAM GALLERY */}
      <section className="bg-beige/45 border-t border-sand py-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-12">
            <a
              href={settings.instagram_url}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 text-[11px] uppercase tracking-[0.28em] text-gold-dark hover:text-maroon mb-2"
            >
              <Instagram size={14} /> @samruddhifamilyshowroom
            </a>
            <h2 className="font-serif text-4xl text-obsidian">The Samruddhi Lookbook</h2>
          </div>

          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3">
            {INSTAGRAM_GALLERY.map((item) => (
              <Link
                key={item.id}
                to={`/product/${item.slug}`}
                className="group relative aspect-square overflow-hidden bg-beige border border-sand"
              >
                <img
                  src={item.image}
                  alt={item.caption}
                  loading="lazy"
                  className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-110"
                />
                <div className="absolute inset-0 bg-obsidian/55 opacity-0 group-hover:opacity-100 transition-opacity duration-300 flex flex-col items-center justify-center p-3 text-center">
                  <Instagram size={20} className="text-gold-light mb-2" />
                  <p className="text-[11px] text-ivory font-medium">{item.caption}</p>
                </div>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* NEWSLETTER SUBSCRIPTION */}
      <section className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-20 text-center">
        <p className="text-[11px] uppercase tracking-[0.3em] text-gold-dark mb-3">
          Private Circle
        </p>
        <h2 className="font-serif text-4xl sm:text-5xl text-obsidian mb-4">
          Be the First to Discover
        </h2>
        <p className="text-sm text-taupe max-w-lg mx-auto mb-8 leading-relaxed">
          Receive invitations to seasonal bridal previews, heirloom launches, and exclusive festive privileges delivered discreetly to your inbox.
        </p>
        <form
          onSubmit={handleNewsletter}
          className="flex flex-col sm:flex-row gap-3 max-w-lg mx-auto"
        >
          <input
            type="email"
            required
            value={newsEmail}
            onChange={(e) => setNewsEmail(e.target.value)}
            placeholder="Enter your email address"
            className="flex-1 min-w-0 bg-white border border-sand focus:border-gold px-5 py-3.5 text-sm focus:outline-none"
          />
          <button
            type="submit"
            disabled={newsLoading}
            className="bg-obsidian hover:bg-maroon text-ivory px-8 py-3.5 text-xs uppercase tracking-[0.2em] transition-colors disabled:opacity-60"
          >
            {newsLoading ? 'Subscribing...' : 'Subscribe'}
          </button>
        </form>
      </section>
    </div>
  );
}
