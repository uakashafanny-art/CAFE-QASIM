import { useEffect, useRef, useState } from 'react';
import { CategoryScene } from '../../scenes/CategoryScene';
import type { BannerType } from '../../types/db';

interface CategoryBannerProps {
  categoryName: string;
  bannerType?: BannerType | null;
  videoUrl?: string | null;
  posterUrl?: string | null;
  imageUrl?: string | null;
  caption?: string | null;
}

function getIsSaveDataEnabled(): boolean {
  if (typeof navigator === 'undefined') return false;
  const conn = (navigator as { connection?: { saveData?: boolean } }).connection;
  return Boolean(conn?.saveData);
}

export function CategoryBanner({
  categoryName,
  bannerType,
  videoUrl,
  posterUrl,
  imageUrl,
  caption,
}: CategoryBannerProps) {
  const effectiveType: BannerType = bannerType ?? 'scene';

  const containerRef = useRef<HTMLDivElement | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const [inView, setInView] = useState(true);
  const [videoFailed, setVideoFailed] = useState(false);
  const [imageFailed, setImageFailed] = useState(false);
  const [reducedMotion, setReducedMotion] = useState<boolean>(() =>
    typeof window !== 'undefined' && typeof window.matchMedia === 'function'
      ? window.matchMedia('(prefers-reduced-motion: reduce)').matches
      : false
  );
  const [saveData] = useState<boolean>(() => getIsSaveDataEnabled());

  // Reset media failure state when category or URL changes
  useEffect(() => {
    setVideoFailed(false);
  }, [categoryName, videoUrl]);

  useEffect(() => {
    setImageFailed(false);
  }, [categoryName, imageUrl]);

  // Listen to prefers-reduced-motion dynamically
  useEffect(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return;
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const onChange = (e: MediaQueryListEvent) => setReducedMotion(e.matches);
    setReducedMotion(mq.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  // Only play video while banner is inside viewport
  useEffect(() => {
    const el = containerRef.current;
    if (!el || typeof IntersectionObserver === 'undefined') return;
    const observer = new IntersectionObserver(
      (entries) => {
        const entry = entries[0];
        if (entry) {
          setInView(entry.isIntersecting);
        }
      },
      { threshold: 0.2 }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [effectiveType, videoUrl]);

  useEffect(() => {
    const vid = videoRef.current;
    if (!vid) return;
    if (inView && !reducedMotion && !saveData) {
      vid.play().catch(() => {
        // Ignore browser autoplay policy promise rejection
      });
    } else {
      vid.pause();
    }
  }, [inView, reducedMotion, saveData, videoUrl]);

  if (effectiveType === 'none') {
    return null;
  }

  const trimmedCaption = caption?.trim();
  const staticMode = reducedMotion || saveData;

  if (effectiveType === 'video') {
    if (!videoUrl || videoFailed) {
      return <CategoryScene categoryName={categoryName} caption={caption} staticMode={staticMode} />;
    }

    // On reduced motion or Data Saver, display static poster (or fallback scene)
    if (reducedMotion || saveData) {
      if (posterUrl) {
        return (
          <div className="scene scene-static">
            <img
              src={posterUrl}
              alt={`${categoryName} banner`}
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover block"
            />
            <div className="scshade" />
            {trimmedCaption && <div className="cap">{trimmedCaption}</div>}
          </div>
        );
      }
      return <CategoryScene categoryName={categoryName} caption={caption} staticMode />;
    }

    return (
      <div ref={containerRef} className="scene">
        <video
          ref={videoRef}
          src={videoUrl}
          poster={posterUrl || undefined}
          autoPlay
          muted
          loop
          playsInline
          preload="metadata"
          onError={() => setVideoFailed(true)}
          className="w-full h-full object-cover block"
        />
        <div className="scshade" />
        {trimmedCaption && <div className="cap">{trimmedCaption}</div>}
      </div>
    );
  }

  if (effectiveType === 'image') {
    if (!imageUrl || imageFailed) {
      return <CategoryScene categoryName={categoryName} caption={caption} staticMode={staticMode} />;
    }

    return (
      <div className={`scene${staticMode ? ' scene-static' : ''}`}>
        <img
          src={imageUrl}
          alt={`${categoryName} banner`}
          referrerPolicy="no-referrer"
          loading="lazy"
          onError={() => setImageFailed(true)}
          className="w-full h-full object-cover block"
        />
        <div className="scshade" />
        {trimmedCaption && <div className="cap">{trimmedCaption}</div>}
      </div>
    );
  }

  return <CategoryScene categoryName={categoryName} caption={caption} staticMode={staticMode} />;
}
