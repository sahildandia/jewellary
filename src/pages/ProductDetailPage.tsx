import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  Award,
  CheckCircle2,
  ChevronDown,
  Heart,
  MapPin,
  Minus,
  Plus,
  RefreshCw,
  Ruler,
  ShieldCheck,
  ShoppingBag,
  Sparkles,
  Star,
  Truck,
} from 'lucide-react';
import { toast } from 'sonner';
import {
  fetchProductBySlug,
  fetchProductReviews,
  fetchProducts,
  submitReview,
} from '../services/api';
import {
  calculateUnitPrice,
  estimateDeliveryByPincode,
  formatDate,
  formatINR,
  getPrimaryImage,
  getStockQuantity,
  type PincodeEstimate,
} from '../lib/format';
import { trackEvent } from '../lib/analytics';
import { useCart } from '../context/CartContext';
import { useWishlist } from '../context/WishlistContext';
import { useRecentlyViewed } from '../context/RecentlyViewedContext';
import { useAuth } from '../context/AuthContext';
import type { Product, Review } from '../types';
import { ImageZoomGallery } from '../components/ImageZoomGallery';
import { SizeGuideModal } from '../components/SizeGuideModal';
import { StarRating } from '../components/StarRating';
import { ProductCard } from '../components/ProductCard';
import { usePageMeta } from '../hooks/usePageMeta';

export function ProductDetailPage() {
  const { slug } = useParams<{ slug: string }>();
  const navigate = useNavigate();
  const { addToCart } = useCart();
  const { isWishlisted, toggleWishlist } = useWishlist();
  const { recordView } = useRecentlyViewed();
  const { user, profile } = useAuth();

  const [product, setProduct] = useState<Product | null>(null);
  const [related, setRelated] = useState<Product[]>([]);
  const [reviews, setReviews] = useState<Review[]>([]);
  const [loading, setLoading] = useState(true);

  const [selectedPurity, setSelectedPurity] = useState('22K');
  const [selectedSize, setSelectedSize] = useState('Standard');
  const [quantity, setQuantity] = useState(1);
  const [sizeGuideOpen, setSizeGuideOpen] = useState(false);

  const [pincode, setPincode] = useState('');
  const [pinResult, setPinResult] = useState<PincodeEstimate | null>(null);
  const [openAccordion, setOpenAccordion] = useState<'breakup' | 'shipping' | 'return' | null>('breakup');

  // Review form
  const [showReviewForm, setShowReviewForm] = useState(false);
  const [revName, setRevName] = useState('');
  const [revLocation, setRevLocation] = useState('');
  const [revRating, setRevRating] = useState(5);
  const [revTitle, setRevTitle] = useState('');
  const [revComment, setRevComment] = useState('');
  const [submittingRev, setSubmittingRev] = useState(false);

  useEffect(() => {
    if (!slug) return;
    setLoading(true);
    fetchProductBySlug(slug).then(async (p) => {
      setProduct(p);
      if (p) {
        setSelectedPurity(p.default_purity || p.purity_options?.[0] || '22K');
        setSelectedSize(p.sizes?.[0] || 'Standard');
        setQuantity(1);
        recordView(p.id);
        trackEvent('view_item', {
          currency: 'INR',
          value: calculateUnitPrice(p).price,
          items: [{ item_id: p.sku, item_name: p.name }],
        });
        const [revs, allProds] = await Promise.all([
          fetchProductReviews(p.id),
          fetchProducts(),
        ]);
        setReviews(revs);
        setRelated(
          allProds
            .filter((x) => x.id !== p.id)
            .sort((a, b) => {
              const sameCatA = a.category_id === p.category_id ? 1 : 0;
              const sameCatB = b.category_id === p.category_id ? 1 : 0;
              return sameCatB - sameCatA;
            })
            .slice(0, 4)
        );
      }
      setLoading(false);
    });
  }, [slug, recordView]);

  useEffect(() => {
    if (profile?.full_name && !revName) setRevName(profile.full_name);
  }, [profile, revName]);

  const priceInfo = useMemo(
    () => (product ? calculateUnitPrice(product, selectedPurity) : { price: 0, originalPrice: 0, discountPercent: 0 }),
    [product, selectedPurity]
  );

  usePageMeta({
    title: product ? product.name : 'Jewellery Detail',
    description: product?.short_description || product?.description || undefined,
    image: product ? getPrimaryImage(product) : undefined,
    jsonLd: product
      ? {
          '@context': 'https://schema.org',
          '@type': 'Product',
          name: product.name,
          sku: product.sku,
          description: product.description,
          image: getPrimaryImage(product),
          brand: { '@type': 'Brand', name: 'Samruddhi Family Showroom' },
          offers: {
            '@type': 'Offer',
            priceCurrency: 'INR',
            price: priceInfo.price,
            availability:
              getStockQuantity(product) > 0
                ? 'https://schema.org/InStock'
                : 'https://schema.org/OutOfStock',
          },
        }
      : null,
  });

  if (loading) {
    return (
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 grid grid-cols-1 lg:grid-cols-2 gap-12">
        <div className="aspect-square skeleton-shimmer" />
        <div className="space-y-4">
          <div className="h-6 w-40 skeleton-shimmer" />
          <div className="h-12 w-3/4 skeleton-shimmer" />
          <div className="h-8 w-48 skeleton-shimmer" />
          <div className="h-32 w-full skeleton-shimmer" />
        </div>
      </div>
    );
  }

  if (!product) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-24 text-center">
        <h1 className="font-serif text-4xl mb-4">Creation Not Found</h1>
        <p className="text-taupe mb-8">This piece may have moved to our private archive.</p>
        <Link
          to="/shop"
          className="bg-obsidian text-ivory hover:bg-maroon px-8 py-3.5 text-xs uppercase tracking-[0.2em]"
        >
          Browse Catalogue
        </Link>
      </div>
    );
  }

  const stock = getStockQuantity(product);
  const wishlisted = isWishlisted(product.id);
  const gstAmount = Math.round(priceInfo.price - priceInfo.price / 1.03);
  const netBeforeGst = priceInfo.price - gstAmount;
  const makingEst = Math.min(product.making_charges, Math.round(netBeforeGst * 0.2));
  const metalGemEst = Math.max(0, netBeforeGst - makingEst);

  const handleCheckPincode = (e: React.FormEvent) => {
    e.preventDefault();
    setPinResult(estimateDeliveryByPincode(pincode));
  };

  const handleBuyNow = () => {
    addToCart(product, quantity, selectedPurity, selectedSize, false);
    navigate('/checkout');
  };

  const handleReviewSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!revName.trim() || !revComment.trim()) return;
    setSubmittingRev(true);
    const { error } = await submitReview({
      product_id: product.id,
      user_id: user?.id || null,
      reviewer_name: revName.trim(),
      reviewer_location: revLocation.trim() || undefined,
      rating: revRating,
      title: revTitle.trim() || undefined,
      comment: revComment.trim(),
    });
    setSubmittingRev(false);
    if (error) {
      toast.error(error);
    } else {
      toast.success('Thank you! Your review has been published.');
      setShowReviewForm(false);
      setRevTitle('');
      setRevComment('');
      const refreshed = await fetchProductReviews(product.id);
      setReviews(refreshed);
    }
  };

  return (
    <div className="bg-ivory">
      {/* Breadcrumb */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4 sm:py-5 text-[10px] sm:text-[11px] uppercase tracking-[0.16em] sm:tracking-[0.2em] text-taupe flex flex-wrap items-center gap-y-1">
        <Link to="/" className="hover:text-maroon">Home</Link>
        <span className="mx-2">/</span>
        <Link to="/shop" className="hover:text-maroon">Shop</Link>
        {product.category && (
          <>
            <span className="mx-2">/</span>
            <Link to={`/shop?category=${product.category.slug}`} className="hover:text-maroon">
              {product.category.name}
            </Link>
          </>
        )}
        <span className="mx-2">/</span>
        <span className="text-obsidian">{product.name}</span>
      </div>

      {/* Main Product Section */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-20">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14">
          {/* Gallery */}
          <div className="lg:col-span-6">
            <div className="lg:sticky lg:top-28">
              <ImageZoomGallery
                images={product.product_images || []}
                productName={product.name}
              />
            </div>
          </div>

          {/* Info */}
          <div className="lg:col-span-6 space-y-6">
            <div>
              <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
                <span className="text-[11px] uppercase tracking-[0.25em] text-gold-dark font-medium">
                  {product.collection?.name || product.category?.name || 'Fine Jewellery'}
                </span>
                <span className="text-[11px] tracking-wider text-taupe">
                  SKU: {product.sku}
                </span>
              </div>

              <h1 className="font-serif text-3xl sm:text-5xl text-obsidian leading-tight mb-3">
                {product.name}
              </h1>

              <div className="flex flex-wrap items-center gap-4">
                <StarRating
                  rating={product.rating_avg || 5}
                  size={15}
                  showValue
                  count={product.rating_count}
                />
                <span className="text-sand">|</span>
                {stock > 0 ? (
                  <span className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-700">
                    <CheckCircle2 size={14} />
                    {stock <= 3 ? `Only ${stock} left in showroom vault` : 'In Stock — Ready to Ship'}
                  </span>
                ) : (
                  <span className="text-xs font-medium text-rose-700">Currently Sold Out</span>
                )}
              </div>
            </div>

            {/* Pricing */}
            <div className="py-5 border-y border-sand">
              <div className="flex flex-wrap items-baseline gap-3">
                <span className="text-3xl sm:text-4xl font-semibold text-obsidian">
                  {formatINR(priceInfo.price)}
                </span>
                {priceInfo.originalPrice > priceInfo.price && (
                  <>
                    <span className="text-lg text-taupe line-through">
                      {formatINR(priceInfo.originalPrice)}
                    </span>
                    <span className="bg-maroon text-ivory text-[10px] uppercase tracking-[0.16em] px-2.5 py-1 font-semibold">
                      Save {priceInfo.discountPercent}%
                    </span>
                  </>
                )}
              </div>
              <p className="text-xs text-taupe mt-1.5">
                Inclusive of all taxes (3% GST) • {selectedPurity} {product.metal} • Approx.{' '}
                {product.weight_grams}g
              </p>
            </div>

            <p className="text-sm text-charcoal leading-relaxed">
              {product.description || product.short_description}
            </p>

            {/* Gold Purity Selector */}
            {product.purity_options && product.purity_options.length > 0 && (
              <div>
                <div className="flex items-center justify-between mb-2.5">
                  <span className="text-xs uppercase tracking-[0.2em] font-semibold text-obsidian">
                    Gold Purity: <span className="text-gold-dark">{selectedPurity}</span>
                  </span>
                  <span className="text-[11px] text-taupe">BIS Hallmarked</span>
                </div>
                <div className="flex flex-wrap gap-2.5">
                  {product.purity_options.map((pu) => (
                    <button
                      key={pu}
                      type="button"
                      onClick={() => setSelectedPurity(pu)}
                      className={`px-5 py-2.5 text-xs font-medium tracking-wider border transition-all ${
                        selectedPurity === pu
                          ? 'bg-obsidian text-gold-light border-obsidian shadow-sm'
                          : 'bg-white border-sand text-charcoal hover:border-gold'
                      }`}
                    >
                      {pu}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Size Selector */}
            {product.sizes && product.sizes.length > 0 && (
              <div>
                <div className="flex items-center justify-between mb-2.5">
                  <span className="text-xs uppercase tracking-[0.2em] font-semibold text-obsidian">
                    Size: <span className="text-gold-dark">{selectedSize}</span>
                  </span>
                  <button
                    type="button"
                    onClick={() => setSizeGuideOpen(true)}
                    className="inline-flex items-center gap-1.5 text-xs text-maroon hover:underline"
                  >
                    <Ruler size={13} /> Size Guide
                  </button>
                </div>
                <div className="flex flex-wrap gap-2.5">
                  {product.sizes.map((sz) => (
                    <button
                      key={sz}
                      type="button"
                      onClick={() => setSelectedSize(sz)}
                      className={`min-w-[52px] min-h-[40px] px-4 py-2 text-xs border transition-all ${
                        selectedSize === sz
                          ? 'bg-maroon text-ivory border-maroon'
                          : 'bg-white border-sand text-charcoal hover:border-gold'
                      }`}
                    >
                      {sz}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Quantity & CTA Buttons */}
            <div className="space-y-3 pt-2">
              <div className="flex flex-wrap sm:flex-nowrap items-center gap-2.5 sm:gap-3">
                <div className="inline-flex items-center border border-sand bg-white h-12 shrink-0">
                  <button
                    type="button"
                    onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                    className="w-10 sm:w-11 h-full flex items-center justify-center hover:bg-beige"
                    aria-label="Decrease quantity"
                  >
                    <Minus size={14} />
                  </button>
                  <span className="w-9 sm:w-11 text-center text-sm font-medium">{quantity}</span>
                  <button
                    type="button"
                    onClick={() => setQuantity((q) => Math.min(Math.max(1, stock), q + 1))}
                    className="w-10 sm:w-11 h-full flex items-center justify-center hover:bg-beige"
                    aria-label="Increase quantity"
                  >
                    <Plus size={14} />
                  </button>
                </div>

                <button
                  type="button"
                  onClick={() => toggleWishlist(product.id, product.name)}
                  aria-label="Save to wishlist"
                  className={`sm:order-3 flex-1 sm:flex-none sm:w-12 h-12 shrink-0 border flex items-center justify-center gap-2 text-xs uppercase tracking-[0.14em] transition-colors ${
                    wishlisted
                      ? 'bg-maroon border-maroon text-ivory'
                      : 'bg-white border-sand text-obsidian hover:border-maroon'
                  }`}
                >
                  <Heart size={17} className={wishlisted ? 'fill-ivory' : ''} />
                  <span className="sm:hidden">{wishlisted ? 'Saved' : 'Save to Wishlist'}</span>
                </button>

                <button
                  type="button"
                  disabled={stock <= 0}
                  onClick={() => addToCart(product, quantity, selectedPurity, selectedSize, true)}
                  className="sm:order-2 w-full sm:w-auto sm:flex-1 h-12 bg-obsidian hover:bg-maroon text-ivory text-xs uppercase tracking-[0.2em] font-semibold flex items-center justify-center gap-2 transition-colors disabled:opacity-50"
                >
                  <ShoppingBag size={15} />
                  {stock <= 0 ? 'Out of Stock' : 'Add to Cart'}
                </button>
              </div>

              <button
                type="button"
                disabled={stock <= 0}
                onClick={handleBuyNow}
                className="w-full h-12 bg-gold hover:bg-gold-dark hover:text-ivory text-obsidian text-xs uppercase tracking-[0.22em] font-semibold transition-colors disabled:opacity-50"
              >
                Buy Now — Express Checkout
              </button>
            </div>

            {/* Delivery PIN Code Checker */}
            <div className="bg-beige/65 border border-sand p-5">
              <p className="text-xs uppercase tracking-[0.18em] font-semibold text-obsidian mb-3 flex items-center gap-2">
                <MapPin size={14} className="text-gold-dark" /> Check Insured Delivery Availability
              </p>
              <form onSubmit={handleCheckPincode} className="flex gap-2">
                <input
                  type="text"
                  maxLength={6}
                  value={pincode}
                  onChange={(e) => setPincode(e.target.value.replace(/\D/g, ''))}
                  placeholder="Enter 6-digit PIN code"
                  className="flex-1 min-w-0 bg-white border border-sand px-3 sm:px-4 py-2.5 text-sm focus:border-gold focus:outline-none"
                />
                <button
                  type="submit"
                  className="shrink-0 bg-obsidian hover:bg-maroon text-ivory px-5 sm:px-6 py-2.5 text-xs uppercase tracking-[0.16em] transition-colors"
                >
                  Check
                </button>
              </form>
              {pinResult && (
                <div
                  className={`mt-3 text-xs flex items-start gap-2 ${
                    pinResult.serviceable ? 'text-emerald-800' : 'text-rose-700'
                  }`}
                >
                  <Truck size={15} className="shrink-0 mt-0.5" />
                  <div>
                    <p className="font-medium">{pinResult.message}</p>
                    {pinResult.serviceable && (
                      <p className="text-taupe mt-0.5">
                        {pinResult.codAvailable
                          ? 'Cash on Delivery & Razorpay Online Payments available.'
                          : 'Prepaid Online Payment only for this remote region.'}
                      </p>
                    )}
                  </div>
                </div>
              )}
            </div>

            {/* Specification Grid */}
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 text-sm">
              {[
                { label: 'Metal', value: product.metal },
                { label: 'Purity', value: `${selectedPurity} BIS` },
                { label: 'Approx. Weight', value: `${product.weight_grams} g` },
                { label: 'Gemstone', value: product.gemstone },
                { label: 'Material', value: product.material },
                { label: 'Occasion', value: product.occasion },
              ].map((spec) => (
                <div key={spec.label} className="bg-white border border-sand/80 p-3.5">
                  <p className="text-[10px] uppercase tracking-[0.18em] text-taupe mb-1">
                    {spec.label}
                  </p>
                  <p className="font-medium text-obsidian">{spec.value}</p>
                </div>
              ))}
            </div>

            {/* Accordions */}
            <div className="border-t border-sand divide-y divide-sand">
              <div>
                <button
                  type="button"
                  onClick={() => setOpenAccordion(openAccordion === 'breakup' ? null : 'breakup')}
                  className="w-full py-4 flex items-center justify-between text-left"
                >
                  <span className="font-serif text-xl text-obsidian flex items-center gap-2">
                    <Sparkles size={16} className="text-gold-dark" /> Transparent Price Breakup
                  </span>
                  <ChevronDown
                    size={16}
                    className={`transition-transform ${openAccordion === 'breakup' ? 'rotate-180' : ''}`}
                  />
                </button>
                {openAccordion === 'breakup' && (
                  <div className="pb-4 space-y-2 text-sm text-taupe">
                    <div className="flex justify-between">
                      <span>Gold &amp; Gemstone Value</span>
                      <span className="text-obsidian">{formatINR(metalGemEst)}</span>
                    </div>
                    <div className="flex justify-between">
                      <span>Artisan Making Charges</span>
                      <span className="text-obsidian">{formatINR(makingEst)}</span>
                    </div>
                    <div className="flex justify-between">
                      <span>GST (3%)</span>
                      <span className="text-obsidian">{formatINR(gstAmount)}</span>
                    </div>
                    <div className="flex justify-between font-semibold text-obsidian pt-2 border-t border-sand/60">
                      <span>Grand Total</span>
                      <span>{formatINR(priceInfo.price)}</span>
                    </div>
                  </div>
                )}
              </div>

              <div>
                <button
                  type="button"
                  onClick={() => setOpenAccordion(openAccordion === 'shipping' ? null : 'shipping')}
                  className="w-full py-4 flex items-center justify-between text-left"
                >
                  <span className="font-serif text-xl text-obsidian flex items-center gap-2">
                    <ShieldCheck size={16} className="text-gold-dark" /> Certification &amp; Delivery
                  </span>
                  <ChevronDown
                    size={16}
                    className={`transition-transform ${openAccordion === 'shipping' ? 'rotate-180' : ''}`}
                  />
                </button>
                {openAccordion === 'shipping' && (
                  <p className="pb-4 text-sm text-taupe leading-relaxed">
                    Every piece ships with BIS 916 Hallmark certificate (and IGI certificate for diamond jewellery) inside tamper-proof, 100% transit-insured vault packaging. Express delivery takes 3–5 business days across major Indian cities.
                  </p>
                )}
              </div>

              <div>
                <button
                  type="button"
                  onClick={() => setOpenAccordion(openAccordion === 'return' ? null : 'return')}
                  className="w-full py-4 flex items-center justify-between text-left"
                >
                  <span className="font-serif text-xl text-obsidian flex items-center gap-2">
                    <RefreshCw size={16} className="text-gold-dark" /> 15-Day Return &amp; Lifetime Exchange
                  </span>
                  <ChevronDown
                    size={16}
                    className={`transition-transform ${openAccordion === 'return' ? 'rotate-180' : ''}`}
                  />
                </button>
                {openAccordion === 'return' && (
                  <p className="pb-4 text-sm text-taupe leading-relaxed">
                    Enjoy a 15-day hassle-free return window on unworn pieces with intact security tags. Benefit from 100% prevailing gold rate exchange value for life at Samruddhi Family Showroom.
                  </p>
                )}
              </div>
            </div>

            {/* Trust badges */}
            <div className="grid grid-cols-3 gap-3 pt-2 text-center">
              {[
                { icon: Award, label: 'BIS 916 Certified' },
                { icon: ShieldCheck, label: 'Insured Shipping' },
                { icon: RefreshCw, label: 'Lifetime Exchange' },
              ].map(({ icon: Icon, label }) => (
                <div key={label} className="bg-beige/55 py-3 px-2 border border-sand/70">
                  <Icon size={18} className="mx-auto text-gold-dark mb-1" />
                  <p className="text-[10px] uppercase tracking-wider text-charcoal">{label}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* REVIEWS SECTION */}
      <section className="bg-beige/45 border-y border-sand py-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
            <div>
              <p className="text-[11px] uppercase tracking-[0.28em] text-gold-dark mb-2">
                Verified Impressions
              </p>
              <h2 className="font-serif text-3xl sm:text-4xl text-obsidian">
                Customer Reviews ({reviews.length})
              </h2>
            </div>
            <button
              type="button"
              onClick={() => setShowReviewForm((v) => !v)}
              className="border border-obsidian hover:bg-obsidian hover:text-ivory px-6 py-2.5 text-xs uppercase tracking-[0.18em] transition-colors self-start sm:self-auto"
            >
              {showReviewForm ? 'Cancel Review' : 'Write a Review'}
            </button>
          </div>

          {showReviewForm && (
            <form
              onSubmit={handleReviewSubmit}
              className="bg-white border border-gold/40 p-6 sm:p-8 mb-10 space-y-4 max-w-2xl"
            >
              <h3 className="font-serif text-2xl">Share Your Experience</h3>
              <div className="flex items-center gap-2">
                <span className="text-xs uppercase tracking-wider text-taupe mr-2">Rating:</span>
                {[1, 2, 3, 4, 5].map((n) => (
                  <button
                    key={n}
                    type="button"
                    onClick={() => setRevRating(n)}
                    aria-label={`Rate ${n} stars`}
                  >
                    <Star
                      size={22}
                      className={n <= revRating ? 'fill-gold text-gold' : 'text-sand'}
                    />
                  </button>
                ))}
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <input
                  type="text"
                  required
                  value={revName}
                  onChange={(e) => setRevName(e.target.value)}
                  placeholder="Your Name *"
                  className="border border-sand px-4 py-2.5 text-sm focus:border-gold focus:outline-none"
                />
                <input
                  type="text"
                  value={revLocation}
                  onChange={(e) => setRevLocation(e.target.value)}
                  placeholder="City (e.g. Pune)"
                  className="border border-sand px-4 py-2.5 text-sm focus:border-gold focus:outline-none"
                />
              </div>
              <input
                type="text"
                value={revTitle}
                onChange={(e) => setRevTitle(e.target.value)}
                placeholder="Review headline"
                className="w-full border border-sand px-4 py-2.5 text-sm focus:border-gold focus:outline-none"
              />
              <textarea
                rows={4}
                required
                value={revComment}
                onChange={(e) => setRevComment(e.target.value)}
                placeholder="Describe the craftsmanship, finish and experience..."
                className="w-full border border-sand px-4 py-2.5 text-sm focus:border-gold focus:outline-none"
              />
              <button
                type="submit"
                disabled={submittingRev}
                className="bg-obsidian hover:bg-maroon text-ivory px-8 py-3 text-xs uppercase tracking-[0.2em] transition-colors"
              >
                {submittingRev ? 'Submitting...' : 'Submit Review'}
              </button>
            </form>
          )}

          {reviews.length === 0 ? (
            <p className="text-sm text-taupe bg-white border border-sand p-8 text-center">
              Be the first patron to review {product.name}.
            </p>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {reviews.map((rev) => (
                <div key={rev.id} className="bg-white border border-sand p-6 space-y-3">
                  <div className="flex items-center justify-between">
                    <StarRating rating={rev.rating} size={13} />
                    <span className="text-[11px] text-taupe">{formatDate(rev.created_at)}</span>
                  </div>
                  {rev.title && <h4 className="font-serif text-xl text-obsidian">{rev.title}</h4>}
                  <p className="text-sm text-charcoal leading-relaxed">{rev.comment}</p>
                  <div className="flex items-center gap-2 text-xs text-taupe pt-2 border-t border-sand/60">
                    <span className="font-semibold text-obsidian">{rev.reviewer_name}</span>
                    {rev.reviewer_location && <span>• {rev.reviewer_location}</span>}
                    {rev.is_verified && (
                      <span className="ml-auto text-emerald-700 flex items-center gap-1">
                        <CheckCircle2 size={12} /> Verified
                      </span>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* RELATED PRODUCTS */}
      {related.length > 0 && (
        <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-20">
          <div className="text-center mb-12">
            <p className="text-[11px] uppercase tracking-[0.28em] text-gold-dark mb-2">
              You May Also Adore
            </p>
            <h2 className="font-serif text-3xl sm:text-4xl text-obsidian">Related Creations</h2>
          </div>
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6">
            {related.map((p) => (
              <ProductCard key={p.id} product={p} />
            ))}
          </div>
        </section>
      )}

      <SizeGuideModal open={sizeGuideOpen} onClose={() => setSizeGuideOpen(false)} />
    </div>
  );
}
