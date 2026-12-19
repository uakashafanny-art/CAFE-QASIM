import { useEffect, useState } from 'react';
import { UtensilsCrossed } from 'lucide-react';

interface FoodImageProps {
  src: string | null | undefined;
  alt: string;
  className?: string;
  eager?: boolean;
}

export function FoodImage({ src, alt, className = '', eager = false }: FoodImageProps) {
  const [failed, setFailed] = useState(false);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    setFailed(false);
    setLoaded(false);
  }, [src]);

  if (!src || failed) {
    return (
      <div
        className={`flex flex-col items-center justify-center bg-[var(--surface-2)] text-[var(--muted)] ${className}`}
        aria-label={alt}
      >
        <UtensilsCrossed className="w-7 h-7 opacity-60" />
      </div>
    );
  }

  return (
    <div className={`relative w-full h-full bg-[var(--surface-2)] overflow-hidden`}>
      {!loaded && (
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-[var(--skeleton-bg)] animate-pulse"
        />
      )}
      <img
        src={src}
        alt={alt}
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
