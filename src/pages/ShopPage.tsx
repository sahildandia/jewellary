import { useEffect, useMemo, useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import { SlidersHorizontal, X, Search, ArrowRight } from 'lucide-react';
import { useStoreSettings } from '../context/StoreSettingsContext';
import { fetchProducts } from '../services/api';
import { calculateUnitPrice, getStockQuantity } from '../lib/format';
import type { Product } from '../types';
import { ProductCard } from '../components/ProductCard';
import { usePageMeta } from '../hooks/usePageMeta';

const PRICE_RANGES = [
  { label: 'All Prices', min: 0, max: 0 },
  { label: 'Under ₹50,000', min: 0, max: 50000 },
  { label: '₹50,000 – ₹1,00,000', min: 50000, max: 100000 },
  { label: '₹1,00,000 – ₹2,50,000', min: 100000, max: 250000 },
  { label: 'Above ₹2,50,000', min: 250000, max: 9999999 },
];

const METALS = ['Yellow Gold', 'Rose Gold', 'White Gold', 'Antique Gold'];
const PURITIES = ['14K', '18K', '22K'];
const GEMSTONES = ['Diamond', 'Polki', 'Pearl', 'Ruby', 'Emerald', 'None'];
const OCCASIONS = ['Bridal', 'Festive', 'Engagement', 'Party', 'Daily Wear'];
const MATERIALS = ['Gold', 'Gold & Diamond', 'Gold & Polki', 'Gold & Pearl', 'Gold & Gemstone'];

const PAGE_SIZE = 8;

interface ShopPageProps {
  collectionsView?: boolean;
}

export function ShopPage({ collectionsView = false }: ShopPageProps) {
  const { slug: routeCollectionSlug } = useParams();
  const [searchParams, setSearchParams] = useSearchParams();
  const { categories, collections } = useStoreSettings();

  const [allProducts, setAllProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [mobileFilterOpen, setMobileFilterOpen] = useState(false);
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE);

  const selectedCategory = searchParams.get('category') || '';
  const selectedCollection = routeCollectionSlug || searchParams.get('collection') || '';
  const searchQuery = searchParams.get('q') || '';
  const selectedMetal = searchParams.get('metal') || '';
  const selectedMaterial = searchParams.get('material') || '';
  const selectedPurity = searchParams.get('purity') || '';
  const selectedGemstone = searchParams.get('gemstone') || '';
  const selectedOccasion = searchParams.get('occasion') || '';
  const minPrice = Number(searchParams.get('minPrice') || 0);
  const maxPrice = Number(searchParams.get('maxPrice') || 0);
  const inStockOnly = searchParams.get('inStock') === 'true';
  const filterFlag = searchParams.get('filter') || '';
  const sortBy = searchParams.get('sort') || 'popular';

  const activeCategoryObj = categories.find((c) => c.slug === selectedCategory);
  const activeCollectionObj = collections.find((c) => c.slug === selectedCollection);

  const pageTitle = activeCollectionObj
    ? `${activeCollectionObj.name} Collection`
    : activeCategoryObj
      ? activeCategoryObj.name
      : filterFlag === 'new'
        ? 'New Arrivals'
        : filterFlag === 'bestseller'
          ? 'Best Sellers'
          : collectionsView
            ? 'Signature Collections'
            : 'Fine Jewellery Catalogue';

  usePageMeta({
    title: pageTitle,
    description:
      activeCollectionObj?.description ||
      activeCategoryObj?.description ||
      'Explore BIS 916 hallmarked gold, diamond, bridal, polki and heirloom jewellery with transparent pricing.',
  });

  useEffect(() => {
    setLoading(true);
    fetchProducts().then((data) => {
      setAllProducts(data);
      setLoading(false);
    });
  }, []);

  useEffect(() => {
    setVisibleCount(PAGE_SIZE);
  }, [
    selectedCategory,
    selectedCollection,
    searchQuery,
    selectedMetal,
    selectedMaterial,
    selectedPurity,
    selectedGemstone,
    selectedOccasion,
    minPrice,
    maxPrice,
    inStockOnly,
    filterFlag,
    sortBy,
  ]);

  const updateParam = (key: string, value: string | null) => {
    const next = new URLSearchParams(searchParams);
    if (!value) next.delete(key);
    else next.set(key, value);
    setSearchParams(next);
  };

  const clearAllFilters = () => {
    setSearchParams({});
  };

  const filteredProducts = useMemo(() => {
    let list = [...allProducts];

    if (selectedCategory) {
      list = list.filter((p) => p.category?.slug === selectedCategory);
    }
    if (selectedCollection) {
      list = list.filter((p) => p.collection?.slug === selectedCollection);
    }
    if (filterFlag === 'new') list = list.filter((p) => p.is_new_arrival);
    if (filterFlag === 'bestseller') list = list.filter((p) => p.is_best_seller);
    if (selectedMetal) list = list.filter((p) => p.metal === selectedMetal);
    if (selectedMaterial) list = list.filter((p) => p.material === selectedMaterial);
    if (selectedPurity) {
      list = list.filter(
        (p) => p.default_purity === selectedPurity || p.purity_options.includes(selectedPurity)
      );
    }
    if (selectedGemstone) list = list.filter((p) => p.gemstone === selectedGemstone);
    if (selectedOccasion) list = list.filter((p) => p.occasion === selectedOccasion);
    if (inStockOnly) list = list.filter((p) => getStockQuantity(p) > 0);
    if (minPrice > 0) list = list.filter((p) => calculateUnitPrice(p).price >= minPrice);
    if (maxPrice > 0) list = list.filter((p) => calculateUnitPrice(p).price <= maxPrice);
    if (searchQuery.trim()) {
      const q = searchQuery.trim().toLowerCase();
      list = list.filter(
        (p) =>
          p.name.toLowerCase().includes(q) ||
          p.sku.toLowerCase().includes(q) ||
          p.gemstone.toLowerCase().includes(q) ||
          p.metal.toLowerCase().includes(q) ||
          p.material.toLowerCase().includes(q) ||
          (p.category?.name || '').toLowerCase().includes(q)
      );
    }

    switch (sortBy) {
      case 'latest':
        list.sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());
        break;
      case 'price-asc':
        list.sort((a, b) => calculateUnitPrice(a).price - calculateUnitPrice(b).price);
        break;
      case 'price-desc':
        list.sort((a, b) => calculateUnitPrice(b).price - calculateUnitPrice(a).price);
        break;
      case 'popular':
      default:
        list.sort(
          (a, b) =>
            Number(b.is_best_seller) - Number(a.is_best_seller) ||
            b.rating_count - a.rating_count
        );
        break;
    }

    return list;
  }, [
    allProducts,
    selectedCategory,
    selectedCollection,
    filterFlag,
    selectedMetal,
    selectedMaterial,
    selectedPurity,
    selectedGemstone,
    selectedOccasion,
    inStockOnly,
    minPrice,
    maxPrice,
    searchQuery,
    sortBy,
  ]);

  const activeFiltersCount = [
    selectedCategory,
    selectedCollection,
    selectedMetal,
    selectedMaterial,
    selectedPurity,
    selectedGemstone,
    selectedOccasion,
    minPrice > 0 || maxPrice > 0 ? 'price' : '',
    inStockOnly ? 'stock' : '',
    filterFlag,
    searchQuery,
  ].filter(Boolean).length;

  const visibleProducts = filteredProducts.slice(0, visibleCount);

  const FilterPanel = () => (
    <div className="space-y-7">
      {/* Search inside catalog */}
      <div>
        <h4 className="text-[11px] uppercase tracking-[0.2em] font-semibold text-obsidian mb-3">
          Search
        </h4>
        <div className="relative">
          <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-taupe" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => updateParam('q', e.target.value || null)}
            placeholder="Name, gem, SKU..."
            className="w-full pl-9 pr-3 py-2 text-sm bg-white border border-sand focus:border-gold focus:outline-none"
          />
        </div>
      </div>

      {/* Category */}
      <div>
        <h4 className="text-[11px] uppercase tracking-[0.2em] font-semibold text-obsidian mb-3">
          Category
        </h4>
        <div className="space-y-1.5">
          <button
            type="button"
            onClick={() => updateParam('category', null)}
            className={`w-full text-left text-sm py-1 flex items-center justify-between ${
              !selectedCategory ? 'text-maroon font-semibold' : 'text-taupe hover:text-obsidian'
            }`}
          >
            <span>All Jewellery</span>
            <span className="text-xs">{allProducts.length}</span>
          </button>
          {categories.map((cat) => (
            <button
              key={cat.id}
              type="button"
              onClick={() => updateParam('category', cat.slug === selectedCategory ? null : cat.slug)}
              className={`w-full text-left text-sm py-1 flex items-center justify-between ${
                selectedCategory === cat.slug
                  ? 'text-maroon font-semibold'
                  : 'text-taupe hover:text-obsidian'
              }`}
            >
              <span>{cat.name}</span>
              <span className="text-xs">
                {allProducts.filter((p) => p.category?.slug === cat.slug).length}
              </span>
            </button>
          ))}
        </div>
      </div>

      {/* Price */}
      <div>
        <h4 className="text-[11px] uppercase tracking-[0.2em] font-semibold text-obsidian mb-3">
          Price Range
        </h4>
        <div className="space-y-1.5">
          {PRICE_RANGES.map((r) => {
            const active = minPrice === r.min && maxPrice === r.max;
            return (
              <button
                key={r.label}
                type="button"
                onClick={() => {
                  const next = new URLSearchParams(searchParams);
                  if (r.min === 0 && r.max === 0) {
                    next.delete('minPrice');
                    next.delete('maxPrice');
                  } else {
                    next.set('minPrice', String(r.min));
                    next.set('maxPrice', String(r.max));
                  }
                  setSearchParams(next);
                }}
                className={`block w-full text-left text-sm py-1 ${
                  active ? 'text-maroon font-semibold' : 'text-taupe hover:text-obsidian'
                }`}
              >
                {r.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Purity */}
      <div>
        <h4 className="text-[11px] uppercase tracking-[0.2em] font-semibold text-obsidian mb-3">
          Gold Purity
        </h4>
        <div className="flex flex-wrap gap-2">
          {PURITIES.map((pu) => (
            <button
              key={pu}
              type="button"
              onClick={() => updateParam('purity', selectedPurity === pu ? null : pu)}
              className={`px-3.5 py-1.5 text-xs border transition-colors ${
                selectedPurity === pu
                  ? 'bg-obsidian text-gold-light border-obsidian'
                  : 'bg-white border-sand text-charcoal hover:border-gold'
              }`}
            >
              {pu}
            </button>
          ))}
        </div>
      </div>

      {/* Metal */}
      <div>
        <h4 className="text-[11px] uppercase tracking-[0.2em] font-semibold text-obsidian mb-3">
          Metal
        </h4>
        <div className="space-y-1.5">
          {METALS.map((m) => (
            <button
              key={m}
              type="button"
              onClick={() => updateParam('metal', selectedMetal === m ? null : m)}
              className={`block w-full text-left text-sm py-1 ${
                selectedMetal === m ? 'text-maroon font-semibold' : 'text-taupe hover:text-obsidian'
              }`}
            >
              {m}
            </button>
          ))}
        </div>
      </div>

      {/* Material */}
      <div>
        <h4 className="text-[11px] uppercase tracking-[0.2em] font-semibold text-obsidian mb-3">
          Material
        </h4>
        <div className="space-y-1.5">
          {MATERIALS.map((mat) => (
            <button
              key={mat}
              type="button"
              onClick={() => updateParam('material', selectedMaterial === mat ? null : mat)}
              className={`block w-full text-left text-sm py-1 ${
                selectedMaterial === mat
                  ? 'text-maroon font-semibold'
                  : 'text-taupe hover:text-obsidian'
              }`}
            >
              {mat}
            </button>
          ))}
        </div>
      </div>

      {/* Gemstone */}
      <div>
        <h4 className="text-[11px] uppercase tracking-[0.2em] font-semibold text-obsidian mb-3">
          Gemstone
        </h4>
        <div className="flex flex-wrap gap-2">
          {GEMSTONES.map((g) => (
            <button
              key={g}
              type="button"
              onClick={() => updateParam('gemstone', selectedGemstone === g ? null : g)}
              className={`px-3 py-1 text-xs border transition-colors ${
                selectedGemstone === g
                  ? 'bg-obsidian text-gold-light border-obsidian'
                  : 'bg-white border-sand text-charcoal hover:border-gold'
              }`}
            >
              {g}
            </button>
          ))}
        </div>
      </div>

      {/* Occasion */}
      <div>
        <h4 className="text-[11px] uppercase tracking-[0.2em] font-semibold text-obsidian mb-3">
          Occasion
        </h4>
        <div className="flex flex-wrap gap-2">
          {OCCASIONS.map((o) => (
            <button
              key={o}
              type="button"
              onClick={() => updateParam('occasion', selectedOccasion === o ? null : o)}
              className={`px-3 py-1 text-xs border transition-colors ${
                selectedOccasion === o
                  ? 'bg-maroon text-ivory border-maroon'
                  : 'bg-white border-sand text-charcoal hover:border-gold'
              }`}
            >
              {o}
            </button>
          ))}
        </div>
      </div>

      {/* Availability */}
      <label className="flex items-center gap-2.5 text-sm text-charcoal cursor-pointer pt-2 border-t border-sand">
        <input
          type="checkbox"
          checked={inStockOnly}
          onChange={(e) => updateParam('inStock', e.target.checked ? 'true' : null)}
          className="accent-maroon w-4 h-4"
        />
        <span>In Stock Only</span>
      </label>

      {activeFiltersCount > 0 && (
        <button
          type="button"
          onClick={clearAllFilters}
          className="w-full py-2.5 border border-maroon/40 text-maroon text-xs uppercase tracking-[0.16em] hover:bg-maroon hover:text-ivory transition-colors"
        >
          Clear All Filters
        </button>
      )}
    </div>
  );

  return (
    <div className="bg-ivory min-h-screen">
      {/* Page Hero */}
      <section className="bg-beige/75 border-b border-sand py-14 px-4 sm:px-6 lg:px-8">
        <div className="max-w-7xl mx-auto">
          <div className="text-[11px] uppercase tracking-[0.25em] text-gold-dark mb-2">
            <Link to="/" className="hover:text-maroon">Home</Link>
            <span className="mx-2">/</span>
            <span>{collectionsView ? 'Collections' : 'Shop'}</span>
            {activeCategoryObj && (
              <>
                <span className="mx-2">/</span>
                <span>{activeCategoryObj.name}</span>
              </>
            )}
          </div>
          <h1 className="font-serif text-4xl sm:text-5xl text-obsidian mb-3">
            {pageTitle}
          </h1>
          <p className="text-sm text-taupe max-w-2xl">
            {activeCollectionObj?.description ||
              activeCategoryObj?.description ||
              'Each creation is individually BIS 916 hallmarked and delivered in our heirloom velvet presentation box with insured express transit.'}
          </p>
        </div>
      </section>

      {/* Optional Collections Showcase Strip */}
      {collectionsView && !selectedCollection && (
        <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-12 pb-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {collections.map((col) => (
              <Link
                key={col.id}
                to={`/collections/${col.slug}`}
                className="group relative aspect-[4/3] overflow-hidden bg-obsidian border border-sand"
              >
                <img
                  src={col.image_url || '/images/cat-bridal.jpg'}
                  alt={col.name}
                  className="w-full h-full object-cover opacity-80 group-hover:scale-105 transition-transform duration-700"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-obsidian/90 via-obsidian/20 to-transparent" />
                <div className="absolute bottom-4 left-4 right-4">
                  <p className="text-[10px] uppercase tracking-[0.22em] text-gold-light">
                    {col.tagline}
                  </p>
                  <p className="font-serif text-2xl text-ivory flex items-center justify-between">
                    {col.name}
                    <ArrowRight size={15} className="text-gold" />
                  </p>
                </div>
              </Link>
            ))}
          </div>
        </section>
      )}

      {/* Main Catalog Grid */}
      <section className="max-w-7xl mx-auto px-3.5 sm:px-6 lg:px-8 py-8 sm:py-10 lg:py-14">
        <div className="flex flex-col lg:flex-row gap-8 lg:gap-10">
          {/* Desktop Sidebar */}
          <aside className="hidden lg:block w-64 shrink-0">
            <div className="sticky top-28 bg-beige/40 border border-sand p-6">
              <div className="flex items-center justify-between mb-6 pb-3 border-b border-sand">
                <h3 className="font-serif text-2xl text-obsidian">Refine</h3>
                {activeFiltersCount > 0 && (
                  <span className="bg-maroon text-ivory text-[10px] px-2 py-0.5 rounded-full">
                    {activeFiltersCount}
                  </span>
                )}
              </div>
              <FilterPanel />
            </div>
          </aside>

          {/* Right column */}
          <div className="flex-1 min-w-0">
            {/* Toolbar */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 sm:gap-4 pb-4 sm:pb-5 mb-5 sm:mb-6 border-b border-sand">
              <div className="flex items-center justify-between sm:justify-start gap-3">
                <button
                  type="button"
                  onClick={() => setMobileFilterOpen(true)}
                  className="lg:hidden inline-flex items-center gap-2 border border-obsidian/40 px-3.5 py-2 text-[11px] uppercase tracking-[0.14em]"
                >
                  <SlidersHorizontal size={13} />
                  Filters {activeFiltersCount > 0 && `(${activeFiltersCount})`}
                </button>
                <p className="text-xs sm:text-sm text-taupe">
                  Showing <strong className="text-obsidian">{visibleProducts.length}</strong> of{' '}
                  <strong className="text-obsidian">{filteredProducts.length}</strong>
                </p>
              </div>

              <div className="flex items-center gap-2 w-full sm:w-auto">
                <label htmlFor="sort-select" className="text-[11px] uppercase tracking-wider text-taupe shrink-0">
                  Sort:
                </label>
                <select
                  id="sort-select"
                  value={sortBy}
                  onChange={(e) => updateParam('sort', e.target.value)}
                  className="flex-1 sm:flex-none bg-white border border-sand px-3 py-2 text-xs uppercase tracking-wider focus:border-gold focus:outline-none min-w-0"
                >
                  <option value="popular">Popularity</option>
                  <option value="latest">Latest Arrivals</option>
                  <option value="price-asc">Price: Low to High</option>
                  <option value="price-desc">Price: High to Low</option>
                </select>
              </div>
            </div>

            {/* Active filter chips */}
            {activeFiltersCount > 0 && (
              <div className="flex flex-wrap items-center gap-2 mb-6">
                {selectedCategory && (
                  <button
                    type="button"
                    onClick={() => updateParam('category', null)}
                    className="inline-flex items-center gap-1.5 bg-beige border border-gold/50 px-3 py-1 text-xs text-charcoal"
                  >
                    Category: {activeCategoryObj?.name || selectedCategory}
                    <X size={12} />
                  </button>
                )}
                {selectedMetal && (
                  <button
                    type="button"
                    onClick={() => updateParam('metal', null)}
                    className="inline-flex items-center gap-1.5 bg-beige border border-gold/50 px-3 py-1 text-xs"
                  >
                    {selectedMetal} <X size={12} />
                  </button>
                )}
                {selectedPurity && (
                  <button
                    type="button"
                    onClick={() => updateParam('purity', null)}
                    className="inline-flex items-center gap-1.5 bg-beige border border-gold/50 px-3 py-1 text-xs"
                  >
                    {selectedPurity} <X size={12} />
                  </button>
                )}
                {selectedGemstone && (
                  <button
                    type="button"
                    onClick={() => updateParam('gemstone', null)}
                    className="inline-flex items-center gap-1.5 bg-beige border border-gold/50 px-3 py-1 text-xs"
                  >
                    {selectedGemstone} <X size={12} />
                  </button>
                )}
                {selectedOccasion && (
                  <button
                    type="button"
                    onClick={() => updateParam('occasion', null)}
                    className="inline-flex items-center gap-1.5 bg-beige border border-gold/50 px-3 py-1 text-xs"
                  >
                    {selectedOccasion} <X size={12} />
                  </button>
                )}
                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => updateParam('q', null)}
                    className="inline-flex items-center gap-1.5 bg-beige border border-gold/50 px-3 py-1 text-xs"
                  >
                    &ldquo;{searchQuery}&rdquo; <X size={12} />
                  </button>
                )}
                <button
                  type="button"
                  onClick={clearAllFilters}
                  className="text-xs text-maroon underline ml-1"
                >
                  Clear all
                </button>
              </div>
            )}

            {/* Grid */}
            {loading ? (
              <div className="grid grid-cols-2 md:grid-cols-3 gap-5">
                {[1, 2, 3, 4, 5, 6].map((n) => (
                  <div key={n} className="aspect-[3/4] skeleton-shimmer" />
                ))}
              </div>
            ) : filteredProducts.length === 0 ? (
              <div className="bg-white border border-sand py-20 px-6 text-center">
                <h3 className="font-serif text-3xl text-obsidian mb-2">No matching creations</h3>
                <p className="text-sm text-taupe mb-6">
                  Try adjusting your filters or explore our full fine jewellery collection.
                </p>
                <button
                  type="button"
                  onClick={clearAllFilters}
                  className="bg-obsidian text-ivory hover:bg-maroon px-7 py-3 text-xs uppercase tracking-[0.2em]"
                >
                  Reset Filters
                </button>
              </div>
            ) : (
              <>
                <div className="grid grid-cols-2 md:grid-cols-3 gap-3 sm:gap-6">
                  {visibleProducts.map((product) => (
                    <ProductCard key={product.id} product={product} />
                  ))}
                </div>

                {/* Load More */}
                {visibleCount < filteredProducts.length && (
                  <div className="text-center mt-12">
                    <button
                      type="button"
                      onClick={() => setVisibleCount((v) => v + PAGE_SIZE)}
                      className="border border-obsidian hover:bg-obsidian hover:text-ivory px-10 py-3.5 text-xs uppercase tracking-[0.22em] transition-colors"
                    >
                      Load More Creations ({filteredProducts.length - visibleCount} remaining)
                    </button>
                  </div>
                )}
              </>
            )}
          </div>
        </div>
      </section>

      {/* Mobile Filter Drawer */}
      {mobileFilterOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex justify-end">
          <div
            className="absolute inset-0 bg-obsidian/60"
            onClick={() => setMobileFilterOpen(false)}
          />
          <aside className="relative w-80 max-w-[88vw] bg-ivory h-full shadow-2xl overflow-y-auto p-6">
            <div className="flex items-center justify-between pb-4 mb-5 border-b border-sand">
              <h3 className="font-serif text-2xl">Filter Jewellery</h3>
              <button type="button" onClick={() => setMobileFilterOpen(false)}>
                <X size={20} />
              </button>
            </div>
            <FilterPanel />
            <button
              type="button"
              onClick={() => setMobileFilterOpen(false)}
              className="w-full mt-6 bg-obsidian text-ivory py-3 text-xs uppercase tracking-[0.2em]"
            >
              Show {filteredProducts.length} Results
            </button>
          </aside>
        </div>
      )}
    </div>
  );
}
