import { useEffect, useRef, useState } from 'react';
import { UtensilsCrossed } from 'lucide-react';

interface FoodImageProps {
  src: string | null | undefined;
  alt: string;
  className?: string;
  eager?: boolean;
  width?: number;
  height?: number;
}

export function FoodImage({
  src,
  alt,
  className = '',
  eager = false,
  width = 1024,
  height = 1024,
}: FoodImageProps) {
  const cleanSrc = typeof src === 'string' ? src.trim() : '';
  const imgRef = useRef<HTMLImageElement | null>(null);
  const [failed, setFailed] = useState(false);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    setFailed(false);
    const img = imgRef.current;
    if (!cleanSrc) {
      setLoaded(false);
      return;
    }
    if (img && img.complete) {
      if (img.naturalWidth > 0) {
        setLoaded(true);
      } else {
        setFailed(true);
        setLoaded(false);
      }
    } else {
      setLoaded(false);
    }
  }, [cleanSrc]);

  const isCompactThumb = width < 88 || height < 88;

  if (!cleanSrc || failed) {
    return (
      <div
        className={`relative flex flex-col items-center justify-center text-center overflow-hidden bg-gradient-to-br from-[#fff1e6] via-[#ffe2c7] to-[#ffd2aa] dark:from-[#0b453c] dark:via-[#08302a] dark:to-[#041a16] text-[var(--nav-text)] dark:text-[#fed7aa] p-2 select-none ${className}`}
        role="img"
        aria-label={alt}
      >
        <div className="inline-flex items-center justify-center w-8 h-8 rounded-full bg-[var(--accent-strong)]/15 border border-[var(--accent-strong)]/30 text-[var(--accent-strong)] shrink-0">
          <UtensilsCrossed className={isCompactThumb ? 'w-4 h-4' : 'w-4 h-4'} aria-hidden="true" />
        </div>
        {!isCompactThumb && (
          <>
            <span className="mt-1.5 text-[9.5px] font-black uppercase tracking-[0.14em] text-[var(--accent-dark)] dark:text-[#fb923c]">
              Cafe Qasim
            </span>
            <span className="mt-0.5 text-[11.5px] font-bold text-[var(--text)] leading-tight line-clamp-2 px-1 max-w-[92%]">
              {alt}
            </span>
          </>
        )}
      </div>
    );
  }

  return (
    <div className="relative w-full h-full bg-[var(--surface-2)] overflow-hidden">
      {!loaded && (
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-[var(--skeleton-bg)] animate-pulse"
        />
      )}
      <img
        ref={imgRef}
        src={cleanSrc}
        alt={alt}
        width={width}
        height={height}
        loading={eager ? 'eager' : 'lazy'}
        decoding="async"
        referrerPolicy="no-referrer"
        onLoad={() => setLoaded(true)}
        onError={() => setFailed(true)}
        className={`${className} transition-opacity duration-300 ${loaded ? 'opacity-100' : 'opacity-0'}`}
      />
    </div>
  );
}
