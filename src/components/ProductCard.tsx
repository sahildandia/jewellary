import { Link } from 'react-router-dom';
import { Heart, ShoppingBag, Eye } from 'lucide-react';
import {
  calculateUnitPrice,
  formatINR,
  getPrimaryImage,
  getSecondaryImage,
  getStockQuantity,
} from '../lib/format';
import type { Product } from '../types';
import { useWishlist } from '../context/WishlistContext';
import { useCart } from '../context/CartContext';
import { StarRating } from './StarRating';

interface ProductCardProps {
  product: Product;
  showQuickAdd?: boolean;
}

export function ProductCard({ product, showQuickAdd = true }: ProductCardProps) {
  const { isWishlisted, toggleWishlist } = useWishlist();
  const { addToCart } = useCart();

  const primaryImg = getPrimaryImage(product);
  const secondaryImg = getSecondaryImage(product);
  const { price, originalPrice, discountPercent } = calculateUnitPrice(product);
  const stock = getStockQuantity(product);
  const wishlisted = isWishlisted(product.id);

  return (
    <article className="group flex flex-col bg-white rounded-sm overflow-hidden border border-sand/60 hover:border-gold/60 transition-all duration-500 hover:shadow-[0_18px_40px_-20px_rgba(20,18,16,0.18)]">
      <div className="relative aspect-square overflow-hidden bg-beige/60">
        <Link to={`/product/${product.slug}`} className="block w-full h-full">
          <img
            src={primaryImg}
            alt={product.name}
            loading="lazy"
            className="w-full h-full object-cover transition-all duration-700 ease-out group-hover:scale-105 group-hover:opacity-0"
          />
          <img
            src={secondaryImg}
            alt={`${product.name} alternate`}
            loading="lazy"
            className="w-full h-full object-cover absolute inset-0 opacity-0 scale-105 transition-all duration-700 ease-out group-hover:opacity-100 group-hover:scale-100"
          />
        </Link>

        {/* Badges */}
        <div className="absolute top-2 left-2 sm:top-3 sm:left-3 flex flex-col gap-1 pointer-events-none max-w-[70%]">
          {stock <= 0 ? (
            <span className="bg-obsidian/90 text-ivory text-[8.5px] sm:text-[10px] tracking-[0.1em] sm:tracking-[0.16em] uppercase px-1.5 sm:px-2.5 py-0.5 sm:py-1 font-medium w-fit">
              Sold Out
            </span>
          ) : (
            <>
              {product.is_best_seller && (
                <span className="bg-maroon text-ivory text-[8.5px] sm:text-[10px] tracking-[0.1em] sm:tracking-[0.16em] uppercase px-1.5 sm:px-2.5 py-0.5 sm:py-1 font-medium w-fit">
                  Best Seller
                </span>
              )}
              {!product.is_best_seller && product.is_new_arrival && (
                <span className="bg-obsidian text-gold-light text-[8.5px] sm:text-[10px] tracking-[0.1em] sm:tracking-[0.16em] uppercase px-1.5 sm:px-2.5 py-0.5 sm:py-1 font-medium w-fit">
                  New
                </span>
              )}
              {discountPercent > 0 && (
                <span
                  className={`bg-gold text-obsidian text-[8.5px] sm:text-[10px] tracking-[0.08em] sm:tracking-[0.12em] uppercase px-1.5 sm:px-2 py-0.5 font-semibold w-fit ${
                    product.is_best_seller || product.is_new_arrival ? 'hidden sm:inline-block' : ''
                  }`}
                >
                  {discountPercent}% Off
                </span>
              )}
            </>
          )}
        </div>

        {/* Wishlist Toggle */}
        <button
          type="button"
          onClick={(e) => {
            e.preventDefault();
            toggleWishlist(product.id, product.name);
          }}
          aria-label={wishlisted ? 'Remove from wishlist' : 'Add to wishlist'}
          className={`absolute top-2 right-2 sm:top-3 sm:right-3 w-8 h-8 sm:w-9 sm:h-9 rounded-full flex items-center justify-center backdrop-blur-md transition-all duration-300 ${
            wishlisted
              ? 'bg-maroon text-ivory shadow-md'
              : 'bg-ivory/85 text-obsidian hover:bg-obsidian hover:text-gold-light'
          }`}
        >
          <Heart size={13} className={wishlisted ? 'fill-ivory sm:w-[15px] sm:h-[15px]' : 'sm:w-[15px] sm:h-[15px]'} />
        </button>

        {/* Quick actions bar (desktop hover) */}
        {showQuickAdd && (
          <div className="hidden sm:flex absolute inset-x-3 bottom-3 gap-2 translate-y-4 opacity-0 group-hover:translate-y-0 group-hover:opacity-100 transition-all duration-300">
            <button
              type="button"
              disabled={stock <= 0}
              onClick={() => addToCart(product, 1, product.default_purity, product.sizes?.[0])}
              className="flex-1 bg-obsidian/92 hover:bg-maroon text-ivory text-[11px] uppercase tracking-[0.16em] py-2.5 px-3 flex items-center justify-center gap-2 transition-colors disabled:opacity-50"
            >
              <ShoppingBag size={13} />
              <span>{stock <= 0 ? 'Out of Stock' : 'Add to Bag'}</span>
            </button>
            <Link
              to={`/product/${product.slug}`}
              aria-label="View product details"
              className="w-10 bg-ivory/95 hover:bg-gold text-obsidian flex items-center justify-center transition-colors"
            >
              <Eye size={15} />
            </Link>
          </div>
        )}
      </div>

      <div className="flex-1 flex flex-col p-2.5 sm:p-4 md:p-5">
        <Link to={`/product/${product.slug}`} className="flex-1 flex flex-col">
          <div className="flex items-center justify-between gap-1.5 text-[9px] sm:text-[10px] uppercase tracking-[0.12em] sm:tracking-[0.18em] text-gold-dark mb-1 sm:mb-1.5">
            <span className="truncate">
              {product.default_purity} {product.metal}
            </span>
            {product.rating_count > 0 && (
              <>
                <span className="sm:hidden shrink-0 text-[10px] font-medium text-charcoal">
                  ★ {product.rating_avg.toFixed(1)}
                </span>
                <span className="hidden sm:inline-flex shrink-0">
                  <StarRating rating={product.rating_avg} size={11} count={product.rating_count} />
                </span>
              </>
            )}
          </div>

          <h3 className="font-serif text-[15px] sm:text-lg md:text-[19px] leading-snug text-obsidian group-hover:text-maroon transition-colors line-clamp-2 mb-2">
            {product.name}
          </h3>

          <div className="mt-auto pt-2 flex flex-wrap items-baseline gap-x-1.5 gap-y-0.5 border-t border-sand/50">
            <span className="text-[13px] sm:text-[15px] font-semibold text-obsidian tracking-tight">
              {formatINR(price)}
            </span>
            {originalPrice > price && (
              <span className="text-[10px] sm:text-xs text-taupe line-through">{formatINR(originalPrice)}</span>
            )}
            <span className="hidden sm:inline ml-auto text-[11px] text-taupe">
              {product.weight_grams > 0 ? `${product.weight_grams}g` : ''}
            </span>
          </div>
        </Link>

        {showQuickAdd && (
          <button
            type="button"
            disabled={stock <= 0}
            onClick={() => addToCart(product, 1, product.default_purity, product.sizes?.[0])}
            className="sm:hidden mt-2.5 w-full min-h-[38px] bg-obsidian hover:bg-maroon text-ivory text-[10px] uppercase tracking-[0.14em] py-2.5 px-2 flex items-center justify-center gap-1.5 transition-colors disabled:opacity-50"
          >
            <ShoppingBag size={11} />
            <span>{stock <= 0 ? 'Sold Out' : 'Add to Bag'}</span>
          </button>
        )}
      </div>
    </article>
  );
}
