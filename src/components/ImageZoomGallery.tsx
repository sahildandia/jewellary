import { useState, type MouseEvent } from 'react';
import { Maximize2, X, ChevronLeft, ChevronRight } from 'lucide-react';
import type { ProductImage } from '../types';

interface ImageZoomGalleryProps {
  images: ProductImage[];
  productName: string;
}

export function ImageZoomGallery({ images, productName }: ImageZoomGalleryProps) {
  const safeImages =
    images.length > 0
      ? [...images].sort((a, b) => (a.is_primary === b.is_primary ? a.sort_order - b.sort_order : a.is_primary ? -1 : 1))
      : [{ id: 'fallback', product_id: '', image_url: '/images/cat-bridal.jpg', alt_text: productName, is_primary: true, sort_order: 0 }];

  const [activeIdx, setActiveIdx] = useState(0);
  const [zoomPos, setZoomPos] = useState<{ x: number; y: number } | null>(null);
  const [lightboxOpen, setLightboxOpen] = useState(false);

  const current = safeImages[Math.min(activeIdx, safeImages.length - 1)];

  const handleMouseMove = (e: MouseEvent<HTMLDivElement>) => {
    if (typeof window !== 'undefined' && window.matchMedia && !window.matchMedia('(hover: hover)').matches) {
      return;
    }
    const rect = e.currentTarget.getBoundingClientRect();
    const x = ((e.clientX - rect.left) / rect.width) * 100;
    const y = ((e.clientY - rect.top) / rect.height) * 100;
    setZoomPos({ x, y });
  };

  return (
    <div className="space-y-4">
      <div
        className="relative aspect-square bg-beige/60 overflow-hidden border border-sand group cursor-zoom-in"
        onMouseMove={handleMouseMove}
        onMouseLeave={() => setZoomPos(null)}
        onClick={() => setLightboxOpen(true)}
      >
        <img
          src={current.image_url}
          alt={current.alt_text || productName}
          className="w-full h-full object-cover transition-transform duration-200 ease-out"
          style={
            zoomPos
              ? {
                  transformOrigin: `${zoomPos.x}% ${zoomPos.y}%`,
                  transform: 'scale(2.1)',
                }
              : undefined
          }
        />

        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            setLightboxOpen(true);
          }}
          aria-label="Open fullscreen image"
          className="absolute bottom-4 right-4 bg-ivory/90 hover:bg-obsidian hover:text-gold-light text-obsidian px-3 py-2 text-[11px] uppercase tracking-[0.14em] flex items-center gap-1.5 backdrop-blur-xs transition-colors"
        >
          <Maximize2 size={13} />
          <span>Zoom</span>
        </button>

        {safeImages.length > 1 && (
          <>
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                setActiveIdx((prev) => (prev - 1 + safeImages.length) % safeImages.length);
              }}
              aria-label="Previous image"
              className="absolute left-3 top-1/2 -translate-y-1/2 w-9 h-9 rounded-full bg-ivory/85 hover:bg-obsidian hover:text-gold-light flex items-center justify-center opacity-0 group-hover:opacity-100 transition-all"
            >
              <ChevronLeft size={18} />
            </button>
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                setActiveIdx((prev) => (prev + 1) % safeImages.length);
              }}
              aria-label="Next image"
              className="absolute right-3 top-1/2 -translate-y-1/2 w-9 h-9 rounded-full bg-ivory/85 hover:bg-obsidian hover:text-gold-light flex items-center justify-center opacity-0 group-hover:opacity-100 transition-all"
            >
              <ChevronRight size={18} />
            </button>
          </>
        )}
      </div>

      {safeImages.length > 1 && (
        <div className="grid grid-cols-4 sm:grid-cols-5 gap-2 sm:gap-3">
          {safeImages.map((img, i) => (
            <button
              key={img.id || i}
              type="button"
              onClick={() => setActiveIdx(i)}
              className={`aspect-square overflow-hidden border-2 transition-all ${
                i === activeIdx
                  ? 'border-gold shadow-sm'
                  : 'border-sand/70 hover:border-gold/50 opacity-80 hover:opacity-100'
              }`}
            >
              <img
                src={img.image_url}
                alt={img.alt_text || `${productName} ${i + 1}`}
                className="w-full h-full object-cover"
              />
            </button>
          ))}
        </div>
      )}

      {/* Lightbox */}
      {lightboxOpen && (
        <div
          className="fixed inset-0 z-50 bg-obsidian/92 flex items-center justify-center p-4"
          onClick={() => setLightboxOpen(false)}
        >
          <button
            type="button"
            onClick={() => setLightboxOpen(false)}
            className="absolute top-6 right-6 w-11 h-11 rounded-full border border-ivory/30 text-ivory hover:border-gold hover:text-gold flex items-center justify-center"
            aria-label="Close lightbox"
          >
            <X size={22} />
          </button>
          <img
            src={current.image_url}
            alt={current.alt_text || productName}
            className="max-h-[88vh] max-w-[92vw] object-contain shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          />
          {safeImages.length > 1 && (
            <div className="absolute bottom-6 left-1/2 -translate-x-1/2 flex items-center gap-3">
              {safeImages.map((_, i) => (
                <button
                  key={i}
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    setActiveIdx(i);
                  }}
                  className={`h-2 rounded-full transition-all ${
                    i === activeIdx ? 'w-8 bg-gold' : 'w-2 bg-ivory/40 hover:bg-ivory'
                  }`}
                  aria-label={`Image ${i + 1}`}
                />
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
