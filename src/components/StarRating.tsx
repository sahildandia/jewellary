import { Star } from 'lucide-react';

interface StarRatingProps {
  rating: number;
  size?: number;
  showValue?: boolean;
  count?: number;
  className?: string;
}

export function StarRating({
  rating,
  size = 14,
  showValue = false,
  count,
  className = '',
}: StarRatingProps) {
  const full = Math.round(rating);
  return (
    <div className={`inline-flex items-center gap-1 ${className}`}>
      <div className="flex items-center gap-0.5">
        {[1, 2, 3, 4, 5].map((n) => (
          <Star
            key={n}
            size={size}
            className={
              n <= full ? 'fill-gold text-gold' : 'fill-transparent text-sand'
            }
          />
        ))}
      </div>
      {showValue && (
        <span className="text-xs font-medium text-charcoal ml-0.5">
          {rating.toFixed(1)}
        </span>
      )}
      {typeof count === 'number' && (
        <span className="text-xs text-taupe">({count})</span>
      )}
    </div>
  );
}
